from http.cookies import SimpleCookie

from asgiref.sync import sync_to_async
from django.conf import settings
from django.contrib.auth.models import AnonymousUser

from .authn import AuthError, user_for_credential


def _credential(scope):
    headers = {k.decode().lower(): v.decode() for k, v in scope.get("headers", [])}
    auth = headers.get("authorization", "")
    if auth.lower().startswith("bearer "):
        return "access_token", auth.split(" ", 1)[1].strip()
    jar = SimpleCookie()
    jar.load(headers.get("cookie", ""))
    name = getattr(settings, "AUTH_SESSION_COOKIE_NAME", "spixord_sid")
    if name in jar:
        return "session_key", jar[name].value
    return None


def _resolve(scope):
    cred = _credential(scope)
    if not cred:
        return AnonymousUser()
    try:
        return user_for_credential(*cred) or AnonymousUser()
    except AuthError:
        return AnonymousUser()  # fail closed


class AuthMiddleware:
    """Populates scope['user'] from the session cookie / bearer token."""

    def __init__(self, inner):
        self.inner = inner

    async def __call__(self, scope, receive, send):
        scope = dict(scope)
        scope["user"] = await sync_to_async(_resolve)(scope)
        return await self.inner(scope, receive, send)
