import json

import boto3
import botocore
from botocore.config import Config
from django.conf import settings
from django.db import transaction
from django.db.models import Sum
from django.http import Http404
from django.utils import timezone
from rest_framework import generics
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Blob, Snapshot, Commit, SceneHead, BlobOwner, WorkingSnapshot
from .serializers import (
    BlobCheckSerializer,
    BlobPresignBatchSerializer,
    BlobCompleteBatchSerializer,
    CreateSceneSerializer,
    SceneHeadSerializer,
    SnapshotModelSerializer,
    CommitSerializer,
    WorkingSnapshotSerializer,
    CommitWorkingSnapshotSerializer,
    CreateCommitSerializer,
    RenameSceneSerializer,
    BulkSceneIdsSerializer,
)
from .utils.snapshot_utils import (
    canonicalize_json,
    compute_sha256_bytes,
    extract_blob_placeholders,
    resolve_blob_placeholders,
    validate_snapshot_structure,
    validate_sha256,
    sanitize_filename,
)
from .utils.storage import blob_key_for_id, snapshot_blob_key


def _clean_filename(filename: str) -> str:
    """Validated display name, or "" when the name is not acceptable."""
    try:
        sanitize_filename(filename)
    except ValueError:
        return ""

    return filename

class BlobCheckView(APIView):
    """Check which blobs exist. Response includes blob_id and key for presigning."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = BlobCheckSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        items = serializer.validated_data["items"]

        claims = getattr(request, "auth_claims", {}) or {}
        owner_id = claims.get("sub") or claims.get("user_id") or "anonymous"

        results = []
        shas = []

        # Validate all SHAs first
        for item in items:
            sha = item["sha"].lower()
            if not validate_sha256(sha):
                return Response(
                    {"detail": "invalid_sha_format", "sha": sha},
                    status=400,
                )
            shas.append(sha)

        # Batch query
        existing_blobs = {
            blob.id: blob for blob in Blob.objects.filter(id__in=shas, uploaded=True)
        }
        owned_links = {
            link.blob_id: link
            for link in BlobOwner.objects.filter(owner_id=owner_id, blob_id__in=shas)
        }

        for item in items:
            sha = item["sha"].lower()
            filename = item["filename"]
            content_type = item["content_type"]

            blob = existing_blobs.get(sha)
            if blob:
                # Name blobs the caller already owns that were stored before names were tracked.
                link = owned_links.get(sha)
                if link and not link.filename:
                    name = _clean_filename(filename)
                    if name:
                        link.filename = name
                        link.save(update_fields=["filename"])
                results.append(
                    {
                        "sha": sha,
                        "exists": True,
                        "blob_id": blob.id,
                        "key": blob.key,
                    }
                )
            else:
                key = blob_key_for_id(sha, filename, content_type)
                results.append(
                    {
                        "sha": sha,
                        "exists": False,
                        "blob_id": sha,
                        "key": key,
                    }
                )

        return Response({"results": results}, status=200)


class BlobPresignBatchView(APIView):
    """Generate presigned PUT URLs for multiple blobs."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = BlobPresignBatchSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        items = serializer.validated_data["items"]

        claims = getattr(request, "auth_claims", {}) or {}
        owner_id = claims.get("sub") or claims.get("user_id") or "anonymous"

        # Validate all SHAs first
        for item in items:
            if not validate_sha256(item["sha"]):
                return Response(
                    {"detail": "invalid_sha_format", "sha": item["sha"]},
                    status=400,
                )
            try:
                sanitize_filename(item["filename"])
            except ValueError as e:
                return Response(
                    {"detail": "invalid_filename", "error": str(e)},
                    status=400,
                )

        external_endpoint = getattr(settings, "AWS_S3_EXTERNAL_ENDPOINT_URL")
        s3_client = boto3.client(
            "s3",
            endpoint_url=external_endpoint,
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            region_name=getattr(settings, "AWS_S3_REGION_NAME", None),
            config=Config(signature_version="s3v4"),
        )

        bucket = settings.AWS_STORAGE_BUCKET_NAME
        results = []

        for item in items:
            sha = item["sha"].lower()
            filename = item["filename"]
            content_type = item["content_type"]
            size = item["size"]

            blob_id = sha
            key = blob_key_for_id(blob_id, filename, content_type)

            # Create DB record. Do NOT mark uploaded yet.
            Blob.objects.get_or_create(
                id=blob_id,
                defaults={
                    "key": key,
                    "size": size,
                    "content_type": content_type,
                    "uploaded": False,
                },
            )

            params = {
                "Bucket": bucket,
                "Key": key,
                "ContentType": content_type,
            }

            try:
                presigned_url = s3_client.generate_presigned_url(
                    "put_object",
                    Params=params,
                    ExpiresIn=600,  # 10 minutes, short expiry
                    HttpMethod="PUT",
                )

                results.append(
                    {
                        "sha": sha,
                        "blob_id": blob_id,
                        "key": key,
                        "upload_url": presigned_url,
                    }
                )
            except Exception as e:
                return Response(
                    {"detail": "presign_failed", "error": str(e), "sha": sha},
                    status=500,
                )

        return Response({"results": results}, status=200)


