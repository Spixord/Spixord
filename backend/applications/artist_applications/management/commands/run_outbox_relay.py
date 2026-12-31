from backend_shared.events.publisher import run_relay_forever
from django.conf import settings
from django.core.management.base import BaseCommand

from artist_applications.models import OutboxEvent


class Command(BaseCommand):
    def handle(self, *args, **opts):
        run_relay_forever(OutboxEvent, settings.EVENT_BROKER_URL)
