import logging

import requests
from django.core.cache import cache
from django.utils import timezone

from . import clients
from .handlers import apply_application_snapshot
from .models import AuditLog


class AdminOperationError(Exception):
    pass


logger = logging.getLogger(__name__)


def decide_application(*, admin_id, application_id, decision, note, ip):
    audit = AuditLog.objects.create(
        actor_id=admin_id,
        action=f"application.{decision}",
        target_type="application",
        target_id=str(application_id),
        ip_address=ip,
        detail={"note": (note or "")[:1000]},
    )
    try:
        resp = clients.applications_decide(application_id, decision, note or "", admin_id)
    except requests.RequestException:
        audit.outcome = "error"
        audit.save(update_fields=["outcome"])
        raise AdminOperationError("Applications service unavailable, try again")
    if resp.status_code == 409:
        audit.outcome = "conflict"
        audit.save(update_fields=["outcome"])
        raise AdminOperationError("Application was already decided")
    if resp.status_code == 404:
        audit.outcome = "not_found"
        audit.save(update_fields=["outcome"])
        raise AdminOperationError("Application not found")
    if resp.status_code != 200:
        logger.error("decision failed: %s", resp.status_code)
        audit.outcome = "error"
        audit.save(update_fields=["outcome"])
        raise AdminOperationError("Could not process decision")
    snap = resp.json()
    # read-your-writes; the later event is a no-op thanks to last_event_at
    from django.db import transaction

    with transaction.atomic():
        apply_application_snapshot(snap, timezone.now())
    audit.outcome = "success"
    audit.save(update_fields=["outcome"])
    cache.delete("admin_dashboard_stats")
    return snap["application_id"]


def request_government_id_link(*, admin_id, application_id, ip):
    audit = AuditLog.objects.create(
        actor_id=admin_id,
        action="application.view_government_id",
        target_type="application",
        target_id=str(application_id),
        ip_address=ip,
    )
    try:
        resp = clients.applications_gov_id_link(application_id, admin_id)
    except requests.RequestException:
        audit.outcome = "error"
        audit.save(update_fields=["outcome"])
        raise AdminOperationError("Applications service unavailable")
    if resp.status_code != 200:
        audit.outcome = "not_found"
        audit.save(update_fields=["outcome"])
        raise AdminOperationError("Document not available")
    audit.outcome = "success"
    audit.save(update_fields=["outcome"])
    return resp.json()
