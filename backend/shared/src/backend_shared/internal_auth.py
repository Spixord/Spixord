import hashlib
import hmac
import json
import time
import uuid
from functools import wraps

import requests
from django.conf import settings
from django.core.cache import cache
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt

H_CALLER, H_TS, H_NONCE, H_SIG, H_ACTOR = (
    "X-Internal-Caller",
    "X-Internal-Timestamp",
    "X-Internal-Nonce",
    "X-Internal-Signature",
    "X-Internal-Actor",
)
MAX_SKEW = 60


def _signature(secret, method, path, ts, nonce, caller, actor, body: bytes):
    msg = "\n".join(
        [method.upper(), path, ts, nonce, caller, actor,
         hashlib.sha256(body).hexdigest()]
    )
    return hmac.new(secret.encode(), msg.encode(), hashlib.sha256).hexdigest()


def internal_request(method, target, path, *, payload=None, actor=""):
    """Outbound. settings: SERVICE_NAME, INTERNAL_SERVICE_URLS{target}, INTERNAL_OUTBOUND_SECRETS{target}."""
    body = (
        json.dumps(payload, separators=(",", ":")).encode()
        if payload is not None
        else b""
    )
    caller = settings.SERVICE_NAME
    secret = settings.INTERNAL_OUTBOUND_SECRETS[target]
    ts, nonce = str(int(time.time())), uuid.uuid4().hex
    headers = {
        "Content-Type": "application/json",
        H_CALLER: caller,
        H_TS: ts,
        H_NONCE: nonce,
        H_ACTOR: actor,
        H_SIG: _signature(secret, method, path, ts, nonce, caller, actor, body),
    }
    return requests.request(
        method,
        settings.INTERNAL_SERVICE_URLS[target].rstrip("/") + path,
        data=body,
        headers=headers,
        timeout=(2, 10),
        allow_redirects=False,
    )


def _verify(request, allowed_callers):
    caller = request.headers.get(H_CALLER, "")
    secret = settings.INTERNAL_CALLER_SECRETS.get(caller)  # per-pair secret
    if caller not in allowed_callers or not secret:
        raise PermissionError
    ts = request.headers.get(H_TS, "")
    nonce = request.headers.get(H_NONCE, "")
    actor = request.headers.get(H_ACTOR, "")
    sig = request.headers.get(H_SIG, "")
    try:
        if abs(time.time() - int(ts)) > MAX_SKEW:
            raise PermissionError
    except ValueError:
        raise PermissionError
    expected = _signature(
        secret, request.method, request.get_full_path(), ts, nonce, caller,
        actor, request.body,
    )
    if not hmac.compare_digest(expected, sig):
        raise PermissionError
    # replay protection (needs shared Redis cache)
    if not cache.add(f"internal_nonce:{caller}:{nonce}", 1, timeout=MAX_SKEW * 2):
        raise PermissionError
    return caller, actor


def internal_endpoint(*allowed_callers):
    def decorator(view):
        @wraps(view)
        def wrapper(request, *args, **kwargs):
            try:
                request.internal_caller, request.internal_actor = _verify(
                    request, allowed_callers
                )
            except PermissionError:
                return JsonResponse({"detail": "forbidden"}, status=403)
            return view(request, *args, **kwargs)

        return csrf_exempt(wrapper)

    return decorator