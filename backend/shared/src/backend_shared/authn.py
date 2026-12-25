import hashlib
import logging
from django.conf import settings
from django.core.cache import cache
from django.http import JsonResponse
from functools import wraps

from .internal_auth import internal_request

try:
    from graphql import GraphQLError
except Exception:  # REST-only services
    GraphQLError = None

try:
    from rest_framework import authentication, exceptions as drf_exceptions
except Exception:
    authentication = drf_exceptions = None

logger = logging.getLogger(__name__)
POSITIVE_TTL = 30  # worst-case delay before a logout/deactivation reaches services
NEGATIVE_TTL = 5   # stops garbage cookies from hammering Auth


class AuthError(Exception):
    pass


class ApplicationUser:
    is_anonymous = False
    is_authenticated = True
    is_active = True  # inactive users never get here: Auth reports them inactive

    def __init__(self, claims: dict):
        self.claims = claims
        self.id = self.pk = claims["sub"]
        self.email = claims.get("email", "")
        self.roles = [str(r).upper() for r in claims.get("roles", [])]
        self.scopes = set(claims.get("scopes", []))
        self.entitlements = set(claims.get("entitlements", []))
        self.is_admin = bool(claims.get("is_admin"))
        self.is_verified = bool(claims.get("is_verified"))

    @property
    def is_staff(self) -> bool:
        return self.is_admin

    def has_role(self, role: str) -> bool:
        return role.upper() in self.roles

    def has_scope(self, scope: str) -> bool:
        return scope in self.scopes

    def __repr__(self):
        return f"<ApplicationUser id={self.id} email={self.email}>"


def extract_credential(request):
    """Bearer token (runtime) wins over session cookie (web)."""
    header = request.META.get("HTTP_AUTHORIZATION", "") or ""
    if header.lower().startswith("bearer "):
        return "access_token", header.split(" ", 1)[1].strip()
    sid = request.COOKIES.get(getattr(settings, "AUTH_SESSION_COOKIE_NAME", "spixord_sid"))
    if sid:
        return "session_key", sid
    return None


def _introspect(kind: str, value: str):
    key = f"authn:{kind}:{hashlib.sha256(value.encode()).hexdigest()}"
    hit = cache.get(key)
    if hit is not None:
        return hit or None
    try:
        resp = internal_request("POST", "auth", "/internal/auth/introspect", payload={kind: value})
    except Exception:
        logger.exception("auth introspection unreachable")
        raise AuthError("authentication service unavailable")  # fail closed, never cached
    if resp.status_code != 200:
        logger.error("auth introspection returned %s", resp.status_code)
        raise AuthError("authentication service unavailable")
    data = resp.json()
    claims = data if data.get("active") else None
    cache.set(key, claims or {}, POSITIVE_TTL if claims else NEGATIVE_TTL)
    return claims

def user_for_credential(kind: str, value: str):
    claims = _introspect(kind, value)
    return ApplicationUser(claims) if claims else None

def authenticate_request(request):
    """ApplicationUser or None. Resolved once per request."""
    if hasattr(request, "_spixord_user"):
        return request._spixord_user
    cred = extract_credential(request)
    user = user_for_credential(*cred) if cred else None
    request._spixord_user = user
    return user


def _gql_fail(msg):
    raise (GraphQLError(msg) if GraphQLError else AuthError(msg))


def login_required_gql(func):
    @wraps(func)
    def wrapper(cls, info, **kwargs):
        try:
            user = authenticate_request(info.context)
        except AuthError as e:
            _gql_fail(str(e))
        if user is None:
            _gql_fail("authentication required")
        info.context.user = user
        return func(cls, info, **kwargs)
    return wrapper


def staff_member_required_gql(func):
    @login_required_gql
    @wraps(func)
    def wrapper(cls, info, **kwargs):
        if not (info.context.user.is_staff or info.context.user.has_role("ADMIN")):
            _gql_fail("staff access required")
        return func(cls, info, **kwargs)
    return wrapper


def scope_required_gql(scope):
    def deco(func):
        @login_required_gql
        @wraps(func)
        def wrapper(cls, info, **kwargs):
            if not info.context.user.has_scope(scope):
                _gql_fail("insufficient scope")
            return func(cls, info, **kwargs)
        return wrapper
    return deco


def role_required_gql(role):
    def deco(func):
        @login_required_gql
        @wraps(func)
        def wrapper(cls, info, **kwargs):
            if not info.context.user.has_role(role):
                _gql_fail("insufficient role")
            return func(cls, info, **kwargs)
        return wrapper
    return deco

def _rest(view_func, check=None):
    @wraps(view_func)
    def wrapped(*args, **kwargs):
        request = next((a for a in (*args, *kwargs.values()) if hasattr(a, "META")), None)
        if request is None:
            return JsonResponse({"detail": "invalid_request"}, status=400)
        try:
            user = authenticate_request(request)
        except AuthError:
            return JsonResponse({"detail": "auth_unavailable"}, status=503)
        if user is None:
            return JsonResponse({"detail": "authentication_required"}, status=401)
        if check and not check(user):
            return JsonResponse({"detail": "forbidden"}, status=403)
        request.user = user
        return view_func(*args, **kwargs)
    return wrapped


def rest_login_required(view_func):
    return _rest(view_func)


def rest_staff_required(view_func):
    return _rest(view_func, lambda u: u.is_staff or u.has_role("ADMIN"))


class AuthMiddleware:
    """Sets request.user and request.auth_claims (compat for views that read claims)."""
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        try:
            user = authenticate_request(request)
        except AuthError:
            user = None
        request.user = user
        request.auth_claims = user.claims if user else None
        return self.get_response(request)


if authentication is not None:
    class AuthAuthentication(authentication.BaseAuthentication):
        def authenticate(self, request):
            try:
                user = authenticate_request(request._request)
            except AuthError as e:
                raise drf_exceptions.AuthenticationFailed(str(e))
            return (user, None) if user else None

        def authenticate_header(self, request):
            return "Bearer"

    JWTAuthentication = AuthAuthentication
