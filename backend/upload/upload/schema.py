# backend/upload/upload/schema.py

import json
import mimetypes

import boto3
import botocore
import graphene
from graphene import relay
from graphene_django import DjangoObjectType
from graphene_django_extras import DjangoFilterListField

from asset.models import Asset, AssetFile
from . import settings
from .middleware import login_required


def _ensure_s3_cors():
    """
    Ensure that the LocalStack S3 bucket has a proper CORS policy.
    This runs at import time. If the bucket doesn't exist yet or CORS is already configured,
    it will simply skip/fail silently.
    """
    bucket_name = getattr(settings, "AWS_STORAGE_BUCKET_NAME", None)
    if not bucket_name:
        return

    external_endpoint_url = getattr(
        settings, "AWS_S3_EXTERNAL_ENDPOINT_URL", "http://localstack:4566"
    )
    s3 = boto3.client(
        "s3",
        endpoint_url=external_endpoint_url,
        aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
        aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
    )

    cors_configuration = {
        "CORSRules": [
            {
                "AllowedHeaders": ["*"],
                "AllowedMethods": ["GET", "PUT", "POST", "DELETE"],
                "AllowedOrigins": ["*"],
                "ExposeHeaders": ["ETag"],
                "MaxAgeSeconds": 3000,
            }
        ]
    }

    try:
        s3.put_bucket_cors(
            Bucket=bucket_name,
            CORSConfiguration=cors_configuration
        )
    except botocore.exceptions.ClientError:
        # Could be because the bucket does not exist yet or CORS is already set.
        pass


# Invoke at module‐load so that any GraphQL operation immediately picks up the CORS settings
_ensure_s3_cors()


class AssetFileType(graphene.ObjectType):
    """Individual file within an asset"""
    name = graphene.String()
    original_name = graphene.String()
    file_type = graphene.String()
    content_type = graphene.String()
    size = graphene.Int()
    s3_key = graphene.String()
    download_url = graphene.String()
    is_primary = graphene.Boolean()

    def resolve_download_url(self, info):
        return _get_presigned_url(self.s3_key)


class AssetNode(DjangoObjectType):
    """
    GraphQL node representing a 3D asset with dynamic file support.
    """

    storage_path = graphene.String()
    total_files = graphene.Int()
    model_files = graphene.List(AssetFileType)
    texture_files = graphene.List(AssetFileType)
    image_files = graphene.List(AssetFileType)
    document_files = graphene.List(AssetFileType)
    other_files = graphene.List(AssetFileType)
    all_files = graphene.List(AssetFileType)
    main_model_file = graphene.Field(AssetFileType)
    preview_image = graphene.Field(AssetFileType)

    class Meta:
        model = Asset
        interfaces = (relay.Node,)
        filter_fields = {
            "format": ["exact"],
            "resolution": ["exact"],
            "status": ["exact"],
            "is_published": ["exact"],
            "uploaded_at": ["gte", "lte"],
            "category": ["exact", "icontains"]
        }

    def resolve_storage_path(self, info):
        return self.storage_path

    def resolve_total_files(self, info):
        return self.asset_files.count()

    def resolve_model_files(self, info):
        return [self._convert_to_file_type(f) for f in self.asset_files.filter(file_type='model')]

    def resolve_texture_files(self, info):
        return [self._convert_to_file_type(f) for f in self.asset_files.filter(file_type='texture')]

    def resolve_image_files(self, info):
        return [self._convert_to_file_type(f) for f in self.asset_files.filter(file_type='image')]

    def resolve_document_files(self, info):
        return [self._convert_to_file_type(f) for f in self.asset_files.filter(file_type='document')]

    def resolve_other_files(self, info):
        return [self._convert_to_file_type(f) for f in self.asset_files.filter(file_type='other')]

    def resolve_all_files(self, info):
        return [self._convert_to_file_type(f) for f in self.asset_files.all()]

    def resolve_main_model_file(self, info):
        primary_model = self.asset_files.filter(file_type='model', is_primary=True).first()
        if not primary_model:
            primary_model = self.asset_files.filter(file_type='model').first()
        return self._convert_to_file_type(primary_model) if primary_model else None

    def resolve_preview_image(self, info):
        primary_image = self.asset_files.filter(file_type='image', is_primary=True).first()
        if not primary_image:
            # Look for preview/thumbnail in name
            preview_image = self.asset_files.filter(
                file_type='image',
                name__icontains='preview'
            ).first() or self.asset_files.filter(
                file_type='image',
                name__icontains='thumbnail'
            ).first()
            if not preview_image:
                preview_image = self.asset_files.filter(file_type='image').first()
            primary_image = preview_image
        return self._convert_to_file_type(primary_image) if primary_image else None

    def _convert_to_file_type(self, asset_file):
        """Convert AssetFile model to AssetFileType"""
        if not asset_file:
            return None
        return AssetFileType(
            name=asset_file.name,
            original_name=asset_file.original_name,
            file_type=asset_file.file_type,
            content_type=asset_file.content_type,
            size=asset_file.size,
            s3_key=asset_file.s3_key,
            is_primary=asset_file.is_primary
        )


