import logging
from functools import wraps

import requests
from django.core.cache import cache
from graphql import GraphQLError

from backend_shared.jwt_auth import ApplicationUser, AuthError, extract_token_from_request_like, verify_token
from . import clients

logger = logging.getLogger(__name__)


def _live_admin(user_id) -> bool:
    key = f"admin_authz:{user_id}"
    cached = cache.get(key)
    if cached is not None:
        return cached
    try:
        resp = clients.auth_authz(user_id)
        if resp.status_code != 200:
            return False
        d = resp.json()
        ok = bool(d.get("is_active") and d.get("is_admin") and d.get("is_verified"))
    except (requests.RequestException, ValueError):
        logger.exception("authz check failed")
        return False  # fail closed
    cache.set(key, ok, timeout=30)
    return ok


def require_platform_admin(fn):
    @wraps(fn)
    def wrapper(root, info, *args, **kwargs):
        request = info.context
        token = extract_token_from_request_like(request)
        try:
            payload = verify_token(token)
        except AuthError:
            raise GraphQLError("authentication required")
        user = ApplicationUser(payload)
        # the JWT claim is only a hint; Auth is the source of truth
        if not user.id or not _live_admin(user.id):
            raise GraphQLError("forbidden")
        request.admin_user = user
        return fn(root, info, *args, **kwargs)

    return wrapper