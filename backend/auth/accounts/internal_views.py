import hashlib
import json
import logging
from importlib import import_module

from backend_shared.internal_auth import internal_endpoint
from django.conf import settings
from django.contrib.auth import HASH_SESSION_KEY, SESSION_KEY
from django.db.models import Q
from django.http import JsonResponse
from django.utils import timezone
from django.utils.crypto import constant_time_compare
from django.views.decorators.http import require_http_methods
from oauth2_provider.models import get_access_token_model

from .models import Entitlement, Role, User

logger = logging.getLogger(__name__)
ASSIGNABLE_ROLES = {"ARTIST"}  # ADMIN is never assignable over the wire


def _user_from_session(session_key):
    store = import_module(settings.SESSION_ENGINE).SessionStore(session_key)
    uid = store.get(SESSION_KEY)  # empty if missing/expired
    if not uid:
        return None
    user = User.objects.filter(pk=uid).first()
    if user is None:
        return None
    # Password change/reset makes this hash differ, which kills the session everywhere.
    if not constant_time_compare(store.get(HASH_SESSION_KEY, ""), user.get_session_auth_hash()):
        return None
    return user


def _user_from_access_token(token):
    at = (
        get_access_token_model()
        .objects.select_related("user")
        .filter(token_checksum=hashlib.sha256(token.encode()).hexdigest())
        .first()
    )
    if at is None or at.is_expired() or at.user is None:
        return None, []
    return at.user, at.scope.split()


def _entitlements(user):
    active = Q(expires_at__isnull=True) | Q(expires_at__gt=timezone.now())
    products = Entitlement.objects.filter(active, organization__members=user)
    return sorted(set(products.values_list("product", flat=True)))


@require_http_methods(["POST"])
@internal_endpoint("admin", "applications", "store", "editor")
def introspect(request):
    try:
        body = json.loads(request.body or b"{}")
    except ValueError:
        return JsonResponse({"detail": "invalid json"}, status=400)
    user, scopes, method = None, [], None
    if body.get("session_key"):
        user, method = _user_from_session(body["session_key"]), "session"
    elif body.get("access_token"):
        (user, scopes), method = _user_from_access_token(body["access_token"]), "token"
    if user is None or not user.is_active:
        return JsonResponse({"active": False})
    return JsonResponse(
        {
            "active": True,
            "sub": str(user.pk),
            "email": user.email,
            "is_admin": user.is_admin,
            "is_verified": user.is_verified,
            "roles": sorted(r.name for r in user.roles.all()),
            "scopes": scopes,
            "entitlements": _entitlements(user),
            "method": method,
        }
    )


@require_http_methods(["POST"])
@internal_endpoint("admin")
def user_roles(request, user_id):
    try:
        body = json.loads(request.body or b"{}")
    except ValueError:
        return JsonResponse({"detail": "invalid json"}, status=400)
    action = body.get("action")
    role = str(body.get("role", "")).upper()
    if action not in ("add", "remove") or role not in ASSIGNABLE_ROLES:
        return JsonResponse({"detail": "invalid action or role"}, status=400)
    user = User.objects.filter(pk=user_id).first()
    if user is None:
        return JsonResponse({"detail": "unknown user"}, status=404)
    role_obj, _ = Role.objects.get_or_create(name=role, defaults={"permissions": []})
    getattr(user.roles, action)(role_obj)  # m2m signal emits user.upserted
    logger.info("role %s %s user=%s actor=%s", action, role, user.pk, request.internal_actor)
    return JsonResponse({"roles": sorted(r.name for r in user.roles.all())})