def _get_presigned_url(file_key):
    """Generate presigned URL for S3 file access"""
    if not file_key:
        return None

    external_endpoint_url = getattr(
        settings, "AWS_S3_EXTERNAL_ENDPOINT_URL", "http://localstack:4566"
    )

    s3 = boto3.client(
        "s3",
        endpoint_url=external_endpoint_url,
        aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
        aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
    )

    try:
        presigned_url = s3.generate_presigned_url(
            "get_object",
            Params={
                "Bucket": settings.AWS_STORAGE_BUCKET_NAME,
                "Key": file_key,
            },
            ExpiresIn=3600 * 24 * 7,  # 1 week
        )
        return presigned_url
    except botocore.exceptions.ClientError:
        return None


class FileUploadInput(graphene.InputObjectType):
    """Input for individual file upload"""
    filename = graphene.String(required=True)
    content_type = graphene.String()
    size = graphene.Int()
    is_primary = graphene.Boolean(default_value=False)


class GenerateAssetUploadUrlsMutation(relay.ClientIDMutation):
    """
    Generates multiple pre-signed S3 URLs for dynamic asset file uploads.
    """

    class Input:
        title = graphene.String(required=True)
        description = graphene.String()
        format = graphene.String()
        poly_count = graphene.Int()
        resolution = graphene.String()
        category = graphene.String()
        tags = graphene.List(graphene.String)
        files = graphene.List(FileUploadInput, required=True)

    # Response
    asset_id = graphene.String()
    upload_urls = graphene.List(graphene.String)
    file_keys = graphene.List(graphene.String)
    error = graphene.String()

    @login_required
    def mutate_and_get_payload(self, info, **inputs):
        try:
            user = info.context.user
            print("User details:", flush=True)
            for key in dir(user):
                if not key.startswith("_") and not callable(getattr(user, key)):
                    try:
                        value = getattr(user, key)
                        print(f"{key}: {value}", flush=True)
                    except Exception as e:
                        print(f"{key}: Error retrieving value ({e})", flush=True)

            files_input = inputs['files']

            if not files_input:
                return GenerateAssetUploadUrlsMutation(error="At least one file is required")

            # Create asset record
            asset = Asset.objects.create(
                title=inputs['title'],
                description=inputs.get('description', ''),
                format=inputs.get('format', ''),
                poly_count=inputs.get('poly_count'),
                resolution=inputs.get('resolution', 'na'),
                category=inputs.get('category', ''),
                tags=inputs.get('tags', []),
                uploaded_by=user.id,
                status='processing'
            )

            external_endpoint_url = getattr(
                settings, "AWS_S3_EXTERNAL_ENDPOINT_URL", "http://localstack:4566"
            )

            s3 = boto3.client(
                "s3",
                endpoint_url=external_endpoint_url,
                aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
                aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            )

            bucket_name = settings.AWS_STORAGE_BUCKET_NAME
            base_path = asset.storage_path

            upload_urls = []
            file_keys = []

            # Process each file
            for i, file_input in enumerate(files_input):
                filename = file_input.filename
                content_type = file_input.content_type
                size = file_input.size or 0
                is_primary = file_input.is_primary

                # Generate S3 key with clean filename
                # clean_filename = self._clean_filename(filename)
                s3_key = f"{base_path}{filename}"

                # Determine file type
                # file_type = self._determine_file_type(filename, content_type)

                # Create AssetFile record
                asset_file = AssetFile.objects.create(
                    asset=asset,
                    name=filename,
                    original_name=filename,
                    file_type=filename,
                    content_type=content_type,
                    size=size,
                    s3_key=s3_key,
                    s3_bucket=bucket_name,
                    is_primary=is_primary
                )

                # Generate presigned upload URL
                upload_url = s3.generate_presigned_url(
                    "put_object",
                    Params={
                        "Bucket": bucket_name,
                        "Key": s3_key,
                        "ContentType": content_type,
                    },
                    ExpiresIn=3600,  # 1 hour expiry
                )

                upload_urls.append(upload_url)
                file_keys.append(s3_key)

            # Create metadata.json
            metadata = {
                "asset_id": str(asset.id),
                "title": asset.title,
                "description": asset.description,
                "format": asset.format,
                "poly_count": asset.poly_count,
                "resolution": asset.resolution,
                "category": asset.category,
                "tags": asset.tags,
                "uploaded_at": asset.uploaded_at.isoformat(),
                "uploaded_by": user.id,
                "total_files": len(files_input),
                "files": [
                    {
                        "name": af.name,
                        "original_name": af.original_name,
                        "type": af.file_type,
                        "content_type": af.content_type,
                        "size": af.size,
                        "is_primary": af.is_primary
                    }
                    for af in asset.asset_files.all()
                ]
            }

            metadata_key = f"{base_path}metadata.json"
            s3.put_object(
                Bucket=bucket_name,
                Key=metadata_key,
                Body=json.dumps(metadata, indent=2),
                ContentType='application/json'
            )

            return GenerateAssetUploadUrlsMutation(
                asset_id=str(asset.id),
                upload_urls=upload_urls,
                file_keys=file_keys
            )

        except Exception as e:
            return GenerateAssetUploadUrlsMutation(error=str(e))

    def _guess_content_type(self, filename):
        """Guess content type from filename"""
        content_type, _ = mimetypes.guess_type(filename)
        return content_type or 'application/octet-stream'

    def _clean_filename(self, filename):
        """Clean filename for S3 storage"""
        import re
        # Remove special characters and spaces
        clean_name = re.sub(r'[^\w\-_\.]', '_', filename)
        return clean_name

    def _determine_file_type(self, filename, content_type):
        """Determine file category based on filename and content type"""
        filename_lower = filename.lower()

        # Model files
        model_extensions = ['.glb', '.gltf', '.obj', '.fbx', '.blend', '.max', '.ma', '.mb', '.dae', '.x3d']
        if any(filename_lower.endswith(ext) for ext in model_extensions):
            return 'model'

        # Texture files
        if content_type.startswith('image/'):
            texture_keywords = ['diffuse', 'normal', 'specular', 'roughness', 'metallic', 'ao', 'ambient', 'height', 'displacement', 'bump']
            if any(keyword in filename_lower for keyword in texture_keywords):
                return 'texture'
            return 'image'

        # Document files
        doc_extensions = ['.txt', '.pdf', '.doc', '.docx', '.md', '.rtf']
        if any(filename_lower.endswith(ext) for ext in doc_extensions):
            return 'document'

        return 'other'


