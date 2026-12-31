import json

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand

User = get_user_model()


class Command(BaseCommand):
    help = "Delete all users listed in user_ids_mapping.json"

    def add_arguments(self, parser):
        parser.add_argument(
            "--mapping",
            "-m",
            default="backend/auth/user_ids_mapping.json",
            help="Path to the JSON file with email→UUID mapping",
        )

    def handle(self, *args, **opts):
        mapping_path = opts["mapping"]
        try:
            with open(mapping_path) as f:
                mapping = json.load(f)
        except FileNotFoundError:
            return self.stderr.write(f"❌ Mapping file not found: {mapping_path}")

        to_delete = []
        for email, uid in mapping.items():
            try:
                user = User.objects.get(pk=uid)
                to_delete.append(user)
                self.stdout.write(f"Will delete {email} ({uid})")
            except User.DoesNotExist:
                self.stderr.write(f"⚠ User not found: {email} ({uid})")

        count, _ = User.objects.filter(pk__in=[u.pk for u in to_delete]).delete()
        self.stdout.write(self.style.SUCCESS(f"Deleted {count} user(s)."))


# docker-compose exec auth python manage.py bulk_delete_users --mapping user_ids_mapping.json
