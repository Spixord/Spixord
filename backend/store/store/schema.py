import base64
import boto3
import boto3.dynamodb.conditions
import botocore
import datetime
import graphene
import os
import tempfile
import uuid
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from decimal import Decimal
from django.conf import settings
from graphene import relay
from graphql import GraphQLError

from backend_shared.authn import (
    login_required_gql,
    authenticate_request,
    AuthError,
    staff_member_required_gql,
    role_required_gql,
)
from .utils.obj_analyzer import OBJAnalyzer


# Licensing enums

class DownloadTypeEnum(graphene.Enum):
    NO = "no"  # Not downloadable
    FREE = "free"  # Free download
    STORE = "store"  # Purchase required


class LicenseTypeEnum(graphene.Enum):
    # Personal licenses
    PERSONAL = "personal"  # Personal use only
    PERSONAL_COMMERCIAL = "personal_commercial"  # Personal & commercial use

    # Editorial licenses
    EDITORIAL = "editorial"  # Editorial use only

    # Royalty-free licenses
    ROYALTY_FREE_STANDARD = "royalty_free_standard"  # Standard royalty-free
    ROYALTY_FREE_EXTENDED = "royalty_free_extended"  # Extended royalty-free

    # Creative Commons
    CC_BY = "cc_by"  # Attribution
    CC_BY_SA = "cc_by_sa"  # Attribution-ShareAlike
    CC_BY_ND = "cc_by_nd"  # Attribution-NoDerivs
    CC_BY_NC = "cc_by_nc"  # Attribution-NonCommercial
    CC_BY_NC_SA = "cc_by_nc_sa"  # Attribution-NonCommercial-ShareAlike
    CC_BY_NC_ND = "cc_by_nc_nd"  # Attribution-NonCommercial-NoDerivs
    CC0 = "cc0"  # Public Domain

    # Custom
    CUSTOM = "custom"  # Custom license


# Licensing types

class LicenseDetailsType(graphene.ObjectType):
    license_type = graphene.Field(LicenseTypeEnum, required=True)
    custom_license_text = graphene.String()  # For custom licenses
    attribution_required = graphene.Boolean(required=True)
    commercial_use_allowed = graphene.Boolean(required=True)
    modifications_allowed = graphene.Boolean(required=True)
    redistribution_allowed = graphene.Boolean(required=True)
    restrictions = graphene.List(graphene.String)  # List of restrictions


class LicenseDetailsInput(graphene.InputObjectType):
    license_type = graphene.Field(LicenseTypeEnum, required=True)
    custom_license_text = graphene.String()
    attribution_required = graphene.Boolean(default_value=False)
    commercial_use_allowed = graphene.Boolean(default_value=False)
    modifications_allowed = graphene.Boolean(default_value=False)
    redistribution_allowed = graphene.Boolean(default_value=False)
    restrictions = graphene.List(graphene.String)


# Helper functions

def get_dynamodb_table():
    dynamodb_resource = boto3.resource(
        "dynamodb",
        endpoint_url=settings.AWS_DYNAMODB_ENDPOINT_URL,
        aws_access_key_id=settings.AWS_ACCESS_KEY_ID or "test",
        aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY or "test",
        region_name=settings.AWS_DYNAMODB_REGION,
    )
    return dynamodb_resource.Table(settings.AWS_DYNAMODB_TABLE)


def get_asset_metrics_table():
    dynamodb_resource = boto3.resource(
        "dynamodb",
        endpoint_url=settings.AWS_DYNAMODB_ENDPOINT_URL,
        aws_access_key_id=settings.AWS_ACCESS_KEY_ID or "test",
        aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY or "test",
        region_name=settings.AWS_DYNAMODB_REGION,
    )
    return dynamodb_resource.Table("asset_metrics")


def get_asset_events_table():
    dynamodb_resource = boto3.resource(
        "dynamodb",
        endpoint_url=settings.AWS_DYNAMODB_ENDPOINT_URL,
        aws_access_key_id=settings.AWS_ACCESS_KEY_ID or "test",
        aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY or "test",
        region_name=settings.AWS_DYNAMODB_REGION,
    )
    return dynamodb_resource.Table("asset_events")

def get_comments_table():
    dynamodb_resource = boto3.resource(
        "dynamodb",
        endpoint_url=settings.AWS_DYNAMODB_ENDPOINT_URL,
        aws_access_key_id=settings.AWS_ACCESS_KEY_ID or "test",
        aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY or "test",
        region_name=settings.AWS_DYNAMODB_REGION,
    )
    return dynamodb_resource.Table("Comments")


def _determine_file_type(filename, content_type, explicit_purpose=None):
    if explicit_purpose:
        return explicit_purpose.lower()

    ext = filename.lower().rsplit(".", 1)[-1]
    if ext in {"glb", "gltf", "obj", "fbx", "blend", "max", "ma", "mb", "dae", "x3d"}:
        return "model"
    if ext in {"hdr", "exr"}:
        return "hdri"
    if ext in {"jpg", "jpeg", "png", "gif", "webp", "tga", "bmp"}:
        return "texture"
    if ext in {"rig", "chr", "fbx"}:
        return "rig"
    return "other"

def sanitize_content(text: str) -> str:
    try:
        import bleach
        return bleach.clean(text, tags=[], strip=True)
    except Exception:
        return text.replace("<", "&lt;").replace(">", "&gt;")


def _encode_cursor(created_at: str, comment_id: str) -> str:
    return base64.b64encode(f"{created_at}::{comment_id}".encode()).decode()


def _decode_cursor(cursor: str):
    try:
        decoded = base64.b64decode(cursor.encode()).decode()
        created_at, comment_id = decoded.split("::", 1)
        return created_at, comment_id
    except Exception:
        return None

def broadcast_comment_update(
    asset_id: str, mutation_type: str, comment_data=None, deleted_comment_id=None
):
    """Broadcast comment updates to WebSocket subscribers"""
    channel_layer = get_channel_layer()
    if channel_layer:
        room_group_name = f"comments_{asset_id}"

        data = {
            "mutation_type": mutation_type,
            "asset_id": asset_id,
        }

        if comment_data:
            data["comment"] = comment_data

        if deleted_comment_id:
            data["deleted_comment_id"] = deleted_comment_id

        async_to_sync(channel_layer.group_send)(
            room_group_name, {"type": "comment_message", "data": data}
        )

def broadcast_asset_update(user_id: str, asset_data):
    """Broadcast asset updates to WebSocket subscribers"""
    channel_layer = get_channel_layer()
    if channel_layer:
        room_group_name = f"assets_{user_id}"

        async_to_sync(channel_layer.group_send)(
            room_group_name,
            {
                "type": "asset_update",
                "data": {
                    "mutation_type": "CREATE",
                    "asset": asset_data,
                }
            }
        )

