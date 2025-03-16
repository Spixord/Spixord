import json
import random

import graphene
import graphql_jwt
from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import default_token_generator
from django.core.cache import cache
from django.core.exceptions import ValidationError
from django.core.mail import send_mail
from django.template.loader import render_to_string
from django.utils import timezone
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from graphene import relay
from graphene_django import DjangoObjectType
from graphene_django.filter import DjangoFilterConnectionField
from graphql_jwt.decorators import login_required, staff_member_required
from kombu import Connection

from accounts.models import UserPreferences, Role
from auth import settings

User = get_user_model()


# Relay Node for User
class UserNode(DjangoObjectType):
    class Meta:
        model = User
        interfaces = (relay.Node,)
        filter_fields = ["email", "first_name", "last_name"]


class RoleNode(DjangoObjectType):
    class Meta:
        model = Role
        interfaces = (relay.Node,)
        filter_fields = ["name"]


# Relay Node for User Preferences
class UserPreferencesNode(DjangoObjectType):
    class Meta:
        model = UserPreferences
        interfaces = (relay.Node,)


class RequestRoleUpgrade(relay.ClientIDMutation):
    class Input:
        role_type = graphene.String(required=True)
        application_data = graphene.JSONString(required=True)

    success = graphene.Boolean()
    errors = graphene.List(graphene.String)

    @login_required
    def mutate_and_get_payload(self, info, role_type, application_data):
        user = info.context.user

        if role_type not in ["ARTIST", "ORGANIZATION"]:
            return RequestRoleUpgrade(success=False, errors=["Invalid role type"])

        if user.has_role(role_type):
            return RequestRoleUpgrade(
                success=False, errors=["You already have this role"]
            )

        # Publish the request to RabbitMQ for the applications service to process
        event_data = {
            "event_type": "application.submitted",
            "data": {
                "user_id": str(user.id),
                "role_type": role_type,
                "application_data": application_data,
            },
        }

        with Connection(settings.CELERY_BROKER_URL) as conn:
            producer = conn.Producer()
            producer.publish(
                json.dumps(event_data),
                exchange="application_events",
                routing_key="applications.role_request",
                serializer="json",
                declare=[],  # Ensure exchange exists
                delivery_mode=2,  # Make message persistent
            )

        return RequestRoleUpgrade(success=True, errors=None)


# Update User Roles Based on Application Status
class UpdateUserRoles(relay.ClientIDMutation):
    class Input:
        user_id = graphene.ID(required=True)
        role = graphene.String(required=True)
        action = graphene.String(required=True)  # 'add' or 'remove'

    success = graphene.Boolean()

    @staff_member_required
    def mutate_and_get_payload(self, info, user_id, role, action):
        user = User.objects.get(id=user_id)

        if action == "add":
            user.add_role(role)
        elif action == "remove":
            user.remove_role(role)

        return UpdateUserRoles(success=True)


# Create User Mutation
class CreateUser(relay.ClientIDMutation):
    user = graphene.Field(UserNode)

    class Input:
        email = graphene.String(required=True)
        password = graphene.String(required=True)
        first_name = graphene.String(required=True)
        last_name = graphene.String(required=True)
        date_of_birth = graphene.Date(required=True)
        gender = graphene.String(required=True)
        address = graphene.String(required=True)
        preferred_lang = graphene.String(required=True)
        company = graphene.String(required=True)
        job_title = graphene.String(required=True)
        industry = graphene.String(required=True)
        experience = graphene.Int(required=True)

    def mutate_and_get_payload(
        self,
        info,
        email,
        password,
        first_name,
        last_name,
        date_of_birth,
        gender,
        address,
        preferred_lang,
        company,
        job_title,
        industry,
        experience,
    ):
        user = get_user_model()(
            email=email,
            first_name=first_name,
            last_name=last_name,
            date_of_birth=date_of_birth,
            gender=gender,
            address=address,
            preferred_lang=preferred_lang,
            company=company,
            job_title=job_title,
            industry=industry,
            experience=experience,
        )
        user.set_password(password)
        user.save()

        return CreateUser(user=user)


class UpdateUserDetails(relay.ClientIDMutation):
    class Input:
        first_name = graphene.String()
        last_name = graphene.String()
        date_of_birth = graphene.Date()
        gender = graphene.String()
        address = graphene.String()
        preferred_lang = graphene.String()
        company = graphene.String()
        job_title = graphene.String()
        industry = graphene.String()
        experience = graphene.Int()

    user = graphene.Field(UserNode)
    success = graphene.Boolean()
    error = graphene.String()

    @login_required
    def mutate_and_get_payload(self, info, **kwargs):
        user = info.context.user
        try:
            for key, value in kwargs.items():
                if value is not None:
                    setattr(user, key, value)
            user.full_clean()  # Validates the fields
            user.save()
            return UpdateUserDetails(user=user, success=True, error=None)
        except ValidationError as e:
            return UpdateUserDetails(success=False, error=str(e), user=None)
        except Exception as e:
            return UpdateUserDetails(
                success=False, error="An unexpected error occurred.", user=None
            )


