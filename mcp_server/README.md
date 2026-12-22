# PromptSafe MCP Server

Zero-dependency stdio JSON-RPC 2.0 MCP server exposing `execute_sql` and `execute_shell` to Google Antigravity, Cursor, and Claude Code.

## Quick Setup

1. Start the FastAPI backend:
   ```powershell
   cd backend
   python -m uvicorn app.main:app --reload --port 8000
   ```
2. Copy `configs/antigravity_mcp_config.json` (or `configs/cursor_mcp.json`) into your IDE's MCP configuration file (update the path to `server.py` if cloned elsewhere).
3. Restart your IDE agent. Every SQL/shell call sent through PromptSafe MCP is evaluated by policy rules, the offline ML risk classifier, and sandbox dry-runs before running.
