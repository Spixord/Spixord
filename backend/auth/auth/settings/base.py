import os
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent.parent

# SHARED CONFIG

SECRET_KEY = os.getenv("AUTH_DJANGO_SECRET_KEY", "")  # prod enforces this
DEBUG = os.getenv("DEBUG", "False") == "True"

ALLOWED_HOSTS = (
    os.getenv("ALLOWED_HOSTS", "").split(",") if os.getenv("ALLOWED_HOSTS") else []
)

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
SITE_NAME = os.getenv("SITE_NAME", "SPIXORD")


# APPLICATIONS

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
    "graphene_django",
    "django_filters",
    "anymail",
    "oauth2_provider",

    "accounts",
]


# MIDDLEWARE

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "backend_shared.api_guard.ApiGuardMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]


# URLS & APPLICATION SERVERS

ROOT_URLCONF = "auth.urls"

WSGI_APPLICATION = "auth.wsgi.application"
ASGI_APPLICATION = "auth.asgi.application"


# TEMPLATES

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


# DATABASE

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


# CACHE & CHANNELS

REDIS_HOST = os.getenv("REDIS_HOST", "redis")
REDIS_PORT = os.getenv("REDIS_PORT", "6379")
REDIS_DB = os.getenv("REDIS_DB", "0")

CACHES = {
    "default": {
        "BACKEND": "django_redis.cache.RedisCache",
        "LOCATION": f"redis://{REDIS_HOST}:{REDIS_PORT}/{REDIS_DB}",
        "OPTIONS": {"CLIENT_CLASS": "django_redis.client.DefaultClient"},
    }
}

CHANNEL_LAYERS = {
    "default": {
        "BACKEND": "channels_redis.core.RedisChannelLayer",
        "CONFIG": {"hosts": [(REDIS_HOST, int(REDIS_PORT))]},
    }
}


# AUTHENTICATION & AUTHORIZATION

AUTH_USER_MODEL = "accounts.User"

AUTHENTICATION_BACKENDS = ["django.contrib.auth.backends.ModelBackend"]

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator",
     "OPTIONS": {"min_length": 8}},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LOGIN_URL = "/oidc/login/"


# SESSIONS

SESSION_ENGINE = "django.contrib.sessions.backends.cached_db"
SESSION_COOKIE_NAME = "spixord_sid"
SESSION_COOKIE_AGE = 60 * 60 * 24 * 14
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SECURE = True
SESSION_COOKIE_SAMESITE = "Lax"


# SECURITY: CSRF & CORS

CORS_ALLOWED_ORIGINS = (
    os.getenv("CORS_ALLOWED_ORIGINS", "").split(",")
    if os.getenv("CORS_ALLOWED_ORIGINS")
    else []
)

CORS_ALLOW_CREDENTIALS = True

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

CSRF_COOKIE_NAME = "csrftoken"
CSRF_COOKIE_SECURE = True
CSRF_COOKIE_HTTPONLY = False
CSRF_HEADER_NAME = "X-CSRFToken"

CSRF_TRUSTED_ORIGINS = (
    os.getenv("CSRF_TRUSTED_ORIGINS", "").split(",")
    if os.getenv("CSRF_TRUSTED_ORIGINS")
    else []
)

AUTH_PUBLIC_ORIGIN = os.getenv("AUTH_PUBLIC_ORIGIN", "")

API_GUARD_ALLOWED_ORIGINS = [o for o in [*CORS_ALLOWED_ORIGINS, AUTH_PUBLIC_ORIGIN] if o]
API_GUARD_COOKIE_NAMES = ("spixord_sid",)
API_GUARD_JSON_PATHS = ("/graphql/", "/oidc/link/")

# OAUTH2 / OIDC PROVIDER

OAUTH2_PROVIDER = {
    "OIDC_ENABLED": True,
    "OIDC_RSA_PRIVATE_KEY": os.getenv("OIDC_RSA_PRIVATE_KEY", "").replace("\\n", "\n"),
    "OIDC_ISS_ENDPOINT": f"{AUTH_PUBLIC_ORIGIN}/oidc",
    "SCOPES": {
        "openid": "Sign in",
        "profile": "Name",
        "email": "Email address",
    },
    "PKCE_REQUIRED": True,
    "ACCESS_TOKEN_EXPIRE_SECONDS": 600,
    "ID_TOKEN_EXPIRE_SECONDS": 600,
    "REFRESH_TOKEN_EXPIRE_SECONDS": 60 * 60 * 24 * 30,
    "ROTATE_REFRESH_TOKEN": True,
    "OAUTH2_VALIDATOR_CLASS": "accounts.oauth.SpixordOAuth2Validator",
}


# STATIC FILES

STATIC_URL = "static/"
STATICFILES_DIRS = [os.path.join(BASE_DIR, "build", "static")]
STATIC_ROOT = os.path.join(BASE_DIR, "static")


# EMAIL

ANYMAIL_RESEND_API_KEY = os.getenv("RESEND_API_KEY")

EMAIL_BACKEND = "anymail.backends.resend.EmailBackend"
DEFAULT_FROM_EMAIL = os.getenv("DEFAULT_FROM_EMAIL", "")


# FRONTEND & EXTERNAL INTEGRATIONS

FRONTEND_URL = os.getenv("FRONTEND_URL", "")
PASSWORD_RESET_TIMEOUT = int(os.getenv("PASSWORD_RESET_TIMEOUT", "86400"))


# GRAPHQL

GRAPHENE = {
    "SCHEMA": "auth.schema.schema",
    "RELAY_CONNECTION_MAX_LIMIT": 1000,
    "DEBUG": DEBUG,
}


# INTERNAL SERVICE COMMUNICATION

SERVICE_NAME = "auth"

EVENT_BROKER_URL = os.getenv("EVENT_BROKER_URL", "amqp://guest:guest@rabbitmq:5672//")

INTERNAL_CALLER_SECRETS = {
    svc: os.getenv(f"AUTH_FROM_{svc.upper()}_SECRET", "")
    for svc in ("admin", "applications", "upload", "editor")
}


# LOGGING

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