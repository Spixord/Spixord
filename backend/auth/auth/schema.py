import json
import logging
import random
import traceback

import graphene
import graphql_jwt
from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import default_token_generator
from django.core.cache import cache
from django.core.exceptions import ValidationError
from django.core.mail import send_mail
from django.http import JsonResponse
from django.template.loader import render_to_string
from django.utils import timezone
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from graphene import relay
from graphene_django import DjangoObjectType
from graphene_django.filter import DjangoFilterConnectionField
from graphql_jwt.decorators import login_required, staff_member_required
from graphql_jwt.refresh_token.shortcuts import get_refresh_token
from kombu import Connection

# from google.auth.transport import requests as google_requests
# from google.oauth2 import id_token
from accounts.models import UserPreferences, Role, Waitlist

User = get_user_model()

logger = logging.getLogger(__name__)


class RoleNode(DjangoObjectType):
    class Meta:
        model = Role
        interfaces = (relay.Node,)
        filter_fields = ["name"]


class UserNode(DjangoObjectType):
    role = graphene.String()
    # Non-null list and non-null items
    roles = graphene.List(graphene.NonNull(RoleNode), required=True)

    class Meta:
        model = User
        interfaces = (relay.Node,)
        filter_fields = ["email", "first_name", "last_name"]

    def resolve_role(self, info):
        roles_qs = self.roles.all()
        if roles_qs.exists():
            return roles_qs.first().name.lower()
        return None

    def resolve_roles(self, info):
        # Ensure we always return a list (never None)
        return list(self.roles.all())


class UserPreferencesNode(DjangoObjectType):
    class Meta:
        model = UserPreferences
        interfaces = (relay.Node,)


class WaitlistNode(DjangoObjectType):
    class Meta:
        model = Waitlist
        interfaces = (relay.Node,)
        filter_fields = ["email", "is_verified"]


class JoinWaitlist(relay.ClientIDMutation):
    """
    Sends a 6-digit verification code to join the waitlist.
    """

    success = graphene.Boolean()
    errors = graphene.List(graphene.String)

    class Input:
        email = graphene.String(required=True)

    @classmethod
    def rate_limit_check(cls, email):
        cache_key = f"waitlist_email_{email}"
        if cache.get(cache_key):
            raise ValidationError("Please wait before requesting another code.")
        cache.set(cache_key, True, 50)  # 5 minutes cooldown

    @classmethod
    def generate_verification_code(cls, email):
        code = str(random.randint(100000, 999999))
        cache.set(
            f"waitlist_verification_{email}", code, timeout=600
        )  # Expires in 10 mins
        return code

    @classmethod
    def send_email(cls, email, code):
        subject = "Join Spixord Waitlist - Verify Your Email"

        html_message = render_to_string(
            "waitlist_verification.html",
            {
                "email": email,
                "code": code,
                "site_name": "SPIXORD",
            },
        )

        plain_message = (
            f"Your waitlist verification code is: {code}.\nIt expires in 10 minutes."
        )

        send_mail(
            subject=subject,
            message=plain_message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[email],
            html_message=html_message,
            fail_silently=False,
        )

    @classmethod
    def mutate_and_get_payload(cls, root, info, email):
        try:
            # Check if email already exists in waitlist
            if Waitlist.objects.filter(email=email).exists():
                return cls(success=False, errors=["Email already exists in waitlist."])

            cls.rate_limit_check(email)
            code = cls.generate_verification_code(email)
            cls.send_email(email, code)

            return cls(success=True, errors=None)
        except ValidationError as e:
            return cls(success=False, errors=[str(e)])
        except Exception as e:
            logger.error(
                "JoinWaitlist error: %s\nTraceback:\n%s",
                str(e),
                traceback.format_exc(),
            )
            return cls(success=False, errors=["An unexpected error occurred."])


