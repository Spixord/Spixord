from datetime import timedelta

from django.core.cache import cache
from django.db.models import Avg, Count, DurationField, ExpressionWrapper, F, Min
from django.db.models.functions import TruncDate
from django.utils import timezone

from .models import ApplicationProjection, UserProjection


def dashboard_stats():
    cached = cache.get("admin_dashboard_stats")
    if cached:
        return cached
    now = timezone.now()
    users = UserProjection.objects
    by_status = {
        r["status"]: r["n"]
        for r in ApplicationProjection.objects.values("status").annotate(n=Count("pk"))
    }
    pending = ApplicationProjection.objects.filter(status="pending")
    avg = ApplicationProjection.objects.filter(reviewed_at__isnull=False).aggregate(
        a=Avg(ExpressionWrapper(F("reviewed_at") - F("applied_at"), output_field=DurationField()))
    )["a"]
    signups = (
        users.filter(created_at__gte=now - timedelta(days=30))
        .annotate(d=TruncDate("created_at"))
        .values("d")
        .annotate(n=Count("pk"))
        .order_by("d")
    )
    data = {
        "total_users": users.count(),
        "verified_users": users.filter(is_verified=True).count(),
        "active_users": users.filter(is_active=True).count(),
        "new_users_7d": users.filter(created_at__gte=now - timedelta(days=7)).count(),
        "new_users_30d": users.filter(created_at__gte=now - timedelta(days=30)).count(),
        "applications_by_status": [
            {"status": s, "count": by_status.get(s, 0)} for s in ("pending", "approved", "rejected")
        ],
        "pending_applications": by_status.get("pending", 0),
        "oldest_pending_applied_at": pending.aggregate(m=Min("applied_at"))["m"],
        "avg_review_hours": round(avg.total_seconds() / 3600, 2) if avg else None,
        "signups_last_30_days": [{"date": r["d"], "count": r["n"]} for r in signups],
        "generated_at": now,
    }
    cache.set("admin_dashboard_stats", data, timeout=60)
    return data
