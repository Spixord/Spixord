from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent

# load developer local env file if present
env_file = BASE_DIR.parent / ".env.local"
if env_file.exists():
    load_dotenv(dotenv_path=env_file, override=True)


from .base import *

# SHARED CONFIG

DEBUG = True
SECRET_KEY = SECRET_KEY or "dev-only-insecure-key"

ALLOWED_HOSTS = env_list("ALLOWED_HOSTS", "localhost,127.0.0.1")


# SESSIONS

SESSION_COOKIE_SECURE = False


# FRONTEND & EXTERNAL INTEGRATIONS

FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173")


# SECURITY: CSRF & CORS

CORS_ALLOWED_ORIGINS = env_origins("CORS_ALLOWED_ORIGINS", FRONTEND_URL)

CSRF_TRUSTED_ORIGINS = env_origins("CSRF_TRUSTED_ORIGINS", FRONTEND_URL)
CSRF_COOKIE_SECURE = False

AUTH_PUBLIC_ORIGIN = os.getenv("AUTH_PUBLIC_ORIGIN") or "http://localhost:8000"
API_GUARD_ALLOWED_ORIGINS = [*CORS_ALLOWED_ORIGINS, AUTH_PUBLIC_ORIGIN]


# OAUTH2 / OIDC PROVIDER

OAUTH2_PROVIDER = {**OAUTH2_PROVIDER, "OIDC_ISS_ENDPOINT": f"{AUTH_PUBLIC_ORIGIN}/oidc"}


# GRAPHQL

GRAPHENE = {**GRAPHENE, "DEBUG": True}
