import uuid

from django.db import models


class Blob(models.Model):
    """Content-addressed blob metadata. id is SHA256 hex or uuid4 hex."""

    id = models.CharField(primary_key=True, max_length=128)
    key = models.CharField(max_length=512, unique=True, db_index=True)
    size = models.BigIntegerField(null=True)
    content_type = models.CharField(max_length=128, default="application/octet-stream")
    uploaded = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [models.Index(fields=["id", "uploaded"])]


class BlobOwner(models.Model):
    """Link blob to owner(s). Authoritative for quota and retention."""

    blob = models.ForeignKey(Blob, on_delete=models.CASCADE, related_name="owners")
    owner_id = models.CharField(max_length=256, db_index=True)
    filename = models.CharField(max_length=255, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("blob", "owner_id")
        indexes = [models.Index(fields=["owner_id", "blob"])]


class Snapshot(models.Model):
    """Immutable snapshot of scene state."""

    id = models.CharField(max_length=64, primary_key=True, db_index=True)
    data = models.JSONField()
    created_at = models.DateTimeField(auto_now_add=True)


class Commit(models.Model):
    """Point-in-time commit referencing a snapshot."""

    id = models.CharField(max_length=128, primary_key=True)
    snapshot = models.ForeignKey(
        "scene.Snapshot", on_delete=models.CASCADE, related_name="commits"
    )
    parent = models.CharField(max_length=128, null=True, blank=True)
    author_id = models.CharField(max_length=255, null=True, blank=True)
    message = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    scene = models.ForeignKey(
        "scene.SceneHead",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="commits",
    )

    class Meta:
        indexes = [models.Index(fields=["scene", "created_at"])]


class SceneHead(models.Model):
    """Scene metadata and current HEAD commit."""

    scene_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner_id = models.CharField(max_length=128, db_index=True)
    name = models.CharField(max_length=255, default="Untitled")
    head_commit = models.CharField(max_length=64, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    deleted_at = models.DateTimeField(null=True, blank=True, db_index=True)

    class Meta:
        indexes = [models.Index(fields=["owner_id", "updated_at"])]


class WorkingSnapshot(models.Model):
    """Mutable draft snapshot. PK is UUID (immutable); content_id is SHA."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    scene = models.ForeignKey(
        "scene.SceneHead", on_delete=models.CASCADE, related_name="working_snapshots"
    )
    content_id = models.CharField(
        max_length=64, db_index=True
    )  # SHA256 of canonical JSON
    data_blob = models.ForeignKey(
        "scene.Blob", on_delete=models.CASCADE, null=True, blank=True
    )
    data_json = models.JSONField(null=True, blank=True)
    size_bytes = models.BigIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("scene", "content_id")
        indexes = [
            models.Index(fields=["scene", "created_at"]),
            models.Index(fields=["scene", "content_id"]),
        ]
