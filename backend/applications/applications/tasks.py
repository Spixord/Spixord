from celery import shared_task
from django.conf import settings

from .storage import s3_client


@shared_task(autoretry_for=(Exception,), retry_backoff=True, max_retries=5)
def purge_government_id(key):
    s3_client().delete_object(Bucket=settings.AWS_STORAGE_BUCKET_NAME, Key=key)
