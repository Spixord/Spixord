import os

from celery import Celery

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "admin.settings")
app = Celery("admin")
app.config_from_object("django.conf:settings", namespace="CELERY")
app.autodiscover_tasks(["admin"])

app.conf.beat_schedule = {
    "aggregate-data-every-5-minutes": {
        "task": ".tasks.aggregate_data_task",
        "schedule": 300.0,
    },
}
