from urllib.parse import urlparse

from django.conf import settings
from django.http import JsonResponse

UNSAFE = {"POST", "PUT", "PATCH", "DELETE"}

import logging
logger = logging.getLogger(__name__)

class ApiGuardMiddleware:
    """Unsafe requests carrying auth cookies must come from an allowed Origin;
    GraphQL endpoints must receive application/json (no form-post CSRF)."""

    def __init__(self, get_response):
        self.get_response = get_response
        self.allowed = {
            o.strip().rstrip("/")
            for o in getattr(settings, "API_GUARD_ALLOWED_ORIGINS", [])
            if o.strip()
        }
        self.cookies = tuple(getattr(settings, "API_GUARD_COOKIE_NAMES", ("access", "refresh")))
        self.json_paths = tuple(getattr(settings, "API_GUARD_JSON_PATHS", ("/graphql/",)))

    def __call__(self, request):
        if request.method in UNSAFE and not request.path.startswith("/internal/"):
            if request.path in self.json_paths and request.content_type != "application/json":
                return JsonResponse({"detail": "unsupported media type"}, status=415)
            if any(c in request.COOKIES for c in self.cookies):
                origin = request.headers.get("Origin")
                if not origin and request.headers.get("Referer"):
                    p = urlparse(request.headers["Referer"])
                    origin = f"{p.scheme}://{p.netloc}"
                if origin not in self.allowed:
                    logger.warning(
                        "api_guard reject path=%s origin=%r allowed=%s",
                        request.path,
                        origin,
                        sorted(self.allowed),
                    )
                    return JsonResponse({"detail": "origin not allowed"}, status=403)
        return self.get_response(request)
