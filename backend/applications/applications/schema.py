#backend/applications/applications/schema.py
import boto3
import botocore
import graphene
from django.utils import timezone
from graphene import relay
from graphene_django import DjangoObjectType
from graphene_django_extras import DjangoFilterListField
from graphql_relay import from_global_id

from artist_applications.models import ArtistRoleApplication
from backend_shared import login_required_gql
from backend_shared.jwt_auth import staff_member_required_gql
from . import settings
from .tasks import publish_application_event


class ArtistApplicationStatus(graphene.Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"


class ArtistRoleApplicationNode(DjangoObjectType):
    """
    GraphQL node representing an artist application.
    Admins can retrieve applications with their government ID files.
    """

    government_id_url = graphene.String()

    class Meta:
        model = ArtistRoleApplication
        interfaces = (relay.Node,)
        filter_fields = {"status": ["exact"], "applied_at": ["gte", "lte"]}

    @staff_member_required_gql
    def resolve_government_id_url(self, info):
        """
        Generates a pre-signed GET URL for secure access to the uploaded file.
        Only admins should use this.
        """
        if not self.government_id:
            return None

        external_endpoint_url = getattr(
            settings, "AWS_S3_EXTERNAL_ENDPOINT_URL", "http://127.0.0.1:4566"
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
                    "Bucket": "applications-gov-ids-dev",
                    "Key": self.government_id,
                },
                ExpiresIn=3600 * 24 * 365,  # 1 year
            )
            return presigned_url
        except botocore.exceptions.ClientError:
            return None


class GeneratePresignedUploadUrlMutation(relay.ClientIDMutation):
    """
    Generates a pre-signed S3 URL for secure file uploads.
    """

    class Input:
        file_name = graphene.String(required=True)
        file_type = graphene.String(required=True)

    upload_url = graphene.String()
    file_key = graphene.String()
    error = graphene.String()

    @login_required_gql
    def mutate_and_get_payload(self, info, **inputs):
        try:
            user = info.context.user

            external_endpoint_url = getattr(settings, "AWS_S3_EXTERNAL_ENDPOINT_URL")

            s3 = boto3.client(
                "s3",
                endpoint_url=external_endpoint_url,
                aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
                aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            )

            bucket_name = settings.AWS_STORAGE_BUCKET_NAME
            file_key = f"gov_ids/{user.id}/{inputs['file_name']}"

            # Generate a pre-signed upload URL
            presigned_url = s3.generate_presigned_url(
                "put_object",
                Params={
                    "Bucket": bucket_name,
                    "Key": file_key,
                    "ContentType": inputs["file_type"],
                    "ACL": "public-read",
                },
                ExpiresIn=3600,  # 1 hour expiry
            )

            return GeneratePresignedUploadUrlMutation(
                upload_url=presigned_url, file_key=file_key
            )

        except Exception as e:
            return GeneratePresignedUploadUrlMutation(error=str(e))


class SubmitArtistRoleApplication(relay.ClientIDMutation):
    """
    Submits an artist role application, storing the pre-signed S3 file key in the database.
    """

    class Input:
        legal_name = graphene.String(required=True)
        email = graphene.String(required=True)
        contact_number = graphene.String(required=False)
        government_id_key = graphene.String(required=True)
        portfolio_link = graphene.String(required=True)
        social_media_links = graphene.List(graphene.String, required=True)
        experience_years = graphene.Int(required=True)
        specialization = graphene.String(required=True)
        description = graphene.String(required=True)

    application = graphene.Field(ArtistRoleApplicationNode)
    success = graphene.Boolean()
    error = graphene.String()

    @login_required_gql
    def mutate_and_get_payload(self, info, **inputs):
        user = info.context.user

        internal_endpoint_url = settings.AWS_S3_ENDPOINT_URL

        s3 = boto3.client(
            "s3",
            endpoint_url=internal_endpoint_url,
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
        )

        gov_id_key = inputs["government_id_key"].strip()

        # Validate if the file exists in S3
        try:
            s3.head_object(Bucket="applications-gov-ids-dev", Key=gov_id_key)
        except botocore.exceptions.ClientError as e:
            return SubmitArtistRoleApplication(
                success=False, error=f"Invalid government ID file: {str(e)}"
            )

        # Prevent duplicate applications
        existing_application = ArtistRoleApplication.objects.filter(
            user_id=user.id
        ).first()
        if existing_application:
            return SubmitArtistRoleApplication(
                success=False, error="You have already submitted an application."
            )

        # Create application
        application = ArtistRoleApplication.objects.create(
            user_id=user.id,
            legal_name=inputs["legal_name"],
            email=inputs["email"],
            contact_number=inputs.get("contact_number"),
            government_id=gov_id_key,
            portfolio_link=inputs["portfolio_link"],
            social_media_links=inputs["social_media_links"],
            experience_years=inputs["experience_years"],
            specialization=inputs["specialization"],
            description=inputs["description"],
        )

        return SubmitArtistRoleApplication(application=application, success=True)


class ProcessArtistRoleApplication(relay.ClientIDMutation):
    """
    Admin mutation to approve/reject an artist application.
    If rejected, the government ID file is deleted.
    """

    class Input:
        application_id = graphene.ID(required=True)
        status = graphene.Field(ArtistApplicationStatus, required=True)

    application = graphene.Field(ArtistRoleApplicationNode)

    @staff_member_required_gql
    def mutate_and_get_payload(self, info, application_id, status):
        application = ArtistRoleApplication.objects.get(
            id=from_global_id(application_id)[1]
        )

        application.status = status.value
        application.reviewed_at = timezone.now()
        application.save()

        if status.value == "rejected":
            internal_endpoint_url = settings.AWS_S3_ENDPOINT_URL

            s3 = boto3.client(
                "s3",
                endpoint_url=internal_endpoint_url,
                aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
                aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            )
            try:
                s3.delete_object(
                    Bucket="applications-gov-ids-dev", Key=application.government_id
                )
            except botocore.exceptions.ClientError:
                pass  # Log this if needed

        publish_application_event.delay(
            "application.processed",
            {
                "application_id": str(application.id),
                "user_id": str(application.user_id),
                "status": status.value,
            },
        )

        return ProcessArtistRoleApplication(application=application)


class Query(graphene.ObjectType):
    artist_application = relay.Node.Field(ArtistRoleApplicationNode)
    all_artist_applications = DjangoFilterListField(ArtistRoleApplicationNode)

    artist_applications_by_status = graphene.List(
        ArtistRoleApplicationNode, status=graphene.String(required=True)
    )

    my_artist_application = graphene.Field(ArtistRoleApplicationNode)

    def resolve_artist_applications_by_status(self, info, status):
        return ArtistRoleApplication.objects.filter(status=status)

    @login_required_gql
    def resolve_my_artist_application(self, info):
        user = info.context.user
        return ArtistRoleApplication.objects.filter(user_id=user.id).first()


class Mutation(graphene.ObjectType):
    generate_presigned_upload_url = GeneratePresignedUploadUrlMutation.Field()
    submit_artist_role_application = SubmitArtistRoleApplication.Field()
    process_artist_role_application = ProcessArtistRoleApplication.Field()


schema = graphene.Schema(query=Query, mutation=Mutation)
