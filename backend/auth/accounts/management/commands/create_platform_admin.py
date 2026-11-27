from datetime import date
from getpass import getpass

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError

User = get_user_model()


class Command(BaseCommand):
    help = "Create a verified platform admin. Password is prompted, never passed as an argument."

    def add_arguments(self, parser):
        parser.add_argument("email")

    def handle(self, *args, email, **opts):
        if User.objects.filter(email__iexact=email).exists():
            raise CommandError("user already exists")
        pw = getpass("Password: ")
        if pw != getpass("Repeat: "):
            raise CommandError("passwords differ")
        try:
            validate_password(pw)
        except ValidationError as e:
            raise CommandError("; ".join(e.messages))
        user = User.objects.create_superuser(
            email=email, password=pw, first_name="Platform", last_name="Admin",
            date_of_birth=date(2000, 1, 1), gender="", address="", preferred_lang="en",
            company="Spixord", job_title="Administrator", industry="", experience=0,
        )
        user.is_verified = True
        user.save(update_fields=["is_verified"])
        self.stdout.write(f"created {user.email}")