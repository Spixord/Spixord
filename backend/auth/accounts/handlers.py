from backend_shared.events.consumer import UnrecoverableEvent

from .models import Role, User

GRANTABLE_BY_EVENT = {"ARTIST"}  # a forged event must never be able to grant ADMIN


def application_processed(data, occurred_at):
    if data.get("status") != "approved":
        return
    role = data.get("role_type")
    if role not in GRANTABLE_BY_EVENT:
        raise UnrecoverableEvent(f"role {role!r} not grantable via event")
    user = User.objects.filter(pk=data.get("user_id")).first()
    if user is None:
        raise UnrecoverableEvent("unknown user")
    role_obj, _ = Role.objects.get_or_create(name=role, defaults={"permissions": []})
    user.roles.add(role_obj)  # idempotent; triggers user.upserted
