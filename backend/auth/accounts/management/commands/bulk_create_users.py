import csv
import json
import os

from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand
from django.db.utils import IntegrityError

User = get_user_model()


class Command(BaseCommand):
    help = "Bulk create users from a CSV or JSONL manifest"

    def add_arguments(self, parser):
        parser.add_argument("--manifest", "-m", required=True, help="/users.csv")

    def handle(self, *args, **opts):
        path = opts["manifest"]
        ext = os.path.splitext(path)[1].lower()

        if ext == ".csv":
            with open(path, newline="", encoding="utf-8") as f:
                entries = list(csv.DictReader(f))
        elif ext in {".jsonl", ".ndjson"}:
            with open(path, encoding="utf-8") as f:
                entries = [json.loads(line) for line in f]
        else:
            self.stderr.write("❌ Unsupported format. Use .csv or .jsonl")
            return

        created = []
        for e in entries:
            try:
                user = User.objects.create_user(
                    email=e["email"],
                    first_name=e["first_name"],
                    last_name=e["last_name"],
                    date_of_birth=e["date_of_birth"],
                    gender=e["gender"],
                    address=e["address"],
                    preferred_lang=e["preferred_lang"],
                    company=e["company"],
                    job_title=e["job_title"],
                    industry=e["industry"],
                    experience=int(e["experience"]),
                    password=e["password"],
                )
                created.append(user)
                self.stdout.write(f"✔ Created {user.email} ({user.id})")
            except (IntegrityError, ValueError, KeyError, ValidationError) as err:
                self.stderr.write(f"⚠ Skipped {e.get('email')}: {err}")

        self.stdout.write(self.style.SUCCESS(f"Done: {len(created)} users created."))

        # Write out a mapping file of email→UUID for your next step
        with open("user_ids_mapping.json", "w") as fmap:
            mapping = {u.email: str(u.id) for u in created}
            json.dump(mapping, fmap, indent=2)
        self.stdout.write("➡ Wrote user_ids_mapping.json")
