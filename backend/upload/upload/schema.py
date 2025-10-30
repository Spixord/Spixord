import datetime
import os
import tempfile
import uuid
from decimal import Decimal

import boto3
import boto3.dynamodb.conditions
import botocore
from django.conf import settings
from graphql import GraphQLError
import boto3.dynamodb.conditions
import base64
from typing import List, Optional, AsyncGenerator, Any
from backend_shared import login_required_gql
from .utils.obj_analyzer import OBJAnalyzer
import json
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync
import strawberry
from strawberry.types import Info
from strawberry import Private
import asyncio
from channels.db import database_sync_to_async

# ─── 1) HELPER TO GET DynamoDB TABLE ─────────────────────────────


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
        return explicit_purpose.lower()  # "model", "texture", or "hdri"

    ext = filename.lower().rsplit(".", 1)[-1]
    if ext in {"glb", "gltf", "obj", "fbx", "blend", "max", "ma", "mb", "dae", "x3d"}:
        return "model"
    if ext in {"hdr", "exr"}:
        return "hdri"
    if ext in {"jpg", "jpeg", "png", "gif", "webp", "tga", "bmp"}:
        return "texture"
    if ext in {"rig", "chr", "fbx"}:  # Add rig-specific extensions
        return "rig"
    return "other"


# Basic sanitize helper (use bleach if available)
def sanitize_content(text: str) -> str:
    try:
        import bleach

        return bleach.clean(text, tags=[], strip=True)
    except Exception:
        # minimal fallback: escape angle brackets
        return text.replace("<", "&lt;").replace(">", "&gt;")


# Relay-friendly cursor helpers (cursor encodes created_at + comment_id)
def _encode_cursor(created_at: str, comment_id: str) -> str:
    return base64.b64encode(f"{created_at}::{comment_id}".encode()).decode()


def _decode_cursor(cursor: str) -> Optional[tuple]:
    try:
        decoded = base64.b64decode(cursor.encode()).decode()
        created_at, comment_id = decoded.split("::", 1)
        return created_at, comment_id
    except Exception:
        return None


# ─── 2) FILE TYPE ─────────────────────────────────────────────────


@strawberry.type
class FileType:
    file_id: str
    name: str
    original_name: str
    file_type: str
    content_type: str
    size: int
    s3_key: str
    s3_bucket: str
    uploaded_at: str
    is_primary: bool

    @strawberry.field
    def download_url(self) -> Optional[str]:
        s3 = boto3.client(
            "s3",
            endpoint_url=settings.AWS_S3_ENDPOINT_URL,
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID or "test",
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY or "test",
            region_name=settings.AWS_S3_REGION_NAME,
        )
        try:
            return s3.generate_presigned_url(
                "get_object",
                Params={"Bucket": self.s3_bucket, "Key": self.s3_key},
                ExpiresIn=3600 * 24 * 7,
            )
        except (botocore.exceptions.ClientError, AttributeError, TypeError):
            return None


# ─── 3) ASSET TYPE ────────────────────────────────────────────────


@strawberry.type
class AssetType:
    asset_id: str
    title: str
    description: Optional[str] = None
    format: Optional[str] = None
    poly_count: Optional[int] = None
    resolution: Optional[str] = None
    status: Optional[str] = None
    uploaded_by: Optional[str] = None
    uploaded_at: Optional[str] = None
    updated_at: Optional[str] = None
    is_published: Optional[bool] = None
    price: Optional[float] = None
    tags: Optional[List[str]] = None
    category: Optional[str] = None
    files: Optional[List[FileType]] = None
    asset_type: Optional[str] = None
    _preview_image_data: Optional[strawberry.scalars.JSON] = strawberry.Private[
        Optional[strawberry.scalars.JSON]
    ]

    @strawberry.field
    def total_files(self) -> int:
        return len(self.files or [])

    @strawberry.field
    def main_model_file(self) -> Optional[FileType]:
        if not self.files:
            return None
        for f in self.files:
            if f.file_type == "model" and f.is_primary:
                return f
        for f in self.files:
            if f.file_type == "model":
                return f
        return None

    @strawberry.field
    def preview_image(self) -> Optional[FileType]:
        if self._preview_image_data:
            return FileType(**self._preview_image_data)
        return None

    @classmethod
    def from_dynamo_item(cls, item: dict):
        """Create AssetType from DynamoDB item"""
        # Convert files list to FileType objects
        files = []
        if item.get("files"):
            for f in item["files"]:
                files.append(FileType(**f))

        # Extract preview image data but don't pass it to constructor
        preview_image_data = item.get("preview_image")

        # Create the asset with all the direct fields
        asset = cls(
            asset_id=item["asset_id"],
            title=item["title"],
            description=item.get("description"),
            format=item.get("format"),
            poly_count=item.get("poly_count"),
            resolution=item.get("resolution"),
            status=item.get("status"),
            uploaded_by=item.get("uploaded_by"),
            uploaded_at=item.get("uploaded_at"),
            updated_at=item.get("updated_at"),
            is_published=item.get("is_published"),
            price=float(item["price"]) if item.get("price") is not None else None,
            tags=item.get("tags"),
            category=item.get("category"),
            files=files,
            asset_type=item.get("asset_type"),
        )

        # Set the private field after creation
        asset._preview_image_data = preview_image_data
        return asset


