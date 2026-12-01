# Warehouse Management System — UI

React + TypeScript frontend for the 5×5 automated warehouse management application.

## Links
- **UI Repository:** https://github.com/Anos714/warehouse-ui
- **API Repository:** https://github.com/Anos714/warehouse-api (see its [API README](https://github.com/Anos714/warehouse-api/blob/master/README.md) for backend setup)
- **Hosted UI:** https://warehouse-ui-sooty.vercel.app
- **Hosted API:** https://warehouse-api-1ifq.onrender.com
- **Design Document:** [DESIGN.md](./DESIGN.md)
- **AI Usage Log:** [AI_USAGE.md](./AI_USAGE.md)

## Supported Runtime
- **Node.js:** 20+ (tested with Node.js v22.23.5; Playwright 1.65+ requires Node 20+)

## Local Setup & Execution

```bash
npm install
npm start
```

The development server honours `HOST` (default `127.0.0.1`) and `PORT` (default `5173`), and reads the API base URL from `VITE_API_BASE_URL`, `REACT_APP_API_BASE_URL`, or `API_BASE_URL` (default `http://127.0.0.1:8000`).

### Backend Setup (Summary)
In the API repository:
```bash
python manage.py migrate --noinput
python manage.py seed_demo
python manage.py runserver 127.0.0.1:8000 --noreload
```

## Demo Usernames
- Admin: `demo_admin`
- Auditor: `demo_auditor`
- Technician: `demo_technician`

*(Hosted passwords are submitted separately and are never committed to the repository. Local evaluation reads `EVAL_*` environment variables.)*

## End-to-End Tests (Playwright)

Ensure both the API and UI servers are running and `EVAL_*` credentials are exported, then run:

```bash
npm test
```

Playwright uses Chromium, reads `UI_BASE_URL` / `BASE_URL` and `EVAL_*` variables, and writes a full JSON report to `PLAYWRIGHT_JSON_OUTPUT_FILE` (default `playwright-report/results.json`).

### Recorded Local Test Results
- **API (`python manage.py test`):** 5 passed, 0 failed (`health_check`, idempotent `seed_demo`, load/unload + A1/duplicate guards, RBAC enforcement, admin user management).
- **UI E2E (`npm test`):** 5 passed, 0 failed in 16.3s (Technician load/inspect/unload, duplicate pallet validation, Auditor read-only + 7-day dashboard, Admin shuttle + user CRUD, 2-context <5s polling sync).

## Known Limitations
- Hosted free-tier API instances may experience a 30–50s cold start after inactivity.
- Real-time updates use 3-second active-tab polling rather than WebSockets.
