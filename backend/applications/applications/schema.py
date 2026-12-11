import botocore
import graphene
import uuid
from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from graphene import relay
from graphene_django import DjangoObjectType

from artist_applications.models import ArtistRoleApplication
from backend_shared.authn import login_required_gql
from .services import emit_submitted
from .storage import s3_client

ALLOWED_ID_TYPES = {"image/jpeg", "image/png", "application/pdf"}
MAX_ID_BYTES = 10 * 1024 * 1024


class MyArtistApplicationNode(DjangoObjectType):
    class Meta:
        model = ArtistRoleApplication
        interfaces = (relay.Node,)
        fields = (
            "id",
            "user_id",
            "legal_name",
            "email",
            "contact_number",
            "portfolio_link",
            "social_media_links",
            "experience_years",
            "specialization",
            "description",
            "status",
            "applied_at",
            "reviewed_at",
            "review_note",
        )


class GeneratePresignedUploadUrlMutation(relay.ClientIDMutation):
    class Input:
        file_name = graphene.String()  # ignored: never trust client file names
        file_type = graphene.String(required=True)

    upload_url = graphene.String()
    file_key = graphene.String()
    error = graphene.String()

    @login_required_gql
    def mutate_and_get_payload(self, info, **inputs):
        if inputs["file_type"] not in ALLOWED_ID_TYPES:
            return GeneratePresignedUploadUrlMutation(error="Unsupported file type")
        user = info.context.user
        key = f"gov_ids/{user.id}/{uuid.uuid4().hex}"  # unique: cannot overwrite
        try:
            url = s3_client(external=True).generate_presigned_url(
                "put_object",
                Params={
                    "Bucket": settings.AWS_STORAGE_BUCKET_NAME,
                    "Key": key,
                    "ContentType": inputs["file_type"],  # private: no ACL
                },
                ExpiresIn=600,
            )
        except botocore.exceptions.BotoCoreError:
            return GeneratePresignedUploadUrlMutation(error="Upload unavailable")
        return GeneratePresignedUploadUrlMutation(upload_url=url, file_key=key)


class SubmitArtistRoleApplication(relay.ClientIDMutation):
    class Input:
        legal_name = graphene.String(required=True)
        email = graphene.String()  # ignored: taken from the verified token
        contact_number = graphene.String()
        government_id_key = graphene.String(required=True)
        portfolio_link = graphene.String(required=True)
        social_media_links = graphene.List(graphene.String, required=True)
        experience_years = graphene.Int(required=True)
        specialization = graphene.String(required=True)
        description = graphene.String(required=True)

    application = graphene.Field(MyArtistApplicationNode)
    success = graphene.Boolean()
    error = graphene.String()

    @login_required_gql
    def mutate_and_get_payload(self, info, **inputs):
        user = info.context.user

        active_status = (
                                             ArtistRoleApplication.objects
                                             .filter(user_id=user.id, status__in=ArtistRoleApplication.ACTIVE_STATUSES)
                                     .values_list("status", flat=True)
                                                   .first()
                                                             )
        if active_status == "approved":
                return SubmitArtistRoleApplication(success=False, error="You are already an approved artist.")
        if active_status == "pending":
                return SubmitArtistRoleApplication(success=False, error="Your application is already under review.")
        

        key = inputs["government_id_key"].strip()
        if not key.startswith(f"gov_ids/{user.id}/"):  # ownership check
            return SubmitArtistRoleApplication(success=False, error="Invalid government ID file")

        s3 = s3_client()
        bucket = settings.AWS_STORAGE_BUCKET_NAME
        try:
            head = s3.head_object(Bucket=bucket, Key=key)
        except botocore.exceptions.ClientError:
            return SubmitArtistRoleApplication(success=False, error="Invalid government ID file")
        if head["ContentLength"] > MAX_ID_BYTES or head.get("ContentType") not in ALLOWED_ID_TYPES:
            s3.delete_object(Bucket=bucket, Key=key)
            return SubmitArtistRoleApplication(success=False, error="Government ID file rejected")

        app = ArtistRoleApplication(
            user_id=user.id,
            legal_name=inputs["legal_name"].strip(),
            email=user.email,
            contact_number=inputs.get("contact_number") or None,
            government_id=key,
            portfolio_link=inputs["portfolio_link"],
            social_media_links=inputs["social_media_links"],
            experience_years=inputs["experience_years"],
            specialization=inputs["specialization"].strip(),
            description=inputs["description"].strip()[:5000],
        )
        try:
            app.full_clean()
            with transaction.atomic():
                app.save()
                emit_submitted(app)
        except ValidationError as e:
            return SubmitArtistRoleApplication(success=False, error="; ".join(e.messages))
        except IntegrityError:
            return SubmitArtistRoleApplication(success=False, error="You already have an active application.")
        return SubmitArtistRoleApplication(application=app, success=True)


class Query(graphene.ObjectType):
    my_artist_application = graphene.Field(MyArtistApplicationNode)

    @login_required_gql
    def resolve_my_artist_application(self, info):
        return ArtistRoleApplication.objects.filter(user_id=info.context.user.id).first()


class Mutation(graphene.ObjectType):
    generate_presigned_upload_url = GeneratePresignedUploadUrlMutation.Field()
    submit_artist_role_application = SubmitArtistRoleApplication.Field()


schema = graphene.Schema(query=Query, mutation=Mutation)
