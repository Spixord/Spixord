import os
from datetime import date

from django.contrib.auth import get_user_model
from django.db.models.signals import post_migrate
from django.dispatch import receiver


@receiver(post_migrate)
def create_default_admin(sender, **kwargs):
    """
    Create a default admin user if one does not already exist.
    This is only meant for local development.
    """
    User = get_user_model()
    default_admin_email = os.environ.get("DEFAULT_ADMIN_EMAIL", "admin@example.com")
    default_admin_password = os.environ.get("DEFAULT_ADMIN_PASSWORD", "admin123")

    if not User.objects.filter(email=default_admin_email).exists():
        print("Creating default admin user...")
        User.objects.create_superuser(
            email=default_admin_email,
            password=default_admin_password,
            first_name="Admin",
            last_name="User",
            date_of_birth=date(2000, 1, 1),
            gender="Not Specified",
            address="123 Admin Street",
            preferred_lang="en",
            company="Admin Company",
            job_title="Administrator",
            industry="Administration",
            experience=0,
        )
        print("Default admin user created.")
    else:
        print("Default admin user already exists.")
