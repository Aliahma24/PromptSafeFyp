"""Shared test bootstrap. Mirrors frontend/src/tests/testSetup.ts."""
from django.test import TestCase
from src.mocks.mock_database import ensure_seeded


class PromptSafeTestCase(TestCase):
    def setUp(self):
        super().setUp()
        ensure_seeded()