# ─── FILE TYPE ─────────────────────────────────────────────────

class FileType(graphene.ObjectType):
    file_id = graphene.String(required=True)
    name = graphene.String(required=True)
    original_name = graphene.String(required=True)
    file_type = graphene.String(required=True)
    content_type = graphene.String(required=True)
    size = graphene.Int(required=True)
    s3_key = graphene.String(required=True)
    s3_bucket = graphene.String(required=True)
    uploaded_at = graphene.String(required=True)
    is_primary = graphene.Boolean(required=True)
    download_url = graphene.String()

    def resolve_download_url(self, info):
        s3 = boto3.client(
            "s3",
            endpoint_url=settings.AWS_S3_ENDPOINT_URL,
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID or "test",
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY or "test",
            region_name=settings.AWS_S3_REGION_NAME,
        )
        try:
            bucket = (
                getattr(self, "s3_bucket", None) or self.get("s3_bucket")
                if hasattr(self, "get")
                else getattr(self, "s3_bucket")
            )
            key = (
                getattr(self, "s3_key", None) or self.get("s3_key")
                if hasattr(self, "get")
                else getattr(self, "s3_key")
            )

            return s3.generate_presigned_url(
                "get_object",
                Params={"Bucket": bucket, "Key": key},
                ExpiresIn=3600 * 24 * 7,
            )
        except (botocore.exceptions.ClientError, AttributeError, TypeError):
            return None


def _can_download(asset, info):
    if getattr(asset, "download_type", None) == "free":
        return True
    try:
        user = authenticate_request(info.context)
    except AuthError:
        return False
    return bool(
        user
        and (str(user.id) == getattr(asset, "uploaded_by", None) or user.is_staff)
    )


class PluginReleaseType(graphene.ObjectType):
    """Public release metadata. The S3 key is deliberately not a field."""

    version = graphene.String(required=True)
    max_version = graphene.Int(required=True)
    sha256 = graphene.String(required=True)
    size = graphene.Int(required=True)


class AssetType(graphene.ObjectType):
    asset_id = graphene.String(required=True)
    title = graphene.String(required=True)
    description = graphene.String()
    format = graphene.String()
    poly_count = graphene.Int()
    resolution = graphene.String()
    texture_type = graphene.String()
    environment_type = graphene.String()
    dynamic_range = graphene.String()
    rig_type = graphene.String()
    bone_count = graphene.String()
    uv_status = graphene.String()
    status = graphene.String()
    uploaded_by = graphene.String()
    uploaded_at = graphene.String()
    updated_at = graphene.String()
    is_published = graphene.Boolean()
    price = graphene.Float()
    tags = graphene.List(graphene.String)
    category = graphene.String()
    files = graphene.List(FileType)
    total_files = graphene.Int()
    main_model_file = graphene.Field(FileType)
    preview_image = graphene.Field(FileType)
    asset_type = graphene.String()

    # Plugin fields
    slug = graphene.String()
    org_slug = graphene.String()
    releases = graphene.List(PluginReleaseType)

    # Licensing fields
    download_type = graphene.Field(DownloadTypeEnum)
    license_details = graphene.Field(LicenseDetailsType)

    def resolve_total_files(self, info):
        return len(self.files or [])

    def resolve_main_model_file(self, info):
        if not self.files:
            return None
        for f in self.files:
            file_type = f.get("file_type") if isinstance(f, dict) else f.file_type
            is_primary = f.get("is_primary") if isinstance(f, dict) else f.is_primary

            if file_type == "model" and is_primary:
                return FileType(**f) if isinstance(f, dict) else f
        for f in self.files:
            file_type = f.get("file_type") if isinstance(f, dict) else f.file_type
            if file_type == "model":
                return FileType(**f) if isinstance(f, dict) else f
        return None

    def resolve_preview_image(self, info):
        pv = self.preview_image
        return FileType(**pv) if pv else None

    def resolve_files(self, info):
        if not self.files or not _can_download(self, info):
            return []
        return [FileType(**f) if isinstance(f, dict) else f for f in self.files]

    def resolve_download_type(self, info):
        return self.download_type or None

    def resolve_license_details(self, info):
        ld = self.license_details
        return LicenseDetailsType(**ld) if ld else None

    def resolve_poly_count(self, info):
        v = getattr(self, "poly_count", None)
        try:
            return int(v) if v not in (None, "") else None
        except (TypeError, ValueError):
            return None


class FileUploadInput(graphene.InputObjectType):
    filename = graphene.String(required=True)
    content_type = graphene.String(required=True)
    size = graphene.Int(required=True)
    is_primary = graphene.Boolean(default_value=False)
    purpose = graphene.String(required=True)


# Mutations

