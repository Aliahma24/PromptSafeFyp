from src.tests.test_setup import PromptSafeTestCase


class ActivityLogPageTests(PromptSafeTestCase):
    def test_activity_log_page_renders_entries(self):
        resp = self.client.get("/activity")
        self.assertEqual(resp.status_code, 200)
        self.assertContains(resp, "SHA-256 Activity Log")
        self.assertContains(resp, "Verify Chain Integrity")
        self.assertContains(resp, "Blocked DELETE without WHERE on payments table")
