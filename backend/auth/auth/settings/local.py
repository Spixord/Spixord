from dotenv import load_dotenv

from .base import *

BASE_DIR = Path(__file__).resolve().parent.parent

# load developer local env file if present
env_file = BASE_DIR.parent / ".env.local"
if env_file.exists():
    load_dotenv(dotenv_path=env_file, override=True)

DEBUG = True

if not SECRET_KEY:
    SECRET_KEY = os.getenv("AUTH_DJANGO_SECRET_KEY", "")

ALLOWED_HOSTS = os.getenv("ALLOWED_HOSTS", "localhost,127.0.0.1").split(",")

# frontend defaults for local dev
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173")
CORS_ALLOWED_ORIGINS = os.getenv("CORS_ALLOWED_ORIGINS", FRONTEND_URL).split(",")
CSRF_TRUSTED_ORIGINS = os.getenv("CSRF_TRUSTED_ORIGINS", FRONTEND_URL).split(",")

SESSION_COOKIE_SECURE = False
CSRF_COOKIE_SECURE = False
JWT_COOKIE_SECURE = False

# Helpful dev apps
INSTALLED_APPS += [
    # add dev-only apps if needed, e.g. 'debug_toolbar'
]
MIDDLEWARE = MIDDLEWARE  # keep same; add debug middleware if installed
