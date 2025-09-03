from django_redis import get_redis_connection
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response

from editor.utils.redis_lock import redis_lock
from .models import Scene
from .serializers import SceneSerializer


class SceneViewSet(viewsets.ModelViewSet):
    queryset = Scene.objects.all()
    serializer_class = SceneSerializer

    def perform_create(self, serializer):
        claims = self.request.auth_claims
        serializer.save(owner_id=claims.get("sub") or claims.get("user_id"))

    def get_queryset(self):
        claims = self.request.auth_claims or {}
        uid = claims.get("sub") or claims.get("user_id")
        # restrict to owner unless admin role present
        if "roles" in claims and "admin" in claims["roles"]:
            return Scene.objects.all()
        return Scene.objects.filter(owner_id=uid)

    @action(detail=True, methods=["post"])
    def lock(self, request, pk=None):
        key = f"scene:{pk}:lock"
        try:
            with redis_lock(key, blocking=False, timeout=30):
                # Set owner metadata for UX (optional)
                r = get_redis_connection("default")
                r.set(f"{key}:owner", request.auth_claims.get("sub"), ex=30)
                return Response({"locked": True})
        except RuntimeError:
            return Response({"detail": "locked"}, status=status.HTTP_409_CONFLICT)

    @action(detail=True, methods=["post"])
    def unlock(self, request, pk=None):
        key = f"scene:{pk}:lock"
        r = get_redis_connection("default")
        owner = r.get(f"{key}:owner")
        owner = owner.decode() if owner else None
        if owner == request.auth_claims.get("sub"):
            r.delete(f"{key}:owner")
            # best-effort release: try to release lock object (if you kept it) or let TTL expire
            return Response({"unlocked": True})
        return Response({"detail": "not_owner"}, status=status.HTTP_403_FORBIDDEN)

    @action(detail=True, methods=["post"])
    def export(self, request, pk=None):
        # enqueue background export
        from tasks.scene_tasks import export_scene_task

        export_scene_task.delay(str(pk), request.auth_claims.get("sub"))
        return Response({"queued": True}, status=status.HTTP_202_ACCEPTED)
