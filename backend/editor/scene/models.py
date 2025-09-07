import uuid

from django.db import models


class Blob(models.Model):
    id = models.CharField(max_length=64, primary_key=True)  # sha256 hex
    content_type = models.CharField(max_length=128)
    size = models.BigIntegerField()
    s3_key = models.CharField(max_length=1024, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)


class Snapshot(models.Model):
    id = models.CharField(max_length=64, primary_key=True)  # sha256 of canonical JSON
    data = models.JSONField()
    created_at = models.DateTimeField(auto_now_add=True)


class Commit(models.Model):
    id = models.CharField(max_length=128, primary_key=True)  # your existing id field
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
