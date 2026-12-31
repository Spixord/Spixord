import hashlib
import json
import secrets

from django.core.cache import cache
from django.http import JsonResponse
from django.shortcuts import redirect, render
from django.utils.http import url_has_allowed_host_and_scheme
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods, require_POST

from .internal_views import _user_from_access_token
from .login import sign_in


@never_cache
@require_http_methods(["GET", "POST"])
def oidc_login(request):
    nxt = request.POST.get("next") or request.GET.get("next") or ""
    if not url_has_allowed_host_and_scheme(
        nxt, allowed_hosts={request.get_host()}, require_https=request.is_secure()
    ):
        nxt = ""
    error = ""
    if request.method == "POST":
        user, error = sign_in(
            request, request.POST.get("email", ""), request.POST.get("password", "")
        )
        if user:
            return redirect(nxt or "/")
    return render(request, "oidc_login.html", {"error": error, "next": nxt})


LINK_TTL = 60


def _link_key(code):
    return "runtime_link:" + hashlib.sha256(code.encode()).hexdigest()


@csrf_exempt  # protected by ApiGuardMiddleware: JSON + allowed Origin whenever the session cookie is present
@require_POST
def runtime_link(request):
    """Browser (session cookie) mints a one-time code proving 'this browser is user X'."""
    if not request.user.is_authenticated:
        return JsonResponse({"detail": "authentication_required"}, status=401)
    code = secrets.token_urlsafe(32)
    cache.set(_link_key(code), str(request.user.pk), LINK_TTL)
    return JsonResponse({"code": code, "expires_in": LINK_TTL})


@csrf_exempt  # called by the runtime with a bearer token, no cookies
@require_POST
def runtime_link_redeem(request):
    """Runtime (bearer token) redeems a code; succeeds only if it was minted for the same user."""
    header = request.META.get("HTTP_AUTHORIZATION", "")
    if not header.lower().startswith("bearer "):
        return JsonResponse({"linked": False}, status=401)
    user, _ = _user_from_access_token(header.split(" ", 1)[1].strip())
    if user is None or not user.is_active:
        return JsonResponse({"linked": False}, status=401)
    try:
        code = json.loads(request.body or b"{}").get("code", "")
    except ValueError:
        code = ""
    key = _link_key(code)
    owner = cache.get(key)
    if not owner or not cache.delete(key):  # delete() is the atomic consume
        return JsonResponse({"linked": False}, status=403)
    if owner != str(user.pk):
        return JsonResponse({"linked": False}, status=403)
    return JsonResponse({"linked": True})
