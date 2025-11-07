import graphene
from django.core.cache import cache
from graphene import relay

from backend_shared import login_required_gql


class AdminAggregatedUser(graphene.ObjectType):
    class Meta:
        interfaces = (relay.Node,)

    id = graphene.ID(required=True)
    email = graphene.String(required=True)
    first_name = graphene.String()
    last_name = graphene.String()


class AdminAggregatedApplication(graphene.ObjectType):
    class Meta:
        interfaces = (relay.Node,)

    id = graphene.ID(required=True)
    status = graphene.String()
    applicant_email = graphene.String()

    def resolve_id(self, info):
        return str(self.id)


class AggregatedDataType(graphene.ObjectType):
    adminUsers = graphene.List(AdminAggregatedUser)
    adminApplications = graphene.List(AdminAggregatedApplication)
    page_info = graphene.JSONString()


class Query(graphene.ObjectType):
    adminAggregatedData = graphene.Field(
        AggregatedDataType,
        first=graphene.Int(required=False, default_value=10),
        after=graphene.String(required=False),
    )

    @login_required_gql
    def resolve_adminAggregatedData(self, info, first, after=None):
        # user = info.context.user
        # print(vars(user), flush=True)
        # if not getattr(user, "is_admin", False):
        #     raise Exception("Not authorized to access this resource")

        user_token = info.context.COOKIES.get("access")
        if not user_token:
            raise Exception("No valid access token found.")

        cache_key = f"aggregated_data_{first}_{after}"
        cached_data = cache.get(cache_key)
        if cached_data:
            data = cached_data
        else:
            from .tasks import aggregate_data_task

            data = aggregate_data_task.delay(user_token, first, after).get(timeout=300)

        admin_users = [
            AdminAggregatedUser(
                id=node.get("id"),
                email=node.get("email"),
                first_name=node.get("firstName"),
                last_name=node.get("lastName"),
            )
            for edge in data.get("users", [])
            for node in [edge.get("node")]
        ]
        admin_applications = [
            AdminAggregatedApplication(
                id=node.get("id"),
                status=node.get("status"),
                applicant_email=node.get("applicant", {}).get("email"),
            )
            for edge in data.get("applications", [])
            for node in [edge.get("node")]
        ]

        return AggregatedDataType(
            adminUsers=admin_users,
            adminApplications=admin_applications,
            page_info=data.get("pageInfo", {}),
        )


schema = graphene.Schema(query=Query)
