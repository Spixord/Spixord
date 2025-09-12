import base64

from cryptography.hazmat.backends import default_backend
from cryptography.hazmat.primitives.serialization import (
    load_pem_public_key,
)
from django.conf import settings
from django.http import JsonResponse


def _b64url_uint(n: int) -> str:
    b = n.to_bytes((n.bit_length() + 7) // 8, "big")
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode("ascii")


def _pubkey_to_jwk(pub_pem: str, kid: str = None, alg: str = "RS256"):
    pub = load_pem_public_key(pub_pem.encode("utf-8"), backend=default_backend())
    nums = pub.public_numbers()
    jwk = {
        "kty": "RSA",
        "alg": alg,
        "use": "sig",
        "kid": kid,
        "n": _b64url_uint(nums.n),
        "e": _b64url_uint(nums.e),
    }
    return jwk


def jwks_view(request):
    kid = getattr(settings, "JWT_KID", None)
    alg = getattr(settings, "JWT_ALGORITHM", "RS256")

    pub_pem = getattr(settings, "JWT_PUBLIC_KEY", None)
    if pub_pem:
        try:
            jwk = _pubkey_to_jwk(pub_pem, kid=kid, alg=alg)
            return JsonResponse({"keys": [jwk]})
        except Exception:
            # fall through to other methods
            pass

    # nothing found
    return JsonResponse({"keys": []})
