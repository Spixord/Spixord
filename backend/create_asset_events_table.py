# create_asset_events_table.py
import boto3
from botocore.exceptions import ClientError

dynamodb = boto3.client(
    "dynamodb",
    endpoint_url="http://127.0.0.1:4566",
    aws_access_key_id="test",
    aws_secret_access_key="test",
    region_name="us-east-1",
)

table_name = "asset_events"

existing_tables = dynamodb.list_tables().get("TableNames", [])
if table_name not in existing_tables:
    try:
        response = dynamodb.create_table(
            TableName=table_name,
            KeySchema=[
                {"AttributeName": "event_id", "KeyType": "HASH"},  # partition key
            ],
            AttributeDefinitions=[
                {"AttributeName": "event_id", "AttributeType": "S"},
                {"AttributeName": "asset_id", "AttributeType": "S"},
                {"AttributeName": "timestamp", "AttributeType": "S"},
            ],
            GlobalSecondaryIndexes=[
                {
                    "IndexName": "asset_timestamp_index",
                    "KeySchema": [
                        {"AttributeName": "asset_id", "KeyType": "HASH"},
                        {"AttributeName": "timestamp", "KeyType": "RANGE"},
                    ],
                    "Projection": {"ProjectionType": "ALL"},
                }
            ],
            BillingMode="PAY_PER_REQUEST",
        )
        
        waiter = dynamodb.get_waiter("table_exists")
        waiter.wait(TableName=table_name)
        print(f"Created DynamoDB table {table_name}")
    except ClientError as e:
        print("Error creating table:", e)
else:
    print(f"Table {table_name} already exists.")

# Example event structure:
"""
{
    "event_id": "evt_1721131200_12345",
    "asset_id": "model_12345",
    "event_type": "view",  # view, like, download, purchase, search_impression
    "user_id": "user_789",
    "timestamp": "2025-07-16T14:30:00Z",
    "metadata": {
        "user_location": "US",
        "referrer": "search",
        "search_query": "3d character model",
        "price": 29.99  # for purchase events
    }
}
"""