class CompleteAssetUploadMutation(relay.ClientIDMutation):
    """
    Marks an asset upload as completed after verifying files exist.
    """

    class Input:
        asset_id = graphene.String(required=True)

    asset = graphene.Field(AssetNode)
    success = graphene.Boolean()
    error = graphene.String()

    @login_required
    def mutate_and_get_payload(self, info, asset_id):
        try:
            user = info.context.user
            asset = Asset.objects.get(id=asset_id, uploaded_by=user.id)

            # Verify at least one file exists in S3
            internal_endpoint_url = settings.AWS_S3_ENDPOINT_URL

            s3 = boto3.client(
                "s3",
                endpoint_url=internal_endpoint_url,
                aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
                aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            )

            verified_files = 0
            for asset_file in asset.asset_files.all():
                try:
                    s3.head_object(Bucket=asset_file.s3_bucket, Key=asset_file.s3_key)
                    verified_files += 1
                except botocore.exceptions.ClientError:
                    continue

            if verified_files == 0:
                return CompleteAssetUploadMutation(
                    success=False, error="No uploaded files found in storage"
                )

            # Update asset status
            asset.status = 'completed'
            asset.save()

            return CompleteAssetUploadMutation(asset=asset, success=True)

        except Asset.DoesNotExist:
            return CompleteAssetUploadMutation(success=False, error="Asset not found")
        except Exception as e:
            return CompleteAssetUploadMutation(success=False, error=str(e))


