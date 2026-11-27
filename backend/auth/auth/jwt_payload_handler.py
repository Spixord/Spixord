import time

from django.conf import settings
from graphql_jwt.utils import jwt_payload


def payload_handler(user, context=None):
    """Custom payload handler for JWT tokens"""
    # Get the default payload first
    payload = jwt_payload(user, context)

    # Add custom claims
    payload.update(
        {
            "user_id": str(user.id),
            "is_admin": getattr(user, "is_admin", False),
            "roles": [role.name.lower() for role in user.roles.all()],
            "email": user.email,
            "iss": getattr(settings, "JWT_ISSUER", "http://auth.local"),
            "sub": str(user.id),
        }
    )

    # Add audience if configured
    if getattr(settings, "JWT_AUDIENCE", None):
        payload["aud"] = settings.JWT_AUDIENCE

    # Ensure proper timestamps
    now = int(time.time())
    payload["iat"] = now
    payload["nbf"] = now

    return payload
