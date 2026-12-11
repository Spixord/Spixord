from django.conf import settings
from django.utils import timezone
from oauth2_provider.oauth2_validators import OAuth2Validator


class SpixordOAuth2Validator(OAuth2Validator):

    def validate_refresh_token(self, refresh_token, client, request, *args, **kwargs):
        if not super().validate_refresh_token(
            refresh_token, client, request, *args, **kwargs
        ):
            return False
        token = request.refresh_token_instance
        if not token.user.is_active:
            return False
        age = (timezone.now() - token.created).total_seconds()
        return age <= settings.OAUTH2_PROVIDER["REFRESH_TOKEN_EXPIRE_SECONDS"]

    def get_additional_claims(self, request):
        user = request.user
        return {
            "email": user.email,
            "email_verified": user.is_verified,
            "name": f"{user.first_name} {user.last_name}".strip(),
        }
