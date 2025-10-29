import os
from datetime import timedelta
from pathlib import Path

from cryptography.hazmat.backends import default_backend
from cryptography.hazmat.primitives import serialization

BASE_DIR = Path(__file__).resolve().parent.parent

# Shared config. Do NOT load dotenv here.
SECRET_KEY = os.getenv("AUTH_DJANGO_SECRET_KEY", "")  # prod enforces this
DEBUG = os.getenv("DEBUG", "False") == "True"

ALLOWED_HOSTS = (
    os.getenv("ALLOWED_HOSTS", "").split(",") if os.getenv("ALLOWED_HOSTS") else []
)

INSTALLED_APPS = [
    "daphne",
    "channels",
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "corsheaders",
    "accounts",
    "graphene_django",
    "django_filters",
    "graphql_jwt.refresh_token.apps.RefreshTokenConfig",
    "celery",
]

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "auth.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [os.path.join(BASE_DIR, "build")],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "auth.wsgi.application"
ASGI_APPLICATION = "auth.asgi.application"

# Redis (defaults can be overridden by env)
REDIS_HOST = os.getenv("REDIS_HOST", "redis")
REDIS_PORT = os.getenv("REDIS_PORT", "6379")
REDIS_DB = os.getenv("REDIS_DB", "0")

CHANNEL_LAYERS = {
    "default": {
        "BACKEND": "channels_redis.core.RedisChannelLayer",
        "CONFIG": {"hosts": [(REDIS_HOST, int(REDIS_PORT))]},
    }
}

CACHES = {
    "default": {
        "BACKEND": "django_redis.cache.RedisCache",
        "LOCATION": f"redis://{REDIS_HOST}:{REDIS_PORT}/{REDIS_DB}",
        "OPTIONS": {"CLIENT_CLASS": "django_redis.client.DefaultClient"},
    }
}

# Database (env-driven)
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": os.getenv("POSTGRES_DB", ""),
        "USER": os.getenv("POSTGRES_USER", ""),
        "PASSWORD": os.getenv("POSTGRES_PASSWORD", ""),
        "HOST": os.getenv("POSTGRES_HOST", ""),
        "PORT": os.getenv("POSTGRES_PORT", "5432"),
    }
}

# Email (env-driven)
EMAIL_BACKEND = "django.core.mail.backends.smtp.EmailBackend"
EMAIL_HOST = os.getenv("EMAIL_HOST", "smtp.gmail.com")
EMAIL_PORT = int(os.getenv("EMAIL_PORT", "587"))
EMAIL_HOST_USER = os.getenv("EMAIL_HOST_USER", "")
EMAIL_HOST_PASSWORD = os.getenv("EMAIL_HOST_PASSWORD", "")
EMAIL_USE_TLS = os.getenv("EMAIL_USE_TLS", "True") == "True"
DEFAULT_FROM_EMAIL = os.getenv("DEFAULT_FROM_EMAIL", "")

FRONTEND_URL = os.getenv("FRONTEND_URL", "")
SITE_NAME = os.getenv("SITE_NAME", "Spixord")
PASSWORD_RESET_TIMEOUT = int(os.getenv("PASSWORD_RESET_TIMEOUT", "86400"))

# CORS / CSRF defaults (override in local/prod)
CORS_ALLOWED_ORIGINS = (
    os.getenv("CORS_ALLOWED_ORIGINS", "").split(",")
    if os.getenv("CORS_ALLOWED_ORIGINS")
    else []
)
CORS_ALLOW_CREDENTIALS = True

SESSION_COOKIE_SECURE = False
CSRF_COOKIE_SECURE = False
CSRF_COOKIE_HTTPONLY = False
CSRF_TRUSTED_ORIGINS = (
    os.getenv("CSRF_TRUSTED_ORIGINS", "").split(",")
    if os.getenv("CSRF_TRUSTED_ORIGINS")
    else []
)
CSRF_COOKIE_NAME = "csrftoken"
CSRF_HEADER_NAME = "X-CSRFToken"

CORS_ALLOW_METHODS = ["DELETE", "GET", "OPTIONS", "PATCH", "POST", "PUT"]
CORS_ALLOW_HEADERS = [
    "accept",
    "accept-encoding",
    "authorization",
    "content-type",
    "dnt",
    "origin",
    "user-agent",
    "x-csrftoken",
    "x-requested-with",
]

# Static
STATIC_URL = "static/"
STATICFILES_DIRS = [os.path.join(BASE_DIR, "build", "static")]
STATIC_ROOT = os.path.join(BASE_DIR, "static")

# Graphene / JWT defaults
GRAPHENE = {
    "SCHEMA": "auth.schema.schema",
    "MIDDLEWARE": ["graphql_jwt.middleware.JSONWebTokenMiddleware"],
    "RELAY_CONNECTION_MAX_LIMIT": 1000,
    "DEBUG": DEBUG,
}

