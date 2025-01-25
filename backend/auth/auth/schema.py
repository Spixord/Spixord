import graphene
import graphql_jwt
from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import default_token_generator
from django.core.cache import cache
from django.core.exceptions import ValidationError
from django.core.mail import send_mail
from django.template.loader import render_to_string
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from django.utils.timezone import now
from graphene import relay
from graphene_django import DjangoObjectType
from graphene_django.filter import DjangoFilterConnectionField
from graphql_jwt.decorators import login_required

from accounts.models import UserPreferences
from auth import settings

User = get_user_model()


# Relay Node for User
class UserNode(DjangoObjectType):
    class Meta:
        model = User
        interfaces = (relay.Node,)
        filter_fields = ["email", "first_name", "last_name"]


# Relay Node for User Preferences
class UserPreferencesNode(DjangoObjectType):
    class Meta:
        model = UserPreferences
        interfaces = (relay.Node,)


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


# Helper function to set cookies
def set_cookie(response, name, value, max_age):
    response.set_cookie(
        name,
        value=value,
        httponly=True,
        secure=True,  # Ensures cookies are only sent over HTTPS
        samesite="Lax",  # CSRF mitigation
        max_age=max_age,
    )


class ObtainJSONWebToken(graphql_jwt.relay.JSONWebTokenMutation):
    user = graphene.Field(lambda: UserNode)

    @classmethod
    def resolve(cls, root, info, **kwargs):
        user = info.context.user

        # Update the last login time
        user.last_login = now()
        user.save(update_fields=["last_login"])

        # Generate tokens
        token = cls.get_token(user, info.context)
        refresh_token = graphql_jwt.utils.jwt_encode({"user_id": user.id})

        # Set tokens in cookies
        response = cls.success(user)
        set_cookie(response, "access_token", token, 900)  # 15 minutes expiry
        set_cookie(response, "refresh_token", refresh_token, 604800)  # 7 days expiry

        return response


class RefreshToken(graphene.Mutation):
    success = graphene.Boolean()

    class Arguments:
        refresh_token = graphene.String(required=True)

    def mutate(self, info, refresh_token):
        try:
            # Decode the refresh token
            payload = graphql_jwt.utils.jwt_decode(refresh_token)
            user = User.objects.get(id=payload["user_id"])

            if user:
                new_access_token = graphql_jwt.utils.jwt_encode({"user_id": user.id})
                response = RefreshToken(success=True)
                set_cookie(
                    response, "access_token", new_access_token, 900
                )  # 15 minutes
                return response

        except Exception:
            raise Exception("Invalid or expired refresh token")


class Logout(graphene.Mutation):
    success = graphene.Boolean()

    def mutate(self, info):
        response = Logout(success=True)

        # Clear cookies
        response.delete_cookie("access_token")
        response.delete_cookie("refresh_token")

        return response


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


class SendVerificationEmail(relay.ClientIDMutation):
    success = graphene.Boolean()
    errors = graphene.List(graphene.String)

    class Input:
        email = graphene.String(required=True)

    @classmethod
    def mutate_and_get_payload(cls, root, info, email):
        try:
            user = User.objects.get(email=email)

            # Generate verification token
            token = default_token_generator.make_token(user)
            uid = urlsafe_base64_encode(force_bytes(user.pk))

            # Create verification link
            verification_url = f"{settings.FRONTEND_URL}/verify-email/{uid}/{token}"

            # Render email template
            context = {
                "user": user,
                "verification_url": verification_url,
                "site_name": settings.SITE_NAME,
            }
            email_body = render_to_string("email_verification.html", context)

            # Send email
            send_mail(
                subject="Verify Your Email Address",
                message=email_body,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                html_message=email_body,
            )

            return cls(success=True, errors=None)

        except User.DoesNotExist:
            return cls(success=False, errors=["User not found"])
        except Exception as e:
            return cls(success=False, errors=[str(e)])


class VerifyEmail(relay.ClientIDMutation):
    success = graphene.Boolean()
    errors = graphene.List(graphene.String)

    class Input:
        token = graphene.String(required=True)
        uidb64 = graphene.String(required=True)

    @classmethod
    def mutate_and_get_payload(cls, root, info, token, uidb64):
        try:
            uid = force_str(urlsafe_base64_decode(uidb64))
            user = User.objects.get(pk=uid)

            if default_token_generator.check_token(user, token):
                user.is_verified = True
                user.save()
                return cls(success=True, errors=None)
            else:
                return cls(success=False, errors=["Invalid or expired token"])

        except (User.DoesNotExist, ValidationError):
            return cls(success=False, errors=["Invalid verification link"])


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


# Queries
class Query(graphene.ObjectType):
    user = relay.Node.Field(UserNode)
    all_users = DjangoFilterConnectionField(UserNode)
    me = graphene.Field(lambda: UserNode)
    is_authenticated = graphene.Boolean()

    @login_required
    def resolve_me(self, info):
        return info.context.user

    def resolve_is_authenticated(self, info):
        # Check if the user is authenticated
        return info.context.user.is_authenticated


# Mutations
class Mutation(graphene.ObjectType):
    token_auth = ObtainJSONWebToken.Field()
    verify_token = graphql_jwt.relay.Verify.Field()
    refresh_token = RefreshToken.Field()
    logout = Logout.Field()

    request_password_reset = RequestPasswordReset.Field()
    validate_reset_token = ValidatePasswordResetToken.Field()
    reset_password = ResetPassword.Field()

    send_verification_email = SendVerificationEmail.Field()
    verify_email = VerifyEmail.Field()

    create_user = CreateUser.Field()
    update_preferences = UpdatePreferences.Field()


schema = graphene.Schema(query=Query, mutation=Mutation)
