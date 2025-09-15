import base64
import hashlib
import json

import boto3
import botocore
from botocore.config import Config
from django.conf import settings
from django.db import transaction
from django.http import Http404
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_exempt
from rest_framework import permissions, generics
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Blob, Snapshot, Commit, SceneHead, BlobOwner, WorkingSnapshot
from .serializers import (
    BlobPresignSerializer,
    CreateSceneSerializer,
    SceneHeadSerializer,
    SnapshotModelSerializer,
    CommitSerializer,
    WorkingSnapshotSerializer,
    CommitWorkingSnapshotSerializer,
    CreateCommitSerializer,
)
from .utils.storage import blob_key_for_id, compute_pseudo_id


def compute_sha256_bytes(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()


class BlobPresignView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        """
        Request body expected: filename, content_type, size, optional sha256
        Returns: upload_url (presigned PUT), blob_id, s3_key
        """
        serializer = BlobPresignSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        filename = serializer.validated_data["filename"]
        content_type = serializer.validated_data["content_type"]
        size = int(serializer.validated_data["size"])
        provided_sha = serializer.validated_data.get("sha256")  # optional

        claims = getattr(request, "auth_claims", {}) or {}
        owner = claims.get("sub") or claims.get("user_id") or "anonymous"

        # choose blob id: prefer client-provided sha256 (content-addressed).
        if provided_sha:
            blob_id = provided_sha.lower()
        else:
            blob_id = compute_pseudo_id(filename, size, owner)

        key = blob_key_for_id(blob_id, filename, content_type)

        # create DB record if missing
        Blob.objects.get_or_create(
            id=blob_id,
            defaults={
                "key": key,
                "size": size,
                "content_type": content_type,
                "uploaded": False,
            },
        )

        # generate presigned PUT URL that client can use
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

        params = {
            "Bucket": bucket,
            "Key": key,
            "ContentType": content_type,
        }

        try:
            presigned_url = s3_client.generate_presigned_url(
                "put_object",
                Params=params,
                ExpiresIn=3600,
                HttpMethod="PUT",
            )
        except Exception as e:
            return Response(
                {"detail": "failed_to_generate_presign", "error": str(e)}, status=500
            )

        return Response(
            {"upload_url": presigned_url, "blob_id": blob_id, "key": key}, status=200
        )


class BlobCompleteView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        """
        Client calls after upload. Body: blob_id, size, content_type (optional).
        Server verifies object exists on S3 and size matches. Marks uploaded and
        creates BlobOwner record linking owner to blob. Also enforces quota.
        """
        blob_id = request.data.get("blob_id")
        size = request.data.get("size")
        content_type = request.data.get("content_type")

        if not blob_id:
            return Response({"detail": "blob_id required"}, status=400)

        try:
            blob = Blob.objects.get(id=blob_id)
        except Blob.DoesNotExist:
            return Response({"detail": "blob_not_found"}, status=404)

        claims = getattr(request, "auth_claims", {}) or {}
        owner = claims.get("sub") or claims.get("user_id") or "anonymous"

        # Verify object exists and size/content-type match using internal endpoint.
        s3_internal = boto3.client(
            "s3",
            endpoint_url=getattr(settings, "AWS_S3_ENDPOINT_URL", None),
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            region_name=getattr(settings, "AWS_S3_REGION_NAME", None),
        )
        bucket = settings.AWS_STORAGE_BUCKET_NAME

        try:
            head = s3_internal.head_object(Bucket=bucket, Key=blob.key)
        except botocore.exceptions.ClientError as e:
            return Response(
                {"detail": "object_not_found_on_storage", "error": str(e)}, status=404
            )

        s3_size = head.get("ContentLength")
        s3_ct = head.get("ContentType")

        # enforce size sanity if provided
        if size is not None and int(size) != int(s3_size):
            # optional cleanup: delete mismatched object
            try:
                s3_internal.delete_object(Bucket=bucket, Key=blob.key)
            except Exception:
                pass
            return Response(
                {"detail": "size_mismatch", "expected": size, "actual": s3_size},
                status=400,
            )

        # optional: enforce content-type match
        if content_type and s3_ct != content_type:
            # not fatal; update DB with server-observed type
            content_type = s3_ct

        # quota check placeholder
        if not self._check_quota_allow(owner, int(s3_size)):
            return Response({"detail": "quota_exceeded"}, status=403)

        # mark uploaded and create owner link
        blob.size = s3_size
        blob.content_type = s3_ct
        blob.uploaded = True
        blob.save(update_fields=["size", "content_type", "uploaded"])

        BlobOwner.objects.get_or_create(blob=blob, owner_id=owner)

        return Response({"ok": True, "blob_id": blob.id, "key": blob.key}, status=200)

    def _check_quota_allow(self, owner_id: str, delta_bytes: int) -> bool:
        """
        Implement per-user quota lookup and enforcement here.
        Return True to allow the upload. False to reject.
        Example implementation should consult billing / tier tables.
        """
        # TODO: integrate with your tiering/usage model. Example stub:
        # current_usage = BlobOwner.objects.filter(owner_id=owner_id).aggregate(Sum("blob__size"))...
        # quota_bytes = get_quota_for_owner(owner_id)
        # return (current_usage + delta_bytes) <= quota_bytes
        return True


class BlobDownloadUrlView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, blob_id):
        """
        Generate presigned download URL for blob only if user owns it.
        Returns: download_url (presigned GET with 1-hour expiry)
        """
        try:
            blob = Blob.objects.get(id=blob_id, uploaded=True)
        except Blob.DoesNotExist:
            return Response({"detail": "blob_not_found"}, status=404)

        claims = getattr(request, "auth_claims", {}) or {}
        owner = claims.get("sub") or claims.get("user_id") or "anonymous"

        # verify ownership
        if not BlobOwner.objects.filter(blob=blob, owner_id=owner).exists():
            return Response({"detail": "blob_not_owned"}, status=403)

        # generate presigned GET URL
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
                ExpiresIn=3600,  # 1 hour
                HttpMethod="GET",
            )
        except Exception as e:
            return Response(
                {"detail": "failed_to_generate_download_url", "error": str(e)},
                status=500,
            )

        return Response({"download_url": presigned_url}, status=200)


