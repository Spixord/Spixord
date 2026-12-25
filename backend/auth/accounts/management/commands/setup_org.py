from django.core.management.base import BaseCommand, CommandError

from accounts.models import Organization, User


class Command(BaseCommand):
    help = "Create an organization and add existing users to it. Safe to re-run."

    def add_arguments(self, parser):
        parser.add_argument("slug")
        parser.add_argument("name")
        parser.add_argument("emails", nargs="+")

    def handle(self, *args, slug, name, emails, **opts):
        users = []
        for email in emails:
            user = User.objects.filter(email=User.objects.normalize_email(email)).first()
            if user is None:
                raise CommandError(f"no account for {email}")
            users.append(user)
        org, _ = Organization.objects.update_or_create(slug=slug, defaults={"name": name})
        org.members.add(*users)
        self.stdout.write(f"organization '{org.slug}' has {org.members.count()} member(s)")