# Update User Preferences Mutation
class UpdatePreferences(relay.ClientIDMutation):
    preferences = graphene.Field(UserPreferencesNode)

    class Input:
        dark_mode = graphene.Boolean(required=True)

    @login_required
    def mutate_and_get_payload(self, info, dark_mode):
        user = info.context.user
        preferences, created = UserPreferences.objects.get_or_create(user=user)
        preferences.dark_mode = dark_mode
        preferences.save()

        return UpdatePreferences(preferences=preferences)


class ObtainJSONWebToken(graphql_jwt.relay.JSONWebTokenMutation):
    user = graphene.Field(UserNode)
    user_id = graphene.String()
    roles = graphene.List(graphene.String)

    @classmethod
    def resolve(cls, root, info, **kwargs):
        user = info.context.user
        user.last_login = timezone.now()
        user.save(update_fields=["last_login"])
        return cls(
            user=user,
            user_id=str(user.id),
        )


class RequestPasswordReset(relay.ClientIDMutation):
    class Input:
        email = graphene.String(required=True)

    success = graphene.Boolean()
    errors = graphene.List(graphene.String)

    @classmethod
    def rate_limit_check(cls, email):
        cache_key = f"password_reset_{email}"
        if cache.get(cache_key):
            raise ValidationError("Please wait before requesting another reset email.")
        cache.set(cache_key, True, 300)  # 5 minutes cooldown

    @classmethod
    def mutate_and_get_payload(cls, root, info, email):
        try:
            cls.rate_limit_check(email)

            user = User.objects.get(email=email)

            # Generate password reset token
            token = default_token_generator.make_token(user)
            uid = urlsafe_base64_encode(force_bytes(user.pk))

            # Create reset link (frontend URL)
            reset_url = f"{settings.FRONTEND_URL}/reset-password/{uid}/{token}"

            # Render email template
            context = {
                "user": user,
                "reset_url": reset_url,
                "site_name": settings.SITE_NAME,
            }
            email_body = render_to_string("password_reset_email.html", context)

            # Send email
            send_mail(
                subject="Password Reset Request",
                message=email_body,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                html_message=email_body,
            )

            return cls(success=True, errors=None)

        except User.DoesNotExist:
            # Return success even if user doesn't exist (security best practice)
            return cls(success=True, errors=None)
        except ValidationError as e:
            return cls(success=False, errors=[str(e)])
        except Exception as e:
            return cls(success=False, errors=[str(e)])


class ValidatePasswordResetToken(relay.ClientIDMutation):
    class Input:
        token = graphene.String(required=True)
        uidb64 = graphene.String(required=True)

    success = graphene.Boolean()
    errors = graphene.List(graphene.String)

    @classmethod
    def mutate_and_get_payload(cls, root, info, token, uidb64):
        try:
            # Decode the uidb64 to get the user's ID
            uid = force_str(urlsafe_base64_decode(uidb64))
            user = User.objects.get(pk=uid)

            # Validate token
            if default_token_generator.check_token(user, token):
                return cls(success=True, errors=None)
            else:
                return cls(success=False, errors=["Invalid or expired token"])

        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            return cls(success=False, errors=["Invalid reset link"])


class ResetPassword(relay.ClientIDMutation):
    class Input:
        token = graphene.String(required=True)
        uidb64 = graphene.String(required=True)
        new_password = graphene.String(required=True)
        confirm_password = graphene.String(required=True)

    success = graphene.Boolean()
    errors = graphene.List(graphene.String)

    @classmethod
    def mutate_and_get_payload(
        cls, root, info, token, uidb64, new_password, confirm_password
    ):
        try:
            # Validate passwords match
            if new_password != confirm_password:
                return cls(success=False, errors=["Passwords do not match"])

            # Validate password complexity
            if len(new_password) < 8:
                return cls(
                    success=False,
                    errors=["Password must be at least 8 characters long"],
                )

            # Decode the uidb64 to get the user's ID
            uid = force_str(urlsafe_base64_decode(uidb64))
            user = User.objects.get(pk=uid)

            # Validate token
            if not default_token_generator.check_token(user, token):
                return cls(success=False, errors=["Invalid or expired token"])

            # Set new password
            user.set_password(new_password)
            user.save()

            return cls(success=True, errors=None)

        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            return cls(success=False, errors=["Invalid reset link"])
        except Exception as e:
            return cls(success=False, errors=[str(e)])


