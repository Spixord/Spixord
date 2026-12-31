from backend_shared.events.publisher import enqueue_event
from django.db.models.signals import m2m_changed, post_save
from django.dispatch import receiver

from .models import OutboxEvent, User


def user_snapshot(u):
    return {
        "user_id": str(u.id),
        "email": u.email,
        "first_name": u.first_name,
        "last_name": u.last_name,
        "is_active": u.is_active,
        "is_verified": u.is_verified,
        "is_admin": u.is_admin,
        "roles": sorted(r.name for r in u.roles.all()),
        "created_at": u.created_at.isoformat(),
    }  # deliberately no DOB/address/etc.


def emit_user(u):
    enqueue_event(OutboxEvent, "user.upserted", user_snapshot(u), "auth")


@receiver(post_save, sender=User)
def on_user_saved(sender, instance, update_fields=None, **kw):
    if update_fields and set(update_fields) <= {"last_login"}:
        return
    emit_user(instance)


@receiver(m2m_changed, sender=User.roles.through)
def on_roles_changed(sender, instance, action, reverse, **kw):
    if action in ("post_add", "post_remove", "post_clear") and not reverse:
        emit_user(instance)
