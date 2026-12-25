import uuid
from datetime import datetime, timezone

EXCHANGE = "spixord.events"
DLX = "spixord.events.dlx"


def make_envelope(event_type, data, producer, event_id=None, version=1):
    return {
        "event_id": str(event_id or uuid.uuid4()),
        "event_type": event_type,
        "version": version,
        "producer": producer,
        "occurred_at": datetime.now(timezone.utc).isoformat(),
        "data": data,
    }
