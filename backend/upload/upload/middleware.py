from functools import wraps

import jwt
import requests
from graphql import GraphQLError
from graphql_jwt.settings import jwt_settings


class ApplicationUser:
    def __init__(self, payload):
        self.email = payload.get("email")
        self.id = payload.get("user_id")
        self.firstName = payload.get("first_name", "")
        self.lastName = payload.get("last_name", "")
        self.is_anonymous = False
        self.is_authenticated = True

    def has_role(self, role):
        return role in getattr(self, "roles", [])


class AuthenticationError(GraphQLError):
    pass


def verify_token(token):
    """Verify JWT token with auth microservice"""
    try:
        payload = jwt.decode(
            token, jwt_settings.JWT_SECRET_KEY, algorithms=[jwt_settings.JWT_ALGORITHM]
        )
        return payload

    except jwt.ExpiredSignatureError:
        raise AuthenticationError("Token has expired")
    except jwt.InvalidTokenError:
        raise AuthenticationError("Invalid token")
    except requests.RequestException:
        raise AuthenticationError("Authentication service unavailable")


def login_required(func):
    """Decorator to check if user is authenticated via JWT cookie"""

    @wraps(func)
    def wrapper(cls, info, **kwargs):
        # Handle different context types
        request = getattr(info.context, "request", info.context)

        # Try to get cookies from the request object
        cookies = None
        if hasattr(request, "COOKIES"):
            cookies = request.COOKIES
        elif hasattr(request, "cookies"):
            cookies = request.cookies
        elif hasattr(info.context, "request") and hasattr(
            info.context.request, "COOKIES"
        ):
            cookies = info.context.request.COOKIES

        if not cookies:
            raise AuthenticationError("No cookies found in request")

        token = cookies.get("access")

        if not token:
            raise AuthenticationError("No authentication token provided")

        try:
            payload = verify_token(token)
            # Create ApplicationUser instance and set it on context
            info.context.user = ApplicationUser(payload)
            return func(cls, info, **kwargs)
        except Exception as e:
            raise AuthenticationError(str(e))

    return wrapper


def staff_member_required(func):
    """Decorator to check if user is staff member"""

    @wraps(func)
    def wrapper(cls, info, **kwargs):
        if not hasattr(info.context, "user") or not info.context.user:
            raise AuthenticationError("Authentication required")
        if not getattr(info.context.user, "is_staff", False):
            raise AuthenticationError("Staff access required")
        return func(cls, info, **kwargs)

    return wrapper


class JWTAuthenticationMiddleware:
    def __init__(self):
        self.user_class = ApplicationUser

    def resolve(self, next, root, info, **args):
        # Handle different context types
        request = getattr(info.context, "request", info.context)

        # Try to get cookies from the request object
        cookies = None
        if hasattr(request, "COOKIES"):
            cookies = request.COOKIES
        elif hasattr(request, "cookies"):
            cookies = request.cookies
        elif hasattr(info.context, "request") and hasattr(
            info.context.request, "COOKIES"
        ):
            cookies = info.context.request.COOKIES

        if cookies:
            token = cookies.get("access")
            if token:
                try:
                    payload = verify_token(token)
                    info.context.user = self.user_class(payload)
                except Exception:
                    info.context.user = None
            else:
                info.context.user = None
        else:
            info.context.user = None

        return next(root, info, **args)
