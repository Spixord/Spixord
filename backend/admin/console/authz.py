import logging
from functools import wraps

from backend_shared.authn import AuthError, authenticate_request
from graphql import GraphQLError

logger = logging.getLogger(__name__)


def require_platform_admin(fn):
    @wraps(fn)
    def wrapper(root, info, *args, **kwargs):
        request = info.context
        try:
            user = authenticate_request(request)
        except AuthError:
            raise GraphQLError("authentication service unavailable")
        if user is None:
            raise GraphQLError("authentication required")
        if not (user.is_admin and user.is_verified):
            raise GraphQLError("forbidden")
        request.admin_user = user
        return fn(root, info, *args, **kwargs)

    return wrapper
