from django.core.management.base import BaseCommand
from src.mocks.mock_database import ensure_seeded


class Command(BaseCommand):
    help = "Seed initial PromptSafe approvals, snapshots, and SHA-256 activity logs."

    def handle(self, *args, **options):
        if ensure_seeded():
            self.stdout.write(self.style.SUCCESS("Seeded PromptSafe initial database records."))
        else:
            self.stdout.write("PromptSafe database already contains records; skipping seed.")