@method_decorator(csrf_exempt, name="dispatch")
class CreateSceneView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = CreateSceneSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        name = serializer.validated_data.get("name", "Untitled")
        claims = getattr(request, "auth_claims", {}) or {}
        owner = claims.get("sub") or claims.get("user_id") or "anonymous"
        head = SceneHead.objects.create(owner_id=owner, name=name)
        return Response(
            {"scene_id": str(head.scene_id), "head_commit": head.head_commit}
        )


class CreateCommitView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, scene_id):
        """
        List commits for a scene (only if requester owns the scene).
        """
        claims = getattr(request, "auth_claims", {}) or {}
        owner = claims.get("sub") or claims.get("user_id") or "anonymous"

        try:
            scene = SceneHead.objects.get(scene_id=scene_id, owner_id=owner)
        except SceneHead.DoesNotExist:
            return Response({"detail": "scene_not_found_or_forbidden"}, status=404)

        commits = (
            Commit.objects.filter(scene=scene)
            .order_by("-created_at")
            .values("id", "snapshot_id", "parent", "author_id", "message", "created_at")
        )
        return Response(list(commits))

    @transaction.atomic
    def post(self, request, scene_id):
        """
        Create a commit that references an existing Snapshot.
        """
        serializer = CreateCommitSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        snapshot_id = serializer.validated_data["snapshot_id"]
        message = serializer.validated_data.get("message", "")

        claims = getattr(request, "auth_claims", {}) or {}
        author = claims.get("sub") or claims.get("user_id") or "anonymous"

        # lock scene row and ensure ownership
        try:
            scene = SceneHead.objects.select_for_update().get(
                scene_id=scene_id, owner_id=author
            )
        except SceneHead.DoesNotExist:
            return Response({"detail": "scene_not_found_or_forbidden"}, status=404)

        # ensure snapshot exists
        try:
            snapshot_obj = Snapshot.objects.get(id=snapshot_id)
        except Snapshot.DoesNotExist:
            return Response({"detail": "snapshot_not_found"}, status=404)

        # build deterministic commit id
        commit_payload = f"{scene.head_commit or ''}|{snapshot_id}|{author}|{json.dumps({'msg': message})}"
        commit_id = compute_sha256_bytes(commit_payload.encode("utf-8"))

        commit_obj, created = Commit.objects.get_or_create(
            id=commit_id,
            defaults={
                "snapshot": snapshot_obj,
                "parent": scene.head_commit,
                "author_id": author,
                "message": message,
                "scene": scene,
            },
        )

        # update scene head if this is a new commit
        if created or scene.head_commit != commit_id:
            scene.head_commit = commit_id
            scene.save(update_fields=["head_commit", "updated_at"])

        return Response(
            {"commit_id": commit_id, "snapshot_id": snapshot_id},
            status=201 if created else 200,
        )