class PublishAssetMutation(relay.ClientIDMutation):
    """
    Publishes an asset to the marketplace.
    """

    class Input:
        asset_id = graphene.String(required=True)
        price = graphene.Decimal()

    asset = graphene.Field(AssetNode)
    success = graphene.Boolean()
    error = graphene.String()

    @login_required
    def mutate_and_get_payload(self, info, asset_id, price=None):
        try:
            user = info.context.user
            asset = Asset.objects.get(id=asset_id, uploaded_by=user.id, status='completed')

            asset.is_published = True
            if price is not None:
                asset.price = price
            asset.save()

            return PublishAssetMutation(asset=asset, success=True)

        except Asset.DoesNotExist:
            return PublishAssetMutation(success=False, error="Asset not found or not ready for publishing")
        except Exception as e:
            return PublishAssetMutation(success=False, error=str(e))


class DeleteAssetFileMutation(relay.ClientIDMutation):
    """
    Delete a specific file from an asset.
    """

    class Input:
        asset_id = graphene.String(required=True)
        file_id = graphene.String(required=True)

    success = graphene.Boolean()
    error = graphene.String()

    @login_required
    def mutate_and_get_payload(self, info, asset_id, file_id):
        try:
            user = info.context.user
            asset = Asset.objects.get(id=asset_id, uploaded_by=user.id)
            asset_file = AssetFile.objects.get(id=file_id, asset=asset)

            # Delete from S3
            internal_endpoint_url = settings.AWS_S3_ENDPOINT_URL
            s3 = boto3.client(
                "s3",
                endpoint_url=internal_endpoint_url,
                aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
                aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            )

            try:
                s3.delete_object(Bucket=asset_file.s3_bucket, Key=asset_file.s3_key)
            except botocore.exceptions.ClientError:
                pass  # File might not exist in S3

            # Delete from database
            asset_file.delete()

            return DeleteAssetFileMutation(success=True)

        except (Asset.DoesNotExist, AssetFile.DoesNotExist):
            return DeleteAssetFileMutation(success=False, error="Asset or file not found")
        except Exception as e:
            return DeleteAssetFileMutation(success=False, error=str(e))


class Query(graphene.ObjectType):
    asset = relay.Node.Field(AssetNode)
    all_assets = DjangoFilterListField(AssetNode)
    my_assets = graphene.List(AssetNode)
    marketplace_assets = graphene.List(AssetNode)

    @login_required
    def resolve_my_assets(self, info, **kwargs):
        user = info.context.user
        return Asset.objects.filter(uploaded_by=user.id).order_by('-uploaded_at')

    def resolve_marketplace_assets(self, info, **kwargs):
        return Asset.objects.filter(is_published=True, status='completed').order_by('-uploaded_at')


class Mutation(graphene.ObjectType):
    generate_asset_upload_urls = GenerateAssetUploadUrlsMutation.Field()
    complete_asset_upload = CompleteAssetUploadMutation.Field()
    publish_asset = PublishAssetMutation.Field()
    delete_asset_file = DeleteAssetFileMutation.Field()


schema = graphene.Schema(query=Query, mutation=Mutation)