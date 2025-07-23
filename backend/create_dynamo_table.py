# create_dynamodb_table.py
import boto3
from botocore.exceptions import ClientError

# Point at LocalStack’s DynamoDB endpoint
dynamodb = boto3.client(
    "dynamodb",
    endpoint_url="http://127.0.0.1:4566",
    aws_access_key_id="test",
    aws_secret_access_key="test",
    region_name="us-east-1",
)

table_name = "Assets"

# If table already exists, skip
existing_tables = dynamodb.list_tables().get("TableNames", [])
if table_name not in existing_tables:
    try:
        response = dynamodb.create_table(
            TableName=table_name,
            KeySchema=[
                {"AttributeName": "asset_id", "KeyType": "HASH"},  # partition key
            ],
            AttributeDefinitions=[
                {"AttributeName": "asset_id", "AttributeType": "S"},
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
