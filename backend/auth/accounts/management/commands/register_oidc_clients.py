from django.core.management.base import BaseCommand
from oauth2_provider.models import get_application_model

RUNTIME_REDIRECT_URIS = "http://127.0.0.1:53682/callback"  # match the runtime's loopback listener


class Command(BaseCommand):
    help = "Create or update first-party OIDC clients."

    def handle(self, *args, **opts):
        Application = get_application_model()
        _, created = Application.objects.update_or_create(
            client_id="artemis-runtime",
            defaults={
                "name": "Artemis Runtime",
                "client_type": Application.CLIENT_PUBLIC,
                "authorization_grant_type": Application.GRANT_AUTHORIZATION_CODE,
                "redirect_uris": RUNTIME_REDIRECT_URIS,
                "algorithm": Application.RS256_ALGORITHM,
                "skip_authorization": True,
            },
        )
        self.stdout.write("created artemis-runtime" if created else "updated artemis-runtime")
