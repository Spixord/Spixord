import uuid

from django.db import models

from backend_shared.events.models import ProcessedEventBase


class ProcessedEvent(ProcessedEventBase):
    pass


class UserProjection(models.Model):
    user_id = models.UUIDField(primary_key=True)
    email = models.EmailField()
    first_name = models.CharField(max_length=200, blank=True)
    last_name = models.CharField(max_length=200, blank=True)
    is_active = models.BooleanField(default=True)
    is_verified = models.BooleanField(default=False)
    is_admin = models.BooleanField(default=False)
    roles = models.JSONField(default=list)
    created_at = models.DateTimeField(db_index=True)
    last_event_at = models.DateTimeField()


class ApplicationProjection(models.Model):
    application_id = models.UUIDField(primary_key=True)
    user_id = models.UUIDField(db_index=True)
    legal_name = models.CharField(max_length=255)
    email = models.EmailField()
    specialization = models.CharField(max_length=255)
    experience_years = models.IntegerField(default=0)
    status = models.CharField(max_length=10, db_index=True)
    applied_at = models.DateTimeField(db_index=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    reviewed_by = models.UUIDField(null=True, blank=True)
    last_event_at = models.DateTimeField()


class AuditLog(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    actor_id = models.UUIDField(db_index=True)
    action = models.CharField(max_length=60)
    target_type = models.CharField(max_length=40)
    target_id = models.CharField(max_length=64)
    outcome = models.CharField(max_length=20, default="attempted")
    detail = models.JSONField(default=dict)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]