# ─── 4) INPUT TYPE FOR UPLOADING FILES ───────────────────────────


@strawberry.input
class FileUploadInput:
    filename: str
    content_type: str
    size: int
    is_primary: bool = False
    purpose: str


# ─── 5) COMMENT TYPE ──────────────────────────────────────────────


@strawberry.type
class CommentType:
    comment_id: str
    asset_id: str
    user_id: Optional[str] = None
    authorDisplayName: Optional[str] = None
    content: Optional[str] = None
    created_at: Optional[str] = None
    edited_at: Optional[str] = None
    parent_id: Optional[str] = None
    status: Optional[str] = None
    reports: Optional[List[str]] = None


@strawberry.type
class PageInfoType:
    has_next_page: bool
    end_cursor: Optional[str] = None


@strawberry.type
class CommentEdge:
    node: CommentType
    cursor: str


@strawberry.type
class CommentConnection:
    edges: List[CommentEdge]
    page_info: PageInfoType


@strawberry.type
class CommentUpdateType:
    mutation_type: str  # CREATE, UPDATE, DELETE
    comment: Optional[CommentType] = None
    deleted_comment_id: Optional[str] = None
    asset_id: str


@strawberry.input
class CreateCommentInput:
    asset_id: str
    content: str
    authorDisplayName: str
    parent_id: Optional[str] = None


@strawberry.input
class UpdateCommentInput:
    comment_id: str
    content: str


@strawberry.input
class DeleteCommentInput:
    comment_id: str


@strawberry.input
class ReportCommentInput:
    comment_id: str
    reason: Optional[str] = None


# ─── 4) MUTATION RESPONSES ───────────────────────────────────────


@strawberry.type
class CreateCommentResponse:
    success: bool
    error: Optional[str] = None
    comment: Optional[CommentType] = None


@strawberry.type
class UpdateCommentResponse:
    success: bool
    error: Optional[str] = None
    comment: Optional[CommentType] = None


@strawberry.type
class DeleteCommentResponse:
    success: bool
    error: Optional[str] = None
    deleted_comment_id: Optional[str] = None


@strawberry.type
class ReportCommentResponse:
    success: bool
    error: Optional[str] = None


@strawberry.type
class AnalysisResultType:
    json: strawberry.scalars.JSON


@strawberry.type
class AssetMetricsType:
    asset_id: str
    metric_date: str
    views: Optional[int] = None
    likes: Optional[int] = None
    downloads: Optional[int] = None
    purchases: Optional[int] = None
    revenue: Optional[float] = None
    search_impressions: Optional[int] = None
    conversion_rate: Optional[float] = None


@strawberry.type
class AssetAnalyticsType:
    total_views: Optional[int] = None
    total_likes: Optional[int] = None
    total_downloads: Optional[int] = None
    total_purchases: Optional[int] = None
    total_revenue: Optional[float] = None
    daily_metrics: Optional[List[AssetMetricsType]] = None
    performance_score: Optional[float] = None


@strawberry.input
class GenerateAssetUploadUrlsInput:
    title: str
    description: Optional[str] = None
    format: Optional[str] = None
    asset_type: str
    poly_count: Optional[int] = None
    resolution: Optional[str] = None
    category: Optional[str] = None
    tags: Optional[List[str]] = None
    files: List[FileUploadInput]
    preview_image: FileUploadInput


@strawberry.type
class GenerateAssetUploadUrlsResponse:
    asset_id: Optional[str] = None
    upload_urls: Optional[List[str]] = None
    file_keys: Optional[List[str]] = None
    error: Optional[str] = None
    preview_upload_url: Optional[str] = None
    preview_file_key: Optional[str] = None


# Similar pattern for all other mutations:
@strawberry.input
class CompleteAssetUploadInput:
    asset_id: str


@strawberry.type
class CompleteAssetUploadResponse:
    asset: Optional[AssetType] = None
    success: bool
    error: Optional[str] = None


