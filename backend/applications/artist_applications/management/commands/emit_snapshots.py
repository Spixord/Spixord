from applications.services import application_snapshot
from backend_shared.events.publisher import enqueue_event
from django.core.management.base import BaseCommand
from django.db import transaction

from artist_applications.models import ArtistRoleApplication, OutboxEvent


class Command(BaseCommand):
    def handle(self, *args, **opts):
        n = 0
        for app in ArtistRoleApplication.objects.iterator():
            with transaction.atomic():
                enqueue_event(
                    OutboxEvent, "application.submitted", application_snapshot(app), "applications"
                )
            n += 1
        self.stdout.write(f"queued {n}")
