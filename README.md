# PromptSafe (Pure Python Django MVVM)

100% pure Python Django conversion of PromptSafe preserving the original **MVVM folder structure**, layout, animations, colors, typography, and functionality — with **zero** `.html`, `.css`, `.js`, `.jsx`, `.ts`, `.tsx`, `.svg`, or `frontend/` files in the project.

## Folder Structure (MVVM)

```
PromptSafeFyp/
├── manage.py
├── requirements.txt
├── db.sqlite3
├── promptsafe_project/          # Django settings, root URLs, WSGI/ASGI
└── src/                         # Pure Python MVVM Django app
    ├── app/                     # Providers, routes, layout shell, session state
    ├── core/                    # Config, utils, HTTP helpers, realtime event bus
    ├── features/
    │   ├── home/                # model/, viewmodel/, view/ (+ view/tests/)
    │   ├── approvals/           # model/, viewmodel/, view/ (+ view/tests/)
    │   ├── snapshots/           # model/, viewmodel/, view/ (+ view/tests/)
    │   └── audit/               # model/, viewmodel/, view/ (+ view/tests/)
    ├── mocks/                   # Deterministic policy engine & idempotent DB seeder
    ├── management/commands/     # `seed_promptsafe` management command
    ├── shared/                  # Domain ORM models, reusable UI components, toast hook
    ├── theme/                   # Color tokens, motion definitions, embedded CSS module
    └── tests/                   # Shared test setup & policy/API/SHA-256 chain tests
```

## Run Locally

```powershell
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py seed_promptsafe
.\.venv\Scripts\python.exe manage.py runserver
```

Open **http://127.0.0.1:8000/** (Django Admin at `/admin/`).

## Tests

```powershell
.\.venv\Scripts\python.exe manage.py test src
```
