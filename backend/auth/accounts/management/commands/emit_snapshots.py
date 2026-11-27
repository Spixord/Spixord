from django.core.management.base import BaseCommand

from accounts.events import emit_user
from accounts.models import User


class Command(BaseCommand):
    def handle(self, *args, **opts):
        for u in User.objects.iterator():
            emit_user(u)