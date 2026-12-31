from artist_applications.models import ArtistRoleApplication, OutboxEvent
from backend_shared.events.publisher import enqueue_event
from django.db import transaction
from django.utils import timezone

from .tasks import purge_government_id

ROLE_TYPE = "ARTIST"


class InvalidTransition(Exception):
    pass


def application_snapshot(app):
    return {
        "application_id": str(app.id),
        "user_id": str(app.user_id),
        "legal_name": app.legal_name,
        "email": app.email,
        "specialization": app.specialization,
        "experience_years": app.experience_years,
        "status": app.status,
        "applied_at": app.applied_at.isoformat(),
        "reviewed_at": app.reviewed_at.isoformat() if app.reviewed_at else None,
        "reviewed_by": str(app.reviewed_by) if app.reviewed_by else None,
        "role_type": ROLE_TYPE,
    }


def emit_submitted(app):
    enqueue_event(OutboxEvent, "application.submitted", application_snapshot(app), "applications")


@transaction.atomic
def decide_application(application_id, decision, admin_id, note=""):
    if decision not in ("approved", "rejected"):
        raise ValueError("bad decision")
    app = ArtistRoleApplication.objects.select_for_update().get(pk=application_id)
    if app.status != "pending":
        raise InvalidTransition(app.status)
    purge_key = app.government_id if decision == "rejected" else ""
    app.status = decision
    app.reviewed_at = timezone.now()
    app.reviewed_by = admin_id
    app.review_note = (note or "")[:1000]
    if purge_key:
        app.government_id = ""
    app.save()
    enqueue_event(OutboxEvent, "application.processed", application_snapshot(app), "applications")
    if purge_key:
        transaction.on_commit(lambda: purge_government_id.delay(purge_key))
    return app