@strawberry.input
class PublishAssetInput:
    asset_id: str
    price: Optional[float] = None


@strawberry.type
class PublishAssetResponse:
    asset: Optional[AssetType] = None
    success: bool
    error: Optional[str] = None


@strawberry.input
class DeleteAssetFileInput:
    asset_id: str
    file_id: str


@strawberry.type
class DeleteAssetFileResponse:
    success: bool
    error: Optional[str] = None


@strawberry.input
class AnalyzeAssetInput:
    asset_id: str


@strawberry.type
class AnalyzeAssetResponse:
    result: Optional[AnalysisResultType] = None
    success: bool
    error: Optional[str] = None


@strawberry.input
class RecordAssetEventInput:
    asset_id: str
    event_type: str
    user_id: Optional[str] = None
    metadata: Optional[strawberry.scalars.JSON] = None


@strawberry.type
class RecordAssetEventResponse:
    success: bool
    error: Optional[str] = None


@strawberry.input
class DeleteAssetInput:
    asset_id: str


@strawberry.type
class DeleteAssetResponse:
    success: bool
    error: Optional[str] = None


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
            room_group_name, {"type": "comment_update", "data": data}
        )


def resolve_asset_comments(
    asset_id: str, first: int = 10, after: Optional[str] = None
) -> CommentConnection:
    table = get_comments_table()

    key_cond = boto3.dynamodb.conditions.Key("assetId").eq(asset_id)
    q_params = {
        "IndexName": "AssetIndex",
        "KeyConditionExpression": key_cond,
        "Limit": first,
        "ScanIndexForward": False,  # newest first
    }

    # If `after` provided decode and fetch comments older than that timestamp
    if after:
        decoded = _decode_cursor(after)
        if decoded:
            last_created_at, _ = decoded
            # Only fetch comments with created_at < cursor (strictly older)
            key_cond = key_cond & boto3.dynamodb.conditions.Key("createdAt").lt(
                last_created_at
            )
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

    # Determine has_next_page using LastEvaluatedKey
    last_evaluated = resp.get("LastEvaluatedKey")
    has_next = bool(last_evaluated)

    end_cursor = None
    if edges:
        end_cursor = edges[-1].cursor

    page_info = PageInfoType(has_next_page=has_next, end_cursor=end_cursor)
    return CommentConnection(edges=edges, page_info=page_info)


# ─── 5) MUTATIONS ─────────────────────────────────────────────────


