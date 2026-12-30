from django.core.exceptions import ImproperlyConfigured

from .base import *


def need(name):
    value = os.getenv(name, "")
    if not value:
        raise ImproperlyConfigured(f"{name} is required")
    return value


DEBUG = False
GRAPHENE = {**GRAPHENE, "DEBUG": False}

SECRET_KEY = need("AUTH_DJANGO_SECRET_KEY")
for name in (
    "OIDC_RSA_PRIVATE_KEY",
    "AUTH_PUBLIC_ORIGIN",
    "EVENT_BROKER_URL",
    "RESEND_API_KEY",
    "DEFAULT_FROM_EMAIL",
    "AUTH_FROM_ADMIN_SECRET",
    "AUTH_FROM_APPLICATIONS_SECRET",
    "AUTH_FROM_STORE_SECRET",
    "AUTH_FROM_EDITOR_SECRET",
):
    need(name)

ALLOWED_HOSTS = env_list("ALLOWED_HOSTS")
CSRF_TRUSTED_ORIGINS = env_origins("CSRF_TRUSTED_ORIGINS", required=True)
CORS_ALLOWED_ORIGINS = env_origins("CORS_ALLOWED_ORIGINS", required=True)

SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SECURE_HSTS_SECONDS = 63072000
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
