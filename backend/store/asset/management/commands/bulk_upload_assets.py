import boto3
import botocore
import csv
import datetime
import json
import mimetypes
import os
import uuid
from django.conf import settings
from django.core.management.base import BaseCommand

from store.schema import get_dynamodb_table, _determine_file_type


class Command(BaseCommand):
    help = "Bulk store assets + preview images from a CSV or JSONL manifest"

    def add_arguments(self, parser):
        parser.add_argument(
            "--manifest", "-m", required=True, help="Path to models.csv or models.jsonl"
        )

    def handle(self, *args, **opts):
        # 1. Load manifest entries
        path = opts["manifest"]
        ext = os.path.splitext(path)[1].lower()
        if ext == ".csv":
            entries = list(csv.DictReader(open(path)))
        elif ext in {".jsonl", ".ndjson"}:
            entries = [json.loads(l) for l in open(path)]
        else:
            return self.stderr.write("❌ Unsupported format; use .csv or .jsonl")

        table = get_dynamodb_table()
        s3 = boto3.client(
            "s3",
            endpoint_url=settings.AWS_S3_ENDPOINT_URL,
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID
            or ("test" if settings.AWS_S3_ENDPOINT_URL else None),
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY
            or ("test" if settings.AWS_S3_ENDPOINT_URL else None),
            region_name=settings.AWS_S3_REGION_NAME,
        )
        bucket = settings.AWS_STORAGE_BUCKET_NAME

        for e in entries:
            owner_id = e["owner_id"]
            asset_id = str(uuid.uuid4())
            now_iso = datetime.datetime.utcnow().isoformat()
            pc_raw = (e.get("poly_count") or "").strip()
            poly_count = int(pc_raw) if pc_raw.isdigit() else 0

            # 2. DynamoDB base item
            item = {
                "asset_id": asset_id,
                "title": e["title"],
                "description": e.get("description", ""),
                "format": e.get("format", ""),
                "asset_type": e.get("asset_type", ""),
                "poly_count": poly_count,
                "resolution": e.get("resolution", ""),
                "category": e.get("category", ""),
                "tags": e.get("tags", "").split(";"),
                "status": "published",
                "uploaded_by": owner_id,
                "uploaded_at": now_iso,
                "updated_at": now_iso,
                "is_published": True,
                # placeholder for preview; will fill below
                "preview_image": {},
            }

            # put initial item
            try:
                table.put_item(Item=item)
            except botocore.exceptions.ClientError as err:
                self.stderr.write(f"❌ put_item failed for {item['title']}: {err}")
                continue

            file_dicts = []
            # 3. Upload all files
            for local in e["files"].split(";"):
                local = local.strip()
                if not os.path.exists(local):
                    self.stderr.write(f"⚠ Missing file {local}, skipping")
                    continue

                fname = os.path.basename(local)
                ftype = _determine_file_type(fname, None)
                file_id = str(uuid.uuid4())
                s3_key = f"models/{owner_id}/{asset_id}/{ftype}/{fname}"
                uploaded = datetime.datetime.utcnow().isoformat()
                size = os.path.getsize(local)
                ctype, _ = mimetypes.guess_type(local)

                # send to S3
                try:
                    s3.upload_file(local, bucket, s3_key)
                except botocore.exceptions.ClientError as err:
                    self.stderr.write(f"❌ S3 store failed for {fname}: {err}")
                    continue

                file_dicts.append(
                    {
                        "file_id": file_id,
                        "name": fname,
                        "original_name": fname,
                        "file_type": ftype,
                        "content_type": ctype or "",
                        "size": size,
                        "s3_key": s3_key,
                        "s3_bucket": bucket,
                        "uploaded_at": uploaded,
                        "is_primary": False,
                    }
                )

            # 4. Upload preview image
            preview_path = e.get("preview_file")
            preview_dict = {}
            if preview_path and os.path.exists(preview_path):
                pfname = os.path.basename(preview_path)
                ptype, _ = mimetypes.guess_type(preview_path)
                pkey = f"models/{owner_id}/{asset_id}/preview/{pfname}"
                try:
                    s3.upload_file(preview_path, bucket, pkey)
                except botocore.exceptions.ClientError as err:
                    self.stderr.write(f"⚠ Preview store failed: {err}")
                else:
                    preview_dict = {
                        "file_id": str(uuid.uuid4()),
                        "name": pfname,
                        "original_name": pfname,
                        "file_type": "image",
                        "content_type": ptype or "",
                        "size": os.path.getsize(preview_path),
                        "s3_key": pkey,
                        "s3_bucket": bucket,
                        "uploaded_at": now_iso,
                        "is_primary": True,
                    }

            # 5. Patch DynamoDB with files + preview
            try:
                table.update_item(
                    Key={"asset_id": asset_id},
                    UpdateExpression="SET files = :f, preview_image = :p, updated_at = :u",
                    ExpressionAttributeValues={
                        ":f": file_dicts,
                        ":p": preview_dict,
                        ":u": datetime.datetime.utcnow().isoformat(),
                    },
                )
                self.stdout.write(f"✔ Uploaded asset '{e['title']}' ({asset_id})")
            except botocore.exceptions.ClientError as err:
                self.stderr.write(f"❌ update_item failed for {asset_id}: {err}")