class CommitWorkingSnapshotView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request, scene_id):
        """Commit a working snapshot to become the new head"""
        serializer = CommitWorkingSnapshotSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        working_snapshot_id = serializer.validated_data["working_snapshot_id"]
        message = serializer.validated_data.get("message", "")

        try:
            scene = SceneHead.objects.select_for_update().get(scene_id=scene_id)
        except SceneHead.DoesNotExist:
            return Response({"detail": "scene_not_found"}, status=404)

        try:
            working_snapshot = WorkingSnapshot.objects.get(
                id=working_snapshot_id, scene=scene
            )
        except WorkingSnapshot.DoesNotExist:
            return Response({"detail": "working_snapshot_not_found"}, status=404)

        # Create or get canonical snapshot
        if working_snapshot.data_blob:
            # Large snapshot stored as blob
            snapshot_obj, _ = Snapshot.objects.get_or_create(
                id=working_snapshot_id,
                defaults={"data": {"blob_ref": working_snapshot.data_blob.id}},
            )
        else:
            # Small snapshot stored as JSON
            snapshot_obj, _ = Snapshot.objects.get_or_create(
                id=working_snapshot_id, defaults={"data": working_snapshot.data_json}
            )

        author = (
            getattr(request, "auth_claims", {}).get("sub")
            or getattr(request, "auth_claims", {}).get("user_id")
            or "anonymous"
        )

        commit_payload = f"{scene.head_commit or ''}|{working_snapshot_id}|{author}|{json.dumps({'msg': message})}"
        commit_id = compute_sha256_bytes(commit_payload.encode("utf-8"))

        commit_obj, _ = Commit.objects.get_or_create(
            id=commit_id,
            defaults={
                "snapshot": snapshot_obj,
                "parent": scene.head_commit,
                "author_id": author,
                "message": message,
                "scene": scene,
            },
        )

        # Update head commit
        scene.head_commit = commit_id
        scene.save(update_fields=["head_commit", "updated_at"])

        return Response(
            {"commit_id": commit_id, "snapshot_id": working_snapshot_id}, status=201
        )


