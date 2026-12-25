from django.core.management.base import BaseCommand

from accounts.models import BetaInvite, User


class Command(BaseCommand):
    help = "Invite email addresses to the closed beta."

    def add_arguments(self, parser):
        parser.add_argument("emails", nargs="+")

    def handle(self, *args, emails, **opts):
        for raw in emails:
            email = User.objects.normalize_email(raw)
            _, created = BetaInvite.objects.get_or_create(email=email)
            self.stdout.write(f"{'invited' if created else 'already invited'} {email}")