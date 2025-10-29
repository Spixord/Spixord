import os

from celery import Celery

env = os.getenv("DJANGO_ENV", "local")
os.environ.setdefault("DJANGO_SETTINGS_MODULE", f"auth.settings.{env}")

app = Celery("auth")
app.config_from_object("django.conf:settings", namespace="CELERY")
app.autodiscover_tasks()