class BlobCompleteBatchView(APIView):
    """Mark blobs as uploaded after S3 verification."""

    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        serializer = BlobCompleteBatchSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        items = serializer.validated_data["items"]

        claims = getattr(request, "auth_claims", {}) or {}
        owner_id = claims.get("sub") or claims.get("user_id") or "anonymous"

        # Check quota before processing
        total_size = sum(item["size"] for item in items)
        current_usage = (
            BlobOwner.objects.filter(owner_id=owner_id).aggregate(
                total=Sum("blob__size")
            )["total"]
            or 0
        )
        quota_bytes = getattr(
            settings, "DEFAULT_USER_QUOTA_BYTES", 10 * 1024 * 1024 * 1024
        )

        if (current_usage + total_size) > quota_bytes:
            return Response({"detail": "quota_exceeded"}, status=403)

        s3_internal = boto3.client(
            "s3",
            endpoint_url=getattr(settings, "AWS_S3_ENDPOINT_URL", None),
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            region_name=getattr(settings, "AWS_S3_REGION_NAME", None),
        )
        bucket = settings.AWS_STORAGE_BUCKET_NAME
        results = []

        blob_ids = [item["blob_id"] for item in items]
        blobs = {blob.id: blob for blob in Blob.objects.filter(id__in=blob_ids)}

        for item in items:
            blob_id = item["blob_id"]
            claimed_size = item["size"]
            content_type = item["content_type"]
            filename = _clean_filename(item.get("filename", ""))

            blob = blobs.get(blob_id)
            if not blob:
                results.append(
                    {
                        "blob_id": blob_id,
                        "success": False,
                        "error": "blob_not_found",
                    }
                )
                continue

            # Skip if already marked uploaded
            if blob.uploaded:
                results.append(
                    {
                        "blob_id": blob_id,
                        "success": True,
                        "already_uploaded": True,
                    }
                )
                continue

            # Verify object exists and check size
            try:
                head = s3_internal.head_object(Bucket=bucket, Key=blob.key)
            except botocore.exceptions.ClientError:
                results.append(
                    {
                        "blob_id": blob_id,
                        "success": False,
                        "error": "object_not_found_on_s3",
                    }
                )
                continue

            s3_size = head.get("ContentLength")

            # Verify size matches
            if int(claimed_size) != int(s3_size):
                try:
                    s3_internal.delete_object(Bucket=bucket, Key=blob.key)
                except Exception:
                    pass

                results.append(
                    {
                        "blob_id": blob_id,
                        "success": False,
                        "error": "size_mismatch",
                        "expected": claimed_size,
                        "actual": s3_size,
                    }
                )
                continue

            # Update blob metadata and mark uploaded
            blob.size = s3_size
            blob.content_type = head.get("ContentType", content_type)
            blob.uploaded = True
            blob.save(update_fields=["size", "content_type", "uploaded"])

            # Create ownership link
            BlobOwner.objects.get_or_create(
                blob=blob, owner_id=owner_id, defaults={"filename": filename}
            )

            results.append(
                {
                    "blob_id": blob_id,
                    "success": True,
                    "key": blob.key,
                }
            )

        all_success = all(r["success"] for r in results)
        status_code = 200 if all_success else 207

        return Response({"results": results}, status=status_code)


