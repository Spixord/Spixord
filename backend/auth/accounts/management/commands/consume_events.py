from accounts import handlers
from accounts.models import ProcessedEvent
from backend_shared.events.consumer import EventConsumer
from django.conf import settings
from django.core.management.base import BaseCommand
from kombu import Connection


class Command(BaseCommand):
    def handle(self, *args, **opts):
        table = {"application.processed": handlers.application_processed}
        with Connection(settings.EVENT_BROKER_URL) as conn:
            EventConsumer(conn, "auth.events", table, ProcessedEvent).run()
