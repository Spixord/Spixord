from accounts.events import emit_user
from accounts.models import User
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    def handle(self, *args, **opts):
        for u in User.objects.iterator():
            emit_user(u)
