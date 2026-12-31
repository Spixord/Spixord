from backend_shared.events.consumer import EventConsumer
from django.conf import settings
from django.core.management.base import BaseCommand
from kombu import Connection

from console.handlers import HANDLERS
from console.models import ProcessedEvent


class Command(BaseCommand):
    def handle(self, *args, **opts):
        with Connection(settings.EVENT_BROKER_URL) as conn:
            EventConsumer(conn, "admin.events", HANDLERS, ProcessedEvent).run()