class GenerateAssetUploadUrlsMutation(relay.ClientIDMutation):
    class Input:
        title = graphene.String(required=True)
        description = graphene.String()
        format = graphene.String()
        asset_type = graphene.String(required=True)
        poly_count = graphene.Int()
        resolution = graphene.String()
        category = graphene.String()
        tags = graphene.List(graphene.String)
        files = graphene.List(FileUploadInput, required=True)
        preview_image = FileUploadInput(required=True)
        texture_type = graphene.String()  # For textures: diffuse, normal, etc.
        environment_type = graphene.String()  # For HDRI: indoor, outdoor, etc.
        dynamic_range = graphene.String()  # For HDRI: 8-bit, 16-bit, 32-bit
        rig_type = graphene.String()  # For rigs: biped, quadruped, etc.
        bone_count = graphene.String()  # For rigs: simple, standard, complex
        uv_status = graphene.String()  # For models: unwrapped, overlapping, none

    asset_id = graphene.String()
    upload_urls = graphene.List(graphene.String)
    file_keys = graphene.List(graphene.String)
    error = graphene.String()
    preview_upload_url = graphene.String()
    preview_file_key = graphene.String()

    @role_required_gql("ARTIST")
    def mutate_and_get_payload(self, info, **inputs):
        user = info.context.user
        if not user or not user.is_authenticated:
            raise GraphQLError("Authentication required.")

        preview_input = inputs.pop("preview_image", None)
        files_input = inputs.get("files")
        if not files_input:
            return GenerateAssetUploadUrlsMutation(
                error="At least one file is required"
            )

        asset_id = str(uuid.uuid4())
        now_iso = datetime.datetime.utcnow().isoformat()

        item = {
            "asset_id": asset_id,
            "title": inputs["title"],
            "description": inputs.get("description", ""),
            "format": inputs.get("format", ""),
            "texture_type": inputs.get("texture_type", ""),
            "environment_type": inputs.get("environment_type", ""),
            "dynamic_range": inputs.get("dynamic_range", ""),
            "rig_type": inputs.get("rig_type", ""),
            "bone_count": inputs.get("bone_count", ""),
            "uv_status": inputs.get("uv_status", ""),
            "asset_type": inputs["asset_type"],
            "poly_count": inputs.get("poly_count"),
            "resolution": inputs.get("resolution", "na"),
            "category": inputs.get("category", ""),
            "tags": inputs.get("tags", []),
            "status": "uploaded",
            "uploaded_by": str(user.id),
            "uploaded_at": now_iso,
            "updated_at": now_iso,
            "is_published": False,
            "preview_image": {},
            "download_type": "no",  # Default to not downloadable
            "license_details": {},  # Empty license details
        }

        table = get_dynamodb_table()
        try:
            table.put_item(Item=item)
        except botocore.exceptions.ClientError as e:
            return GenerateAssetUploadUrlsMutation(
                error=f"DynamoDB put_item error: {e}"
            )

        upload_urls = []
        file_keys = []
        files_list = []

        s3 = boto3.client(
            "s3",
            endpoint_url=settings.AWS_S3_ENDPOINT_URL,
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID or "test",
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY or "test",
            region_name=settings.AWS_S3_REGION_NAME,
        )
        bucket_name = settings.AWS_STORAGE_BUCKET_NAME
        base_path = f"models/{user.id}/{asset_id}/"

        for fin in files_input:
            filename = fin.filename
            content_type = fin.content_type
            size = fin.size
            is_primary = fin.is_primary

            subdir = fin.purpose.lower()
            file_id = str(uuid.uuid4())
            uploaded_at = datetime.datetime.utcnow().isoformat()
            s3_key = f"{base_path}{subdir}/{filename}"
            file_type = _determine_file_type(filename, content_type, fin.purpose)

            file_dict = {
                "file_id": file_id,
                "name": filename,
                "original_name": filename,
                "file_type": file_type,
                "content_type": content_type,
                "size": size,
                "s3_key": s3_key,
                "s3_bucket": bucket_name,
                "uploaded_at": uploaded_at,
                "is_primary": is_primary,
            }
            files_list.append(file_dict)

            try:
                presigned = s3.generate_presigned_url(
                    "put_object",
                    Params={
                        "Bucket": bucket_name,
                        "Key": s3_key,
                        "ContentType": content_type,
                    },
                    ExpiresIn=3600,
                )
            except botocore.exceptions.ClientError as e:
                return GenerateAssetUploadUrlsMutation(error=f"S3 presign error: {e}")

            upload_urls.append(presigned)
            file_keys.append(s3_key)

        preview_key = f"models/{user.id}/{asset_id}/preview/{preview_input.filename}"
        presigned_preview = s3.generate_presigned_url(
            "put_object",
            Params={
                "Bucket": bucket_name,
                "Key": preview_key,
                "ContentType": preview_input.content_type,
            },
            ExpiresIn=3600,
        )
        preview_dict = {
            "file_id": str(uuid.uuid4()),
            "name": preview_input.filename,
            "original_name": preview_input.filename,
            "file_type": "image",
            "content_type": preview_input.content_type,
            "size": preview_input.size,
            "s3_key": preview_key,
            "s3_bucket": bucket_name,
            "uploaded_at": now_iso,
            "is_primary": True,
        }

        try:
            table.update_item(
                Key={"asset_id": asset_id},
                UpdateExpression="SET files = :f, preview_image = :p, updated_at = :u",
                ExpressionAttributeValues={
                    ":f": files_list,
                    ":p": preview_dict,
                    ":u": datetime.datetime.utcnow().isoformat(),
                },
            )
        except botocore.exceptions.ClientError as e:
            return GenerateAssetUploadUrlsMutation(
                error=f"Update DynamoDB files error: {e}"
            )

        return GenerateAssetUploadUrlsMutation(
            asset_id=asset_id,
            upload_urls=upload_urls,
            file_keys=file_keys,
            preview_upload_url=presigned_preview,
            preview_file_key=preview_key,
        )


class CompleteAssetUploadMutation(relay.ClientIDMutation):
    class Input:
        asset_id = graphene.String(required=True)

    asset = graphene.Field(AssetType)
    success = graphene.Boolean()
    error = graphene.String()

    @login_required_gql
    def mutate_and_get_payload(self, info, asset_id):
        user = info.context.user
        if not user or not user.is_authenticated:
            raise GraphQLError("Authentication required.")

        table = get_dynamodb_table()
        try:
            resp = table.get_item(Key={"asset_id": asset_id})
            item = resp.get("Item")
            if not item or item.get("uploaded_by") != str(user.id):
                return CompleteAssetUploadMutation(
                    success=False, error="Asset not found or not yours."
                )
        except botocore.exceptions.ClientError as e:
            return CompleteAssetUploadMutation(
                success=False, error=f"DynamoDB get_item error: {e}"
            )

        s3 = boto3.client(
            "s3",
            endpoint_url=settings.AWS_S3_ENDPOINT_URL,
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID or "test",
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY or "test",
            region_name=settings.AWS_S3_REGION_NAME,
        )
        verified = 0
        for f in item.get("files", []):
            try:
                s3.head_object(Bucket=f["s3_bucket"], Key=f["s3_key"])
                verified += 1
            except botocore.exceptions.ClientError:
                pass

        if verified == 0:
            return CompleteAssetUploadMutation(
                success=False, error="No uploaded files found in S3"
            )

        try:
            table.update_item(
                Key={"asset_id": asset_id},
                UpdateExpression="SET #st = :s, updated_at = :u",
                ExpressionAttributeNames={"#st": "status"},
                ExpressionAttributeValues={
                    ":s": "completed",
                    ":u": datetime.datetime.utcnow().isoformat(),
                },
            )
        except botocore.exceptions.ClientError as e:
            return CompleteAssetUploadMutation(
                success=False, error=f"Update DynamoDB status error: {e}"
            )

        try:
            resp = table.get_item(Key={"asset_id": asset_id})
            updated_item = resp.get("Item")

            # Broadcast the update via WebSocket
            if updated_item:
                broadcast_asset_update(
                    str(user.id),
                    updated_item
                )

            return CompleteAssetUploadMutation(
                asset=AssetType(**updated_item), success=True
            )
        except botocore.exceptions.ClientError as e:
            return CompleteAssetUploadMutation(
                success=False, error=f"Failed to fetch updated asset: {e}"
            )


