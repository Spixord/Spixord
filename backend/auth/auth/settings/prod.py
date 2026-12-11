from .base import *

DEBUG = False

# enforce key
SECRET_KEY = os.getenv("AUTH_DJANGO_SECRET_KEY", "")
if not SECRET_KEY:
    raise RuntimeError("AUTH_DJANGO_SECRET_KEY must be set in production")

# hosts and security
ALLOWED_HOSTS = os.getenv(
    "ALLOWED_HOSTS",
    "",
).split(",")

CSRF_TRUSTED_ORIGINS = os.getenv(
    "CSRF_TRUSTED_ORIGINS",
    "",
).split(",")

CORS_ALLOWED_ORIGINS = os.getenv(
    "CORS_ALLOWED_ORIGINS",
    "",
).split(",")

SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SECURE_HSTS_SECONDS = int(os.getenv("SECURE_HSTS_SECONDS", "63072000"))
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")

LOGGING["root"]["level"] = "INFO"
LOGGING["loggers"] = {
    "django": {"handlers": ["console"], "level": "INFO"},
    "graphql.execution": {"handlers": ["console"], "level": "DEBUG"},
    "graphql.error": {"handlers": ["console"], "level": "DEBUG"},
}