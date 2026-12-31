import uuid

from backend_shared.events.consumer import UnrecoverableEvent
from django.utils.dateparse import parse_datetime

from .models import ApplicationProjection, UserProjection


def _upsert(model, pk_field, pk, defaults, occurred_at):
    obj, created = model.objects.select_for_update().get_or_create(
        **{pk_field: pk}, defaults={**defaults, "last_event_at": occurred_at}
    )
    if not created and occurred_at > obj.last_event_at:  # ignore stale/out-of-order
        for k, v in defaults.items():
            setattr(obj, k, v)
        obj.last_event_at = occurred_at
        obj.save()


def _req(data, *keys):
    try:
        return [data[k] for k in keys]
    except KeyError as e:
        raise UnrecoverableEvent(f"missing {e}")


def apply_user_upserted(data, occurred_at):
    uid, email, created = _req(data, "user_id", "email", "created_at")
    try:
        uid = uuid.UUID(uid)
    except ValueError:
        raise UnrecoverableEvent("bad user_id")
    created_dt = parse_datetime(created)
    if created_dt is None:
        raise UnrecoverableEvent("bad created_at")
    _upsert(
        UserProjection,
        "user_id",
        uid,
        {
            "email": email,
            "first_name": data.get("first_name", ""),
            "last_name": data.get("last_name", ""),
            "is_active": bool(data.get("is_active", True)),
            "is_verified": bool(data.get("is_verified", False)),
            "is_admin": bool(data.get("is_admin", False)),
            "roles": list(data.get("roles", [])),
            "created_at": created_dt,
        },
        occurred_at,
    )


def apply_application_snapshot(data, occurred_at):
    app_id, user_id, status, applied = _req(
        data, "application_id", "user_id", "status", "applied_at"
    )
    if status not in ("pending", "approved", "rejected"):
        raise UnrecoverableEvent("bad status")
    try:
        app_id, user_id = uuid.UUID(app_id), uuid.UUID(user_id)
    except ValueError:
        raise UnrecoverableEvent("bad ids")
    applied_dt = parse_datetime(applied)
    if applied_dt is None:
        raise UnrecoverableEvent("bad applied_at")
    reviewed = data.get("reviewed_at")
    reviewed_by = data.get("reviewed_by")
    _upsert(
        ApplicationProjection,
        "application_id",
        app_id,
        {
            "user_id": user_id,
            "legal_name": data.get("legal_name", ""),
            "email": data.get("email", ""),
            "specialization": data.get("specialization", ""),
            "experience_years": int(data.get("experience_years", 0)),
            "status": status,
            "applied_at": applied_dt,
            "reviewed_at": parse_datetime(reviewed) if reviewed else None,
            "reviewed_by": uuid.UUID(reviewed_by) if reviewed_by else None,
        },
        occurred_at,
    )


HANDLERS = {
    "user.upserted": apply_user_upserted,
    "application.submitted": apply_application_snapshot,
    "application.processed": apply_application_snapshot,
}