class BlobDownloadUrlView(APIView):
    """Generate presigned GET URL for downloading a blob."""

    permission_classes = [IsAuthenticated]

    def get(self, request, blob_id):
        try:
            blob = Blob.objects.get(id=blob_id, uploaded=True)
        except Blob.DoesNotExist:
            return Response({"detail": "blob_not_found"}, status=404)

        claims = getattr(request, "auth_claims", {}) or {}
        owner_id = claims.get("sub") or claims.get("user_id") or "anonymous"

        # Check ownership
        if not BlobOwner.objects.filter(blob=blob, owner_id=owner_id).exists():
            return Response({"detail": "not_authorized"}, status=403)

        external_endpoint = getattr(settings, "AWS_S3_EXTERNAL_ENDPOINT_URL")
        s3_client = boto3.client(
            "s3",
            endpoint_url=external_endpoint,
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            region_name=getattr(settings, "AWS_S3_REGION_NAME", None),
            config=Config(signature_version="s3v4"),
        )

        bucket = settings.AWS_STORAGE_BUCKET_NAME

        try:
            presigned_url = s3_client.generate_presigned_url(
                "get_object",
                Params={"Bucket": bucket, "Key": blob.key},
                ExpiresIn=3600,
                HttpMethod="GET",
            )
        except Exception as e:
            return Response(
                {"detail": "download_url_generation_failed", "error": str(e)},
                status=500,
            )

        return Response({"download_url": presigned_url}, status=200)

class BlobListView(APIView):
    """List blobs owned by the current user, newest first."""

    permission_classes = [IsAuthenticated]

    MAX_LIMIT = 100

    def get(self, request):
        claims = getattr(request, "auth_claims", {}) or {}
        owner_id = claims.get("sub") or claims.get("user_id") or "anonymous"

        try:
            limit = min(
                max(int(request.query_params.get("limit", 20)), 1), self.MAX_LIMIT
            )
            offset = max(int(request.query_params.get("offset", 0)), 0)
        except ValueError:
            return Response({"detail": "invalid_pagination"}, status=400)

        owned = BlobOwner.objects.filter(
            owner_id=owner_id, blob__uploaded=True
        ).select_related("blob")

        content_types = request.query_params.getlist("content_type")
        if content_types:
            owned = owned.filter(blob__content_type__in=content_types)

        # Fetch one extra row to know whether another page exists.
        page = list(owned.order_by("-created_at", "-id")[offset : offset + limit + 1])

        results = [
            {
                "blob_id": link.blob.id,
                "filename": link.filename,
                "size": link.blob.size,
                "content_type": link.blob.content_type,
                "created_at": link.created_at.isoformat(),
            }
            for link in page[:limit]
        ]

        return Response({"results": results, "has_more": len(page) > limit}, status=200)

