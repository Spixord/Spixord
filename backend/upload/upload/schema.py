import datetime
import os
import tempfile
import uuid
from decimal import Decimal

import boto3
import boto3.dynamodb.conditions
import botocore
import graphene
from django.conf import settings
from graphene import relay
from graphql import GraphQLError

from backend_shared import login_required_gql
from .utils.obj_analyzer import OBJAnalyzer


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


# ─── 2) FILE TYPE ─────────────────────────────────────────────────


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
            # Handle both dict and object attribute access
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


# ─── 3) ASSET TYPE ────────────────────────────────────────────────


class AssetType(graphene.ObjectType):
    asset_id = graphene.String(required=True)
    title = graphene.String(required=True)
    description = graphene.String()
    format = graphene.String()
    poly_count = graphene.Int()
    resolution = graphene.String()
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

    def resolve_total_files(self, info):
        return len(self.files or [])

    def resolve_main_model_file(self, info):
        if not self.files:
            return None
        for f in self.files:
            # Handle both dict and FileType objects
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
        pv = getattr(self, "preview_image", None) or self.get("preview_image", None)
        return FileType(**pv) if pv else None

    def resolve_files(self, info):
        if not self.files:
            return []
        return [FileType(**f) if isinstance(f, dict) else f for f in self.files]


# ─── 4) INPUT TYPE FOR UPLOADING FILES ───────────────────────────


class FileUploadInput(graphene.InputObjectType):
    filename = graphene.String(required=True)
    content_type = graphene.String(required=True)
    size = graphene.Int(required=True)
    is_primary = graphene.Boolean(default_value=False)
    purpose = graphene.String(required=True)


