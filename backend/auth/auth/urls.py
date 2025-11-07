from django.urls import path
from django.views.decorators.csrf import csrf_exempt
from graphene_django.views import GraphQLView
from graphql_jwt.decorators import jwt_cookie

from .health import health
from .jwks import jwks_view

urlpatterns = [
    path(".well-known/jwks.json", jwks_view),
    path("graphql/", jwt_cookie(csrf_exempt(GraphQLView.as_view(graphiql=True)))),
    path("health", health),
]
