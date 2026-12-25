import logging
import time
import uuid
from datetime import timedelta

from django.db import transaction
from django.utils import timezone
from kombu import Connection, Exchange

from .envelope import EXCHANGE, make_envelope

logger = logging.getLogger(__name__)


def enqueue_event(outbox_model, event_type, data, producer):
    """Call inside the same transaction.atomic() as the state change."""
    row_id = uuid.uuid4()
    envelope = make_envelope(event_type, data, producer, event_id=row_id)
    return outbox_model.objects.create(
        id=row_id, event_type=event_type, payload=envelope
    )


def relay_batch(outbox_model, broker_url, batch=100):
    exchange = Exchange(EXCHANGE, type="topic", durable=True)
    with transaction.atomic():
        rows = list(
            outbox_model.objects.select_for_update(skip_locked=True)
            .filter(published_at__isnull=True)
            .order_by("created_at")[:batch]
        )
        if not rows:
            return 0
        with Connection(
            broker_url, transport_options={"confirm_publish": True}
        ) as conn:
            producer = conn.Producer(serializer="json")
            for row in rows:
                try:
                    producer.publish(
                        row.payload,
                        exchange=exchange,
                        routing_key=row.event_type,
                        declare=[exchange],
                        delivery_mode=2,
                        message_id=str(row.id),
                        retry=True,
                        retry_policy={"max_retries": 3},
                    )
                except Exception as exc:  # keep ordering: stop at first failure
                    row.attempts += 1
                    row.last_error = str(exc)[:500]
                    row.save(update_fields=["attempts", "last_error"])
                    raise
                row.published_at = timezone.now()
                row.save(update_fields=["published_at"])
        return len(rows)


def run_relay_forever(outbox_model, broker_url, interval=1.0):
    last_purge = 0.0
    while True:
        try:
            sent = relay_batch(outbox_model, broker_url)
        except Exception:
            logger.exception("outbox relay failed; backing off")
            time.sleep(5)
            continue
        if time.time() - last_purge > 3600:
            cutoff = timezone.now() - timedelta(days=7)
            outbox_model.objects.filter(published_at__lt=cutoff).delete()
            last_purge = time.time()
        if sent == 0:
            time.sleep(interval)