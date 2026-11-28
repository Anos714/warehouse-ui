# AI Usage & Verification Summary

## Tools Used
- **Antigravity (Google DeepMind coding agent):** Used for architecture planning, scaffolding the Django DRF API and React + TypeScript frontend, writing unit/E2E tests, and drafting documentation.

## Tasks Supported
- Designing the normalized Django models, DRF serializers, RBAC permission classes, and idempotent `seed_demo` management command.
- Implementing the React 5×5 warehouse grid, accessible native `<dialog>` modals, responsive tables, Recharts 7-day occupancy chart, and Admin user management UI.
- Writing Django `APITestCase` tests and Playwright E2E tests.

## Verification & Corrections Performed
- Executed `python manage.py makemigrations`, `migrate --noinput`, and `python manage.py test` (5/5 API tests passing).
- Executed `tsc -b && vite build` to verify strict TypeScript compilation and production bundling.
- Discovered that `@playwright/test` (`1.65.1`) requires Node.js 20+ (system default was Node 18.19.1); verified Playwright execution under Node.js v22.23.5 and documented Node 20+ in `README.md`.
- Executed the full Playwright E2E suite against live local API and UI servers with `EVAL_*` environment variables and inspected the JSON test report.
