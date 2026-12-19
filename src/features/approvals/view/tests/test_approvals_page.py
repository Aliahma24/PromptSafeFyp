from src.tests.test_setup import PromptSafeTestCase


class ApprovalsPageTests(PromptSafeTestCase):
    def test_approvals_page_renders_seeded_cards(self):
        resp = self.client.get("/approvals")
        self.assertEqual(resp.status_code, 200)
        self.assertContains(resp, "Pending Approvals")
        self.assertContains(resp, "Clean up 142 inactive user accounts")
        self.assertContains(resp, "Update tax rate on 38 draft orders")
