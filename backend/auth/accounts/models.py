import uuid

from django.contrib.auth.models import AbstractBaseUser, BaseUserManager
from django.db import models
from django.db.models.signals import post_save
from django.dispatch import receiver

from backend_shared.events.models import OutboxEventBase, ProcessedEventBase


class UserManager(BaseUserManager):
    def create_user(
        self,
        email,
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
        password=None,
    ):
        """
        Creates and saves a User with the given email, details, and password.
        """
        if not email:
            raise ValueError("User must have an email address")

        user = self.model(
            email=self.normalize_email(email),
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
        user.save(using=self._db)

        # Assign default role "USER" if not specified.
        default_role, created = Role.objects.get_or_create(
            name="USER",
            defaults={"permissions": []},
        )
        user.roles.add(default_role)

        return user

    def create_superuser(
        self,
        email,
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
        password=None,
    ):
        """
        Creates and saves a superuser with the given email, details, and password.
        Also assigns the ADMIN role to the user.
        """
        user = self.create_user(
            email,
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
            password=password,
        )
        user.is_admin = True
        # Clear default roles and assign the ADMIN role.
        user.roles.clear()
        admin_role, created = Role.objects.get_or_create(
            name="ADMIN",
            defaults={"permissions": []},
        )
        user.roles.add(admin_role)
        user.save(using=self._db)
        return user


class Role(models.Model):
    ROLE_CHOICES = [
        ("USER", "User"),
        ("ADMIN", "Admin"),
        ("ARTIST", "Artist"),
        ("ORGANIZATION", "Organization"),
    ]

    name = models.CharField(max_length=20, choices=ROLE_CHOICES, unique=True)
    permissions = models.JSONField(default=list)  # Store permission keys
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class User(AbstractBaseUser):
    id = models.UUIDField(
        primary_key=True, default=uuid.uuid4, editable=False, unique=True
    )
    email = models.EmailField(verbose_name="Email", max_length=255, unique=True)
    first_name = models.CharField(max_length=200)
    last_name = models.CharField(max_length=200)
    date_of_birth = models.DateField()
    gender = models.CharField(max_length=200)
    address = models.CharField(max_length=600)
    preferred_lang = models.CharField(max_length=200)
    company = models.CharField(max_length=200)
    job_title = models.CharField(max_length=200)
    industry = models.CharField(max_length=400)
    experience = models.IntegerField()
    roles = models.ManyToManyField(Role, related_name="users")
    is_active = models.BooleanField(default=True)
    is_verified = models.BooleanField(default=False)
    is_admin = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = [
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
    ]

    def __str__(self):
        return self.email

    def has_perm(self, perm, obj=None):
        """Return True if the user has a specific permission."""
        return self.is_admin

    def has_module_perms(self, app_label):
        """Return True if the user has permissions to view the app `app_label`."""
        return True

    def has_role(self, role_name):
        """Check if the user has a specific role."""
        return self.roles.filter(name=role_name.upper()).exists()

    def add_role(self, role_name):
        """Add a role to the user."""
        role = Role.objects.get(name=role_name.upper())
        self.roles.add(role)

    def remove_role(self, role_name):
        """Remove a role from the user."""
        role = Role.objects.get(name=role_name.upper())
        self.roles.remove(role)

    @property
    def is_staff(self):
        """Return True if the user is a member of staff."""
        return self.is_admin

    def clean(self):
        """
        Ensure that the user always has at least one role assigned.
        """
        if not self.pk and not self.roles.exists():
            raise ValueError("User must have at least one role.")


class UserPreferences(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    dark_mode = models.BooleanField(default=False)

    def __str__(self):
        return f"{self.user.first_name} {self.user.last_name} Preferences"


@receiver(post_save, sender=User)
def ensure_default_role(sender, instance, created, **kwargs):
    """
    After a user is created, ensure they have at least the default "USER" role.
    """
    if created and instance.roles.count() == 0:
        default_role, _ = Role.objects.get_or_create(
            name="USER",
            defaults={"permissions": []},
        )
        instance.roles.add(default_role)

class OutboxEvent(OutboxEventBase):
    pass


class ProcessedEvent(ProcessedEventBase):
    pass

class Waitlist(models.Model):
    id = models.UUIDField(
        primary_key=True, default=uuid.uuid4, editable=False, unique=True
    )
    email = models.EmailField(unique=True, max_length=255)
    is_verified = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    verified_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.email} - {'Verified' if self.is_verified else 'Pending'}"
