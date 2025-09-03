from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import SceneViewSet

router = DefaultRouter()
router.register(r"scenes", SceneViewSet, basename="scenes")

urlpatterns = [
    path("", include(router.urls)),
]