class SetAssetLicensingMutation(relay.ClientIDMutation):
    """Set or update licensing information for an asset"""

    class Input:
        asset_id = graphene.String(required=True)
        download_type = graphene.Field(DownloadTypeEnum, required=True)
        license_details = LicenseDetailsInput(required=True)

    asset = graphene.Field(AssetType)
    success = graphene.Boolean()
    error = graphene.String()

    @role_required_gql("ARTIST")
    def mutate_and_get_payload(self, info, asset_id, download_type, license_details):
        user = info.context.user
        if not user or not user.is_authenticated:
            raise GraphQLError("Authentication required.")

        table = get_dynamodb_table()
        try:
            resp = table.get_item(Key={"asset_id": asset_id})
            item = resp.get("Item")
            if not item or item.get("uploaded_by") != str(user.id):
                return SetAssetLicensingMutation(
                    success=False, error="Asset not found or not yours."
                )
        except botocore.exceptions.ClientError as e:
            return SetAssetLicensingMutation(
                success=False, error=f"DynamoDB get_item error: {e}"
            )


        download_type_value = download_type.value if hasattr(download_type, 'value') else str(download_type)
        license_type_value = license_details.license_type.value if hasattr(license_details.license_type,
                                                                           'value') else str(
            license_details.license_type)

        # Convert license_details to dict
        license_dict = {
            "license_type": license_type_value,
            "custom_license_text": license_details.custom_license_text or "",
            "attribution_required": license_details.attribution_required,
            "commercial_use_allowed": license_details.commercial_use_allowed,
            "modifications_allowed": license_details.modifications_allowed,
            "redistribution_allowed": license_details.redistribution_allowed,
            "restrictions": license_details.restrictions or [],
        }

        try:
            table.update_item(
                Key={"asset_id": asset_id},
                UpdateExpression="SET download_type = :dt, license_details = :ld, updated_at = :u",
                ExpressionAttributeValues={
                    ":dt": download_type_value,
                    ":ld": license_dict,
                    ":u": datetime.datetime.utcnow().isoformat(),
                },
            )
        except botocore.exceptions.ClientError as e:
            return SetAssetLicensingMutation(
                success=False, error=f"Update DynamoDB licensing error: {e}"
            )

        try:
            resp = table.get_item(Key={"asset_id": asset_id})
            updated_item = resp.get("Item")
            return SetAssetLicensingMutation(
                asset=AssetType(**updated_item), success=True
            )
        except botocore.exceptions.ClientError as e:
            return SetAssetLicensingMutation(
                success=False, error=f"Failed to fetch updated asset: {e}"
            )


class PublishAssetMutation(relay.ClientIDMutation):
    class Input:
        asset_id = graphene.String(required=True)
        price = graphene.Float()

    asset = graphene.Field(AssetType)
    success = graphene.Boolean()
    error = graphene.String()

    @role_required_gql("ARTIST")
    def mutate_and_get_payload(self, info, asset_id, price=None):
        user = info.context.user
        if not user or not user.is_authenticated:
            raise GraphQLError("Authentication required.")

        table = get_dynamodb_table()
        try:
            resp = table.get_item(Key={"asset_id": asset_id})
            item = resp.get("Item")
            if not item or item.get("uploaded_by") != str(user.id):
                return PublishAssetMutation(
                    success=False, error="Asset not found or not yours."
                )
            if item.get("status") != "uploaded":
                return PublishAssetMutation(
                    success=False, error="Asset not ready for publishing."
                )

            # Validate licensing is set
            download_type = item.get("download_type", "no")
            if download_type in ["no", "NO"]:
                return PublishAssetMutation(
                    success=False, error="Please set licensing information before publishing."
                )

            # If store type, price is required
            if download_type == "store" and not price:
                return PublishAssetMutation(
                    success=False, error="Price is required for store downloads."
                )

            # Validate license details exist
            license_details = item.get("license_details", {})
            if not license_details or not license_details.get("license_type"):
                return PublishAssetMutation(
                    success=False, error="Please set license details before publishing."
                )

        except botocore.exceptions.ClientError as e:
            return PublishAssetMutation(
                success=False, error=f"DynamoDB get_item error: {e}"
            )

        expr_names = {"#pub": "is_published", "#st": "status"}
        expr_vals = {
            ":p": True,
            ":s": "published",
            ":u": datetime.datetime.utcnow().isoformat(),
        }
        upd_expr = "SET #pub = :p, #st = :s, updated_at = :u"

        if price is not None:
            price_dec = Decimal(str(price))
            expr_names["#pr"] = "price"
            expr_vals[":pr"] = price_dec
            upd_expr += ", #pr = :pr"

        try:
            table.update_item(
                Key={"asset_id": asset_id},
                UpdateExpression=upd_expr,
                ExpressionAttributeNames=expr_names,
                ExpressionAttributeValues=expr_vals,
            )
        except botocore.exceptions.ClientError as e:
            return PublishAssetMutation(
                success=False, error=f"Update DynamoDB publish error: {e}"
            )

        try:
            resp = table.get_item(Key={"asset_id": asset_id})
            updated_item = resp.get("Item")
            if not updated_item:
                return PublishAssetMutation(
                    success=False, error="Failed to fetch updated asset"
                )

            return PublishAssetMutation(asset=AssetType(**updated_item), success=True)
        except botocore.exceptions.ClientError as e:
            return PublishAssetMutation(
                success=False, error=f"Failed to fetch updated asset: {e}"
            )


class DeleteAssetFileMutation(relay.ClientIDMutation):
    class Input:
        asset_id = graphene.String(required=True)
        file_id = graphene.String(required=True)

    success = graphene.Boolean()
    error = graphene.String()

    @login_required_gql
    def mutate_and_get_payload(self, info, asset_id, file_id):
        user = info.context.user
        if not user or not user.is_authenticated:
            raise GraphQLError("Authentication required.")

        table = get_dynamodb_table()
        try:
            resp = table.get_item(Key={"asset_id": asset_id})
            item = resp.get("Item")
            if not item or item.get("uploaded_by") != str(user.id):
                return DeleteAssetFileMutation(
                    success=False, error="Asset not found or not yours."
                )
        except botocore.exceptions.ClientError as e:
            return DeleteAssetFileMutation(
                success=False, error=f"DynamoDB get_item error: {e}"
            )

        files_list = item.get("files", [])
        file_to_delete = None
        for f in files_list:
            if f["file_id"] == file_id:
                file_to_delete = f
                break
        if not file_to_delete:
            return DeleteAssetFileMutation(success=False, error="File not found.")

        s3 = boto3.client(
            "s3",
            endpoint_url=settings.AWS_S3_ENDPOINT_URL,
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID or "test",
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY or "test",
            region_name=settings.AWS_S3_REGION_NAME,
        )
        try:
            s3.delete_object(
                Bucket=file_to_delete["s3_bucket"], Key=file_to_delete["s3_key"]
            )
        except botocore.exceptions.ClientError:
            pass

        new_files = [f for f in files_list if f["file_id"] != file_id]
        try:
            table.update_item(
                Key={"asset_id": asset_id},
                UpdateExpression="SET files = :f, updated_at = :u",
                ExpressionAttributeValues={
                    ":f": new_files,
                    ":u": datetime.datetime.utcnow().isoformat(),
                },
            )
        except botocore.exceptions.ClientError as e:
            return DeleteAssetFileMutation(
                success=False, error=f"Update DynamoDB files error: {e}"
            )

        return DeleteAssetFileMutation(success=True)


