from .base import *

# production behaviour
DEBUG = False

# require secret key
SECRET_KEY = os.getenv("AUTH_DJANGO_SECRET_KEY", "")
if not SECRET_KEY:
    raise RuntimeError("AUTH_DJANGO_SECRET_KEY must be set in production environment")

# hosts and security
ALLOWED_HOSTS = os.getenv(
    "ALLOWED_HOSTS", "spixord.com,www.spixord.com,api.spixord.com,auth.spixord.com"
).split(",")
CSRF_TRUSTED_ORIGINS = os.getenv(
    "CSRF_TRUSTED_ORIGINS",
    "https://spixord.com,https://www.spixord.com,https://api.spixord.com",
).split(",")
CORS_ALLOWED_ORIGINS = os.getenv(
    "CORS_ALLOWED_ORIGINS",
    "https://spixord.com,https://www.spixord.com,https://api.spixord.com",
).split(",")

SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
JWT_COOKIE_SECURE = True

SECURE_SSL_REDIRECT = True
SECURE_HSTS_SECONDS = int(os.getenv("SECURE_HSTS_SECONDS", "63072000"))  # 2 years
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True

# DB, Redis, Celery are read from env (already configured in base via env)
# Logging level higher in prod
LOGGING["root"]["level"] = "WARNING"
