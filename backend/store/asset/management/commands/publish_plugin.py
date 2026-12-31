import hashlib
import re
import uuid
import zipfile
from decimal import Decimal
from pathlib import Path

import boto3
from backend_shared.clock import utc_now_iso
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from store.schema import get_dynamodb_table

LICENSE = {
    "license_type": "custom",
    "custom_license_text": "See the licence agreement supplied with the plugin.",
    "attribution_required": False,
    "commercial_use_allowed": True,
    "modifications_allowed": False,
    "redistribution_allowed": False,
    "restrictions": [],
}


class Command(BaseCommand):
    help = "Publish a 3ds Max bundle zip to the store under the first-party organization."

    def add_arguments(self, parser):
        parser.add_argument("zip", type=Path)
        parser.add_argument("--slug", required=True)
        parser.add_argument("--name", required=True)
        parser.add_argument("--summary", default="")
        parser.add_argument("--price", type=Decimal, required=True)
        parser.add_argument("--release", required=True, help="e.g. 0.1.0")
        parser.add_argument("--max", type=int, required=True, help="3ds Max year, e.g. 2026")

    def handle(self, *args, zip, slug, name, summary, price, release, max, **opts):
        if not re.fullmatch(r"[a-z0-9-]{1,50}", slug):
            raise CommandError("--slug may only use a-z, 0-9 and -")
        if not re.fullmatch(r"\d+\.\d+\.\d+", release):
            raise CommandError("--release must look like 1.2.3")
        if not zip.is_file() or not zipfile.is_zipfile(zip):
            raise CommandError(f"{zip} is not a zip file")
        with zipfile.ZipFile(zip) as bundle:
            if not any(
                re.fullmatch(r"[^/]+\.bundle/PackageContents\.xml", n) for n in bundle.namelist()
            ):
                raise CommandError("zip must contain <Name>.bundle/PackageContents.xml")

        table = get_dynamodb_table()
        asset_id = str(uuid.uuid5(uuid.NAMESPACE_URL, f"spixord:plugin:{slug}"))
        item = table.get_item(Key={"asset_id": asset_id}).get("Item") or {}
        releases = item.get("releases", [])
        if any(r["version"] == release and r["max_version"] == max for r in releases):
            raise CommandError("release already exists; bump the version")

        with zip.open("rb") as f:
            sha256 = hashlib.file_digest(f, "sha256").hexdigest()
        key = f"plugins/{slug}/{release}/max{max}-{sha256}.zip"
        s3 = boto3.client(
            "s3",
            endpoint_url=settings.AWS_S3_ENDPOINT_URL,
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID
            or ("test" if settings.AWS_S3_ENDPOINT_URL else None),
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY
            or ("test" if settings.AWS_S3_ENDPOINT_URL else None),
            region_name=settings.AWS_S3_REGION_NAME,
        )
        s3.upload_file(str(zip), settings.AWS_STORAGE_BUCKET_NAME, key)

        now = utc_now_iso()
        releases.append(
            {
                "version": release,
                "max_version": max,
                "sha256": sha256,
                "size": zip.stat().st_size,
                "s3_key": key,
            }
        )
        table.put_item(
            Item={
                "asset_id": asset_id,
                "asset_type": "plugins",
                "slug": slug,
                "org_slug": settings.FIRST_PARTY_ORG,
                "title": name,
                "description": summary,
                "price": price,
                "releases": releases,
                "files": [],
                "preview_image": {},
                "download_type": "store",
                "license_details": LICENSE,
                "status": "published",
                "is_published": True,
                # not a user id, so no user-facing mutation can edit or delete it
                "uploaded_by": f"org:{settings.FIRST_PARTY_ORG}",
                "uploaded_at": item.get("uploaded_at", now),
                "updated_at": now,
            }
        )
        self.stdout.write(f"published {slug} {release} for 3ds Max {max}\nasset id {asset_id}")
