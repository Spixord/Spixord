import csv, os, datetime, uuid
from decimal import Decimal
import boto3, botocore
from django.core.management.base import BaseCommand
from django.conf import settings

from upload.schema import get_dynamodb_table, _determine_file_type

class Command(BaseCommand):
    help = "Bulk upload assets with purpose sub‐folders"

    def add_arguments(self, parser):
        parser.add_argument(
            "-m", "--manifest", required=True,
            help="Path to CSV manifest (see docs)"
        )

    def handle(self, *args, **opts):
        path = opts["manifest"]
        reader = csv.DictReader(open(path))
        table = get_dynamodb_table()
        s3 = boto3.client(
            "s3",
            endpoint_url=settings.AWS_S3_ENDPOINT_URL,
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID or "test",
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY or "test",
            region_name=settings.AWS_S3_REGION_NAME,
        )
        bucket = settings.AWS_STORAGE_BUCKET_NAME

        for row in reader:
            # 1) Build Dynamo item
            asset_id = str(uuid.uuid4())
            now_iso  = datetime.datetime.utcnow().isoformat()
            item = {
                "asset_id":     asset_id,
                "title":        row["title"],
                "description":  row.get("description",""),
                "format":       row.get("format",""),
                "asset_type":   row["asset_type"],
                "poly_count":   int(row.get("poly_count",0)),
                "resolution":   row.get("resolution",""),
                "category":     row.get("category",""),
                "tags":         row.get("tags","").split(";"),
                "status":       "uploaded",
                "uploaded_by":  row["owner_id"],
                "uploaded_at":  now_iso,
                "updated_at":   now_iso,
                "is_published": False,
            }
            try:
                table.put_item(Item=item)
            except botocore.exceptions.ClientError as e:
                self.stderr.write(f"❌ DynamoDB put_item failed for {row['title']}: {e}")
                continue

            # 2) Process each file
            files_list = []
            base_path  = f"models/{row['owner_id']}/{asset_id}/"
            for part in row["files"].split(";"):
                local_path, purpose, is_pri = part.split("|")
                local_path = local_path.strip()
                purpose    = purpose.strip().lower()
                is_primary = purpose and is_pri.strip().lower() == "true"

                if not os.path.exists(local_path):
                    self.stderr.write(f"⚠ Missing {local_path}, skipping")
                    continue

                fname     = os.path.basename(local_path)
                subdir    = purpose
                s3_key    = f"{base_path}{subdir}/{fname}"
                file_type = _determine_file_type(fname, "", purpose)
                size      = os.path.getsize(local_path)
                file_id   = str(uuid.uuid4())
                uploaded_at = datetime.datetime.utcnow().isoformat()

                # 2a) upload to S3
                try:
                    s3.upload_file(local_path, bucket, s3_key)
                except botocore.exceptions.ClientError as e:
                    self.stderr.write(f"❌ S3 upload failed for {fname}: {e}")
                    continue

                files_list.append({
                    "file_id":      file_id,
                    "name":         fname,
                    "original_name": fname,
                    "file_type":    file_type,
                    "content_type": "",        # you can detect or leave blank
                    "size":         size,
                    "s3_key":       s3_key,
                    "s3_bucket":    bucket,
                    "uploaded_at":  uploaded_at,
                    "is_primary":   is_primary,
                })

            # 3) Update Dynamo with files array
            try:
                table.update_item(
                    Key={"asset_id": asset_id},
                    UpdateExpression="SET files = :f, updated_at = :u",
                    ExpressionAttributeValues={
                        ":f": files_list,
                        ":u": datetime.datetime.utcnow().isoformat(),
                    },
                )
                self.stdout.write(f"✔ Uploaded '{row['title']}' ({asset_id}) with {len(files_list)} files")
            except botocore.exceptions.ClientError as e:
                self.stderr.write(f"❌ DynamoDB update_item failed for {asset_id}: {e}")
