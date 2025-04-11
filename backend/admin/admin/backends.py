from graphql_jwt.backends import JSONWebTokenBackend


class JWTBackend(JSONWebTokenBackend):
    def authenticate(self, request=None, **kwargs):
        user = super().authenticate(request, **kwargs)
        if user and hasattr(request, "jwt_payload"):
            payload = request.jwt_payload
            if "is_admin" in payload:
                user.is_admin = payload["is_admin"]
        return user
