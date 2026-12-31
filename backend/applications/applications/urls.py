from django.conf import settings
from django.urls import path
from django.views.decorators.csrf import csrf_exempt
from graphene_django.views import GraphQLView

from . import internal_views

urlpatterns = [
    path("graphql/", csrf_exempt(GraphQLView.as_view(graphiql=settings.DEBUG))),
    path("internal/applications/<uuid:application_id>/decision", internal_views.decision),
    path(
        "internal/applications/<uuid:application_id>/government-id-link",
        internal_views.government_id_link,
    ),
]
