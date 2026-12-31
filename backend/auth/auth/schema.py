import logging

import graphene
from accounts.gql_auth import login_required
from accounts.login import sign_in
from accounts.models import BetaInvite, Role, UserPreferences, Waitlist
from accounts.security import (
    check_otp,
    cooldown,
    issue_otp,
)
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth import logout as django_logout
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError
from django.core.mail import send_mail
from django.core.validators import validate_email
from django.db import IntegrityError, transaction
from django.template.loader import render_to_string
from django.utils import timezone
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from graphene import relay
from graphene_django import DjangoObjectType

User = get_user_model()
logger = logging.getLogger(__name__)


def _norm(email: str) -> str:
    return User.objects.normalize_email(email)


def _send_html_mail(subject, template, context, plain, to):
    send_mail(
        subject=subject,
        message=plain,
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[to],
        html_message=render_to_string(template, context),
        fail_silently=False,
    )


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
        fields = (
            "id",
            "email",
            "first_name",
            "last_name",
            "date_of_birth",
            "gender",
            "address",
            "preferred_lang",
            "company",
            "job_title",
            "industry",
            "experience",
            "is_verified",
            "is_admin",
            "is_active",
            "created_at",
            "updated_at",
            "userpreferences",
        )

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


class Login(relay.ClientIDMutation):
    class Input:
        email = graphene.String(required=True)
        password = graphene.String(required=True)

    user = graphene.Field(UserNode)
    success = graphene.Boolean()
    errors = graphene.List(graphene.String)

    @classmethod
    def mutate_and_get_payload(cls, root, info, email, password):
        user, error = sign_in(info.context, email, password)
        if user is None:
            return cls(success=False, errors=[error])
        return cls(user=user, success=True, errors=None)


class Logout(relay.ClientIDMutation):
    success = graphene.Boolean()

    @classmethod
    def mutate_and_get_payload(cls, root, info):
        django_logout(info.context)
        return cls(success=True)


# ---- Registration / profile --------------------------------------------------
class CreateUser(relay.ClientIDMutation):
    class Input:
        email = graphene.String(required=True)
        password = graphene.String(required=True)
        first_name = graphene.String(required=True)
        last_name = graphene.String(required=True)
        date_of_birth = graphene.Date()
        gender = graphene.String()
        address = graphene.String()
        preferred_lang = graphene.String(default_value="en")
        company = graphene.String()
        job_title = graphene.String()
        industry = graphene.String()
        experience = graphene.Int()

    user = graphene.Field(UserNode)
    success = graphene.Boolean()
    errors = graphene.List(graphene.String)

    @classmethod
    def mutate_and_get_payload(cls, root, info, email, password, first_name, last_name, **profile):
        email = _norm(email)
        try:
            validate_email(email)
            validate_password(
                password, User(email=email, first_name=first_name, last_name=last_name)
            )
        except ValidationError as e:
            return cls(success=False, errors=list(e.messages))

        if not BetaInvite.objects.filter(email=email).exists():
            return cls(success=False, errors=["Spixord is invite-only during the closed beta."])

        extra = {k: v for k, v in profile.items() if v is not None}
        try:
            with transaction.atomic():
                if User.objects.filter(email=email).exists():
                    raise IntegrityError
                user = User.objects.create_user(
                    email=email,
                    password=password,
                    first_name=first_name,
                    last_name=last_name,
                    **extra,
                )
        except IntegrityError:
            return cls(success=False, errors=["An account with this email already exists."])
        return cls(user=user, success=True, errors=None)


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

    @classmethod
    @login_required
    def mutate_and_get_payload(cls, root, info, **kwargs):
        user = info.context.user
        try:
            for key, value in kwargs.items():
                if value is not None:
                    setattr(user, key, value)
            user.full_clean(exclude=["password"])
            user.save()
            return cls(user=user, success=True, error=None)
        except ValidationError as e:
            return cls(success=False, error="; ".join(e.messages), user=None)
        except Exception:
            logger.exception("UpdateUserDetails failed")
            return cls(success=False, error="An unexpected error occurred.", user=None)


class UpdatePreferences(relay.ClientIDMutation):
    class Input:
        dark_mode = graphene.Boolean(required=True)

    preferences = graphene.Field(UserPreferencesNode)

    @classmethod
    @login_required
    def mutate_and_get_payload(cls, root, info, dark_mode):
        prefs, _ = UserPreferences.objects.get_or_create(user=info.context.user)
        prefs.dark_mode = dark_mode
        prefs.save()
        return cls(preferences=prefs)


