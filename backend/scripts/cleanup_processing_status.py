import os
import sys

import boto3
from botocore.exceptions import ClientError
from dotenv import load_dotenv

# Optional: Load .env if you're using environment variables
load_dotenv()

# Configuration
DYNAMODB_ENDPOINT_URL = os.getenv("AWS_DYNAMODB_ENDPOINT_URL", "http://127.0.0.1:4566")
AWS_ACCESS_KEY_ID = os.getenv("AWS_ACCESS_KEY_ID", "test")
AWS_SECRET_ACCESS_KEY = os.getenv("AWS_SECRET_ACCESS_KEY", "test")
REGION_NAME = os.getenv("AWS_DYNAMODB_REGION", "us-east-1")
TABLE_NAME = os.getenv("AWS_DYNAMODB_TABLE", "Assets")


def get_table():
    dynamodb = boto3.resource(
        "dynamodb",
        endpoint_url=DYNAMODB_ENDPOINT_URL,
        aws_access_key_id=AWS_ACCESS_KEY_ID,
        aws_secret_access_key=AWS_SECRET_ACCESS_KEY,
        region_name=REGION_NAME,
    )
    return dynamodb.Table(TABLE_NAME)


def main():
    table = get_table()

    print("🔍 Scanning for assets with 'processing' status...")
    try:
        response = table.scan(
            FilterExpression="#st = :p",
            ExpressionAttributeNames={"#st": "status"},
            ExpressionAttributeValues={":p": "processing"},
        )
        items = response.get("Items", [])
    except ClientError as e:
        print(f"❌ Error scanning table: {e}")
        sys.exit(1)

    if not items:
        print("✅ No 'processing' assets found.")
        return

    print(f"⚙️ Found {len(items)} asset(s). Updating status to 'uploaded'...")
    for item in items:
        asset_id = item["asset_id"]
        try:
            table.update_item(
                Key={"asset_id": asset_id},
                UpdateExpression="SET #st = :u",
                ExpressionAttributeNames={"#st": "status"},
                ExpressionAttributeValues={":u": "uploaded"},
            )
            print(f"✅ Updated asset {asset_id}")
        except ClientError as e:
            print(f"❌ Failed to update asset {asset_id}: {e}")

    print("🎉 Cleanup complete.")


if __name__ == "__main__":
    main()