class CreateSceneView(APIView):
    """Create a new scene."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = CreateSceneSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        name = serializer.validated_data.get("name", "Untitled")

        claims = getattr(request, "auth_claims", {}) or {}
        owner_id = claims.get("sub") or claims.get("user_id") or "anonymous"

        scene = SceneHead.objects.create(owner_id=owner_id, name=name)
        return Response(
            {"scene_id": str(scene.scene_id), "head_commit": scene.head_commit},
            status=201,
        )


class WorkingSnapshotView(APIView):
    """Get or save working snapshot (draft) for a scene."""

    permission_classes = [IsAuthenticated]

    def get(self, request, scene_id):
        claims = getattr(request, "auth_claims", {}) or {}
        owner_id = claims.get("sub") or claims.get("user_id") or "anonymous"

        try:
            scene = SceneHead.objects.get(scene_id=scene_id, owner_id=owner_id)
        except SceneHead.DoesNotExist:
            return Response({"detail": "scene_not_found"}, status=404)

        drafts = WorkingSnapshot.objects.filter(scene=scene).order_by("-created_at")

        if not drafts.exists():
            return Response([])

        result = [
            {
                "id": str(d.id),
                "content_id": d.content_id,
                "size_bytes": d.size_bytes,
                "stored_as": "blob" if d.data_blob else "json",
                "created_at": d.created_at.isoformat(),
            }
            for d in drafts
        ]

        return Response(result)

    @transaction.atomic
    def post(self, request, scene_id):
        """Save changes to working snapshot."""
        serializer = WorkingSnapshotSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        snapshot_json = serializer.validated_data["snapshot"]

        claims = getattr(request, "auth_claims", {}) or {}
        owner_id = claims.get("sub") or claims.get("user_id") or "anonymous"

        try:
            scene = SceneHead.objects.select_for_update().get(
                scene_id=scene_id, owner_id=owner_id
            )
        except SceneHead.DoesNotExist:
            return Response({"detail": "scene_not_found"}, status=404)

        # Validate structure
        is_valid, error_msg = validate_snapshot_structure(snapshot_json)
        if not is_valid:
            return Response(
                {"detail": "invalid_snapshot", "error": error_msg}, status=400
            )

        # Extract and resolve blob placeholders
        placeholder_shas = extract_blob_placeholders(snapshot_json)

        if placeholder_shas:
            blobs = Blob.objects.filter(id__in=placeholder_shas, uploaded=True)
            existing_shas = {blob.id for blob in blobs}
            missing_shas = set(placeholder_shas) - existing_shas

            if missing_shas:
                return Response(
                    {"detail": "missing_blobs", "missing_shas": list(missing_shas)},
                    status=400,
                )

            sha_to_blob_id = {blob.id: blob.id for blob in blobs}
            resolve_blob_placeholders(snapshot_json, sha_to_blob_id)

        # Canonicalize and compute content ID
        canon = canonicalize_json(snapshot_json)
        content_id = compute_sha256_bytes(canon)
        size_bytes = len(canon)

        MAX_JSON_SIZE = 1024 * 1024  # 1MB

        blob_obj = None
        json_data = None

        if size_bytes > MAX_JSON_SIZE:
            # Store in S3
            blob_id = content_id
            blob_key = snapshot_blob_key(blob_id)

            blob_obj, created = Blob.objects.get_or_create(
                id=blob_id,
                defaults={
                    "key": blob_key,
                    "size": size_bytes,
                    "content_type": "application/json",
                    "uploaded": False,
                },
            )

            # Upload to S3
            s3_client = boto3.client(
                "s3",
                endpoint_url=getattr(settings, "AWS_S3_ENDPOINT_URL", None),
                aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
                aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
                region_name=getattr(settings, "AWS_S3_REGION_NAME", None),
            )

            try:
                s3_client.put_object(
                    Bucket=settings.AWS_STORAGE_BUCKET_NAME,
                    Key=blob_key,
                    Body=canon,
                    ContentType="application/json",
                )

                # Mark uploaded only after successful S3 write
                blob_obj.uploaded = True
                blob_obj.size = size_bytes
                blob_obj.save(update_fields=["uploaded", "size"])

                # Create ownership link for snapshot blob
                BlobOwner.objects.get_or_create(blob=blob_obj, owner_id=owner_id)

            except Exception as e:
                return Response(
                    {"detail": "snapshot_upload_failed", "error": str(e)},
                    status=500,
                )
        else:
            json_data = snapshot_json

        # Check if draft with same content exists
        existing_draft = WorkingSnapshot.objects.filter(
            scene=scene, content_id=content_id
        ).first()

        if existing_draft:
            # Content unchanged, return existing
            return Response(
                {
                    "working_snapshot_id": str(existing_draft.id),
                    "content_id": content_id,
                    "size_bytes": existing_draft.size_bytes,
                    "stored_as": "blob" if existing_draft.data_blob else "json",
                    "already_exists": True,
                },
                status=200,
            )

        # Create new draft (keep PK immutable)
        working_snapshot = WorkingSnapshot.objects.create(
            scene=scene,
            content_id=content_id,
            data_blob=blob_obj,
            data_json=json_data,
            size_bytes=size_bytes,
        )

        return Response(
            {
                "working_snapshot_id": str(working_snapshot.id),
                "content_id": content_id,
                "size_bytes": size_bytes,
                "stored_as": "blob" if blob_obj else "json",
                "created": True,
            },
            status=201,
        )


class WorkingSnapshotDetailView(APIView):
    """Retrieve full working snapshot data."""

    permission_classes = [IsAuthenticated]

    def get(self, request, scene_id, working_snapshot_id):
        claims = getattr(request, "auth_claims", {}) or {}
        owner_id = claims.get("sub") or claims.get("user_id") or "anonymous"

        try:
            scene = SceneHead.objects.get(scene_id=scene_id, owner_id=owner_id)
            working_snapshot = WorkingSnapshot.objects.get(
                id=working_snapshot_id, scene=scene
            )
        except (SceneHead.DoesNotExist, WorkingSnapshot.DoesNotExist):
            return Response({"detail": "not_found"}, status=404)

        if working_snapshot.data_blob:
            s3_client = boto3.client(
                "s3",
                endpoint_url=getattr(settings, "AWS_S3_ENDPOINT_URL", None),
                aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
                aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
                region_name=getattr(settings, "AWS_S3_REGION_NAME", None),
            )

            try:
                response = s3_client.get_object(
                    Bucket=settings.AWS_STORAGE_BUCKET_NAME,
                    Key=working_snapshot.data_blob.key,
                )

                data = json.loads(response["Body"].read().decode("utf-8"))
            except Exception:
                return Response({"detail": "snapshot_retrieval_failed"}, status=500)
        else:
            data = working_snapshot.data_json

        return Response(
            {
                "id": str(working_snapshot.id),
                "content_id": working_snapshot.content_id,
                "data": data,
                "size_bytes": working_snapshot.size_bytes,
                "created_at": working_snapshot.created_at.isoformat(),
            }
        )


class CommitWorkingSnapshotView(APIView):
    """Commit the current draft working snapshot to become immutable."""

    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request, scene_id):
        serializer = CommitWorkingSnapshotSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        working_snapshot_id = serializer.validated_data["working_snapshot_id"]
        message = serializer.validated_data.get("message", "")

        try:
            scene = SceneHead.objects.select_for_update().get(scene_id=scene_id)
        except SceneHead.DoesNotExist:
            return Response({"detail": "scene_not_found"}, status=404)

        claims = getattr(request, "auth_claims", {}) or {}
        author_id = claims.get("sub") or claims.get("user_id") or "anonymous"

        # Ownership check
        if scene.owner_id != author_id:
            return Response({"detail": "not_authorized"}, status=403)

        try:
            working_snapshot = WorkingSnapshot.objects.get(
                id=working_snapshot_id, scene=scene
            )
        except WorkingSnapshot.DoesNotExist:
            return Response({"detail": "working_snapshot_not_found"}, status=404)

        # Create immutable snapshot from the draft using content_id as snapshot ID
        snapshot_id = working_snapshot.content_id

        if working_snapshot.data_blob:
            snapshot_obj, _ = Snapshot.objects.get_or_create(
                id=snapshot_id,
                defaults={"data": {"blob_ref": working_snapshot.data_blob.id}},
            )
        else:
            snapshot_obj, _ = Snapshot.objects.get_or_create(
                id=snapshot_id, defaults={"data": working_snapshot.data_json}
            )

        # Build deterministic commit ID
        commit_payload = f"{scene.head_commit or ''}|{snapshot_id}|{author_id}|{json.dumps({'msg': message})}"
        commit_id = compute_sha256_bytes(commit_payload.encode("utf-8"))

        commit_obj, created = Commit.objects.get_or_create(
            id=commit_id,
            defaults={
                "snapshot": snapshot_obj,
                "parent": scene.head_commit,
                "author_id": author_id,
                "message": message,
                "scene": scene,
            },
        )

        # Update scene head
        scene.head_commit = commit_id
        scene.save(update_fields=["head_commit", "updated_at"])

        return Response(
            {
                "commit_id": commit_id,
                "snapshot_id": snapshot_id,
                "created": created,
            },
            status=201 if created else 200,
        )


class CreateCommitView(APIView):
    """List commits or create a commit from an existing snapshot."""

    permission_classes = [IsAuthenticated]

    def get(self, request, scene_id):
        """List commits for a scene."""
        claims = getattr(request, "auth_claims", {}) or {}
        owner_id = claims.get("sub") or claims.get("user_id") or "anonymous"

        try:
            scene = SceneHead.objects.get(scene_id=scene_id, owner_id=owner_id)
        except SceneHead.DoesNotExist:
            return Response({"detail": "scene_not_found"}, status=404)

        commits = (
            Commit.objects.filter(scene=scene)
            .order_by("-created_at")
            .values("id", "snapshot_id", "parent", "author_id", "message", "created_at")
        )
        return Response(list(commits))

    @transaction.atomic
    def post(self, request, scene_id):
        """Create a commit referencing an existing snapshot."""
        serializer = CreateCommitSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        snapshot_id = serializer.validated_data["snapshot_id"]
        message = serializer.validated_data.get("message", "")

        claims = getattr(request, "auth_claims", {}) or {}
        author_id = claims.get("sub") or claims.get("user_id") or "anonymous"

        try:
            scene = SceneHead.objects.select_for_update().get(
                scene_id=scene_id, owner_id=author_id
            )
        except SceneHead.DoesNotExist:
            return Response({"detail": "scene_not_found"}, status=404)

        try:
            snapshot_obj = Snapshot.objects.get(id=snapshot_id)
        except Snapshot.DoesNotExist:
            return Response({"detail": "snapshot_not_found"}, status=404)

        commit_payload = f"{scene.head_commit or ''}|{snapshot_id}|{author_id}|{json.dumps({'msg': message})}"
        commit_id = compute_sha256_bytes(commit_payload.encode("utf-8"))

        commit_obj, created = Commit.objects.get_or_create(
            id=commit_id,
            defaults={
                "snapshot": snapshot_obj,
                "parent": scene.head_commit,
                "author_id": author_id,
                "message": message,
                "scene": scene,
            },
        )

        if created or scene.head_commit != commit_id:
            scene.head_commit = commit_id
            scene.save(update_fields=["head_commit", "updated_at"])

        return Response(
            {"commit_id": commit_id, "snapshot_id": snapshot_id},
            status=201 if created else 200,
        )


class CommitDetailView(generics.RetrieveAPIView):
    """Retrieve a single commit by ID."""

    serializer_class = CommitSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "id"
    lookup_url_kwarg = "commit_id"

    def get_queryset(self):
        claims = getattr(self.request, "auth_claims", {}) or {}
        owner_id = claims.get("sub") or claims.get("user_id") or "anonymous"
        return Commit.objects.filter(scene__owner_id=owner_id)


class SceneListView(generics.ListAPIView):
    """List all scenes owned by the current user."""

    serializer_class = SceneHeadSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        claims = getattr(self.request, "auth_claims", {}) or {}
        owner_id = claims.get("sub") or claims.get("user_id") or "anonymous"
        return SceneHead.objects.filter(
            owner_id=owner_id, deleted_at__isnull=True
        ).order_by("-updated_at")


class SceneDetailView(generics.RetrieveAPIView):
    """Get, rename, or soft-delete a single scene."""

    serializer_class = SceneHeadSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "scene_id"
    lookup_url_kwarg = "scene_id"

    def get_queryset(self):
        claims = getattr(self.request, "auth_claims", {}) or {}
        owner_id = claims.get("sub") or claims.get("user_id") or "anonymous"
        return SceneHead.objects.filter(owner_id=owner_id, deleted_at__isnull=True)

    def patch(self, request, scene_id):
        serializer = RenameSceneSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        scene = self.get_object()
        scene.name = serializer.validated_data["name"]
        scene.save(update_fields=["name", "updated_at"])
        return Response(SceneHeadSerializer(scene).data, status=200)

    def delete(self, request, scene_id):
        scene = self.get_object()
        scene.deleted_at = timezone.now()
        scene.save(update_fields=["deleted_at", "updated_at"])
        return Response(status=204)


class SceneBulkDeleteView(APIView):
    """Soft-delete multiple scenes owned by the current user."""

    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        serializer = BulkSceneIdsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        scene_ids = serializer.validated_data["scene_ids"]

        claims = getattr(request, "auth_claims", {}) or {}
        owner_id = claims.get("sub") or claims.get("user_id") or "anonymous"

        updated = SceneHead.objects.filter(
            scene_id__in=scene_ids, owner_id=owner_id, deleted_at__isnull=True
        ).update(deleted_at=timezone.now(), updated_at=timezone.now())

        return Response({"deleted_count": updated}, status=200)


class SnapshotDetailView(generics.RetrieveAPIView):
    """Retrieve a snapshot only if authorized."""

    serializer_class = SnapshotModelSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "id"
    lookup_url_kwarg = "snapshot_id"

    def get_object(self):
        snapshot_id = self.kwargs.get(self.lookup_url_kwarg)
        try:
            snapshot = Snapshot.objects.get(id=snapshot_id)
        except Snapshot.DoesNotExist:
            raise Http404("snapshot_not_found")

        commit_ids = list(
            Commit.objects.filter(snapshot=snapshot).values_list("id", flat=True)
        )
        if not commit_ids:
            raise Http404("snapshot_unreferenced")

        claims = getattr(self.request, "auth_claims", {}) or {}
        owner_id = claims.get("sub") or claims.get("user_id") or "anonymous"

        owns = SceneHead.objects.filter(
            owner_id=owner_id, head_commit__in=commit_ids
        ).exists()
        if not owns:
            raise PermissionDenied("not_authorized")

        return snapshot