# ---- Password reset ----------------------------------------------------------
class RequestPasswordReset(relay.ClientIDMutation):
    class Input:
        email = graphene.String(required=True)

    success = graphene.Boolean()
    errors = graphene.List(graphene.String)

    @classmethod
    def mutate_and_get_payload(cls, root, info, email):
        email = _norm(email)
        if not cooldown(f"cooldown:pwreset:{email}", 300):
            return cls(success=False, errors=["Please wait before requesting another reset email."])
        try:
            user = User.objects.filter(email=email, is_active=True).first()
            if user:  # identical response either way: no enumeration
                uid = urlsafe_base64_encode(force_bytes(user.pk))
                token = default_token_generator.make_token(user)
                reset_url = f"{settings.FRONTEND_URL}/reset-password/{uid}/{token}"
                _send_html_mail(
                    "Password Reset Request",
                    "password_reset_email.html",
                    {"user": user, "reset_url": reset_url, "site_name": settings.SITE_NAME},
                    f"Reset your password: {reset_url}",
                    user.email,
                )
            return cls(success=True, errors=None)
        except Exception:
            logger.exception("RequestPasswordReset failed")
            return cls(success=False, errors=["An unexpected error occurred."])


def _user_from_uid(uidb64):
    try:
        return User.objects.get(pk=force_str(urlsafe_base64_decode(uidb64)))
    except (TypeError, ValueError, OverflowError, ValidationError, User.DoesNotExist):
        return None


class ValidatePasswordResetToken(relay.ClientIDMutation):
    class Input:
        token = graphene.String(required=True)
        uidb64 = graphene.String(required=True)

    success = graphene.Boolean()
    errors = graphene.List(graphene.String)

    @classmethod
    def mutate_and_get_payload(cls, root, info, token, uidb64):
        user = _user_from_uid(uidb64)
        if user is None or not default_token_generator.check_token(user, token):
            return cls(success=False, errors=["Invalid or expired link"])
        return cls(success=True, errors=None)


class ResetPassword(relay.ClientIDMutation):
    class Input:
        token = graphene.String(required=True)
        uidb64 = graphene.String(required=True)
        new_password = graphene.String(required=True)
        confirm_password = graphene.String(required=True)

    success = graphene.Boolean()
    errors = graphene.List(graphene.String)

    @classmethod
    def mutate_and_get_payload(cls, root, info, token, uidb64, new_password, confirm_password):
        if new_password != confirm_password:
            return cls(success=False, errors=["Passwords do not match"])
        user = _user_from_uid(uidb64)
        if user is None or not default_token_generator.check_token(user, token):
            return cls(success=False, errors=["Invalid or expired link"])
        try:
            validate_password(new_password, user)
        except ValidationError as e:
            return cls(success=False, errors=list(e.messages))
        user.set_password(new_password)  # also invalidates every existing session
        user.save(update_fields=["password", "updated_at"])
        return cls(success=True, errors=None)


# ---- Email verification ------------------------------------------------------
class SendVerificationCode(relay.ClientIDMutation):
    class Input:
        email = graphene.String(required=True)

    success = graphene.Boolean()
    errors = graphene.List(graphene.String)

    @classmethod
    def mutate_and_get_payload(cls, root, info, email):
        email = _norm(email)
        if not cooldown(f"cooldown:verify_email:{email}", 60):
            return cls(success=False, errors=["Please wait before requesting another code."])
        try:
            user = User.objects.filter(email=email).first()
            if user is None:
                return cls(success=True, errors=None)  # no enumeration
            if user.is_verified:
                return cls(success=False, errors=["Email is already verified."])
            code = issue_otp("verify_email", email)
            _send_html_mail(
                "Verify Your Email Address",
                "email_verification.html",
                {
                    "user": user,
                    "code": code,
                    "site_name": "SPIXORD",
                    "verification_url": f"{settings.FRONTEND_URL}/verify-email/{code}",
                },
                f"Hello {user.first_name},\n\nYour verification code is: {code}.\nIt expires in 10 minutes.",
                user.email,
            )
            return cls(success=True, errors=None)
        except Exception:
            logger.exception("SendVerificationCode failed")
            return cls(success=False, errors=["An unexpected error occurred."])


