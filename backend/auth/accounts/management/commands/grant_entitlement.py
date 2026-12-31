from datetime import timedelta

from accounts.models import Organization
from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone


class Command(BaseCommand):
    help = "Give an organization access to a paid product."

    def add_arguments(self, parser):
        parser.add_argument("org")
        parser.add_argument("product")
        parser.add_argument("--days", type=int, help="omit for no expiry")

    def handle(self, *args, org, product, days, **opts):
        organization = Organization.objects.filter(slug=org).first()
        if organization is None:
            raise CommandError(f"unknown organization '{org}'")
        expires = None if days is None else timezone.now() + timedelta(days=days)
        organization.entitlements.update_or_create(
            product=product, defaults={"expires_at": expires}
        )
        self.stdout.write(f"{org} -> {product}, expires {expires or 'never'}")
