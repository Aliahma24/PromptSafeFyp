# PromptSafe: Pre-Execution Safety Checking for AI Agent Actions

PromptSafe sits between AI coding agents (Google Antigravity, Cursor, Claude Code) and real databases or terminals. Every proposed SQL statement and shell command passes through deterministic policy rules, an offline `scikit-learn` ML risk classifier, an isolated sandbox dry-run, optional human review via the web app, pre-execution snapshots with 1-click rollback, and a SHA-256 hash-chained audit log.

## Repository Layout

- `frontend/` — React 18 + Vite + TypeScript + Tailwind CSS dashboard (deployed on Vercel)
- `backend/` — FastAPI safety engine, policy rules, offline ML classifier, sandbox dry-run, snapshots/rollback, SHA-256 audit log, and SSE live events
- `mcp_server/` — Universal stdio JSON-RPC 2.0 MCP server (`execute_sql`, `execute_shell`) with sample configs for Antigravity and Cursor

## Run Locally

### 1. Train Offline ML Models (one-time)

```powershell
cd backend
python -m app.classifier.train
python -m app.classifier.evaluate
```

### 2. Start FastAPI Backend

```powershell
cd backend
python -m uvicorn app.main:app --reload --port 8000
```

Health check: `http://127.0.0.1:8000/health` | API docs: `http://127.0.0.1:8000/docs`

### 3. Start React Frontend (Connected to Live Backend)

Create `frontend/.env` with:

```env
VITE_USE_MOCKS=false
VITE_API_BASE_URL=http://localhost:8000
VITE_LIVE_EVENTS_URL=http://localhost:8000/api/events
```

Then run:

```powershell
cd frontend
npm install
npm run dev
```

### 4. Connect IDE via MCP

Add the entry from `mcp_server/configs/antigravity_mcp_config.json` (or `cursor_mcp.json`) to your IDE MCP settings and restart the agent.

## Run Tests

```powershell
cd backend
python -m unittest discover -s tests -v
```
