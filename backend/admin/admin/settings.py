import os
from pathlib import Path

from django.core.exceptions import ImproperlyConfigured

BASE_DIR = Path(__file__).resolve().parent.parent


def need(name):
    v = os.getenv(name, "")
    if not v:
        raise ImproperlyConfigured(f"{name} is required")
    return v


DEBUG = os.getenv("DEBUG", "False") == "True"
SECRET_KEY = need("ADMIN_DJANGO_SECRET_KEY")
ALLOWED_HOSTS = [h for h in os.getenv("ALLOWED_HOSTS", "").split(",") if h]

INSTALLED_APPS = [
    "django.contrib.contenttypes",
    "corsheaders",
    "graphene_django",
    "console",
]

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "django.middleware.common.CommonMiddleware",
    "backend_shared.api_guard.ApiGuardMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "admin.urls"
WSGI_APPLICATION = "admin.wsgi.application"
TEMPLATES = [{"BACKEND": "django.template.backends.django.DjangoTemplates",
              "DIRS": [], "APP_DIRS": True, "OPTIONS": {"context_processors": []}}]

DATABASES = {"default": {
    "ENGINE": "django.db.backends.postgresql",
    "NAME": need("POSTGRES_DB"), "USER": need("POSTGRES_USER"),
    "PASSWORD": need("POSTGRES_PASSWORD"), "HOST": need("POSTGRES_HOST"),
    "PORT": os.getenv("POSTGRES_PORT", "5432"),
    "CONN_MAX_AGE": 60,
}}

CACHES = {"default": {"BACKEND": "django_redis.cache.RedisCache",
                      "LOCATION": need("REDIS_URL"),
                      "OPTIONS": {"CLIENT_CLASS": "django_redis.client.DefaultClient"}}}

CORS_ALLOWED_ORIGINS = [o for o in os.getenv("CORS_ALLOWED_ORIGINS", "").split(",") if o]
CORS_ALLOW_CREDENTIALS = True
CORS_ALLOW_METHODS = ["GET", "POST", "OPTIONS"]
CORS_ALLOW_HEADERS = ["accept", "content-type", "x-requested-with"]
API_GUARD_ALLOWED_ORIGINS = CORS_ALLOWED_ORIGINS

GRAPHENE = {"SCHEMA": "admin.schema.schema", "RELAY_CONNECTION_MAX_LIMIT": 100, "DEBUG": DEBUG}

# JWT verification (shared lib). Issuer/audience are mandatory outside DEBUG.
AUTH_JWKS_URL = need("AUTH_JWKS_URL")
JWT_ISSUER = need("JWT_ISSUER")
JWT_AUDIENCE = need("JWT_AUDIENCE")
JWT_LEEWAY_SECONDS = 30

# Events / service-to-service
EVENT_BROKER_URL = need("EVENT_BROKER_URL")  # amqps://… in prod
SERVICE_NAME = "admin"
INTERNAL_SERVICE_URLS = {"auth": need("AUTH_INTERNAL_URL"),
                         "applications": need("APPLICATIONS_INTERNAL_URL")}
INTERNAL_OUTBOUND_SECRETS = {"auth": need("AUTH_FROM_ADMIN_SECRET"),
                             "applications": need("APPLICATIONS_FROM_ADMIN_SECRET")}
INTERNAL_CALLER_SECRETS = {}

TRUSTED_PROXY_CIDRS = os.getenv("TRUSTED_PROXY_CIDRS", "10.0.0.0/8,172.16.0.0/12,192.168.0.0/16").split(",")

LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_TZ = True
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

if not DEBUG:
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    SECURE_SSL_REDIRECT = True
    SECURE_REDIRECT_EXEMPT = [r"^internal/"]
    SECURE_HSTS_SECONDS = 63072000
    SECURE_HSTS_INCLUDE_SUBDOMAINS = True
    SECURE_HSTS_PRELOAD = True
    X_FRAME_OPTIONS = "DENY"

LOGGING = {"version": 1, "disable_existing_loggers": False,
           "handlers": {"console": {"class": "logging.StreamHandler"}},
           "root": {"handlers": ["console"], "level": "INFO"}}
