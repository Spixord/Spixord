import uuid

from django.db import models


class Blob(models.Model):
    """
    Content-addressed blob metadata. id is the content id if client supplies sha256,
    otherwise a server-generated id (uuid4 hex).
    """

    id = models.CharField(primary_key=True, max_length=128)  # hex sha256 or uuid hex
    key = models.CharField(max_length=512, unique=True)  # s3 object key
    size = models.BigIntegerField(null=True)
    content_type = models.CharField(max_length=128, default="application/octet-stream")
    uploaded = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)


class BlobOwner(models.Model):
    """
    Link a blob to an owner. Allows multi-ownership.
    """

    blob = models.ForeignKey(Blob, on_delete=models.CASCADE, related_name="owners")
    owner_id = models.CharField(max_length=256, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("blob", "owner_id")


class Snapshot(models.Model):
    id = models.CharField(max_length=64, primary_key=True)  # sha256 of canonical JSON
    data = models.JSONField()
    created_at = models.DateTimeField(auto_now_add=True)


class Commit(models.Model):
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


class SceneHead(models.Model):
    scene_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner_id = models.CharField(max_length=128)
    name = models.CharField(max_length=255, default="Untitled")
    head_commit = models.CharField(max_length=64, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)


class WorkingSnapshot(models.Model):
    id = models.CharField(max_length=64, primary_key=True)  # sha256 of canonical JSON
    scene = models.ForeignKey(
        "scene.SceneHead", on_delete=models.CASCADE, related_name="working_snapshots"
    )
    data_blob = models.ForeignKey(
        "scene.Blob", on_delete=models.CASCADE, null=True, blank=True
    )
    data_json = models.JSONField(
        null=True, blank=True
    )  # Small snapshots stored directly
    size_bytes = models.BigIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("id", "scene")
