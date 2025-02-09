import graphene
from django.utils import timezone
from graphene import relay
from graphene_django import DjangoObjectType
from graphene_django.filter import DjangoFilterConnectionField
from graphql_jwt.decorators import login_required, staff_member_required
from graphql_relay import from_global_id

from artist_applications.models import ArtistRoleApplication
from .tasks import publish_application_event


class ArtistApplicationStatus(graphene.Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"


class ArtistRoleApplicationNode(DjangoObjectType):
    class Meta:
        model = ArtistRoleApplication
        interfaces = (relay.Node,)
        filter_fields = {
            "status": ["exact"],
            "applied_at": ["gte", "lte"],
        }


class SubmitArtistRoleApplication(relay.ClientIDMutation):
    class Input:
        legal_name = graphene.String(required=True)
        email = graphene.String(required=True)
        contact_number = graphene.String(required=False)
        government_id = graphene.String(
            required=False
        )  # Assuming file upload is handled elsewhere
        portfolio_link = graphene.String(required=True)
        social_media_links = graphene.List(graphene.String, required=True)
        experience_years = graphene.Int(required=True)
        specialization = graphene.String(required=True)
        description = graphene.String(required=True)

    application = graphene.Field(ArtistRoleApplicationNode)

    @login_required
    def mutate_and_get_payload(self, info, **inputs):
        user = info.context.user

        application = ArtistRoleApplication.objects.create(
            user_id=user.id,
            legal_name=inputs["legal_name"],
            email=inputs["email"],
            contact_number=inputs.get("contact_number"),
            government_id=inputs.get("government_id"),
            portfolio_link=inputs["portfolio_link"],
            social_media_links=inputs["social_media_links"],
            experience_years=inputs["experience_years"],
            specialization=inputs["specialization"],
            description=inputs["description"],
        )

        publish_application_event.delay(
            "application.submitted",
            {
                "application_id": str(application.id),
                "user_id": str(user.id),
                "status": "pending",
            },
        )

        return SubmitArtistRoleApplication(application=application)


class ProcessArtistRoleApplication(relay.ClientIDMutation):
    class Input:
        application_id = graphene.ID(required=True)
        status = graphene.Field(ArtistApplicationStatus, required=True)

    application = graphene.Field(ArtistRoleApplicationNode)

    @staff_member_required
    def mutate_and_get_payload(self, info, application_id, status):
        application = ArtistRoleApplication.objects.get(
            id=from_global_id(application_id)[1]
        )
        application.status = status.value
        application.reviewed_at = timezone.now()
        application.save()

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
    all_artist_applications = DjangoFilterConnectionField(ArtistRoleApplicationNode)

    artist_applications_by_status = graphene.List(
        ArtistRoleApplicationNode, status=graphene.String(required=True)
    )

    def resolve_artist_applications_by_status(self, info, status):
        return ArtistRoleApplication.objects.filter(status=status)


# Mutations
class Mutation(graphene.ObjectType):
    submit_artist_role_application = SubmitArtistRoleApplication.Field()
    process_artist_role_application = ProcessArtistRoleApplication.Field()


schema = graphene.Schema(query=Query, mutation=Mutation)
