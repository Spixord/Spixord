from django.conf import settings
from django.urls import path
from django.views.decorators.csrf import csrf_exempt
from graphene_django.views import GraphQLView
from graphql_jwt.decorators import jwt_cookie

from accounts.internal_views import user_authz
from .health import health
from .jwks import jwks_view

urlpatterns = [
    path(".well-known/jwks.json", jwks_view),
    path("graphql/", jwt_cookie(csrf_exempt(GraphQLView.as_view(graphiql=settings.DEBUG)))),
    path("internal/users/<uuid:user_id>/authz", user_authz),
    path("health", health),
]