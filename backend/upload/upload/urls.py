from django.conf import settings
from django.conf.urls.static import static
from django.urls import path
from django.views.decorators.csrf import csrf_exempt
from graphene_file_upload.django import FileUploadGraphQLView

from backend_shared.jwt_auth import JWTAuthenticationMiddleware


class UploadGraphQLView(FileUploadGraphQLView):
    middleware = [JWTAuthenticationMiddleware()]


urlpatterns = [
    path("graphql/", csrf_exempt(FileUploadGraphQLView.as_view(graphiql=True))),
]

urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
