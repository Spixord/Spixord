import uuid
from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.db import models

from backend_shared.events.models import OutboxEventBase

User = get_user_model()


def validate_social_media_links(value):
    if not isinstance(value, list):
        raise ValidationError("Social media links must be a list of URLs.")
    if len(value) < 1:
        raise ValidationError("At least one social media link is required.")
    if len(value) > 10:
        raise ValidationError("A maximum of 10 social media links is allowed.")
    for url in value:
        if not isinstance(url, str) or not url.startswith(("http://", "https://")):
            raise ValidationError(f"Invalid URL format: {url}")


class ArtistRoleApplication(models.Model):
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("approved", "Approved"),
        ("rejected", "Rejected"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user_id = models.UUIDField(db_index=True, help_text="User ID from the auth service")
    legal_name = models.CharField(max_length=255)
    email = models.EmailField()
    contact_number = models.CharField(max_length=15, blank=True, null=True)
    government_id = models.CharField(max_length=512, blank=True)
    portfolio_link = models.URLField(help_text="Link to portfolio or work samples")
    social_media_links = models.JSONField(
        default=list,
        validators=[validate_social_media_links],
        help_text="List of up to 10 social media URLs (e.g., Instagram, ArtStation, etc.)",
    )

    # Additional Information
    experience_years = models.IntegerField(
        default=0, help_text="Years of experience as an artist"
    )
    specialization = models.CharField(
        max_length=255, help_text="e.g., 3D Modeling, Sculpting, Concept Art"
    )
    description = models.TextField(help_text="Describe your experience and skills")

    # Status and Timestamps
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default="pending", db_index=True)
    applied_at = models.DateTimeField(auto_now_add=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    reviewed_by = models.UUIDField(null=True, blank=True)
    review_note = models.TextField(blank=True, default="")

    ACTIVE_STATUSES = ("pending", "approved")

    class Meta:
        ordering = ["-applied_at"]
        constraints = [
                        models.UniqueConstraint(
                                fields=["user_id"],
                        condition=models.Q(status__in=["pending", "approved"]),
                        name="one_active_artist_application_per_user",
                    ),
                ]

    def __str__(self):
        return f"{self.legal_name} - {self.status}"

    def clean(self):
        """Extra validation at the model level."""
        validate_social_media_links(self.social_media_links)

class OutboxEvent(OutboxEventBase):
    pass
