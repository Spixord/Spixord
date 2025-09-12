"""
Shared auth utilities for both GraphQL and REST Django projects. It exposes:
 - ApplicationUser: uniform user wrapper
 - verify_token(token) -> payload
 - GraphQL helpers: GraphQLAuthenticationError, login_required_gql, staff_member_required_gql, JWTAuthenticationMiddleware
 - Django middleware: JwtAuthMiddleware
 - REST decorators: rest_login_required, rest_staff_required
"""

import typing
from functools import wraps

import requests
from django.conf import settings
from django.http import JsonResponse
from django.utils.functional import SimpleLazyObject
from jwt import (
    PyJWKClient,
    decode as jwt_decode,
    ExpiredSignatureError,
    InvalidTokenError,
)

from .user_cache import set_cached_user_status, get_cached_user_status

try:
    from graphql import GraphQLError

    class GraphQLAuthenticationError(GraphQLError):
        pass

except Exception:
    GraphQLAuthenticationError = None  # not available in REST-only services

# DRF authentication exception
try:
    from rest_framework import authentication, exceptions as drf_exceptions
except Exception:
    authentication = None
    drf_exceptions = None

AUTH_URL = getattr(settings, "AUTH_SERVICE_GRAPHQL_URL", "http://auth:8000/graphql/")


class ApplicationUser:
    def __init__(self, payload: dict):
        self.payload = payload or {}
        self.email = self.payload.get("email")
        self.id = (
            self.payload.get("user_id")
            or self.payload.get("sub")
            or self.payload.get("id")
        )
        self.roles = self.payload.get("roles") or self.payload.get("role") or []
        self.is_anonymous = False
        self.is_authenticated = True
        self._is_active = self.payload.get("is_active", None)

    def has_role(self, role: str) -> bool:
        return role in self.roles

    @property
    def is_active(self) -> bool:
        if self._is_active is not None:
            return bool(self._is_active)
        return bool(self.payload.get("is_active", True))

    @property
    def is_staff(self) -> bool:
        if self.payload.get("is_admin") is not None:
            return bool(self.payload.get("is_admin"))
        return any(
            str(r).lower() in ("admin", "staff", "superuser") for r in self.roles
        )

    def __repr__(self):
        return f"<ApplicationUser id={self.id} email={self.email}>"


class AuthError(Exception):
    """Generic verification error (used internally)."""


_jwk_client: typing.Optional[PyJWKClient] = None
_jwk_client_url: typing.Optional[str] = None


def _get_jwk_client():
    global _jwk_client, _jwk_client_url
    url = getattr(settings, "AUTH_JWKS_URL", "") or None
    if not url:
        return None
    if _jwk_client is None or _jwk_client_url != url:
        _jwk_client = PyJWKClient(url)
        _jwk_client_url = url
    return _jwk_client


def extract_token_from_request_like(obj) -> typing.Optional[str]:
    cookie_name = getattr(settings, "AUTH_COOKIE_NAME", "access")
    token = None
    try:
        token = obj.COOKIES.get(cookie_name) or None
    except Exception:
        token = None

    if not token:
        try:
            auth = obj.META.get("HTTP_AUTHORIZATION", "") or ""
            if auth and auth.lower().startswith("bearer "):
                token = auth.split(" ", 1)[1].strip()
        except Exception:
            token = None
    return token


def verify_token(token: str) -> dict:
    if not token:
        raise AuthError("no token provided")

    jwks_url = getattr(settings, "AUTH_JWKS_URL", "") or None
    alg = getattr(settings, "JWT_ALGORITHM", "RS256") or "RS256"
    aud = getattr(settings, "JWT_AUDIENCE", None)
    iss = getattr(settings, "JWT_ISSUER", None)
    leeway = int(getattr(settings, "JWT_LEEWAY_SECONDS", 30) or 30)

    last_err = None

    if jwks_url and alg.upper().startswith("RS"):
        try:
            jwk_client = _get_jwk_client()
            if jwk_client is None:
                raise AuthError("jwks client not configured")
            signing_key = jwk_client.get_signing_key_from_jwt(token)
            public_key = signing_key.key
            payload = jwt_decode(
                token,
                public_key,
                algorithms=[alg],
                audience=aud if aud else None,
                issuer=iss if iss else None,
                leeway=leeway,
                options={"verify_aud": bool(aud)},
            )
            return payload
        except ExpiredSignatureError:
            raise AuthError("token has expired")
        except InvalidTokenError as e:
            last_err = f"invalid_token_jwks: {str(e)}"
        except Exception as e:
            last_err = f"jwks_error: {str(e)}"
    else:
        last_err = "jwks_not_configured_or_algorithm_not_rs"

    legacy_secret = getattr(settings, "LEGACY_HS256_SECRET", "") or None
    if legacy_secret:
        try:
            payload = jwt_decode(
                token,
                legacy_secret,
                algorithms=["HS256"],
                audience=aud if aud else None,
                issuer=iss if iss else None,
                leeway=leeway,
                options={"verify_aud": bool(aud)},
            )
            return payload
        except ExpiredSignatureError:
            raise AuthError("token has expired (legacy)")
        except InvalidTokenError as e:
            last_err = f"invalid_token_legacy: {str(e)}"

    raise AuthError(f"token verification failed: {last_err}")


def _gql_raise(msg: str):
    if GraphQLAuthenticationError:
        raise GraphQLAuthenticationError(msg)
    raise AuthError(msg)


