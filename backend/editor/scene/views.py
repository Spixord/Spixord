import hashlib
import json
import os

from django.db import transaction
from django.http import Http404
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_exempt
from rest_framework import permissions, generics
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Blob, Snapshot, Commit, SceneHead
from .serializers import (
    BlobPresignSerializer,
    CreateSceneSerializer,
    SnapshotSerializer,
    SceneHeadSerializer,
    SnapshotModelSerializer,
    CommitSerializer,
)


def compute_sha256_bytes(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()


class BlobPresignView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = BlobPresignSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        filename = serializer.validated_data["filename"]
        content_type = serializer.validated_data["content_type"]
        size = serializer.validated_data["size"]

        pseudo = compute_sha256_bytes(
            f"{filename}:{size}:{os.urandom(8)}".encode("utf-8")
        )
        upload_url = f"/local-presign-upload/{pseudo}"
        return Response({"upload_url": upload_url, "blob_id": pseudo})


class BlobCompleteView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        blob_id = request.data.get("blob_id")
        size = request.data.get("size")
        content_type = request.data.get("content_type")
        if not blob_id:
            return Response({"detail": "blob_id required"}, status=400)
        Blob.objects.update_or_create(
            id=blob_id,
            defaults={
                "size": size or 0,
                "content_type": content_type or "application/octet-stream",
            },
        )
        return Response({"ok": True})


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

        # ensure scene owned by user
        try:
            scene = SceneHead.objects.get(scene_id=scene_id, owner_id=owner)
        except SceneHead.DoesNotExist:
            return Response({"detail": "scene_not_found_or_forbidden"}, status=404)

        qs = Commit.objects.filter(scene=scene).order_by("-created_at")
        serializer = CommitSerializer(qs, many=True)
        return Response(serializer.data, status=200)

    @transaction.atomic
    def post(self, request, scene_id):
        # existing POST logic (unchanged) but using select_for_update early to lock scene
        serializer = SnapshotSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        snapshot_json = serializer.validated_data["snapshot"]
        parent = serializer.validated_data.get("parent_commit")
        message = serializer.validated_data.get("message", "")

        # ensure scene exists and lock it
        try:
            head = SceneHead.objects.select_for_update().get(scene_id=scene_id)
        except SceneHead.DoesNotExist:
            return Response({"detail": "scene_not_found"}, status=404)

        # require parent == current head to fast-forward (if parent provided)
        if head.head_commit and parent and head.head_commit != parent:
            return Response(
                {"detail": "head_mismatch", "current_head": head.head_commit},
                status=409,
            )

        # canonicalize JSON bytes deterministically
        canon = json.dumps(snapshot_json, sort_keys=True, separators=(",", ":")).encode(
            "utf-8"
        )
        snapshot_id = compute_sha256_bytes(canon)

        snapshot_obj, created = Snapshot.objects.get_or_create(
            id=snapshot_id, defaults={"data": snapshot_json}
        )

        author = (
            getattr(request, "auth_claims", {}).get("sub")
            or getattr(request, "auth_claims", {}).get("user_id")
            or "anonymous"
        )
        commit_payload = (
            f"{parent or ''}|{snapshot_id}|{author}|{json.dumps({'msg':message})}"
        )
        commit_id = compute_sha256_bytes(commit_payload.encode("utf-8"))

        # create commit and associate with scene (head)
        commit_obj, created_commit = Commit.objects.get_or_create(
            id=commit_id,
            defaults={
                "snapshot": snapshot_obj,
                "parent": parent,
                "author_id": author,
                "message": message,
                "scene": head,
            },
        )

        # update scene head to point at the new commit id
        head.head_commit = commit_id
        head.save(update_fields=["head_commit", "updated_at"])

        return Response(
            {"commit_id": commit_id, "snapshot_id": snapshot_id}, status=201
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
            # snapshot exists but is not referenced by any commit -> hide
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
