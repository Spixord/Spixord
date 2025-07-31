#!/usr/bin/env python3
import os
import sys
import datetime
from botocore.exceptions import ClientError
import boto3
from dotenv import load_dotenv

# ─── CONFIG ───────────────────────────────────────────────────────────
load_dotenv()  # loads AWS_* and TABLE_NAME from .env if present

DYNAMODB_ENDPOINT_URL = os.getenv("AWS_DYNAMODB_ENDPOINT_URL", "http://127.0.0.1:4566")
AWS_ACCESS_KEY_ID        = os.getenv("AWS_ACCESS_KEY_ID", "test")
AWS_SECRET_ACCESS_KEY    = os.getenv("AWS_SECRET_ACCESS_KEY", "test")
AWS_REGION               = os.getenv("AWS_DYNAMODB_REGION", "us-east-1")
TABLE_NAME               = os.getenv("AWS_DYNAMODB_TABLE", "Assets")

# ─── HELPERS ──────────────────────────────────────────────────────────
def get_table():
    dynamodb = boto3.resource(
        "dynamodb",
        endpoint_url=DYNAMODB_ENDPOINT_URL,
        aws_access_key_id=AWS_ACCESS_KEY_ID,
        aws_secret_access_key=AWS_SECRET_ACCESS_KEY,
        region_name=AWS_REGION,
    )
    return dynamodb.Table(TABLE_NAME)

# ─── MAIN ─────────────────────────────────────────────────────────────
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
        print(f"❌ Scan failed: {e}")
        sys.exit(1)

    if not items:
        print("✅ No assets in 'uploaded' status.")
        return

    print(f"⚙️  Found {len(items)} asset(s). Updating to 'published'...")

    for item in items:
        asset_id = item["asset_id"]
        now_iso = datetime.datetime.utcnow().isoformat()
        try:
            table.update_item(
                Key={"asset_id": asset_id},
                UpdateExpression="SET #st = :p, updated_at = :u",
                ExpressionAttributeNames={"#st": "status"},
                ExpressionAttributeValues={
                    ":p": "published",
                    ":u": now_iso
                },
            )
            print(f"✅ {asset_id} → published at {now_iso}")
        except ClientError as e:
            print(f"❌ {asset_id} update failed: {e}")

    print("🎉 All done.")

if __name__ == "__main__":
    main()