def login_required_gql(func):
    @wraps(func)
    def wrapper(cls, info, **kwargs):
        request = info.context
        token = extract_token_from_request_like(request)
        if not token:
            _gql_raise("no authentication token provided")
        try:
            payload = verify_token(token)
            request.user = ApplicationUser(payload)
            info.context.user = request.user
            return func(cls, info, **kwargs)
        except AuthError as e:
            _gql_raise(str(e))

    return wrapper


def staff_member_required_gql(func):
    @wraps(func)
    def wrapper(cls, info, **kwargs):
        user = getattr(info.context, "user", None)
        if not user:
            _gql_raise("authentication required")
        if (
            not getattr(user, "is_staff", False)
            and not user.has_role("ADMIN")
            and not user.has_role("admin")
        ):
            _gql_raise("staff access required")
        return func(cls, info, **kwargs)

    return wrapper


ME_QUERY = """
query Me {
  me {
    id
    isActive
  }
}
"""


def introspect_user_via_graphql(token=None):
    headers = {"Content-Type": "application/json"}
    cookie_name = getattr(settings, "AUTH_COOKIE_NAME", "access")
    cookies = {}

    if token:
        cookies[cookie_name] = token

    payload = {"query": ME_QUERY}

    try:
        resp = requests.post(
            AUTH_URL, json=payload, headers=headers, cookies=cookies, timeout=5
        )
    except requests.RequestException as e:
        print(f"[introspect] network error calling {AUTH_URL}: {e}", flush=True)
        return None

    if resp.status_code != 200:
        print(
            f"[introspect] non-200 from auth ({resp.status_code}): {resp.text}",
            flush=True,
        )
        return None

    try:
        data = resp.json()
    except ValueError:
        print(f"[introspect] invalid json from auth: {resp.text}", flush=True)
        return None

    if "errors" in data:
        print(f"[introspect] graphql errors: {data['errors']}", flush=True)
        return None

    me = data.get("data", {}).get("me")
    if not me:
        print(f"[introspect] no 'me' in response: {data}", flush=True)
        return None

    return me


class JWTAuthenticationMiddleware:
    def __init__(self, user_class=ApplicationUser):
        self.user_class = user_class

    def resolve(self, next, root, info, **args):
        request = info.context
        token = extract_token_from_request_like(request)
        if token:
            try:
                payload = verify_token(token)
                request.user = self.user_class(payload)
                info.context.user = request.user
            except Exception:
                request.user = None
                info.context.user = None
        else:
            request.user = None
            info.context.user = None
        return next(root, info, **args)


class JwtAuthMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        request.auth_claims = None
        request.user = SimpleLazyObject(lambda: None)

        token = extract_token_from_request_like(request)
        if not token:
            request.auth_claims = None
            request.user = None
            return self.get_response(request)

        try:
            payload = verify_token(token)
        except AuthError:
            request.auth_claims = None
            request.user = None
            return self.get_response(request)

        user = ApplicationUser(payload)
        uid = user.id

        cached = None
        try:
            cached = get_cached_user_status(uid) if uid else None
        except Exception:
            cached = None

        if cached:
            user._is_active = cached.get("is_active", user._is_active)
        else:
            try:
                me = introspect_user_via_graphql(token=token)
                if me:
                    status = {
                        "is_active": bool(
                            me.get("isActive", me.get("is_active", True))
                        ),
                    }
                    try:
                        set_cached_user_status(uid, status, ttl=120)
                    except Exception:
                        pass
                    user._is_active = status["is_active"]
            except Exception:
                pass

        request.auth_claims = payload
        request.user = user
        return self.get_response(request)


if authentication is not None:

    class JWTAuthentication(authentication.BaseAuthentication):
        def authenticate(self, request):
            token = extract_token_from_request_like(request)
            if not token:
                return None
            try:
                payload = verify_token(token)
                return (ApplicationUser(payload), token)
            except AuthError as e:
                raise drf_exceptions.AuthenticationFailed(str(e))

        def authenticate_header(self, request):
            return "Bearer"


def _find_request_in_args(args, kwargs):
    for a in args:
        if hasattr(a, "META") and hasattr(a, "COOKIES"):
            return a
    for v in kwargs.values():
        if hasattr(v, "META") and hasattr(v, "COOKIES"):
            return v
    return None


def rest_login_required(view_func):
    @wraps(view_func)
    def _wrapped(*args, **kwargs):
        request = _find_request_in_args(args, kwargs)
        if request is None:
            return JsonResponse({"detail": "invalid_request"}, status=400)
        token = extract_token_from_request_like(request)
        if not token:
            return JsonResponse({"detail": "authentication_required"}, status=401)
        try:
            payload = verify_token(token)
            request.user = ApplicationUser(payload)
            return view_func(*args, **kwargs)
        except AuthError as e:
            return JsonResponse({"detail": str(e)}, status=401)

    return _wrapped


def rest_staff_required(view_func):
    @wraps(view_func)
    def _wrapped(*args, **kwargs):
        request = _find_request_in_args(args, kwargs)
        if request is None:
            return JsonResponse({"detail": "invalid_request"}, status=400)
        token = extract_token_from_request_like(request)
        if not token:
            return JsonResponse({"detail": "authentication_required"}, status=401)
        try:
            payload = verify_token(token)
            user = ApplicationUser(payload)
            request.user = user
            if (
                not getattr(user, "is_staff", False)
                and not user.has_role("ADMIN")
                and not user.has_role("admin")
            ):
                return JsonResponse({"detail": "staff_required"}, status=403)
            return view_func(*args, **kwargs)
        except AuthError as e:
            return JsonResponse({"detail": str(e)}, status=401)

    return _wrapped
