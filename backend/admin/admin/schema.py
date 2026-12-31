import graphene
from console import services, stats
from console.authz import require_platform_admin
from console.models import ApplicationProjection
from console.net import client_ip
from django.db.models import Q
from graphql import GraphQLError

STATUSES = {"pending", "approved", "rejected"}


def _ip(info):
    return client_ip(info.context)


class ApplicationType(graphene.ObjectType):
    id = graphene.UUID()
    user_id = graphene.UUID()
    legal_name = graphene.String()
    email = graphene.String()
    specialization = graphene.String()
    experience_years = graphene.Int()
    status = graphene.String()
    applied_at = graphene.DateTime()
    reviewed_at = graphene.DateTime()
    reviewed_by = graphene.UUID()

    class Meta:
        name = "AdminApplication"

    @staticmethod
    def from_row(r):
        return ApplicationType(
            id=r.application_id,
            user_id=r.user_id,
            legal_name=r.legal_name,
            email=r.email,
            specialization=r.specialization,
            experience_years=r.experience_years,
            status=r.status,
            applied_at=r.applied_at,
            reviewed_at=r.reviewed_at,
            reviewed_by=r.reviewed_by,
        )


class ApplicationPageType(graphene.ObjectType):
    items = graphene.List(graphene.NonNull(ApplicationType), required=True)
    total = graphene.Int()
    page = graphene.Int()
    page_size = graphene.Int()

    class Meta:
        name = "AdminApplicationPage"


class StatusCount(graphene.ObjectType):
    status = graphene.String()
    count = graphene.Int()

    class Meta:
        name = "AdminStatusCount"


class DailyCount(graphene.ObjectType):
    date = graphene.Date()
    count = graphene.Int()

    class Meta:
        name = "AdminDailyCount"


class DashboardStatsType(graphene.ObjectType):
    total_users = graphene.Int()
    verified_users = graphene.Int()
    active_users = graphene.Int()
    new_users_7d = graphene.Int()
    new_users_30d = graphene.Int()
    applications_by_status = graphene.List(StatusCount)
    pending_applications = graphene.Int()
    oldest_pending_applied_at = graphene.DateTime()
    avg_review_hours = graphene.Float()
    signups_last_30_days = graphene.List(DailyCount)
    generated_at = graphene.DateTime()

    class Meta:
        name = "AdminDashboardStats"


class Query(graphene.ObjectType):
    admin_dashboard_stats = graphene.Field(DashboardStatsType)
    admin_applications = graphene.Field(
        ApplicationPageType,
        status=graphene.String(),
        search=graphene.String(),
        page=graphene.Int(default_value=1),
        page_size=graphene.Int(default_value=25),
    )
    admin_application = graphene.Field(ApplicationType, id=graphene.UUID(required=True))

    @require_platform_admin
    def resolve_admin_dashboard_stats(root, info):
        d = stats.dashboard_stats()
        return DashboardStatsType(
            **{
                **d,
                "applications_by_status": [StatusCount(**s) for s in d["applications_by_status"]],
                "signups_last_30_days": [DailyCount(**s) for s in d["signups_last_30_days"]],
            }
        )

    @require_platform_admin
    def resolve_admin_applications(root, info, status=None, search=None, page=1, page_size=25):
        if status and status not in STATUSES:
            raise GraphQLError("invalid status")
        page, page_size = max(page, 1), min(max(page_size, 1), 100)
        qs = ApplicationProjection.objects.all()
        if status:
            qs = qs.filter(status=status)
        if search:
            s = search.strip()[:100]
            qs = qs.filter(Q(legal_name__icontains=s) | Q(email__icontains=s))
        qs = qs.order_by("-applied_at")
        total = qs.count()
        rows = qs[(page - 1) * page_size : page * page_size]
        return ApplicationPageType(
            items=[ApplicationType.from_row(r) for r in rows],
            total=total,
            page=page,
            page_size=page_size,
        )

    @require_platform_admin
    def resolve_admin_application(root, info, id):
        r = ApplicationProjection.objects.filter(pk=id).first()
        return ApplicationType.from_row(r) if r else None


class ApplicationDecision(graphene.Enum):
    APPROVED = "approved"
    REJECTED = "rejected"

    class Meta:
        name = "AdminApplicationDecision"


class DecideApplication(graphene.Mutation):
    class Arguments:
        application_id = graphene.UUID(required=True)
        decision = ApplicationDecision(required=True)
        note = graphene.String()

    Output = ApplicationType

    @staticmethod
    @require_platform_admin
    def mutate(root, info, application_id, decision, note=""):
        value = getattr(decision, "value", decision)
        try:
            services.decide_application(
                admin_id=info.context.admin_user.id,
                application_id=application_id,
                decision=value,
                note=note,
                ip=_ip(info),
            )
        except services.AdminOperationError as e:
            raise GraphQLError(str(e))
        return ApplicationType.from_row(ApplicationProjection.objects.get(pk=application_id))


class GovernmentIdLink(graphene.ObjectType):
    url = graphene.String()
    expires_in = graphene.Int()

    class Meta:
        name = "AdminGovernmentIdLink"


class RequestGovernmentIdLink(graphene.Mutation):
    class Arguments:
        application_id = graphene.UUID(required=True)

    Output = GovernmentIdLink

    @staticmethod
    @require_platform_admin
    def mutate(root, info, application_id):
        try:
            d = services.request_government_id_link(
                admin_id=info.context.admin_user.id, application_id=application_id, ip=_ip(info)
            )
        except services.AdminOperationError as e:
            raise GraphQLError(str(e))
        return GovernmentIdLink(url=d["url"], expires_in=d["expires_in"])


class Mutation(graphene.ObjectType):
    admin_decide_application = DecideApplication.Field()
    admin_request_government_id_link = RequestGovernmentIdLink.Field()


schema = graphene.Schema(query=Query, mutation=Mutation)