class AnalysisResultType(graphene.ObjectType):
    json = graphene.JSONString()


class AssetMetricsType(graphene.ObjectType):
    asset_id = graphene.String(required=True)
    metric_date = graphene.String(required=True)
    views = graphene.Int()
    likes = graphene.Int()
    downloads = graphene.Int()
    purchases = graphene.Int()
    revenue = graphene.Float()
    search_impressions = graphene.Int()
    conversion_rate = graphene.Float()


class AssetAnalyticsType(graphene.ObjectType):
    total_views = graphene.Int()
    total_likes = graphene.Int()
    total_downloads = graphene.Int()
    total_purchases = graphene.Int()
    total_revenue = graphene.Float()
    daily_metrics = graphene.List(AssetMetricsType)
    performance_score = graphene.Float()

class CommentType(graphene.ObjectType):
    comment_id = graphene.String(required=True)
    asset_id = graphene.String(required=True)
    user_id = graphene.String()
    authorDisplayName = graphene.String()
    content = graphene.String()
    created_at = graphene.String()
    edited_at = graphene.String()
    parent_id = graphene.String()
    status = graphene.String()
    reports = graphene.List(graphene.String)


class PageInfoType(graphene.ObjectType):
    has_next_page = graphene.Boolean(required=True)
    end_cursor = graphene.String()


class CommentEdge(graphene.ObjectType):
    node = graphene.Field(CommentType, required=True)
    cursor = graphene.String(required=True)


class CommentConnection(graphene.ObjectType):
    edges = graphene.List(CommentEdge, required=True)
    page_info = graphene.Field(PageInfoType, required=True)


# Add input types
class CreateCommentInput(graphene.InputObjectType):
    asset_id = graphene.String(required=True)
    content = graphene.String(required=True)
    authorDisplayName = graphene.String(required=True)
    parent_id = graphene.String()


class UpdateCommentInput(graphene.InputObjectType):
    comment_id = graphene.String(required=True)
    content = graphene.String(required=True)


class DeleteCommentInput(graphene.InputObjectType):
    comment_id = graphene.String(required=True)


class ReportCommentInput(graphene.InputObjectType):
    comment_id = graphene.String(required=True)
    reason = graphene.String()

class AnalyzeAssetMutation(relay.ClientIDMutation):
    class Input:
        asset_id = graphene.String(required=True)

    result = graphene.Field(AnalysisResultType)
    success = graphene.Boolean()
    error = graphene.String()

    @login_required_gql
    def mutate_and_get_payload(self, info, asset_id):
        user = info.context.user
        table = get_dynamodb_table()
        try:
            resp = table.get_item(Key={"asset_id": asset_id})
            item = resp.get("Item")
            if not item or item.get("uploaded_by") != str(user.id):
                return AnalyzeAssetMutation(success=False, error="Asset not found")
        except Exception as e:
            return AnalyzeAssetMutation(success=False, error=str(e))

        files = item.get("files", [])
        model_files = [f for f in files if f["file_type"] == "model"]
        if not model_files:
            return AnalyzeAssetMutation(success=False, error="No model file found")
        model_s3_key = model_files[0]["s3_key"]
        bucket = model_files[0]["s3_bucket"]

        s3 = boto3.client(
            "s3",
            endpoint_url=settings.AWS_S3_ENDPOINT_URL,
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID or "test",
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY or "test",
            region_name=settings.AWS_S3_REGION_NAME,
        )
        tmp = tempfile.NamedTemporaryFile(
            suffix=os.path.splitext(model_s3_key)[1], delete=False
        )
        try:
            s3.download_file(bucket, model_s3_key, tmp.name)
        except Exception as e:
            return AnalyzeAssetMutation(success=False, error=f"S3 download error: {e}")

        try:
            analyzer = OBJAnalyzer(tmp.name)
            analysis = analyzer.analyze()
        except Exception as e:
            return AnalyzeAssetMutation(success=False, error=f"Analysis failed: {e}")
        finally:
            tmp.close()
            os.unlink(tmp.name)

        try:
            table.update_item(
                Key={"asset_id": asset_id},
                UpdateExpression="SET analysis = :a, updated_at = :u",
                ExpressionAttributeValues={
                    ":a": analysis,
                    ":u": datetime.datetime.utcnow().isoformat(),
                },
            )
        except Exception:
            pass

        return AnalyzeAssetMutation(
            success=True, result=AnalysisResultType(json=analysis)
        )


class RecordAssetEventMutation(relay.ClientIDMutation):
    class Input:
        asset_id = graphene.String(required=True)
        event_type = graphene.String(required=True)
        user_id = graphene.String()
        metadata = graphene.JSONString()

    success = graphene.Boolean()
    error = graphene.String()

    def mutate_and_get_payload(
            self, info, asset_id, event_type, user_id=None, metadata=None
    ):
        import time

        event_id = f"evt_{int(time.time())}_{uuid.uuid4().hex[:8]}"
        timestamp = datetime.datetime.utcnow().isoformat()

        event_item = {
            "event_id": event_id,
            "asset_id": asset_id,
            "event_type": event_type,
            "timestamp": timestamp,
        }

        if user_id:
            event_item["user_id"] = user_id
        if metadata:
            event_item["metadata"] = metadata

        events_table = get_asset_events_table()
        try:
            events_table.put_item(Item=event_item)
            return RecordAssetEventMutation(success=True)
        except Exception as e:
            return RecordAssetEventMutation(success=False, error=str(e))