class SendVerificationCode(relay.ClientIDMutation):
    """
    Sends a 6-digit verification code to the user's email.
    """

    success = graphene.Boolean()
    errors = graphene.List(graphene.String)

    class Input:
        email = graphene.String(required=True)

    @classmethod
    def rate_limit_check(cls, email):
        cache_key = f"verification_email_{email}"
        if cache.get(cache_key):
            raise ValidationError("Please wait before requesting another code.")
        cache.set(cache_key, True, 300)  # 5 minutes cooldown

    @classmethod
    def generate_verification_code(cls, email):
        code = str(random.randint(100000, 999999))  # 6-digit OTP
        cache.set(
            f"email_verification_{email}", code, timeout=600
        )  # Expires in 10 mins
        return code

    @classmethod
    def send_email(cls, user, code):
        subject = "Your Email Verification Code"
        message = f"Hello {user.first_name},\n\nYour verification code is: {code}.\nIt expires in 10 minutes."
        send_mail(subject, message, settings.DEFAULT_FROM_EMAIL, [user.email])

    @classmethod
    def mutate_and_get_payload(cls, root, info, email):
        try:
            cls.rate_limit_check(email)
            user = User.objects.get(email=email)
            if user.is_verified:
                return cls(success=False, errors=["Email is already verified."])

            code = cls.generate_verification_code(email)
            cls.send_email(user, code)
            return cls(success=True, errors=None)
        except User.DoesNotExist:
            return cls(success=True, errors=None)  # Prevents email enumeration
        except ValidationError as e:
            return cls(success=False, errors=[str(e)])
        except Exception as e:
            return cls(success=False, errors=["An unexpected error occurred."])


class VerifyEmailWithCode(relay.ClientIDMutation):
    """
    Verifies the user's email using the 6-digit code.
    """

    success = graphene.Boolean()
    errors = graphene.List(graphene.String)

    class Input:
        email = graphene.String(required=True)
        code = graphene.String(required=True)

    @classmethod
    def mutate_and_get_payload(cls, root, info, email, code):
        try:
            stored_code = cache.get(f"email_verification_{email}")
            if not stored_code or stored_code != code:
                return cls(success=False, errors=["Invalid or expired code."])

            user = User.objects.get(email=email)
            user.is_verified = True
            user.save()
            cache.delete(
                f"email_verification_{email}"
            )  # Clear cache after verification
            return cls(success=True, errors=None)
        except User.DoesNotExist:
            return cls(success=False, errors=["Invalid email."])
        except Exception as e:
            return cls(success=False, errors=["An unexpected error occurred."])


def email_verified_required(func):
    @login_required
    def wrapper(self, info, *args, **kwargs):
        user = info.context.user
        if not user.is_verified:
            raise ValidationError(
                "Email verification is required to perform this action."
            )
        return func(self, info, *args, **kwargs)

    return wrapper


class Logout(relay.ClientIDMutation):
    success = graphene.Boolean()

    @login_required
    def mutate_and_get_payload(cls, root, info):
        # If a response object is attached to the context,
        # delete the cookies associated with JWT authentication.
        response = getattr(info.context, "response", None)
        if response:
            # Replace these with your actual cookie names or settings values
            jwt_cookie_name = getattr(settings, "JWT_COOKIE_NAME", "JWT")
            refresh_cookie_name = getattr(
                settings, "JWT_REFRESH_COOKIE_NAME", "refresh_token"
            )
            response.delete_cookie(jwt_cookie_name)
            response.delete_cookie(refresh_cookie_name)
        return Logout(success=True)


# Queries
class Query(graphene.ObjectType):
    user = relay.Node.Field(UserNode)
    all_users = DjangoFilterConnectionField(UserNode)
    me = graphene.Field(UserNode)
    is_authenticated = graphene.Boolean()

    @login_required
    def resolve_me(self, info):
        return User.objects.select_related("userpreferences").get(
            pk=info.context.user.pk
        )

    def resolve_is_authenticated(self, info):
        return info.context.user.is_authenticated


# Mutations
class Mutation(graphene.ObjectType):
    token_auth = ObtainJSONWebToken.Field()
    verify_token = graphql_jwt.relay.Verify.Field()
    refresh_token = graphql_jwt.relay.Refresh.Field()
    delete_token_cookie = graphql_jwt.relay.DeleteJSONWebTokenCookie.Field()
    # Long running refresh tokens
    revoke_token = graphql_jwt.relay.Revoke.Field()
    delete_refresh_token_cookie = graphql_jwt.relay.DeleteRefreshTokenCookie.Field()
    request_role_upgrade = RequestRoleUpgrade.Field()
    update_user_roles = UpdateUserRoles.Field()

    request_password_reset = RequestPasswordReset.Field()
    validate_reset_token = ValidatePasswordResetToken.Field()
    reset_password = ResetPassword.Field()

    send_verification_email = SendVerificationCode.Field()
    verify_email = VerifyEmailWithCode.Field()

    create_user = CreateUser.Field()
    update_user_details = UpdateUserDetails.Field()
    update_preferences = UpdatePreferences.Field()

    logout = Logout.Field()


schema = graphene.Schema(query=Query, mutation=Mutation)
