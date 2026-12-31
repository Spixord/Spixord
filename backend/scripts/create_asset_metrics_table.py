# create_asset_metrics_table.py
import boto3
from botocore.exceptions import ClientError

# Point at LocalStack's DynamoDB endpoint
dynamodb = boto3.client(
    "dynamodb",
    endpoint_url="http://127.0.0.1:4566",
    aws_access_key_id="test",
    aws_secret_access_key="test",
    region_name="us-east-1",
)

table_name = "asset_metrics"

# If table already exists, skip
existing_tables = dynamodb.list_tables().get("TableNames", [])
if table_name not in existing_tables:
    try:
        response = dynamodb.create_table(
            TableName=table_name,
            KeySchema=[
                {"AttributeName": "asset_id", "KeyType": "HASH"},  # partition key
                {"AttributeName": "metric_date", "KeyType": "RANGE"},  # sort key
            ],
            AttributeDefinitions=[
                {"AttributeName": "asset_id", "AttributeType": "S"},
                {
                    "AttributeName": "metric_date",
                    "AttributeType": "S",
                },  # ISO date format: YYYY-MM-DD
                {"AttributeName": "metric_type", "AttributeType": "S"},  # for GSI
            ],
            GlobalSecondaryIndexes=[
                {
                    "IndexName": "metric_type_index",
                    "KeySchema": [
                        {"AttributeName": "metric_type", "KeyType": "HASH"},
                        {"AttributeName": "metric_date", "KeyType": "RANGE"},
                    ],
                    "Projection": {"ProjectionType": "ALL"},
                }
            ],
            BillingMode="PAY_PER_REQUEST",  # on-demand
        )
        # Wait until table exists
        waiter = dynamodb.get_waiter("table_exists")
        waiter.wait(TableName=table_name)
        print(f"Created DynamoDB table {table_name}")
    except ClientError as e:
        print("Error creating table:", e)
else:
    print(f"Table {table_name} already exists.")

# Example of how the data structure will look:
"""
Item structure:
{
    "asset_id": "model_12345",
    "metric_date": "2025-07-16",
    "metric_type": "daily_summary",
    "views": 150,
    "likes": 25,
    "downloads": 10,
    "purchases": 3,
    "revenue": 89.97,
    "search_impressions": 300,
    "conversion_rate": 0.02,
    "created_at": "2025-07-16T10:30:00Z",
    "updated_at": "2025-07-16T23:59:59Z"
}

For individual events, you might also want:
{
    "asset_id": "model_12345",
    "metric_date": "2025-07-16",
    "metric_type": "view_event",
    "event_id": "evt_1234567890",
    "user_id": "user_789",
    "timestamp": "2025-07-16T14:30:00Z",
    "user_location": "US",
    "referrer": "search"
}
"""
