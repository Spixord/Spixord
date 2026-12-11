from django.conf import settings
from django.urls import path, include
from django.views.decorators.csrf import csrf_exempt
from graphene_django.views import GraphQLView
from oauth2_provider import urls as oauth2_urls

from accounts.internal_views import user_roles, introspect
from accounts.views import oidc_login, runtime_link, runtime_link_redeem
from .health import health

oidc_urlpatterns = oauth2_urls.base_urlpatterns + oauth2_urls.oidc_urlpatterns

urlpatterns = [
    # CSRF-exempt is safe here; ApiGuardMiddleware requires JSON and an allowed Origin.
    path("graphql/", csrf_exempt(GraphQLView.as_view(graphiql=settings.DEBUG))),
    path("oidc/login/", oidc_login),
    path("oidc/", include((oidc_urlpatterns, "oauth2_provider"))),
    path("oidc/link/", runtime_link),
    path("oidc/link/redeem/", runtime_link_redeem),
    path("internal/users/<uuid:user_id>/roles", user_roles),
    path("internal/auth/introspect", introspect),
    path("health", health),
]