AUTHENTICATION_BACKENDS = [
    "graphql_jwt.backends.JSONWebTokenBackend",
    "django.contrib.auth.backends.ModelBackend",
]

# JWT settings populated from env in any env
JWT_PRIVATE_KEY_PATH = os.getenv("JWT_PRIVATE_KEY_PATH", "").strip()
JWT_KID = os.getenv("JWT_KID", "")
JWT_ISSUER = os.getenv("JWT_ISSUER", "http://auth.local")
JWT_AUDIENCE = os.getenv("JWT_AUDIENCE", None)
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "RS256")
JWT_ACCESS_TOKEN_EXPIRES_SECONDS = int(
    os.getenv("JWT_ACCESS_TOKEN_EXPIRES_SECONDS", "900")
)
JWT_REFRESH_TOKEN_EXPIRES_SECONDS = int(
    os.getenv("JWT_REFRESH_TOKEN_EXPIRES_SECONDS", "1209600")
)

JWT_PRIVATE_KEY = None
JWT_PUBLIC_KEY = None


def _try_load_private_pem(path: Path):
    try:
        pem = path.read_bytes()
        private_key_obj = serialization.load_pem_private_key(
            pem, password=None, backend=default_backend()
        )
        public_pem = private_key_obj.public_key().public_bytes(
            encoding=serialization.Encoding.PEM,
            format=serialization.PublicFormat.SubjectPublicKeyInfo,
        )
        return pem.decode("utf-8"), public_pem.decode("utf-8")
    except Exception:
        try:
            return path.read_text(encoding="utf-8"), os.getenv("JWT_PUBLIC_KEY", None)
        except Exception:
            return None, None


if JWT_PRIVATE_KEY_PATH:
    cand = Path(JWT_PRIVATE_KEY_PATH)
    candidates = [cand]
    if not cand.is_absolute():
        candidates = [
            BASE_DIR / JWT_PRIVATE_KEY_PATH,
            BASE_DIR.parent / JWT_PRIVATE_KEY_PATH,
            Path(JWT_PRIVATE_KEY_PATH),
        ]
    for p in candidates:
        if p and p.is_file():
            priv, pub = _try_load_private_pem(p)
            if priv:
                JWT_PRIVATE_KEY, JWT_PUBLIC_KEY = priv, pub
                break

GRAPHQL_JWT = {
    "JWT_PAYLOAD_HANDLER": "auth.jwt_payload_handler.payload_handler",
    "JWT_ENCODE_HANDLER": "auth.jwt_utils.jwt_encode",
    "JWT_AUTH_HEADER_PREFIX": None,
    "JWT_VERIFY_EXPIRATION": True,
    "JWT_LONG_RUNNING_REFRESH_TOKEN": True,
    "JWT_PRIVATE_KEY": JWT_PRIVATE_KEY,
    "JWT_PUBLIC_KEY": JWT_PUBLIC_KEY,
    "JWT_ALGORITHM": JWT_ALGORITHM,
    "JWT_EXPIRATION_DELTA": timedelta(seconds=JWT_ACCESS_TOKEN_EXPIRES_SECONDS),
    "JWT_REFRESH_EXPIRATION_DELTA": timedelta(
        seconds=JWT_REFRESH_TOKEN_EXPIRES_SECONDS
    ),
    "JWT_COOKIE": True,
    "JWT_REFRESH_COOKIE": True,
    "JWT_COOKIE_SECURE": False,  # local/prod will set accordingly
    "JWT_COOKIE_HTTPONLY": True,
    "JWT_COOKIE_NAME": "access",
    "JWT_REFRESH_COOKIE_NAME": "refresh",
    "JWT_COOKIE_SAMESITE": "Lax",
    "JWT_SECRET_KEY": os.getenv("JWT_SECRET_KEY", ""),
    "JWT_AUDIENCE": JWT_AUDIENCE,
    "JWT_ISSUER": JWT_ISSUER,
}

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
AUTH_USER_MODEL = "accounts.User"

# Celery default
CELERY_BROKER_URL = os.getenv("CELERY_BROKER_URL", "amqp://guest:guest@rabbitmq:5672//")
CELERY_ACCEPT_CONTENT = ["json"]
CELERY_TASK_SERIALIZER = "json"

# Logging
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {
        "verbose": {
            "format": "{levelname} {asctime} {module} {process:d} {thread:d} {message}",
            "style": "{",
        }
    },
    "handlers": {"console": {"class": "logging.StreamHandler", "formatter": "verbose"}},
    "root": {"handlers": ["console"], "level": "INFO"},
}
