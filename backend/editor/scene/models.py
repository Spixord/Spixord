# Create your models here.
import uuid

from django.db import models


class Scene(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner_id = models.CharField(max_length=128)  # from JWT sub/uid
    name = models.CharField(max_length=255)
    data = models.JSONField(default=dict)  # scene JSON
    is_locked = models.BooleanField(default=False)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "editor_scene"
