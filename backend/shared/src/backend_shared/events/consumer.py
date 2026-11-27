import json
import logging
import uuid

from django.db import close_old_connections, transaction
from django.utils.dateparse import parse_datetime
from kombu import Exchange, Queue, binding
from kombu.mixins import ConsumerMixin

from .envelope import DLX, EXCHANGE

logger = logging.getLogger(__name__)


class UnrecoverableEvent(Exception):
    """Malformed or forbidden event: send to the dead-letter queue, don't retry."""


class EventConsumer(ConsumerMixin):
    """handlers: {event_type: callable(data: dict, occurred_at: datetime)}"""

    def __init__(self, connection, queue_name, handlers, processed_model):
        self.connection = connection
        self.queue_name = queue_name
        self.handlers = handlers
        self.processed_model = processed_model

    def get_consumers(self, Consumer, channel):
        exchange = Exchange(EXCHANGE, type="topic", durable=True)
        dlx = Exchange(DLX, type="topic", durable=True)
        Queue(
            f"{self.queue_name}.dead", exchange=dlx, routing_key="#", durable=True
        )(channel).declare()
        queue = Queue(
            self.queue_name,
            bindings=[binding(exchange, routing_key=k) for k in self.handlers],
            durable=True,
            queue_arguments={
                "x-queue-type": "quorum",  # redelivery counting + poison-message limit
                "x-delivery-limit": 5,
                "x-dead-letter-exchange": DLX,
            },
        )
        consumer = Consumer(
            queues=[queue], callbacks=[self.on_message], accept=["json"]
        )
        consumer.qos(prefetch_count=10)
        return [consumer]

    def on_message(self, body, message):
        close_old_connections()
        try:
            self._process(body)
        except UnrecoverableEvent:
            logger.exception("unrecoverable event; dead-lettering")
            message.reject()  # requeue=False -> DLX
        except Exception:
            logger.exception("event handler failed; requeueing")
            message.requeue()  # quorum queue dead-letters after delivery limit
        else:
            message.ack()

    def _process(self, body):
        try:
            env = body if isinstance(body, dict) else json.loads(body)
            event_id = uuid.UUID(env["event_id"])
            event_type = env["event_type"]
            data = env["data"]
            occurred_at = parse_datetime(env["occurred_at"])
            if occurred_at is None or not isinstance(data, dict):
                raise ValueError("bad envelope")
        except (KeyError, ValueError, TypeError) as exc:
            raise UnrecoverableEvent(f"malformed envelope: {exc}")

        handler = self.handlers.get(event_type)
        if handler is None:
            return
        with transaction.atomic():
            _, created = self.processed_model.objects.get_or_create(
                event_id=event_id, defaults={"event_type": event_type}
            )
            if not created:
                return  # duplicate delivery
            handler(data, occurred_at)  # same txn as the dedupe record