# AI Usage & Verification Summary

## Tools Used
- **Antigravity (Google DeepMind coding agent):** Used for architecture planning, implementing the Django DRF API and React + TypeScript frontend, writing Django & Playwright tests, assisting with Render/Vercel deployment, and drafting documentation.

## Tasks Supported
- **Backend (`warehouse-api`):** Designing normalized Django models (`User`, `Location`, `Pallet`, `Shuttle`, `DailyOccupancySnapshot`, `MovementLog`), DRF serializers, RBAC permission classes, atomic `select_for_update()` load/unload transactions, and the idempotent `seed_demo` command.
- **Frontend (`warehouse-ui`):** Building the responsive collapsible `Sidebar`, `TopBar`, `ThemeToggle` (Light / System / Dark with FOUC prevention), native `<dialog>` modals (`ModalDialog`), 5×5 warehouse floor map with 3-second polling, `EvilOccupancyChart` (animated Recharts gradient area & hatched bar), and Admin user management.
- **Testing & Deployment:** Writing Django `APITestCase` tests, Playwright E2E tests, `evaluation.json`, `build.sh`/`render.yaml`, and `vercel.json`.

## Verification & Concrete Corrections
1. **Backend & E2E Verification:**
   - Executed `python manage.py makemigrations`, `migrate --noinput`, and `python manage.py test` (5/5 passing).
   - Executed `tsc -b && vite build` (0 TypeScript or bundle errors).
   - Executed `npm test` (Playwright Chromium against live local API and UI servers with `EVAL_*` credentials; 5/5 passing, JSON report verified).
2. **Concrete Issues Caught & Fixed:**
   - **Render `psycopg` Import Failure:** `pip freeze` initially recorded `psycopg-binary==3.3.9` without `psycopg==3.3.9`, causing `ImproperlyConfigured` on Render. Added `psycopg==3.3.9` to `requirements.txt` and verified Render deploy succeeded (`GET /health/` → `200 OK`).
   - **Node Version for Playwright:** `@playwright/test` `1.65.1` requires Node.js 20+; verified execution under Node.js v22.23.5 and documented `Node.js 20+` in `README.md`.
   - **Dark-Mode Focus & Hover Contrast Bugs:** Caught and fixed `focus:bg-white` without `dark:focus:bg-slate-950` on the Auditor search input, and `hover:text-slate-900` without `dark:hover:text-white` on `RefreshButton`.
   - **Playwright Strict-Mode Selector:** Updated login helper to `getByLabel('Password', { exact: true })` after adding the show/hide password toggle button.
   - **Vercel SPA Routing:** Added `vercel.json` rewrites so client-side routes (`/login`, `/auditor`, `/shuttle`, `/admin/users`) resolve cleanly on page reload.

## Remaining Uncertainty
- Hosted Render free-tier instances sleep after inactivity, so cold-start latency (~30–50s) may occur on the first request after idle periods.
