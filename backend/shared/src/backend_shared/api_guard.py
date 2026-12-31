import logging
from urllib.parse import urlparse

from django.conf import settings
from django.http import JsonResponse

logger = logging.getLogger(__name__)
UNSAFE = {"POST", "PUT", "PATCH", "DELETE"}


class ApiGuardMiddleware:
    """CSRF defence for cookie-authenticated APIs.
    - Unsafe GraphQL requests must be application/json.
    - If the browser states an Origin/Referer it must be allowed.
    - No Origin/Referer is accepted only when no auth cookie rides along (non-browser clients)."""

    def __init__(self, get_response):
        self.get_response = get_response
        self.allowed = {
            o.strip().rstrip("/")
            for o in getattr(settings, "API_GUARD_ALLOWED_ORIGINS", [])
            if o.strip()
        }
        self.cookies = tuple(
            getattr(settings, "API_GUARD_COOKIE_NAMES", ("spixord_sid", "access", "refresh"))
        )
        self.json_paths = tuple(getattr(settings, "API_GUARD_JSON_PATHS", ("/graphql/",)))

    @staticmethod
    def _origin(request):
        origin = request.headers.get("Origin")
        if origin:
            return origin.rstrip("/")  # may be the literal string "null" -> never allowed
        referer = request.headers.get("Referer")
        if referer:
            p = urlparse(referer)
            return f"{p.scheme}://{p.netloc}"
        return None

    def __call__(self, request):
        if request.method in UNSAFE and not request.path.startswith("/internal/"):
            if request.path in self.json_paths and request.content_type != "application/json":
                return JsonResponse({"detail": "unsupported media type"}, status=415)
            origin = self._origin(request)
            if origin is not None:
                if origin not in self.allowed:
                    logger.warning("api_guard reject path=%s origin=%r", request.path, origin)
                    return JsonResponse({"detail": "origin not allowed"}, status=403)
            elif any(c in request.COOKIES for c in self.cookies):
                logger.warning("api_guard reject path=%s: cookie without origin", request.path)
                return JsonResponse({"detail": "origin required"}, status=403)
        return self.get_response(request)
