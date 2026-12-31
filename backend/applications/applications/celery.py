import os

from celery import Celery

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "applications.settings")

app = Celery("applications")
app.config_from_object("django.conf:settings", namespace="CELERY")
app.autodiscover_tasks()