# ─── 5) MUTATIONS ─────────────────────────────────────────────────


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

    asset_id = graphene.String()
    upload_urls = graphene.List(graphene.String)
    file_keys = graphene.List(graphene.String)
    error = graphene.String()
    preview_upload_url = graphene.String()
    preview_file_key = graphene.String()

    @login_required_gql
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

        # 1) new UUID
        asset_id = str(uuid.uuid4())
        now_iso = datetime.datetime.utcnow().isoformat()

        # 2) initial DynamoDB item
        item = {
            "asset_id": asset_id,
            "title": inputs["title"],
            "description": inputs.get("description", ""),
            "format": inputs.get("format", ""),
            "asset_type": inputs["asset_type"],
            "poly_count": inputs.get("poly_count", 0),
            "resolution": inputs.get("resolution", "na"),
            "category": inputs.get("category", ""),
            "tags": inputs.get("tags", []),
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
            return GenerateAssetUploadUrlsMutation(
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
                return GenerateAssetUploadUrlsMutation(error=f"S3 presign error: {e}")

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

        # Fetch the updated item to return
        try:
            resp = table.get_item(Key={"asset_id": asset_id})
            updated_item = resp.get("Item")
            return CompleteAssetUploadMutation(
                asset=AssetType(**updated_item), success=True
            )
        except botocore.exceptions.ClientError as e:
            return CompleteAssetUploadMutation(
                success=False, error=f"Failed to fetch updated asset: {e}"
            )


class PublishAssetMutation(relay.ClientIDMutation):
    class Input:
        asset_id = graphene.String(required=True)
        price = graphene.Float()

    asset = graphene.Field(AssetType)
    success = graphene.Boolean()
    error = graphene.String()

    @login_required_gql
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
        except botocore.exceptions.ClientError as e:
            return PublishAssetMutation(
                success=False, error=f"DynamoDB get_item error: {e}"
            )

        expr_names = {"#pub": "is_published", "#st": "status"}
        expr_vals = {
            ":p": True,
            ":s": "published",  # Change status from "uploaded" to "published"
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

        # Fetch the updated item from DynamoDB to return accurate data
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
    """A generic JSON result for model analysis."""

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


class AnalyzeAssetMutation(relay.ClientIDMutation):
    class Input:
        asset_id = graphene.String(required=True)

    result = graphene.Field(AnalysisResultType)
    success = graphene.Boolean()
    error = graphene.String()

    @login_required_gql
    def mutate_and_get_payload(self, info, asset_id):
        user = info.context.user
        # 1) Fetch asset record from DynamoDB
        table = get_dynamodb_table()
        try:
            resp = table.get_item(Key={"asset_id": asset_id})
            item = resp.get("Item")
            if not item or item.get("uploaded_by") != str(user.id):
                return AnalyzeAssetMutation(success=False, error="Asset not found")
        except Exception as e:
            return AnalyzeAssetMutation(success=False, error=str(e))

        # 2) Pick the primary model file (or first model)
        files = item.get("files", [])
        model_files = [f for f in files if f["file_type"] == "model"]
        if not model_files:
            return AnalyzeAssetMutation(success=False, error="No model file found")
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
            return AnalyzeAssetMutation(success=False, error=f"S3 download error: {e}")

        # 4) Invoke your analyzer
        try:
            analyzer = OBJAnalyzer(tmp.name)
            analysis = analyzer.analyze()
        except Exception as e:
            return AnalyzeAssetMutation(success=False, error=f"Analysis failed: {e}")
        finally:
            tmp.close()
            os.unlink(tmp.name)

        # 5) (optionally) save the report back to DynamoDB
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
            pass  # ignore if you don't care to persist

        return AnalyzeAssetMutation(
            success=True, result=AnalysisResultType(json=analysis)
        )


class RecordAssetEventMutation(relay.ClientIDMutation):
    class Input:
        asset_id = graphene.String(required=True)
        event_type = graphene.String(required=True)  # view, like, download, purchase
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
                    asset_id
                )
            )
            metrics = response.get("Items", [])

            for metric in metrics:
                metrics_table.delete_item(
                    Key={"asset_id": asset_id, "metric_date": metric["metric_date"]}
                )
        except Exception:
            pass  # Continue even if metrics deletion fails

        # Delete from asset_events table if exists
        try:
            events_table = get_asset_events_table()
            # Query all events for this asset and delete them
            response = events_table.scan(
                FilterExpression=boto3.dynamodb.conditions.Attr("asset_id").eq(asset_id)
            )
            events = response.get("Items", [])

            for event in events:
                events_table.delete_item(Key={"event_id": event["event_id"]})
        except Exception:
            pass  # Continue even if events deletion fails

        # Finally, delete the main asset record
        try:
            table.delete_item(Key={"asset_id": asset_id})
        except botocore.exceptions.ClientError as e:
            return DeleteAssetMutation(
                success=False, error=f"Failed to delete asset: {e}"
            )

        return DeleteAssetMutation(success=True)


# ─── 14) QUERY ────────────────────────────────────────────────────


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
    assets_by_type = graphene.List(AssetType, asset_type=graphene.String(required=True))

    @login_required_gql
    def resolve_asset_analytics(self, info, asset_id):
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

    @login_required_gql
    def resolve_asset_metrics(self, info, asset_id, start_date=None, end_date=None):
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

    def resolve_asset(self, info, asset_id):
        table = get_dynamodb_table()
        try:
            resp = table.get_item(Key={"asset_id": asset_id})
            item = resp.get("Item")
            return AssetType(**item) if item else None
        except botocore.exceptions.ClientError:
            return None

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
            },  # Changed from "completed" to "published"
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


class Mutation(graphene.ObjectType):
    generate_asset_upload_urls = GenerateAssetUploadUrlsMutation.Field()
    complete_asset_upload = CompleteAssetUploadMutation.Field()
    publish_asset = PublishAssetMutation.Field()
    delete_asset_file = DeleteAssetFileMutation.Field()
    delete_asset = DeleteAssetMutation.Field()
    analyze_asset = AnalyzeAssetMutation.Field()
    record_asset_event = RecordAssetEventMutation.Field()


schema = graphene.Schema(query=Query, mutation=Mutation)
