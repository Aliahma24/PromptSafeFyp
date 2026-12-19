from src.tests.test_setup import PromptSafeTestCase


class BackupsPageTests(PromptSafeTestCase):
    def test_backups_page_renders_snapshots(self):
        resp = self.client.get("/backups")
        self.assertEqual(resp.status_code, 200)
        self.assertContains(resp, "Backups &amp; 1-Click Restore")
        self.assertContains(resp, "Users Table Snapshot")
        self.assertContains(resp, "Product Pricing Snapshot")
