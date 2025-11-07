import json

import boto3
from django.conf import settings

from celery import shared_task
from ..models import Scene


@shared_task
def export_scene_task(scene_id, user_id):
    # load scene, render/export to S3 (s3 client uses localstack in dev)
    scene = Scene.objects.get(id=scene_id)
    # placeholder: generate GLB or thumbnail
    data = scene.data
    s3 = boto3.client("s3", endpoint_url=settings.S3_ENDPOINT)
    bucket = settings.S3_BUCKET_UPLOADS
    key = f"exports/{scene_id}.json"
    s3.put_object(Bucket=bucket, Key=key, Body=json.dumps(data).encode("utf-8"))
    # optionally publish event to RabbitMQ / SNS to notify other services
    return {"s3_key": key}
