from django.http import JsonResponse
from django.views.decorators.http import require_http_methods

from backend_shared.internal_auth import internal_endpoint
from .models import User


@require_http_methods(["GET"])
@internal_endpoint("admin")
def user_authz(request, user_id):
    u = User.objects.filter(pk=user_id).only("is_active", "is_admin", "is_verified").first()
    if not u:
        return JsonResponse({"is_active": False, "is_admin": False, "is_verified": False})
    return JsonResponse({"is_active": u.is_active, "is_admin": u.is_admin, "is_verified": u.is_verified})