class VerifyEmailWithCode(relay.ClientIDMutation):
    class Input:
        email = graphene.String(required=True)
        code = graphene.String(required=True)

    success = graphene.Boolean()
    errors = graphene.List(graphene.String)

    @classmethod
    def mutate_and_get_payload(cls, root, info, email, code):
        email = _norm(email)
        if not check_otp("verify_email", email, code):
            return cls(success=False, errors=["Invalid or expired code."])
        user = User.objects.filter(email=email).first()
        if user is None:
            return cls(success=False, errors=["Invalid or expired code."])
        user.is_verified = True
        user.save(update_fields=["is_verified", "updated_at"])  # still emits user.upserted
        return cls(success=True, errors=None)


# ---- Waitlist ----------------------------------------------------------------
class JoinWaitlist(relay.ClientIDMutation):
    class Input:
        email = graphene.String(required=True)

    success = graphene.Boolean()
    errors = graphene.List(graphene.String)

    @classmethod
    def mutate_and_get_payload(cls, root, info, email):
        email = _norm(email)
        try:
            if Waitlist.objects.filter(email=email).exists():
                return cls(success=False, errors=["Email already exists in waitlist."])
            if not cooldown(f"cooldown:waitlist:{email}", 60):
                return cls(success=False, errors=["Please wait before requesting another code."])
            code = issue_otp("waitlist", email)
            _send_html_mail(
                "Join Spixord Waitlist - Verify Your Email",
                "waitlist_verification.html",
                {"email": email, "code": code, "site_name": "SPIXORD"},
                f"Your waitlist verification code is: {code}.\nIt expires in 10 minutes.",
                email,
            )
            return cls(success=True, errors=None)
        except Exception:
            logger.exception("JoinWaitlist failed")
            return cls(success=False, errors=["An unexpected error occurred."])


class VerifyWaitlistEmail(relay.ClientIDMutation):
    class Input:
        email = graphene.String(required=True)
        code = graphene.String(required=True)

    success = graphene.Boolean()
    errors = graphene.List(graphene.String)

    @classmethod
    def mutate_and_get_payload(cls, root, info, email, code):
        email = _norm(email)
        try:
            if not check_otp("waitlist", email, code):
                return cls(success=False, errors=["Invalid or expired code."])
            entry, created = Waitlist.objects.get_or_create(
                email=email, defaults={"is_verified": True, "verified_at": timezone.now()}
            )
            if not created and not entry.is_verified:
                entry.is_verified = True
                entry.verified_at = timezone.now()
                entry.save()
            try:
                async_to_sync(get_channel_layer().group_send)(
                    "waitlist_updates",
                    {
                        "type": "waitlist_update",
                        "count": Waitlist.objects.filter(is_verified=True).count(),
                    },
                )
            except Exception:
                logger.exception("waitlist broadcast failed")
            return cls(success=True, errors=None)
        except Exception:
            logger.exception("VerifyWaitlistEmail failed")
            return cls(success=False, errors=["An unexpected error occurred."])


class Query(graphene.ObjectType):
    me = graphene.Field(UserNode)
    is_authenticated = graphene.Boolean()
    waitlist_count = graphene.Int()

    def resolve_me(self, info):
        user = info.context.user
        if not user.is_authenticated:
            return None  # anonymous is not an error
        return User.objects.select_related("userpreferences").get(pk=user.pk)

    def resolve_is_authenticated(self, info):
        return info.context.user.is_authenticated

    def resolve_waitlist_count(self, info):
        return Waitlist.objects.filter(is_verified=True).count()


class Mutation(graphene.ObjectType):
    login = Login.Field()
    logout = Logout.Field()
    create_user = CreateUser.Field()
    update_user_details = UpdateUserDetails.Field()
    update_preferences = UpdatePreferences.Field()
    request_password_reset = RequestPasswordReset.Field()
    validate_reset_token = ValidatePasswordResetToken.Field()
    reset_password = ResetPassword.Field()
    send_verification_email = SendVerificationCode.Field()
    verify_email = VerifyEmailWithCode.Field()
    join_waitlist = JoinWaitlist.Field()
    verify_waitlist_email = VerifyWaitlistEmail.Field()


schema = graphene.Schema(query=Query, mutation=Mutation)
