import json

from celery import shared_task
from django.conf import settings
from kombu import Connection

EXCHANGE_NAME = "application_events"


@shared_task
def publish_application_event(event_type, data):
    """
    Publishes an application-related event to RabbitMQ using Celery's built-in Kombu.
    """
    message_body = json.dumps({"event_type": event_type, "data": data})

    with Connection(settings.CELERY_BROKER_URL) as conn:
        producer = conn.Producer()
        producer.publish(
            message_body,
            exchange=EXCHANGE_NAME,
            routing_key=f"applications.{event_type}",
            serializer="json",
            declare=[EXCHANGE_NAME],  # Ensure exchange exists
            delivery_mode=2,  # Make message persistent
        )
