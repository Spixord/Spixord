import csv
import json
import os
from itertools import islice

import boto3
import botocore
from boto3.dynamodb.conditions import Attr
from django.conf import settings
from django.core.management.base import BaseCommand
from store.schema import get_dynamodb_table


def chunked(iterable, n):
    it = iter(iterable)
    while True:
        chunk = list(islice(it, n))
        if not chunk:
            return
        yield chunk


class Command(BaseCommand):
    help = "Delete bulk-uploaded assets. Supports --manifest, --owner, or --all. Default: dry-run. Use --force to actually delete."

    def add_arguments(self, parser):
        parser.add_argument(
            "--manifest",
            "-m",
            required=False,
            help="Path to models.csv or models.jsonl (used to identify assets by title + owner_id)",
        )
        parser.add_argument(
            "--owner", "-o", required=False, help="Owner ID to delete all assets for"
        )
        parser.add_argument(
            "--all", action="store_true", help="Delete all assets in the DynamoDB table (dangerous)"
        )
        parser.add_argument(
            "--force",
            action="store_true",
            help="Actually perform deletions. Without this flag the command only prints what would be deleted.",
        )

    def handle(self, *args, **opts):
        manifest_path = opts.get("manifest")
        owner_arg = opts.get("owner")
        delete_all = opts.get("all")
        do_delete = opts.get("force", False)

        if not (manifest_path or owner_arg or delete_all):
            return self.stderr.write("❌ Must pass --manifest, --owner, or --all")

        # boto3 clients
        s3 = boto3.client(
            "s3",
            endpoint_url=getattr(settings, "AWS_S3_ENDPOINT_URL", None),
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID
            or ("test" if settings.AWS_S3_ENDPOINT_URL else None),
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY
            or ("test" if settings.AWS_S3_ENDPOINT_URL else None),
            region_name=getattr(settings, "AWS_S3_REGION_NAME", None),
        )
        bucket = getattr(settings, "AWS_STORAGE_BUCKET_NAME", None)
        table = get_dynamodb_table()

        # build list of (owner_id, title) tuples to delete from manifest if provided
        manifest_targets = set()
        if manifest_path:
            if not os.path.exists(manifest_path):
                return self.stderr.write(f"❌ Manifest not found: {manifest_path}")

            ext = os.path.splitext(manifest_path)[1].lower()
            entries = []
            if ext == ".csv":
                with open(manifest_path, newline="", encoding="utf-8") as fh:
                    entries = list(csv.DictReader(fh))
            elif ext in {".jsonl", ".ndjson"}:
                with open(manifest_path, encoding="utf-8") as fh:
                    entries = [json.loads(l) for l in fh if l.strip()]
            else:
                return self.stderr.write("❌ Unsupported manifest format; use .csv or .jsonl")

            for e in entries:
                owner = e.get("owner_id")
                title = e.get("title")
                if owner and title:
                    manifest_targets.add((owner, title))
                else:
                    self.stderr.write(f"⚠ Skipping manifest entry missing owner_id/title: {e}")

        # find matching items in DynamoDB
        items_to_delete = []

        def scan_with_filter(filter_expr=None):
            kwargs = {}
            if filter_expr is not None:
                kwargs["FilterExpression"] = filter_expr
            exclusive_start_key = None
            while True:
                if exclusive_start_key:
                    kwargs["ExclusiveStartKey"] = exclusive_start_key
                resp = table.scan(**kwargs)
                yield from resp.get("Items", [])
                exclusive_start_key = resp.get("LastEvaluatedKey")
                if not exclusive_start_key:
                    break

        # choose strategy
        if manifest_targets:
            # for each (owner,title) scan and collect matching items
            for owner, title in manifest_targets:
                fe = Attr("uploaded_by").eq(owner) & Attr("title").eq(title)
                items_to_delete.extend(scan_with_filter(fe))
        elif owner_arg:
            fe = Attr("uploaded_by").eq(owner_arg)
            items_to_delete.extend(scan_with_filter(fe))
        elif delete_all:
            items_to_delete.extend(scan_with_filter(None))

        if not items_to_delete:
            return self.stdout.write("ℹ️ No matching assets found to delete.")

        # summarize
        self.stdout.write(f"Found {len(items_to_delete)} asset(s) matching criteria.")
        for it in items_to_delete:
            aid = it.get("asset_id")
            title = it.get("title", "<no-title>")
            uploader = it.get("uploaded_by", "<no-owner>")
            self.stdout.write(f"- {aid} | {title} | owner={uploader}")

        if not do_delete:
            self.stdout.write(
                "\nDRY-RUN: No deletions performed. Re-run with --force to delete S3 objects and DynamoDB items."
            )
            return

        # perform deletion: collect S3 keys, delete in batches, then delete DynamoDB items
        all_s3_objects = []
        for it in items_to_delete:
            # collect file keys
            files = it.get("files") or []
            if isinstance(files, dict):
                # handle single dict case
                files = [files]
            for f in files:
                key = f.get("s3_key")
                if key:
                    all_s3_objects.append({"Key": key})

            preview = it.get("preview_image") or {}
            if isinstance(preview, dict):
                pkey = preview.get("s3_key")
                if pkey:
                    all_s3_objects.append({"Key": pkey})

            # also check for any other obvious s3_key fields in the item
            # (safe guard for different schema versions)
            for k, v in it.items():
                if isinstance(v, dict) and v.get("s3_key"):
                    all_s3_objects.append({"Key": v.get("s3_key")})

        # deduplicate keys
        seen = set()
        deduped_objects = []
        for o in all_s3_objects:
            k = o["Key"]
            if k not in seen:
                seen.add(k)
                deduped_objects.append(o)

        # delete S3 objects in chunks of 1000
        if deduped_objects:
            self.stdout.write(
                f"Deleting {len(deduped_objects)} S3 object(s) from bucket '{bucket}'..."
            )
            for chunk in chunked(deduped_objects, 1000):
                try:
                    resp = s3.delete_objects(Bucket=bucket, Delete={"Objects": chunk})
                    deleted = resp.get("Deleted", [])
                    errors = resp.get("Errors", [])
                    for d in deleted:
                        self.stdout.write(f"✔ Deleted S3: {d.get('Key')}")
                    for err in errors:
                        self.stderr.write(
                            f"❌ Failed to delete S3 {err.get('Key')}: {err.get('Message')}"
                        )
                except botocore.exceptions.ClientError as err:
                    self.stderr.write(f"❌ S3 delete_objects failed: {err}")
        else:
            self.stdout.write("No S3 objects found to delete.")

        # delete DynamoDB items
        self.stdout.write("Deleting DynamoDB items...")
        for it in items_to_delete:
            aid = it.get("asset_id")
            if not aid:
                self.stderr.write(f"⚠ Skipping item without asset_id: {it}")
                continue
            try:
                table.delete_item(Key={"asset_id": aid})
                self.stdout.write(f"✔ Deleted DynamoDB item: {aid}")
            except botocore.exceptions.ClientError as err:
                self.stderr.write(f"❌ Failed to delete DynamoDB item {aid}: {err}")

        self.stdout.write("Done.")
