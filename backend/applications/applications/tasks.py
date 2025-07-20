import json

from celery import shared_task
from django.conf import settings
from kombu import Connection, Exchange

EXCHANGE_NAME = "application_events"

exchange = Exchange(EXCHANGE_NAME, type="direct")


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
            exchange=exchange,
            routing_key=f"applications.{event_type}",
            serializer="json",
            declare=[exchange],  # Ensure exchange exists
            delivery_mode=2,  # Make message persistent
        )
