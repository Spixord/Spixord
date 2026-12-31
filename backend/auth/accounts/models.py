import uuid

from backend_shared.events.models import OutboxEventBase, ProcessedEventBase
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager
from django.db import models
from django.db.models.signals import post_save
from django.dispatch import receiver


class UserManager(BaseUserManager):
    @classmethod
    def normalize_email(cls, email):
        return (email or "").strip().lower()

    def _create(self, email, password, **extra):
        if not email:
            raise ValueError("User must have an email address")
        user = self.model(email=self.normalize_email(email), **extra)
        user.set_password(password)  # None -> unusable password (social accounts)
        user.save(using=self._db)  # post_save signal assigns the USER role
        return user

    def create_user(self, email, password=None, **extra):
        return self._create(email, password, **extra)

    def create_superuser(self, email, password=None, **extra):
        user = self._create(email, password, is_admin=True, is_verified=True, **extra)
        admin_role, _ = Role.objects.get_or_create(name="ADMIN", defaults={"permissions": []})
        user.roles.set([admin_role])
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
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False, unique=True)
    email = models.EmailField(verbose_name="Email", max_length=255, unique=True)
    first_name = models.CharField(max_length=200, blank=True, default="")
    last_name = models.CharField(max_length=200, blank=True, default="")
    date_of_birth = models.DateField(null=True, blank=True)
    gender = models.CharField(max_length=200, blank=True, default="")
    address = models.CharField(max_length=600, blank=True, default="")
    preferred_lang = models.CharField(max_length=200, default="en")
    company = models.CharField(max_length=200, blank=True, default="")
    job_title = models.CharField(max_length=200, blank=True, default="")
    industry = models.CharField(max_length=400, blank=True, default="")
    experience = models.IntegerField(null=True, blank=True)
    roles = models.ManyToManyField(Role, related_name="users")
    is_active = models.BooleanField(default=True)
    is_verified = models.BooleanField(default=False)
    is_admin = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []

    def __str__(self):
        return self.email

    def save(self, *args, **kwargs):
        self.email = UserManager.normalize_email(self.email)
        super().save(*args, **kwargs)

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


class Organization(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    slug = models.SlugField(max_length=50, unique=True)
    name = models.CharField(max_length=200)
    members = models.ManyToManyField(User, related_name="organizations")
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.slug


class Entitlement(models.Model):
    organization = models.ForeignKey(
        Organization, on_delete=models.CASCADE, related_name="entitlements"
    )
    product = models.SlugField(max_length=50)  # plugin slug in the store
    expires_at = models.DateTimeField(null=True, blank=True)  # null: no expiry

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["organization", "product"], name="uniq_entitlement")
        ]


class OutboxEvent(OutboxEventBase):
    pass


class ProcessedEvent(ProcessedEventBase):
    pass


class Waitlist(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False, unique=True)
    email = models.EmailField(unique=True, max_length=255)
    is_verified = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    verified_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.email} - {'Verified' if self.is_verified else 'Pending'}"


class BetaInvite(models.Model):
    email = models.EmailField(unique=True, max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.email