class VerifyWaitlistEmail(relay.ClientIDMutation):
    """
    Verifies the email and adds to waitlist.
    """

    success = graphene.Boolean()
    errors = graphene.List(graphene.String)

    class Input:
        email = graphene.String(required=True)
        code = graphene.String(required=True)

    @classmethod
    def mutate_and_get_payload(cls, root, info, email, code):
        try:
            stored_code = cache.get(f"waitlist_verification_{email}")
            if not stored_code or stored_code != code:
                return cls(success=False, errors=["Invalid or expired code."])

            # Create waitlist entry with verified status
            waitlist_entry, created = Waitlist.objects.get_or_create(
                email=email,
                defaults={"is_verified": True, "verified_at": timezone.now()},
            )

            if not created:
                # If entry exists but wasn't verified
                waitlist_entry.is_verified = True
                waitlist_entry.verified_at = timezone.now()
                waitlist_entry.save()

            cache.delete(f"waitlist_verification_{email}")

            # Broadcast update to all connected WebSocket clients
            try:
                from asgiref.sync import async_to_sync
                from channels.layers import get_channel_layer

                channel_layer = get_channel_layer()
                new_count = Waitlist.objects.filter(is_verified=True).count()

                # Send message to all clients in the waitlist_updates group
                async_to_sync(channel_layer.group_send)(
                    "waitlist_updates",
                    {
                        "type": "waitlist_update",
                        "count": new_count,
                    },
                )
            except Exception as broadcast_error:
                # Log but don't fail the mutation if broadcast fails
                import logging

                logger = logging.getLogger(__name__)
                logger.error(f"Failed to broadcast waitlist update: {broadcast_error}")

            return cls(success=True, errors=None)

        except Exception as e:
            import logging

            logger = logging.getLogger(__name__)
            logger.error(f"Error in VerifyWaitlistEmail: {e}")
            return cls(success=False, errors=["An unexpected error occurred."])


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


# class GoogleLogin(relay.ClientIDMutation):
#     """
#     Authenticate user with Google OAuth token
#     """
#     user = graphene.Field(UserNode)
#     token = graphene.String()
#     refresh_token = graphene.String()
#     success = graphene.Boolean()
#     errors = graphene.List(graphene.String)
#
#     class Input:
#         google_token = graphene.String(required=True)
#
#     @classmethod
#     def verify_google_token(cls, token):
#         try:
#             # Verify the token with Google
#             idinfo = id_token.verify_oauth2_token(
#                 token,
#                 google_requests.Request(),
#                 settings.GOOGLE_OAUTH2_CLIENT_ID
#             )
#
#             if idinfo['iss'] not in ['accounts.google.com', 'https://accounts.google.com']:
#                 raise ValueError('Wrong issuer.')
#
#             return idinfo
#         except ValueError as e:
#             return None
#
#     @classmethod
#     def mutate_and_get_payload(cls, root, info, google_token):
#         try:
#             # Verify Google token
#             google_user_data = cls.verify_google_token(google_token)
#             if not google_user_data:
#                 return cls(success=False, errors=["Invalid Google token"])
#
#             email = google_user_data.get('email')
#             if not email:
#                 return cls(success=False, errors=["Email not provided by Google"])
#
#             # Check if user exists
#             try:
#                 user = User.objects.get(email=email)
#                 # Update user info from Google if needed
#                 if not user.first_name and google_user_data.get('given_name'):
#                     user.first_name = google_user_data.get('given_name')
#                 if not user.last_name and google_user_data.get('family_name'):
#                     user.last_name = google_user_data.get('family_name')
#                 user.is_verified = True  # Google accounts are pre-verified
#                 user.last_login = timezone.now()
#                 user.save()
#
#             except User.DoesNotExist:
#                 return cls(success=False, errors=["User not found. Please register first."])
#
#             # Generate JWT tokens
#             refresh_token_obj = get_refresh_token(user)
#             token = refresh_token_obj.access_token
#
#             return cls(
#                 user=user,
#                 token=token,
#                 refresh_token=str(refresh_token_obj.token),
#                 success=True,
#                 errors=None
#             )
#
#         except Exception as e:
#             return cls(success=False, errors=[str(e)])
#
#
# class GoogleRegister(relay.ClientIDMutation):
#     """
#     Register new user with Google OAuth
#     """
#     user = graphene.Field(UserNode)
#     token = graphene.String()
#     refresh_token = graphene.String()
#     success = graphene.Boolean()
#     errors = graphene.List(graphene.String)
#
#     class Input:
#         google_token = graphene.String(required=True)
#         # Optional additional fields that Google doesn't provide
#         date_of_birth = graphene.Date()
#         gender = graphene.String()
#         address = graphene.String()
#         preferred_lang = graphene.String(default_value="en")
#         company = graphene.String()
#         job_title = graphene.String()
#         industry = graphene.String()
#         experience = graphene.Int()
#
#     @classmethod
#     def verify_google_token(cls, token):
#         try:
#             idinfo = id_token.verify_oauth2_token(
#                 token,
#                 google_requests.Request(),
#                 settings.GOOGLE_OAUTH2_CLIENT_ID
#             )
#
#             if idinfo['iss'] not in ['accounts.google.com', 'https://accounts.google.com']:
#                 raise ValueError('Wrong issuer.')
#
#             return idinfo
#         except ValueError as e:
#             return None
#
#     @classmethod
#     def mutate_and_get_payload(cls, root, info, google_token, **kwargs):
#         try:
#             # Verify Google token
#             google_user_data = cls.verify_google_token(google_token)
#             if not google_user_data:
#                 return cls(success=False, errors=["Invalid Google token"])
#
#             email = google_user_data.get('email')
#             if not email:
#                 return cls(success=False, errors=["Email not provided by Google"])
#
#             # Check if user already exists
#             if User.objects.filter(email=email).exists():
#                 return cls(success=False, errors=["User with this email already exists"])
#
#             # Create new user
#             user_data = {
#                 'email': email,
#                 'first_name': google_user_data.get('given_name', ''),
#                 'last_name': google_user_data.get('family_name', ''),
#                 'is_verified': True,  # Google accounts are pre-verified
#             }
#
#             # Add optional fields
#             for field in ['date_of_birth', 'gender', 'address', 'preferred_lang',
#                           'company', 'job_title', 'industry', 'experience']:
#                 if kwargs.get(field) is not None:
#                     user_data[field] = kwargs[field]
#
#             # Set default values for required fields if not provided
#             if not user_data.get('preferred_lang'):
#                 user_data['preferred_lang'] = 'en'
#
#             user = User(**user_data)
#             # No password needed for OAuth users, but Django requires one
#             user.set_unusable_password()
#             user.save()
#
#             # Generate JWT tokens
#             refresh_token_obj = get_refresh_token(user)
#             token = refresh_token_obj.access_token
#
#             return cls(
#                 user=user,
#                 token=token,
#                 refresh_token=str(refresh_token_obj.token),
#                 success=True,
#                 errors=None
#             )
#
#         except Exception as e:
#             return cls(success=False, errors=[str(e)])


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
        print("Received input kwargs:", kwargs, flush=True)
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
        subject = "Verify Your Email Address"

        # Render the HTML template
        html_message = render_to_string(
            "email_verification.html",
            {
                "user": user,
                "code": code,
                "site_name": "SPIXORD",
                "verification_url": f"{settings.FRONTEND_URL}/verify-email/{code}",
            },
        )

        # Plain text fallback
        plain_message = f"Hello {user.first_name},\n\nYour verification code is: {code}.\nIt expires in 10 minutes."

        send_mail(
            subject=subject,
            message=plain_message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            html_message=html_message,
            fail_silently=False,
        )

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


