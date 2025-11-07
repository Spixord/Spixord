import jwt
from django.conf import settings


def jwt_encode(payload, context=None):
    """
    Used by graphql_jwt to encode tokens. Adds 'kid' header when configured.
    """
    headers = {}
    kid = getattr(settings, "JWT_KID", None)
    if kid:
        headers["kid"] = kid

    key = getattr(settings, "JWT_PRIVATE_KEY", None)
    alg = getattr(settings, "JWT_ALGORITHM", "RS256")
    if not key:
        raise RuntimeError("JWT_PRIVATE_KEY not configured")

    return jwt.encode(payload, key, algorithm=alg, headers=headers)
