import json
import uuid

from artist_applications.models import ArtistRoleApplication
from backend_shared.internal_auth import internal_endpoint
from django.conf import settings
from django.http import JsonResponse
from django.views.decorators.http import require_http_methods

from .services import InvalidTransition, application_snapshot, decide_application
from .storage import s3_client


def _actor(request):
    try:
        return uuid.UUID(request.internal_actor)
    except ValueError:
        return None


@require_http_methods(["POST"])
@internal_endpoint("admin")
def decision(request, application_id):
    actor = _actor(request)
    try:
        body = json.loads(request.body or b"{}")
    except ValueError:
        return JsonResponse({"detail": "bad json"}, status=400)
    if actor is None or body.get("decision") not in ("approved", "rejected"):
        return JsonResponse({"detail": "bad request"}, status=400)
    try:
        app = decide_application(application_id, body["decision"], actor, body.get("note", ""))
    except ArtistRoleApplication.DoesNotExist:
        return JsonResponse({"detail": "not found"}, status=404)
    except InvalidTransition:
        return JsonResponse({"detail": "already decided"}, status=409)
    return JsonResponse(application_snapshot(app))


@require_http_methods(["GET"])
@internal_endpoint("admin")
def government_id_link(request, application_id):
    app = ArtistRoleApplication.objects.filter(pk=application_id).first()
    if not app or not app.government_id:
        return JsonResponse({"detail": "not found"}, status=404)
    ttl = 300
    url = s3_client(external=True).generate_presigned_url(
        "get_object",
        Params={"Bucket": settings.AWS_STORAGE_BUCKET_NAME, "Key": app.government_id},
        ExpiresIn=ttl,
    )
    return JsonResponse({"url": url, "expires_in": ttl})
