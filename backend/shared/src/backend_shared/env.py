import os
from urllib.parse import urlsplit

from django.core.exceptions import ImproperlyConfigured


def env_list(name, default=""):
    raw = os.getenv(name) or default  # empty counts as unset
    return [item.strip() for item in raw.split(",") if item.strip()]


def env_origins(name, default="", required=False):
    origins = [o.rstrip("/") for o in env_list(name, default)]
    if required and not origins:
        raise ImproperlyConfigured(f"{name} is required")
    for origin in origins:
        url = urlsplit(origin)
        if url.scheme not in ("http", "https") or not url.netloc or url.path:
            raise ImproperlyConfigured(f"{name}: invalid origin {origin!r}")
    return origins