class DeleteAssetMutation(relay.ClientIDMutation):
    class Input:
        asset_id = graphene.String(required=True)

    success = graphene.Boolean()
    error = graphene.String()

    @login_required_gql
    def mutate_and_get_payload(self, info, asset_id):
        user = info.context.user
        if not user or not user.is_authenticated:
            raise GraphQLError("Authentication required.")

        table = get_dynamodb_table()
        try:
            resp = table.get_item(Key={"asset_id": asset_id})
            item = resp.get("Item")
            if not item or item.get("uploaded_by") != str(user.id):
                return DeleteAssetMutation(
                    success=False, error="Asset not found or not yours."
                )
        except botocore.exceptions.ClientError as e:
            return DeleteAssetMutation(
                success=False, error=f"DynamoDB get_item error: {e}"
            )

        s3 = boto3.client(
            "s3",
            endpoint_url=settings.AWS_S3_ENDPOINT_URL,
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID or "test",
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY or "test",
            region_name=settings.AWS_S3_REGION_NAME,
        )

        files_list = item.get("files", [])
        for f in files_list:
            try:
                s3.delete_object(Bucket=f["s3_bucket"], Key=f["s3_key"])
            except botocore.exceptions.ClientError:
                pass

        try:
            metrics_table = get_asset_metrics_table()
            response = metrics_table.query(
                KeyConditionExpression=boto3.dynamodb.conditions.Key("asset_id").eq(
                    asset_id
                )
            )
            metrics = response.get("Items", [])

            for metric in metrics:
                metrics_table.delete_item(
                    Key={"asset_id": asset_id, "metric_date": metric["metric_date"]}
                )
        except Exception:
            pass

        try:
            events_table = get_asset_events_table()
            response = events_table.scan(
                FilterExpression=boto3.dynamodb.conditions.Attr("asset_id").eq(asset_id)
            )
            events = response.get("Items", [])

            for event in events:
                events_table.delete_item(Key={"event_id": event["event_id"]})
        except Exception:
            pass

        try:
            table.delete_item(Key={"asset_id": asset_id})
        except botocore.exceptions.ClientError as e:
            return DeleteAssetMutation(
                success=False, error=f"Failed to delete asset: {e}"
            )

        return DeleteAssetMutation(success=True)

class CreateCommentMutation(relay.ClientIDMutation):
    class Input:
        asset_id = graphene.String(required=True)
        content = graphene.String(required=True)
        authorDisplayName = graphene.String(required=True)
        parent_id = graphene.String()

    comment = graphene.Field(CommentType)
    success = graphene.Boolean()
    error = graphene.String()

    @login_required_gql
    def mutate_and_get_payload(self, info, asset_id, content, authorDisplayName, parent_id=None):
        user = info.context.user
        if not user or not user.is_authenticated:
            return CreateCommentMutation(success=False, error="Authentication required")

        content = (content or "").strip()
        authorDisplayName = authorDisplayName or "Guest"
        if not content:
            return CreateCommentMutation(success=False, error="Comment content cannot be empty.")

        if len(content) > 5000:
            return CreateCommentMutation(success=False, error="Comment too long.")

        safe_content = sanitize_content(content)

        assets_table = get_dynamodb_table()
        try:
            resp = assets_table.get_item(Key={"asset_id": asset_id})
            asset_item = resp.get("Item")
            if not asset_item:
                return CreateCommentMutation(success=False, error="Asset not found.")
            if not asset_item.get("is_published", False):
                return CreateCommentMutation(success=False, error="Cannot comment on unpublished asset.")
        except Exception as e:
            return CreateCommentMutation(success=False, error=f"Database error: {e}")

        comment_id = str(uuid.uuid4())
        now_iso = datetime.datetime.utcnow().isoformat()
        comment_item = {
            "commentId": comment_id,
            "assetId": asset_id,
            "userId": str(user.id),
            "authorDisplayName": authorDisplayName,
            "content": safe_content,
            "createdAt": now_iso,
            "editedAt": None,
            "parentId": parent_id or None,
            "status": "visible",
            "reports": [],
        }

        comments_table = get_comments_table()
        try:
            comments_table.put_item(Item=comment_item)
        except Exception as e:
            return CreateCommentMutation(success=False, error=f"Failed to create comment: {e}")

        comment_node = CommentType(
            comment_id=comment_id,
            asset_id=asset_id,
            user_id=str(user.id),
            authorDisplayName=authorDisplayName,
            content=safe_content,
            created_at=now_iso,
            edited_at=None,
            parent_id=parent_id,
            status="visible",
            reports=[],
        )

        broadcast_comment_update(
            asset_id=asset_id,
            mutation_type="CREATE",
            comment_data={
                "comment_id": comment_id,
                "asset_id": asset_id,
                "user_id": str(user.id),
                "authorDisplayName": authorDisplayName,
                "content": safe_content,
                "createdAt": now_iso,
                "edited_at": None,
                "parent_id": parent_id,
                "status": "visible",
                "reports": [],
            },
        )

        return CreateCommentMutation(comment=comment_node, success=True)


class UpdateCommentMutation(relay.ClientIDMutation):
    class Input:
        comment_id = graphene.String(required=True)
        content = graphene.String(required=True)

    comment = graphene.Field(CommentType)
    success = graphene.Boolean()
    error = graphene.String()

    @login_required_gql
    def mutate_and_get_payload(self, info, comment_id, content):
        user = info.context.user
        if not user or not user.is_authenticated:
            return UpdateCommentMutation(success=False, error="Authentication required")

        comments_table = get_comments_table()

        try:
            resp = comments_table.get_item(Key={"commentId": comment_id})
            item = resp.get("Item")
            if not item:
                return UpdateCommentMutation(success=False, error="Comment not found.")
            if item.get("userId") != str(user.id):
                return UpdateCommentMutation(success=False, error="Not authorized.")
        except botocore.exceptions.ClientError as e:
            return UpdateCommentMutation(success=False, error=f"DynamoDB get_item error: {e}")

        safe_content = sanitize_content(content)
        edited_at = datetime.datetime.utcnow().isoformat()

        try:
            comments_table.update_item(
                Key={"commentId": comment_id},
                UpdateExpression="SET content = :c, editedAt = :e",
                ExpressionAttributeValues={":c": safe_content, ":e": edited_at},
            )
        except botocore.exceptions.ClientError as e:
            return UpdateCommentMutation(success=False, error=f"Update failed: {e}")

        updated_node = CommentType(
            comment_id=comment_id,
            asset_id=item.get("assetId"),
            user_id=item.get("userId"),
            authorDisplayName=item.get("authorDisplayName"),
            content=safe_content,
            created_at=item.get("createdAt"),
            edited_at=edited_at,
            parent_id=item.get("parentId"),
            status=item.get("status"),
            reports=item.get("reports", []),
        )

        broadcast_comment_update(
            asset_id=item.get("assetId"),
            mutation_type="UPDATE",
            comment_data={
                "comment_id": comment_id,
                "commentId": comment_id,
                "asset_id": item.get("assetId"),
                "user_id": item.get("userId"),
                "userId": item.get("userId"),
                "authorDisplayName": item.get("authorDisplayName"),
                "content": safe_content,
                "created_at": item.get("createdAt"),
                "createdAt": item.get("createdAt"),
                "edited_at": edited_at,
                "editedAt": edited_at,
                "parent_id": item.get("parentId"),
                "parentId": item.get("parentId"),
                "status": item.get("status"),
                "reports": item.get("reports", []),
            },
        )

        return UpdateCommentMutation(comment=updated_node, success=True)


