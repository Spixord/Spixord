from django.urls import path
from django.views.decorators.csrf import csrf_exempt
from graphene_django.views import GraphQLView

from backend_shared.jwt_auth import JWTAuthenticationMiddleware


class AdminGraphQLView(GraphQLView):
    middleware = [JWTAuthenticationMiddleware()]


urlpatterns = [
    path("graphql/", csrf_exempt(AdminGraphQLView.as_view(graphiql=True))),
]
