import json
from django.urls import reverse
from src.mocks.mock_database import ensure_seeded
from src.mocks.mock_prompt_interpreter import evaluate_command_mock
from src.shared.models.domain import ActivityLog, Approval, RuntimeConfig, Snapshot
from src.tests.test_setup import PromptSafeTestCase


class PolicyAndApiTests(PromptSafeTestCase):
    def test_policy_rules(self):
        self.assertEqual(evaluate_command_mock("DROP TABLE users;", "sql", "Cursor")["decision"], "BLOCK")
        self.assertEqual(evaluate_command_mock("TRUNCATE TABLE x;", "sql", "Cursor")["decision"], "BLOCK")
        self.assertEqual(evaluate_command_mock("DELETE FROM users;", "sql", "Cursor")["decision"], "BLOCK")
        self.assertEqual(evaluate_command_mock("SELECT 1;", "sql", "Cursor")["decision"], "ALLOW")
        self.assertEqual(evaluate_command_mock("DELETE FROM users WHERE id = 1;", "sql", "Cursor")["decision"], "REVIEW")
        self.assertEqual(evaluate_command_mock("rm -rf ./data", "shell", "Claude Code")["decision"], "BLOCK")
        self.assertEqual(evaluate_command_mock("ls -la", "shell", "Cursor")["decision"], "ALLOW")
        self.assertEqual(evaluate_command_mock("mv a b", "shell", "Cursor")["decision"], "REVIEW")

    def test_embedded_assets_return_200(self):
        for path, mime in [
            ("/assets/styles", "text/css"),
            ("/assets/favicon", "image/svg+xml"),
            ("/assets/particles", "application/javascript"),
            ("/assets/feature-cards", "application/javascript"),
            ("/assets/runtime", "application/javascript"),
        ]:
            resp = self.client.get(path)
            self.assertEqual(resp.status_code, 200, path)
            self.assertIn(mime, resp["Content-Type"])

    def test_seed_is_idempotent(self):
        self.assertFalse(ensure_seeded())
        self.assertEqual(Approval.objects.filter(status="pending").count(), 2)
        self.assertEqual(Snapshot.objects.count(), 2)
        self.assertEqual(ActivityLog.objects.count(), 4)

    def test_sha256_hash_chain_and_tamper_detection(self):
        self.assertEqual(self.client.get(reverse("api_audit_verify")).json(), {"state": "verified", "rows": 4})
        first = ActivityLog.objects.order_by("id").first()
        first.description = "TAMPERED"
        first.save(update_fields=["description"])
        self.assertEqual(self.client.get(reverse("api_audit_verify")).json()["state"], "broken")

    def test_evaluate_approve_reject_restore_and_runtime(self):
        ev = self.client.post(
            reverse("api_actions_evaluate"),
            data=json.dumps({
                "command": "DELETE FROM users WHERE active = false;",
                "action_type": "sql",
                "agent": "Antigravity",
                "runtime_mode": "docker_postgres",
            }),
            content_type="application/json",
        )
        self.assertEqual(ev.status_code, 200)
        self.assertEqual(ev.json()["counts"]["approvals"], 3)

        app_resp = self.client.post(
            reverse("api_approval_approve", args=[101]),
            data=json.dumps({"runtime_mode": "local_sqlite"}),
            content_type="application/json",
        )
        self.assertEqual(app_resp.json()["counts"]["snapshots"], 3)

        rej_resp = self.client.post(reverse("api_approval_reject", args=[102]))
        self.assertEqual(rej_resp.json()["counts"]["approvals"], 1)

        res_resp = self.client.post(reverse("api_snapshot_restore", args=[201]))
        self.assertEqual(res_resp.status_code, 200)
        self.assertTrue(Snapshot.objects.get(pk=201).restored)

        rt_resp = self.client.post(
            reverse("api_config_runtime"),
            data=json.dumps({}),
            content_type="application/json",
        )
        self.assertEqual(rt_resp.json()["runtime_mode"], "local_sqlite")
        self.assertEqual(RuntimeConfig.get_solo().runtime_mode, "local_sqlite")
        self.assertEqual(ActivityLog.verify_chain()[0], "verified")
