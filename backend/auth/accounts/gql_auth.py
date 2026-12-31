from functools import wraps

from graphql import GraphQLError, GraphQLResolveInfo


def login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        info = next((a for a in args if isinstance(a, GraphQLResolveInfo)), None)
        user = getattr(getattr(info, "context", None), "user", None)
        if user is None or not user.is_authenticated:
            raise GraphQLError("Authentication required")
        return fn(*args, **kwargs)

    return wrapper
