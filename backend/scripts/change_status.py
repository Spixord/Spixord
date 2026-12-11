import datetime
import os
import sys

import boto3
from botocore.exceptions import ClientError

DYNAMODB_ENDPOINT_URL = os.getenv("AWS_DYNAMODB_ENDPOINT_URL", "http://127.0.0.1:4566")
AWS_ACCESS_KEY_ID = os.getenv("AWS_ACCESS_KEY_ID", "test")
AWS_SECRET_ACCESS_KEY = os.getenv("AWS_SECRET_ACCESS_KEY", "test")
AWS_REGION = os.getenv("AWS_DYNAMODB_REGION", "us-east-1")
TABLE_NAME = os.getenv("AWS_DYNAMODB_TABLE", "Assets")


def get_table():
    dynamodb = boto3.resource(
        "dynamodb",
        endpoint_url=DYNAMODB_ENDPOINT_URL,
        aws_access_key_id=AWS_ACCESS_KEY_ID,
        aws_secret_access_key=AWS_SECRET_ACCESS_KEY,
        region_name=AWS_REGION,
    )
    return dynamodb.Table(TABLE_NAME)


def main():
    table = get_table()
    print("🔍 Scanning for assets with status='uploaded'...")
    try:
        resp = table.scan(
            FilterExpression="#st = :u",
            ExpressionAttributeNames={"#st": "status"},
            ExpressionAttributeValues={":u": "uploaded"},
        )
        items = resp.get("Items", [])
    except ClientError as e:
        print(f"Scan failed: {e}")
        sys.exit(1)

    if not items:
        print("No assets in 'uploaded' status.")
        return

    print(
        f"Found {len(items)} asset(s). Updating to 'published' & is_published=True..."
    )

    for item in items:
        asset_id = item["asset_id"]
        now_iso = datetime.datetime.now(datetime.UTC).isoformat()
        try:
            table.update_item(
                Key={"asset_id": asset_id},
                UpdateExpression="SET #st = :p, #pub = :t, updated_at = :u",
                ExpressionAttributeNames={"#st": "status", "#pub": "is_published"},
                ExpressionAttributeValues={
                    ":p": "published",
                    ":t": True,
                    ":u": now_iso,
                },
            )
            print(f"{asset_id} → status=published, is_published=True at {now_iso}")
        except ClientError as e:
            print(f"{asset_id} update failed: {e}")

    print("All done.")


if __name__ == "__main__":
    main()
