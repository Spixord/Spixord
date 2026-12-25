import boto3
from botocore.config import Config
from django.conf import settings


def s3_client(external=False):
    endpoint = (
        settings.AWS_S3_EXTERNAL_ENDPOINT_URL if external else settings.AWS_S3_ENDPOINT_URL
    )
    return boto3.client(
        "s3",
        endpoint_url=endpoint or None,
        region_name=settings.AWS_S3_REGION_NAME,
        aws_access_key_id=settings.AWS_ACCESS_KEY_ID or None,  # prod: IAM role
        aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY or None,
        config=Config(signature_version="s3v4"),
    )