class DeleteCommentMutation(relay.ClientIDMutation):
    class Input:
        comment_id = graphene.String(required=True)

    success = graphene.Boolean()
    deleted_comment_id = graphene.String()
    error = graphene.String()

    @login_required_gql
    def mutate_and_get_payload(self, info, comment_id):
        user = info.context.user
        if not user or not user.is_authenticated:
            return DeleteCommentMutation(success=False, error="Authentication required")

        comments_table = get_comments_table()

        try:
            resp = comments_table.get_item(Key={"commentId": comment_id})
            item = resp.get("Item")
            if not item:
                return DeleteCommentMutation(success=False, error="Comment not found.")
            if item.get("userId") != str(user.id):
                return DeleteCommentMutation(success=False, error="Not authorized to delete this comment.")
        except Exception as e:
            return DeleteCommentMutation(success=False, error=f"Database error: {e}")

        asset_id = item.get("assetId")

        deleted_at = datetime.datetime.utcnow().isoformat()
        try:
            comments_table.update_item(
                Key={"commentId": comment_id},
                UpdateExpression="SET #st = :s, editedAt = :e REMOVE content",
                ExpressionAttributeNames={"#st": "status"},
                ExpressionAttributeValues={":s": "deleted", ":e": deleted_at},
            )
        except Exception as e:
            return DeleteCommentMutation(success=False, error=f"Delete failed: {e}")

        broadcast_comment_update(
            asset_id=asset_id,
            mutation_type="DELETE",
            deleted_comment_id=comment_id,
        )

        return DeleteCommentMutation(success=True, deleted_comment_id=comment_id)


class ReportCommentMutation(relay.ClientIDMutation):
    class Input:
        comment_id = graphene.String(required=True)
        reason = graphene.String()

    success = graphene.Boolean()
    error = graphene.String()

    @login_required_gql
    def mutate_and_get_payload(self, info, comment_id, reason=None):
        user = info.context.user
        reporter_id = None
        if user and user.is_authenticated:
            reporter_id = str(user.id)

        comments_table = get_comments_table()
        report = {
            "reporter_id": reporter_id,
            "reason": reason or "",
            "reported_at": datetime.datetime.utcnow().isoformat(),
        }

        try:
            comments_table.update_item(
                Key={"commentId": comment_id},
                UpdateExpression="SET #st = :s, reports = list_append(if_not_exists(reports, :empty), :r)",
                ExpressionAttributeNames={"#st": "status"},
                ExpressionAttributeValues={
                    ":s": "reported",
                    ":r": [report],
                    ":empty": [],
                },
            )
        except botocore.exceptions.ClientError as e:
            return ReportCommentMutation(success=False, error=f"Report failed: {e}")

        return ReportCommentMutation(success=True)


class PluginDownloadMutation(relay.ClientIDMutation):
    """Short-lived download link for members of an entitled organization."""

    class Input:
        asset_id = graphene.String(required=True)
        max_version = graphene.Int(required=True)

    url = graphene.String(required=True)
    sha256 = graphene.String(required=True)
    version = graphene.String(required=True)

    @login_required_gql
    def mutate_and_get_payload(self, info, asset_id, max_version):
        user = info.context.user
        item = get_dynamodb_table().get_item(Key={"asset_id": asset_id}).get("Item")
        if not item or item.get("asset_type") != "plugins" or not item.get("is_published"):
            raise GraphQLError("Plugin not found.")
        if not user.is_verified or item["slug"] not in user.entitlements:
            raise GraphQLError("Your organization does not have access to this plugin.")

        # releases are stored oldest first
        release = next(
            (r for r in reversed(item["releases"]) if r["max_version"] == max_version), None
        )
        if release is None:
            raise GraphQLError(f"No build for 3ds Max {max_version}.")

        s3 = boto3.client(
            "s3",
            endpoint_url=settings.AWS_S3_EXTERNAL_ENDPOINT_URL,
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID or "test",
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY or "test",
            region_name=settings.AWS_S3_REGION_NAME,
        )
        url = s3.generate_presigned_url(
            "get_object",
            Params={"Bucket": settings.AWS_STORAGE_BUCKET_NAME, "Key": release["s3_key"]},
            ExpiresIn=60,
        )
        return PluginDownloadMutation(
            url=url, sha256=release["sha256"], version=release["version"]
        )


# Queries