@strawberry.type
class Mutation:

    @strawberry.mutation
    @login_required_gql
    def generate_asset_upload_urls(
        self, info: Info, input: GenerateAssetUploadUrlsInput
    ) -> GenerateAssetUploadUrlsResponse:
        user = info.context.user
        if not user or not user.is_authenticated:
            raise GraphQLError("Authentication required.")

        preview_input = input.preview_image
        files_input = input.files
        if not files_input:
            return GenerateAssetUploadUrlsResponse(
                error="At least one file is required"
            )

        # 1) new UUID
        asset_id = str(uuid.uuid4())
        now_iso = datetime.datetime.utcnow().isoformat()

        # 2) initial DynamoDB item
        item = {
            "asset_id": asset_id,
            "title": input.title,
            "description": input.description or "",  # Use 'or' instead of .get()
            "format": input.format or "",  # Use 'or' instead of .get()
            "asset_type": input.asset_type,  # This is required, so no need for .get()
            "poly_count": input.poly_count or 0,  # Use 'or' instead of .get()
            "resolution": input.resolution or "na",  # Use 'or' instead of .get()
            "category": input.category or "",  # Use 'or' instead of .get()
            "tags": input.tags or [],  # Use 'or' instead of .get()
            "status": "uploaded",
            "uploaded_by": str(user.id),
            "uploaded_at": now_iso,
            "updated_at": now_iso,
            "is_published": False,
            "preview_image": {},
        }

        table = get_dynamodb_table()
        try:
            table.put_item(Item=item)
        except botocore.exceptions.ClientError as e:
            return GenerateAssetUploadUrlsResponse(
                error=f"DynamoDB put_item error: {e}"
            )

        # 3) process files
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
                return GenerateAssetUploadUrlsResponse(error=f"S3 presign error: {e}")

            upload_urls.append(presigned)
            file_keys.append(s3_key)

        # 4) process preview image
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

        # 4) update DynamoDB with files array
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
            return GenerateAssetUploadUrlsResponse(
                error=f"Update DynamoDB files error: {e}"
            )

        return GenerateAssetUploadUrlsResponse(
            asset_id=asset_id,
            upload_urls=upload_urls,
            file_keys=file_keys,
            preview_upload_url=presigned_preview,
            preview_file_key=preview_key,
        )

    @strawberry.mutation
    @login_required_gql
    def complete_asset_upload(
        self, info: Info, input: CompleteAssetUploadInput
    ) -> CompleteAssetUploadResponse:
        user = info.context.user
        if not user or not user.is_authenticated:
            raise GraphQLError("Authentication required.")

        table = get_dynamodb_table()
        try:
            resp = table.get_item(Key={"asset_id": input.asset_id})
            item = resp.get("Item")
            if not item or item.get("uploaded_by") != str(user.id):
                return CompleteAssetUploadResponse(
                    success=False, error="Asset not found or not yours."
                )
        except botocore.exceptions.ClientError as e:
            return CompleteAssetUploadResponse(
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
            return CompleteAssetUploadResponse(
                success=False, error="No uploaded files found in S3"
            )

        try:
            table.update_item(
                Key={"asset_id": input.asset_id},
                UpdateExpression="SET #st = :s, updated_at = :u",
                ExpressionAttributeNames={"#st": "status"},
                ExpressionAttributeValues={
                    ":s": "completed",
                    ":u": datetime.datetime.utcnow().isoformat(),
                },
            )
        except botocore.exceptions.ClientError as e:
            return CompleteAssetUploadResponse(
                success=False, error=f"Update DynamoDB status error: {e}"
            )

        # Fetch the updated item to return
        try:
            resp = table.get_item(Key={"asset_id": input.asset_id})
            updated_item = resp.get("Item")
            # return CompleteAssetUploadResponse(
            #     asset=AssetType(**updated_item), success=True
            # )
            return CompleteAssetUploadResponse(
                asset=AssetType.from_dynamo_item(updated_item), success=True
            )
        except botocore.exceptions.ClientError as e:
            return CompleteAssetUploadResponse(
                success=False, error=f"Failed to fetch updated asset: {e}"
            )

    @strawberry.mutation
    @login_required_gql
    def publish_asset(
        self, info: Info, input: PublishAssetInput
    ) -> PublishAssetResponse:
        user = info.context.user
        if not user or not user.is_authenticated:
            raise GraphQLError("Authentication required.")

        table = get_dynamodb_table()
        try:
            resp = table.get_item(Key={"asset_id": input.asset_id})
            item = resp.get("Item")
            if not item or item.get("uploaded_by") != str(user.id):
                return PublishAssetResponse(
                    success=False, error="Asset not found or not yours."
                )
            if item.get("status") != "uploaded":
                return PublishAssetResponse(
                    success=False, error="Asset not ready for publishing."
                )
        except botocore.exceptions.ClientError as e:
            return PublishAssetResponse(
                success=False, error=f"DynamoDB get_item error: {e}"
            )

        expr_names = {"#pub": "is_published", "#st": "status"}
        expr_vals = {
            ":p": True,
            ":s": "published",  # Change status from "uploaded" to "published"
            ":u": datetime.datetime.utcnow().isoformat(),
        }
        upd_expr = "SET #pub = :p, #st = :s, updated_at = :u"
        if input.price is not None:
            price_dec = Decimal(str(input.price))
            expr_names["#pr"] = "price"
            expr_vals[":pr"] = price_dec
            upd_expr += ", #pr = :pr"

        try:
            table.update_item(
                Key={"asset_id": input.asset_id},
                UpdateExpression=upd_expr,
                ExpressionAttributeNames=expr_names,
                ExpressionAttributeValues=expr_vals,
            )
        except botocore.exceptions.ClientError as e:
            return PublishAssetResponse(
                success=False, error=f"Update DynamoDB publish error: {e}"
            )

        # Fetch the updated item from DynamoDB to return accurate data
        try:
            resp = table.get_item(Key={"asset_id": input.asset_id})
            updated_item = resp.get("Item")
            if not updated_item:
                return PublishAssetResponse(
                    success=False, error="Failed to fetch updated asset"
                )

            # return PublishAssetResponse(asset=AssetType(**updated_item), success=True)
            return PublishAssetResponse(
                asset=AssetType.from_dynamo_item(updated_item), success=True
            )
        except botocore.exceptions.ClientError as e:
            return PublishAssetResponse(
                success=False, error=f"Failed to fetch updated asset: {e}"
            )

    @strawberry.mutation
    @login_required_gql
    def delete_asset_file(
        self, info: Info, input: DeleteAssetFileInput
    ) -> DeleteAssetFileResponse:
        user = info.context.user
        if not user or not user.is_authenticated:
            raise GraphQLError("Authentication required.")

        table = get_dynamodb_table()
        try:
            resp = table.get_item(Key={"asset_id": input.asset_id})
            item = resp.get("Item")
            if not item or item.get("uploaded_by") != str(user.id):
                return DeleteAssetFileResponse(
                    success=False, error="Asset not found or not yours."
                )
        except botocore.exceptions.ClientError as e:
            return DeleteAssetFileResponse(
                success=False, error=f"DynamoDB get_item error: {e}"
            )

        files_list = item.get("files", [])
        file_to_delete = None
        for f in files_list:
            if f["file_id"] == input.file_id:
                file_to_delete = f
                break
        if not file_to_delete:
            return DeleteAssetFileResponse(success=False, error="File not found.")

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

        new_files = [f for f in files_list if f["file_id"] != input.file_id]
        try:
            table.update_item(
                Key={"asset_id": input.asset_id},
                UpdateExpression="SET files = :f, updated_at = :u",
                ExpressionAttributeValues={
                    ":f": new_files,
                    ":u": datetime.datetime.utcnow().isoformat(),
                },
            )
        except botocore.exceptions.ClientError as e:
            return DeleteAssetFileResponse(
                success=False, error=f"Update DynamoDB files error: {e}"
            )

        return DeleteAssetFileResponse(success=True)

    @strawberry.mutation
    @login_required_gql
    def analyze_asset(
        self, info: Info, input: AnalyzeAssetInput
    ) -> AnalyzeAssetResponse:
        user = info.context.user
        # 1) Fetch asset record from DynamoDB
        table = get_dynamodb_table()
        try:
            resp = table.get_item(Key={"asset_id": input.asset_id})
            item = resp.get("Item")
            if not item or item.get("uploaded_by") != str(user.id):
                return AnalyzeAssetResponse(success=False, error="Asset not found")
        except Exception as e:
            return AnalyzeAssetResponse(success=False, error=str(e))

        # 2) Pick the primary model file (or first model)
        files = item.get("files", [])
        model_files = [f for f in files if f["file_type"] == "model"]
        if not model_files:
            return AnalyzeAssetResponse(success=False, error="No model file found")
        model_s3_key = model_files[0]["s3_key"]
        bucket = model_files[0]["s3_bucket"]

        # 3) Download the OBJ to a temp file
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
            return AnalyzeAssetResponse(success=False, error=f"S3 download error: {e}")

        # 4) Invoke your analyzer
        try:
            analyzer = OBJAnalyzer(tmp.name)
            analysis = analyzer.analyze()
        except Exception as e:
            return AnalyzeAssetResponse(success=False, error=f"Analysis failed: {e}")
        finally:
            tmp.close()
            os.unlink(tmp.name)

        # 5) (optionally) save the report back to DynamoDB
        try:
            table.update_item(
                Key={"asset_id": input.asset_id},
                UpdateExpression="SET analysis = :a, updated_at = :u",
                ExpressionAttributeValues={
                    ":a": analysis,
                    ":u": datetime.datetime.utcnow().isoformat(),
                },
            )
        except Exception:
            pass  # ignore if you don't care to persist

        return AnalyzeAssetResponse(
            success=True, result=AnalysisResultType(json=analysis)
        )

    @strawberry.mutation
    @login_required_gql
    def record_asset_event(
        self, info: Info, input: RecordAssetEventInput
    ) -> RecordAssetEventResponse:
        import time

        event_id = f"evt_{int(time.time())}_{uuid.uuid4().hex[:8]}"
        timestamp = datetime.datetime.utcnow().isoformat()

        event_item = {
            "event_id": event_id,
            "asset_id": input.asset_id,
            "event_type": input.event_type,
            "timestamp": timestamp,
        }

        if input.user_id:
            event_item["user_id"] = input.user_id
        if input.metadata:
            event_item["metadata"] = input.metadata

        events_table = get_asset_events_table()
        try:
            events_table.put_item(Item=event_item)
            return RecordAssetEventResponse(success=True)
        except Exception as e:
            return RecordAssetEventResponse(success=False, error=str(e))

    @strawberry.mutation
    @login_required_gql
    def delete_asset(self, info: Info, input: DeleteAssetInput) -> DeleteAssetResponse:
        user = info.context.user
        if not user or not user.is_authenticated:
            raise GraphQLError("Authentication required.")

        table = get_dynamodb_table()
        try:
            resp = table.get_item(Key={"asset_id": input.asset_id})
            item = resp.get("Item")
            if not item or item.get("uploaded_by") != str(user.id):
                return DeleteAssetResponse(
                    success=False, error="Asset not found or not yours."
                )
        except botocore.exceptions.ClientError as e:
            return DeleteAssetResponse(
                success=False, error=f"DynamoDB get_item error: {e}"
            )

        # Delete all files from S3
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
                pass  # Continue even if file deletion fails

        # Delete from asset_metrics table if exists
        try:
            metrics_table = get_asset_metrics_table()
            # Query all metrics for this asset and delete them
            response = metrics_table.query(
                KeyConditionExpression=boto3.dynamodb.conditions.Key("asset_id").eq(
                    input.asset_id
                )
            )
            metrics = response.get("Items", [])

            for metric in metrics:
                metrics_table.delete_item(
                    Key={
                        "asset_id": input.asset_id,
                        "metric_date": metric["metric_date"],
                    }
                )
        except Exception:
            pass  # Continue even if metrics deletion fails

        # Delete from asset_events table if exists
        try:
            events_table = get_asset_events_table()
            # Query all events for this asset and delete them
            response = events_table.scan(
                FilterExpression=boto3.dynamodb.conditions.Attr("asset_id").eq(
                    input.asset_id
                )
            )
            events = response.get("Items", [])

            for event in events:
                events_table.delete_item(Key={"event_id": event["event_id"]})
        except Exception:
            pass  # Continue even if events deletion fails

        # Finally, delete the main asset record
        try:
            table.delete_item(Key={"asset_id": input.asset_id})
        except botocore.exceptions.ClientError as e:
            return DeleteAssetResponse(
                success=False, error=f"Failed to delete asset: {e}"
            )

        return DeleteAssetResponse(success=True)

    @strawberry.mutation
    @login_required_gql
    def create_comment(
        self, info: Info, input: CreateCommentInput
    ) -> CreateCommentResponse:
        user = info.context.user
        if not user or not user.is_authenticated:
            return CreateCommentResponse(success=False, error="Authentication required")

        content = (input.content or "").strip()
        authorDisplayName = input.authorDisplayName or "Guest"
        if not content:
            return CreateCommentResponse(
                success=False, error="Comment content cannot be empty."
            )

        if len(content) > 5000:
            return CreateCommentResponse(success=False, error="Comment too long.")

        # Sanitize content
        safe_content = sanitize_content(content)

        # Verify asset exists and is published (synchronously)
        assets_table = get_dynamodb_table()
        try:
            resp = assets_table.get_item(Key={"asset_id": input.asset_id})
            asset_item = resp.get("Item")
            if not asset_item:
                return CreateCommentResponse(success=False, error="Asset not found.")
            if not asset_item.get("is_published", False):
                return CreateCommentResponse(
                    success=False, error="Cannot comment on unpublished asset."
                )
        except Exception as e:
            return CreateCommentResponse(success=False, error=f"Database error: {e}")

        # Create comment item
        comment_id = str(uuid.uuid4())
        now_iso = datetime.datetime.utcnow().isoformat()
        comment_item = {
            "commentId": comment_id,
            "assetId": input.asset_id,
            "userId": str(user.id),
            "authorDisplayName": input.authorDisplayName,
            "content": safe_content,
            "createdAt": now_iso,
            "editedAt": None,
            "parentId": input.parent_id or None,
            "status": "visible",
            "reports": [],
        }

        comments_table = get_comments_table()
        try:
            comments_table.put_item(Item=comment_item)
        except Exception as e:
            return CreateCommentResponse(
                success=False, error=f"Failed to create comment: {e}"
            )

        comment_node = CommentType(
            comment_id=comment_id,
            asset_id=input.asset_id,
            user_id=str(user.id),
            authorDisplayName=input.authorDisplayName,
            content=safe_content,
            created_at=now_iso,
            edited_at=None,
            parent_id=input.parent_id,
            status="visible",
            reports=[],
        )

        broadcast_comment_update(
            asset_id=input.asset_id,
            mutation_type="CREATE",
            comment_data={
                "comment_id": comment_id,
                "asset_id": input.asset_id,
                "user_id": str(user.id),
                "authorDisplayName": authorDisplayName,
                "content": safe_content,
                "createdAt": now_iso,
                "edited_at": None,
                "parent_id": input.parent_id,
                "status": "visible",
                "reports": [],
            },
        )

        return CreateCommentResponse(comment=comment_node, success=True)

    # Fixed update_comment mutation
    @strawberry.mutation
    @login_required_gql
    def update_comment(
        self, info: Info, input: UpdateCommentInput
    ) -> UpdateCommentResponse:
        user = info.context.user
        if not user or not user.is_authenticated:
            return UpdateCommentResponse(success=False, error="Authentication required")

        comments_table = get_comments_table()

        # Fetch comment synchronously
        try:
            resp = comments_table.get_item(Key={"commentId": input.comment_id})
            item = resp.get("Item")
            if not item:
                return UpdateCommentResponse(success=False, error="Comment not found.")
            if item.get("userId") != str(user.id):
                return UpdateCommentResponse(success=False, error="Not authorized.")
        except botocore.exceptions.ClientError as e:
            return UpdateCommentResponse(
                success=False, error=f"DynamoDB get_item error: {e}"
            )

        safe_content = sanitize_content(input.content)
        edited_at = datetime.datetime.utcnow().isoformat()

        try:
            comments_table.update_item(
                Key={"commentId": input.comment_id},
                UpdateExpression="SET content = :c, editedAt = :e",
                ExpressionAttributeValues={":c": safe_content, ":e": edited_at},
            )
        except botocore.exceptions.ClientError as e:
            return UpdateCommentResponse(success=False, error=f"Update failed: {e}")

        updated_node = CommentType(
            comment_id=input.comment_id,
            asset_id=item.get("assetId"),
            user_id=item.get("userId"),
            authorDisplayName=item.get(
                "authorDisplayName"
            ),  # Fixed: DynamoDB stores as authorDisplayName
            content=safe_content,
            created_at=item.get("createdAt"),  # Fixed: DynamoDB stores as createdAt
            edited_at=edited_at,
            parent_id=item.get("parentId"),
            status=item.get("status"),
            reports=item.get("reports", []),
        )

        # Fixed: Use the correct DynamoDB field names
        broadcast_comment_update(
            asset_id=item.get("assetId"),
            mutation_type="UPDATE",
            comment_data={
                "comment_id": input.comment_id,
                "commentId": input.comment_id,  # Include both formats
                "asset_id": item.get("assetId"),
                "user_id": item.get("userId"),
                "userId": item.get("userId"),  # Include both formats
                "authorDisplayName": item.get("authorDisplayName"),
                "content": safe_content,
                "created_at": item.get("createdAt"),
                "createdAt": item.get("createdAt"),  # Include both formats
                "edited_at": edited_at,
                "editedAt": edited_at,  # Include both formats
                "parent_id": item.get("parentId"),
                "parentId": item.get("parentId"),  # Include both formats
                "status": item.get("status"),
                "reports": item.get("reports", []),
            },
        )

        return UpdateCommentResponse(comment=updated_node, success=True)

    # Delete comment mutation is fine, but make sure broadcast is called correctly
    @strawberry.mutation
    @login_required_gql
    def delete_comment(
        self, info: Info, input: DeleteCommentInput
    ) -> DeleteCommentResponse:
        user = info.context.user
        if not user or not user.is_authenticated:
            return DeleteCommentResponse(success=False, error="Authentication required")

        comments_table = get_comments_table()

        try:
            resp = comments_table.get_item(Key={"commentId": input.comment_id})
            item = resp.get("Item")
            if not item:
                return DeleteCommentResponse(success=False, error="Comment not found.")
            if item.get("userId") != str(user.id):
                return DeleteCommentResponse(
                    success=False, error="Not authorized to delete this comment."
                )
        except Exception as e:
            return DeleteCommentResponse(success=False, error=f"Database error: {e}")

        asset_id = item.get("assetId")

        # Soft-delete: mark status = deleted and clear content
        deleted_at = datetime.datetime.utcnow().isoformat()
        try:
            comments_table.update_item(
                Key={"commentId": input.comment_id},
                UpdateExpression="SET #st = :s, editedAt = :e REMOVE content",
                ExpressionAttributeNames={"#st": "status"},
                ExpressionAttributeValues={":s": "deleted", ":e": deleted_at},
            )
        except Exception as e:
            return DeleteCommentResponse(success=False, error=f"Delete failed: {e}")

        broadcast_comment_update(
            asset_id=asset_id,
            mutation_type="DELETE",
            deleted_comment_id=input.comment_id,
        )

        return DeleteCommentResponse(success=True, deleted_comment_id=input.comment_id)

    @strawberry.mutation
    @login_required_gql
    def report_comment(
        self, info: Info, input: ReportCommentInput
    ) -> ReportCommentResponse:
        user = info.context.user
        reporter_id = None
        if user or user.is_authenticated:
            reporter_id = user.id

        comments_table = get_comments_table()
        report = {
            "reporter_id": reporter_id,
            "reason": input.reason or "",
            "reported_at": datetime.datetime.utcnow().isoformat(),
        }

        try:
            # append to reports list and set status to 'reported'
            comments_table.update_item(
                Key={"commentId": input.comment_id},
                UpdateExpression="SET #st = :s, reports = list_append(if_not_exists(reports, :empty), :r)",
                ExpressionAttributeNames={"#st": "status"},
                ExpressionAttributeValues={
                    ":s": "reported",
                    ":r": [report],
                    ":empty": [],
                },
            )
        except botocore.exceptions.ClientError as e:
            return ReportCommentResponse(success=False, error=f"Report failed: {e}")

        return ReportCommentResponse(success=True)


# ─── 14) QUERY ────────────────────────────────────────────────────


@strawberry.type
class Query:
    @strawberry.field
    def asset_comments(
        self, asset_id: str, first: int = 10, after: Optional[str] = None
    ) -> CommentConnection:
        return resolve_asset_comments(asset_id=asset_id, first=first, after=after)

    @strawberry.field
    def asset(self, asset_id: str) -> Optional[AssetType]:
        table = get_dynamodb_table()
        try:
            resp = table.get_item(Key={"asset_id": asset_id})
            item = resp.get("Item")
            if not item:
                return None
            # Use the from_dynamo_item class method instead of direct constructor
            return AssetType.from_dynamo_item(item)
        except botocore.exceptions.ClientError as e:
            print(f"DynamoDB get_item error: {e}")
            return None

    @strawberry.field
    def all_assets(self) -> List[AssetType]:
        table = get_dynamodb_table()
        resp = table.scan()
        items = resp.get("Items", [])
        return [AssetType.from_dynamo_item(i) for i in items]

    @strawberry.field
    @login_required_gql
    def my_assets(self, info: Info) -> List[AssetType]:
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

        return [AssetType.from_dynamo_item(i) for i in items]

    @strawberry.field
    def marketplace_assets(self) -> List[AssetType]:
        table = get_dynamodb_table()
        resp = table.scan(
            FilterExpression="is_published = :p AND #st = :c",
            ExpressionAttributeNames={"#st": "status"},
            ExpressionAttributeValues={
                ":p": True,
                ":c": "published",
            },  # Changed from "completed" to "published"
        )
        items = resp.get("Items", [])
        items.sort(key=lambda x: x["uploaded_at"], reverse=True)

        return [AssetType.from_dynamo_item(i) for i in items]

    @strawberry.field
    @login_required_gql
    def asset_analytics(self, info: Info, asset_id: str) -> AssetAnalyticsType:
        user = info.context.user

        # Verify asset ownership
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
            # Get all metrics for this asset
            response = metrics_table.query(
                KeyConditionExpression=boto3.dynamodb.conditions.Key("asset_id").eq(
                    asset_id
                )
            )

            metrics = response.get("Items", [])

            # Calculate totals
            total_views = sum(m.get("views", 0) for m in metrics)
            total_likes = sum(m.get("likes", 0) for m in metrics)
            total_downloads = sum(m.get("downloads", 0) for m in metrics)
            total_purchases = sum(m.get("purchases", 0) for m in metrics)
            total_revenue = sum(float(m.get("revenue", 0)) for m in metrics)

            # Calculate performance score (simple formula)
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

    @strawberry.field
    @login_required_gql
    def asset_metrics(
        self,
        info: Info,
        asset_id: str,
        start_date: Optional[str] = None,
        end_date: Optional[str] = None,
    ) -> List[AssetMetricsType]:
        user = info.context.user

        # Verify asset ownership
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

    @strawberry.field
    def assets_by_type(self, asset_type: str) -> List[AssetType]:
        table = get_dynamodb_table()
        try:
            resp = table.scan(
                FilterExpression="asset_type = :t AND is_published = :p AND #st = :s",
                ExpressionAttributeNames={"#st": "status"},
                ExpressionAttributeValues={
                    ":t": asset_type,
                    ":p": True,
                    ":s": "published",  # Make sure status is "published" not just "completed"
                },
            )
            items = resp.get("Items", [])
            # Sort by upload date, newest first
            items.sort(key=lambda x: x.get("uploaded_at", ""), reverse=True)

            # Convert to AssetType objects using the from_dynamo_item method
            assets = []
            for item in items:
                try:
                    asset = AssetType.from_dynamo_item(item)
                    assets.append(asset)
                except Exception as e:
                    # Log the error and continue with other assets
                    print(
                        f"Error converting asset {item.get('asset_id', 'unknown')}: {e}"
                    )
                    continue

            return assets

        except botocore.exceptions.ClientError as e:
            print(f"DynamoDB scan error: {e}")
            return []
        except Exception as e:
            print(f"Unexpected error in assets_by_type: {e}")
            return []

    @strawberry.field
    def current_user(self, info: Info) -> Optional[str]:
        user = info.context.user
        if user and hasattr(user, "is_authenticated") and user.is_authenticated:
            return f"Authenticated user: {user.id}"
        else:
            return "Anonymous user"


schema = strawberry.Schema(query=Query, mutation=Mutation)
