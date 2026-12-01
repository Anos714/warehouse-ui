# Aegis WMS — Warehouse Management System (UI)

A full-stack **React + TypeScript** and **Django REST Framework** warehouse management application modelling a **5×5 automated floor grid** (`A1`–`E5`), role-based access control (**Admin**, **Auditor**, **Technician**), real-time cross-session map synchronization, shuttle telemetry, and 7-day capacity analytics.

## Links & Live Deployment
- **UI Repository:** https://github.com/Anos714/warehouse-ui
- **API Repository:** https://github.com/Anos714/warehouse-api ([API Setup README](https://github.com/Anos714/warehouse-api/blob/master/README.md))
- **Hosted UI:** https://warehouse-ui-sooty.vercel.app
- **Browser Login URL:** https://warehouse-ui-sooty.vercel.app/login
- **Hosted API:** https://warehouse-api-1ifq.onrender.com (readiness: `https://warehouse-api-1ifq.onrender.com/health/`)
- **Architecture & Decisions:** [DESIGN.md](./DESIGN.md)
- **AI Workflow & Verification:** [AI_USAGE.md](./AI_USAGE.md)

---

## Supported Runtimes
- **Node.js:** `20+` (tested on **Node.js v22.23.5**; `@playwright/test` `1.65.1` requires Node 20+)
- **Python (API):** `3.12+` (tested on **Python 3.12.3**)

---

## Local Setup & Execution

### 1. Start the Backend API (`warehouse-api`)
```bash
git clone https://github.com/Anos714/warehouse-api.git
cd warehouse-api
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

export SQLITE_PATH=./db.sqlite3
export EVAL_ADMIN_USERNAME=demo_admin
export EVAL_ADMIN_PASSWORD=replace-with-local-admin-password
export EVAL_AUDITOR_USERNAME=demo_auditor
export EVAL_AUDITOR_PASSWORD=replace-with-local-auditor-password
export EVAL_TECHNICIAN_USERNAME=demo_technician
export EVAL_TECHNICIAN_PASSWORD=replace-with-local-tech-password

python manage.py migrate --noinput
python manage.py seed_demo
python manage.py runserver 127.0.0.1:8000 --noreload
```

### 2. Start the Frontend UI (`warehouse-ui`)
```bash
git clone https://github.com/Anos714/warehouse-ui.git
cd warehouse-ui
npm install
HOST=127.0.0.1 PORT=5173 VITE_API_BASE_URL=http://127.0.0.1:8000 npm start
```

---

## Environment Variables
See [.env.example](./.env.example) for a template with placeholder values.

| Variable | Purpose | Default / Notes |
| --- | --- | --- |
| `HOST` | Dev server bind host | `127.0.0.1` |
| `PORT` | Dev server port | `5173` |
| `VITE_API_BASE_URL` / `REACT_APP_API_BASE_URL` / `API_BASE_URL` | Backend API base URL | `http://127.0.0.1:8000` (mapped in `vite.config.ts`) |
| `UI_BASE_URL` / `BASE_URL` | Target UI URL for Playwright | `http://127.0.0.1:5173` |
| `PLAYWRIGHT_JSON_OUTPUT_FILE` | Full Playwright JSON report path | `playwright-report/results.json` |
| `EVAL_ADMIN_USERNAME`, `EVAL_ADMIN_PASSWORD` | Demo Admin credentials for `seed_demo` & E2E | Supplied at eval/local runtime |
| `EVAL_AUDITOR_USERNAME`, `EVAL_AUDITOR_PASSWORD` | Demo Auditor credentials for `seed_demo` & E2E | Supplied at eval/local runtime |
| `EVAL_TECHNICIAN_USERNAME`, `EVAL_TECHNICIAN_PASSWORD` | Demo Technician credentials for `seed_demo` & E2E | Supplied at eval/local runtime |

---

## Demo Usernames
*(Hosted passwords are submitted separately and are never committed to the repositories or documentation.)*

| Role | Hosted Username | Capabilities |
| --- | --- | --- |
| **Admin** | `demo_admin` | Full access: floor map, load/unload, shuttle status, auditor dashboard, user administration |
| **Auditor** | `demo_auditor` | Read-only: floor map, pallet details, shuttle status, auditor dashboard & 7-day chart |
| **Technician** | `demo_technician` | Floor map, pallet details, shuttle status, load & unload pallets |

---

## Playwright End-to-End Tests

With both the local API and UI servers running and `EVAL_*` variables exported:

```bash
npm test
```

- Uses **Chromium** via `@playwright/test` (`playwright.config.ts` does **not** launch a competing `webServer`).
- Outputs both console list results and a full JSON report to `PLAYWRIGHT_JSON_OUTPUT_FILE`.

### Recorded Test Results
- **Frontend E2E (`npm test`):** **5 passed, 0 failed** (19.7s):
  1. Technician loads, inspects, and unloads a pallet; verifies `A1` is the Transfer Point (`TRANSFER_POINT`).
  2. Technician sees clear validation error when attempting to load a duplicate pallet number.
  3. Auditor has read-only access (`Load Pallet` hidden, `/admin/users` redirected) and can view the Auditor Dashboard + 7-day chart.
  4. Admin can view Shuttle Status (`SHUTTLE-01`, status, battery %) and create/remove users in User Admin.
  5. Multi-session synchronization: a pallet loaded in a Technician session appears in an Auditor's open Warehouse Map within **5 seconds** via polling.
- **Backend API (`python manage.py test`):** **5 passed, 0 failed** (9.82s).

---

## Known Limitations
- **Free-Tier Cold Starts:** The hosted Render API spins down after inactivity; the first request after sleep may take 30–50 seconds.
- **Polling vs. WebSockets:** Cross-session floor updates use 3-second active-tab HTTP polling (`document.visibilityState === 'visible'`) rather than WebSockets, prioritizing free-tier reliability while meeting the ≤5s requirement.
- **Local vs. Hosted DB:** Local evaluation uses SQLite via `SQLITE_PATH`; hosted production uses Neon PostgreSQL via `DATABASE_URL`.
