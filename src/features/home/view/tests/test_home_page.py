from src.tests.test_setup import PromptSafeTestCase


class HomePageTests(PromptSafeTestCase):
    def test_home_page_renders(self):
        resp = self.client.get("/")
        self.assertEqual(resp.status_code, 200)
        self.assertContains(resp, "SQL &amp; Shell Command Simulator")
        self.assertContains(resp, "hex-pulse-canvas")
        self.assertContains(resp, "floating-agents-canvas")
        self.assertContains(resp, "audit-traces-canvas")
        self.assertContains(resp, "MCP IDE Connection")