class WorkingSnapshotView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, scene_id):
        claims = getattr(request, "auth_claims", {}) or {}
        owner = claims.get("sub") or claims.get("user_id") or "anonymous"

        try:
            scene = SceneHead.objects.get(scene_id=scene_id, owner_id=owner)
        except SceneHead.DoesNotExist:
            return Response({"detail": "scene_not_found"}, status=404)

        working_snapshots = WorkingSnapshot.objects.filter(scene=scene).order_by(
            "-created_at"
        )

        data = []
        for ws in working_snapshots:
            data.append(
                {
                    "id": ws.id,
                    "size_bytes": ws.size_bytes,
                    "stored_as": "blob" if ws.data_blob else "json",
                    "created_at": ws.created_at.isoformat(),
                }
            )

        return Response(data)

    @transaction.atomic
    def post(self, request, scene_id):
        """
        Create or return existing working snapshot for the scene.
        Enforces ownership. Stores large JSON in S3 as a blob.
        """
        serializer = WorkingSnapshotSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        snapshot_json = serializer.validated_data["snapshot"]
        # message currently unused for working snapshots storage
        _message = serializer.validated_data.get("message", "")

        claims = getattr(request, "auth_claims", {}) or {}
        owner = claims.get("sub") or claims.get("user_id") or "anonymous"

        try:
            scene = SceneHead.objects.select_for_update().get(
                scene_id=scene_id, owner_id=owner
            )
        except SceneHead.DoesNotExist:
            return Response({"detail": "scene_not_found"}, status=404)

        # Canonicalize and hash
        canon = json.dumps(snapshot_json, sort_keys=True, separators=(",", ":")).encode(
            "utf-8"
        )
        snapshot_id = compute_sha256_bytes(canon)
        size_bytes = len(canon)

        # Threshold for storing in S3 vs DB
        MAX_JSON_SIZE = 1024 * 1024  # 1MB

        blob_obj = None
        json_data = None

        if size_bytes > MAX_JSON_SIZE:
            # Store large snapshots as blobs
            blob_id = snapshot_id
            blob_key = f"snapshots/{blob_id[:2]}/{blob_id}.json"

            blob_obj, _ = Blob.objects.get_or_create(
                id=blob_id,
                defaults={
                    "key": blob_key,
                    "size": size_bytes,
                    "content_type": "application/json",
                    "uploaded": True,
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
            except Exception as e:
                return Response(
                    {"detail": "snapshot_upload_failed", "error": str(e)}, status=500
                )
        else:
            json_data = snapshot_json

        working_snapshot, created = WorkingSnapshot.objects.get_or_create(
            id=snapshot_id,
            scene=scene,
            defaults={
                "data_blob": blob_obj,
                "data_json": json_data,
                "size_bytes": size_bytes,
            },
        )

        return Response(
            {
                "working_snapshot_id": snapshot_id,
                "size_bytes": size_bytes,
                "stored_as": "blob" if blob_obj else "json",
            },
            status=201 if created else 200,
        )


class WorkingSnapshotDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, scene_id, working_snapshot_id):
        claims = getattr(request, "auth_claims", {}) or {}
        owner = claims.get("sub") or claims.get("user_id") or "anonymous"

        try:
            scene = SceneHead.objects.get(scene_id=scene_id, owner_id=owner)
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

                # Check if it's a geometry blob (binary data) or regular JSON
                content_type = response.get("ContentType", "application/octet-stream")
                if content_type == "application/json":
                    data = json.loads(response["Body"].read().decode("utf-8"))
                else:
                    # Return binary data as base64 for geometry blobs
                    binary_data = response["Body"].read()
                    data = {
                        "binary_data": base64.b64encode(binary_data).decode("utf-8"),
                        "content_type": content_type,
                    }
            except Exception as e:
                return Response({"detail": "snapshot_retrieval_failed"}, status=500)
        else:
            data = working_snapshot.data_json

        return Response(
            {
                "id": working_snapshot.id,
                "data": data,
                "size_bytes": working_snapshot.size_bytes,
                "created_at": working_snapshot.created_at.isoformat(),
            }
        )


class CommitDetailView(generics.RetrieveAPIView):
    """
    Retrieve a single commit by id, only if commit.scene exists and scene is owned by the requester.
    """

    serializer_class = CommitSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "id"
    lookup_url_kwarg = "commit_id"

    def get_queryset(self):
        claims = getattr(self.request, "auth_claims", {}) or {}
        owner = claims.get("sub") or claims.get("user_id") or "anonymous"

        # only commits linked to a scene owned by this user
        return Commit.objects.filter(scene__owner_id=owner)


class SceneListView(generics.ListAPIView):
    """
    List all scenes owned by the current user.
    """

    serializer_class = SceneHeadSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        claims = getattr(self.request, "auth_claims", {}) or {}
        owner = claims.get("sub") or claims.get("user_id") or "anonymous"
        return SceneHead.objects.filter(owner_id=owner).order_by("-updated_at")


class SceneDetailView(generics.RetrieveAPIView):
    """
    Get details of a single scene, only if owned by the user.
    """

    serializer_class = SceneHeadSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "scene_id"
    lookup_url_kwarg = "scene_id"

    def get_queryset(self):
        claims = getattr(self.request, "auth_claims", {}) or {}
        owner = claims.get("sub") or claims.get("user_id") or "anonymous"
        return SceneHead.objects.filter(owner_id=owner)


class SnapshotDetailView(generics.RetrieveAPIView):
    """
    Return a Snapshot only if it is referenced by at least one Commit whose commit-id
    is currently the head_commit of a SceneHead owned by the requesting user.
    """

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

        # commits referencing this snapshot
        commit_ids = list(
            Commit.objects.filter(snapshot=snapshot).values_list("id", flat=True)
        )
        if not commit_ids:
            # snapshot exists but is not referenced by any commit
            raise Http404("snapshot_unreferenced")

        claims = getattr(self.request, "auth_claims", {}) or {}
        owner = claims.get("sub") or claims.get("user_id") or "anonymous"

        # check if any SceneHead owned by user has head_commit in these commits
        owns = SceneHead.objects.filter(
            owner_id=owner, head_commit__in=commit_ids
        ).exists()
        if not owns:
            raise PermissionDenied("not_authorized_for_snapshot")

        return snapshot