class Query(graphene.ObjectType):
    asset = graphene.Field(AssetType, asset_id=graphene.String(required=True))
    all_assets = graphene.List(AssetType)
    my_assets = graphene.List(AssetType)
    marketplace_assets = graphene.List(AssetType)
    asset_analytics = graphene.Field(
        AssetAnalyticsType, asset_id=graphene.String(required=True)
    )
    asset_metrics = graphene.List(
        AssetMetricsType,
        asset_id=graphene.String(required=True),
        start_date=graphene.String(),
        end_date=graphene.String(),
    )
    asset_comments = graphene.Field(
        CommentConnection,
        asset_id=graphene.String(required=True),
        first=graphene.Int(default_value=10),
        after=graphene.String()
    )
    assets_by_type = graphene.List(AssetType, asset_type=graphene.String(required=True))
    assets_by_license = graphene.List(AssetType, license_type=graphene.String(required=True))
    free_assets = graphene.List(AssetType)

    @login_required_gql
    def resolve_asset_analytics(self, info, asset_id):
        user = info.context.user

        table = get_dynamodb_table()
        try:
            resp = table.get_item(Key={"asset_id": asset_id})
            item = resp.get("Item")
            if not item or item.get("uploaded_by") != str(user.id):
                raise GraphQLError("Asset not found or not yours.")
        except Exception:
            raise GraphQLError("Asset not found.")

        metrics_table = get_asset_metrics_table()
        try:
            response = metrics_table.query(
                KeyConditionExpression=boto3.dynamodb.conditions.Key("asset_id").eq(
                    asset_id
                )
            )

            metrics = response.get("Items", [])

            total_views = sum(m.get("views", 0) for m in metrics)
            total_likes = sum(m.get("likes", 0) for m in metrics)
            total_downloads = sum(m.get("downloads", 0) for m in metrics)
            total_purchases = sum(m.get("purchases", 0) for m in metrics)
            total_revenue = sum(float(m.get("revenue", 0)) for m in metrics)

            performance_score = (
                    total_views * 0.1
                    + total_likes * 0.3
                    + total_downloads * 0.4
                    + total_purchases * 0.2
            )

            daily_metrics = [AssetMetricsType(**m) for m in metrics]

            return AssetAnalyticsType(
                total_views=total_views,
                total_likes=total_likes,
                total_downloads=total_downloads,
                total_purchases=total_purchases,
                total_revenue=total_revenue,
                daily_metrics=daily_metrics,
                performance_score=performance_score,
            )

        except Exception as e:
            raise GraphQLError(f"Failed to fetch analytics: {str(e)}")

    @login_required_gql
    def resolve_asset_metrics(self, info, asset_id, start_date=None, end_date=None):
        user = info.context.user

        table = get_dynamodb_table()
        try:
            resp = table.get_item(Key={"asset_id": asset_id})
            item = resp.get("Item")
            if not item or item.get("uploaded_by") != str(user.id):
                raise GraphQLError("Asset not found or not yours.")
        except Exception:
            raise GraphQLError("Asset not found.")

        metrics_table = get_asset_metrics_table()
        try:
            query_params = {
                "KeyConditionExpression": boto3.dynamodb.conditions.Key("asset_id").eq(
                    asset_id
                )
            }

            if start_date and end_date:
                query_params["KeyConditionExpression"] = query_params[
                    "KeyConditionExpression"
                ] & boto3.dynamodb.conditions.Key("metric_date").between(
                    start_date, end_date
                )

            response = metrics_table.query(**query_params)
            metrics = response.get("Items", [])

            return [AssetMetricsType(**m) for m in metrics]

        except Exception as e:
            raise GraphQLError(f"Failed to fetch metrics: {str(e)}")

    def resolve_asset(self, info, asset_id):
        table = get_dynamodb_table()
        try:
            item = table.get_item(Key={"asset_id": asset_id}).get("Item")
        except botocore.exceptions.ClientError:
            return None
        if not item:
            return None
        if item.get("is_published"):
            return AssetType(**item)
        try:
            user = authenticate_request(info.context)
        except AuthError:
            return None
        if user and (
                str(user.id) == item.get("uploaded_by")
                or user.is_staff
                or user.has_role("ADMIN")
        ):
            return AssetType(**item)
        return None

    @staff_member_required_gql
    def resolve_all_assets(self, info):
        table = get_dynamodb_table()
        resp = table.scan()
        items = resp.get("Items", [])
        return [AssetType(**i) for i in items]

    @login_required_gql
    def resolve_my_assets(self, info):
        user = info.context.user
        if not user or not user.is_authenticated:
            raise GraphQLError("Authentication required.")
        table = get_dynamodb_table()
        resp = table.scan(
            FilterExpression="uploaded_by = :u",
            ExpressionAttributeValues={":u": str(user.id)},
        )
        items = resp.get("Items", [])
        items.sort(key=lambda x: x["uploaded_at"], reverse=True)

        return [AssetType(**i) for i in items]

    def resolve_marketplace_assets(self, info):
        table = get_dynamodb_table()
        resp = table.scan(
            FilterExpression="is_published = :p AND #st = :c",
            ExpressionAttributeNames={"#st": "status"},
            ExpressionAttributeValues={
                ":p": True,
                ":c": "published",
            },
        )
        items = resp.get("Items", [])
        items.sort(key=lambda x: x["uploaded_at"], reverse=True)
        return [AssetType(**i) for i in items]

    def resolve_assets_by_type(self, info, asset_type):
        table = get_dynamodb_table()
        resp = table.scan(
            FilterExpression="asset_type = :t AND is_published = :p",
            ExpressionAttributeValues={":t": asset_type, ":p": True},
        )
        items = resp.get("Items", [])
        return [AssetType(**i) for i in items]

    def resolve_assets_by_license(self, info, license_type):
        """Query assets by license type"""
        table = get_dynamodb_table()
        resp = table.scan(
            FilterExpression="is_published = :p AND license_details.license_type = :lt",
            ExpressionAttributeValues={":p": True, ":lt": license_type},
        )
        items = resp.get("Items", [])
        return [AssetType(**i) for i in items]

    def resolve_free_assets(self, info):
        """Query all free downloadable assets"""
        table = get_dynamodb_table()
        resp = table.scan(
            FilterExpression="is_published = :p AND download_type = :dt",
            ExpressionAttributeValues={":p": True, ":dt": "free"},
        )
        items = resp.get("Items", [])
        items.sort(key=lambda x: x["uploaded_at"], reverse=True)
        return [AssetType(**i) for i in items]

    def resolve_asset_comments(self, info, asset_id, first=10, after=None):
        table = get_comments_table()

        key_cond = boto3.dynamodb.conditions.Key("assetId").eq(asset_id)
        q_params = {
            "IndexName": "AssetIndex",
            "KeyConditionExpression": key_cond,
            "Limit": first,
            "ScanIndexForward": False,
        }

        if after:
            decoded = _decode_cursor(after)
            if decoded:
                last_created_at, _ = decoded
                key_cond = key_cond & boto3.dynamodb.conditions.Key("createdAt").lt(last_created_at)
                q_params["KeyConditionExpression"] = key_cond

        try:
            resp = table.query(**q_params)
        except botocore.exceptions.ClientError as e:
            raise GraphQLError(f"DynamoDB query error: {e}")

        items = resp.get("Items", [])
        edges = []
        for item in items:
            cursor = _encode_cursor(item.get("createdAt"), item.get("commentId"))
            node = CommentType(
                comment_id=item.get("commentId", ""),
                asset_id=item.get("assetId", ""),
                user_id=item.get("userId"),
                authorDisplayName=item.get("authorDisplayName", "Guest"),
                content=item.get("content", ""),
                created_at=item.get("createdAt"),
                edited_at=item.get("editedAt"),
                parent_id=item.get("parentId"),
                status=item.get("status", "visible"),
                reports=item.get("reports", []),
            )
            edges.append(CommentEdge(node=node, cursor=cursor))

        last_evaluated = resp.get("LastEvaluatedKey")
        has_next = bool(last_evaluated)

        end_cursor = None
        if edges:
            end_cursor = edges[-1].cursor

        page_info = PageInfoType(has_next_page=has_next, end_cursor=end_cursor)
        return CommentConnection(edges=edges, page_info=page_info)


class Mutation(graphene.ObjectType):
    generate_asset_upload_urls = GenerateAssetUploadUrlsMutation.Field()
    complete_asset_upload = CompleteAssetUploadMutation.Field()
    set_asset_licensing = SetAssetLicensingMutation.Field()
    publish_asset = PublishAssetMutation.Field()
    delete_asset_file = DeleteAssetFileMutation.Field()
    delete_asset = DeleteAssetMutation.Field()
    analyze_asset = AnalyzeAssetMutation.Field()
    record_asset_event = RecordAssetEventMutation.Field()
    create_comment = CreateCommentMutation.Field()
    update_comment = UpdateCommentMutation.Field()
    delete_comment = DeleteCommentMutation.Field()
    report_comment = ReportCommentMutation.Field()
    plugin_download = PluginDownloadMutation.Field()


schema = graphene.Schema(query=Query, mutation=Mutation)