class RevokeToken(relay.ClientIDMutation):
    revoked = graphene.Boolean()

    class Input:
        pass

    @classmethod
    @login_required
    def mutate_and_get_payload(cls, root, info, **kwargs):
        request = info.context
        refresh_token = get_refresh_token(request)

        if not refresh_token:
            return JsonResponse({"error": "No refresh token found"}, status=400)

        refresh_token.revoke(request)

        return cls(revoked=True)


class Query(graphene.ObjectType):
    user = relay.Node.Field(UserNode)
    all_users = DjangoFilterConnectionField(UserNode)
    me = graphene.Field(UserNode)
    is_authenticated = graphene.Boolean()
    waitlist = relay.Node.Field(WaitlistNode)
    all_waitlist = DjangoFilterConnectionField(WaitlistNode)
    waitlist_count = graphene.Int()

    @login_required
    def resolve_me(self, info):
        return User.objects.select_related("userpreferences").get(
            pk=info.context.user.pk
        )

    def resolve_is_authenticated(self, info):
        return info.context.user.is_authenticated

    def resolve_waitlist_count(self, info):
        return Waitlist.objects.filter(is_verified=True).count()


class Mutation(graphene.ObjectType):
    token_auth = ObtainJSONWebToken.Field()
    verify_token = graphql_jwt.relay.Verify.Field()
    refresh_token = graphql_jwt.relay.Refresh.Field()
    delete_token_cookie = graphql_jwt.relay.DeleteJSONWebTokenCookie.Field()
    revoke_token = RevokeToken.Field()
    delete_refresh_token_cookie = graphql_jwt.relay.DeleteRefreshTokenCookie.Field()
    request_role_upgrade = RequestRoleUpgrade.Field()
    update_user_roles = UpdateUserRoles.Field()

    request_password_reset = RequestPasswordReset.Field()
    validate_reset_token = ValidatePasswordResetToken.Field()
    reset_password = ResetPassword.Field()

    send_verification_email = SendVerificationCode.Field()
    verify_email = VerifyEmailWithCode.Field()

    join_waitlist = JoinWaitlist.Field()
    verify_waitlist_email = VerifyWaitlistEmail.Field()

    create_user = CreateUser.Field()
    update_user_details = UpdateUserDetails.Field()
    update_preferences = UpdatePreferences.Field()
    # google_login = GoogleLogin.Field()
    # google_register = GoogleRegister.Field()


schema = graphene.Schema(query=Query, mutation=Mutation)
