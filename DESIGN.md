# System Design & Engineering Decisions

## 1. Interpretation of the Brief
The application models an automated **5×5 warehouse floor** (`A–E` columns, `1–5` rows, 25 total grid coordinates):
- **`A1` (Transient Transfer Point):** Where pallets enter and exit the warehouse. `A1` never stores inventory at rest.
  - **Load:** Represents palletization at `A1` followed by immediate shuttle transfer to a free storage bay (`A2–E5`).
  - **Unload:** Returns the pallet from its storage bay to `A1` and removes it from active warehouse stock immediately without a separate tray-clear step.
- **24 Storage Locations (`A2–E5`):** Each storage bay holds at most **one** pallet (`OneToOneField`).
- **Accessibility:** Free bays use green styling + `"Free"` badge + check icon; occupied bays use red styling + `"Occupied"` badge + package icon + pallet number; `A1` uses dashed sky-blue styling + `"Transfer"` badge + transfer icon. Color is never the sole indicator.

---

## 2. System Architecture & Tech Stack
- **Frontend (`warehouse-ui`):** React 18, TypeScript 5.6, Vite 5.4, Tailwind CSS 3.4, Recharts (EvilCharts-inspired animated gradient area & hatched bar charts), Lucide icons, React Router v6. Deployed on **Vercel** with SPA fallback rewrites (`vercel.json`).
- **Backend (`warehouse-api`):** Python 3.12, Django 6.1, Django REST Framework 3.18, `djangorestframework-simplejwt` (JWT Bearer tokens), `django-cors-headers`, `dj-database-url`, `psycopg` + `psycopg-binary`, `gunicorn`, `whitenoise`. Deployed on **Render**.
- **Persistence:** SQLite (`SQLITE_PATH`) for local evaluation; **Neon PostgreSQL** (`DATABASE_URL`) for durable hosted persistence.

---

## 3. Data Model & Relationships (`warehouse/models.py`)
| Model | Key Fields | Purpose & Relationships |
| --- | --- | --- |
| `User` (`AbstractUser`) | `username`, `email`, `role` (`ADMIN`/`AUDITOR`/`TECHNICIAN`), `is_active` | Authentication & RBAC; `is_active=False` disables access without breaking foreign keys. |
| `Pallet` | `pallet_number` (unique), `barcode`, `item_name`, `quantity` (`> 0`), `loaded_at`, `loaded_by` (FK → `User`) | Represents active inventory currently stored in a bay. Deleted from active stock upon Unload. |
| `Location` | `code` (`A1`–`E5`, unique), `column`, `row`, `is_transfer_point`, `current_pallet` (OneToOne → `Pallet`, nullable) | Enforces at most 1 pallet per storage bay at the database level. |
| `Shuttle` | `identifier` (`SHUTTLE-01`), `status`, `battery_percentage`, `updated_at` | Database-backed telemetry displayed on the Shuttle Status page. |
| `DailyOccupancySnapshot` | `date` (unique), `occupied_count`, `free_count`, `notes` | Powers the 7-day occupancy & free capacity chart. |
| `MovementLog` | `action` (`LOAD`/`UNLOAD`), `location_code`, `pallet_number`, `barcode`, `item_name`, `quantity`, `performed_by`, `created_at` | Immutable audit trail of stock movements shown on the Auditor Dashboard. |

---

## 4. API Endpoints & Role-Based Access Control

| Method & Path | Permission | Responsibility |
| --- | --- | --- |
| `GET /health/` | `AllowAny` | Unauthenticated readiness check returning `{"status": "ok"}`. |
| `POST /api/auth/login/` | `AllowAny` | Returns JWT `access`/`refresh` tokens + serialized `user` object. |
| `GET /api/auth/me/` | `IsAuthenticated` | Returns current authenticated user profile. |
| `GET /api/warehouse/locations/` | `IsAuthenticated` | Returns all 25 grid locations (`A1`–`E5`) + occupied/free summary. |
| `POST /api/warehouse/load/` | `IsTechnicianOrAdmin` | Atomically palletizes at `A1` and assigns pallet to a free storage bay. |
| `POST /api/warehouse/unload/` | `IsTechnicianOrAdmin` | Atomically logs movement, clears bay, and removes pallet from active stock. |
| `GET /api/shuttle/` | `IsAuthenticated` | Returns `Shuttle` identifier, status, and battery percentage. |
| `GET /api/auditor/dashboard/` | `IsAuditorOrAdmin` | Returns KPI summary, 7-day history, active pallets, and recent movements. |
| `GET/POST /api/users/` | `IsAdminRole` | Lists all users or creates a new user with role & password. |
| `PATCH/DELETE /api/users/<id>/` | `IsAdminRole` | Updates role/active status/password or deletes a user. |

All role restrictions are **enforced on the backend** (`403 Forbidden` for unauthorized roles) and **reflected in the UI** (hiding unauthorized nav links, load/unload buttons, and redirecting restricted routes).

---

## 5. Validation, Concurrency & Failure Handling
- **Atomic Slot Locking:** `LoadPalletView` and `UnloadPalletView` wrap operations in `@transaction.atomic` and acquire row-level locks via `Location.objects.select_for_update()`, preventing two concurrent technicians from loading into the same free bay.
- **Domain Constraints:**
  - Loading into `A1` returns `400 Bad Request`.
  - Loading into an occupied bay or with a duplicate `pallet_number` returns `409 Conflict`.
  - Non-positive quantities (`<= 0`) or blank required fields return `400 Bad Request`.
  - Unloading `A1` or an already-free bay returns `400` / `409`.
- **Admin Self-Lockout Guard:** Admins cannot delete their own account, deactivate themselves, or demote their own `ADMIN` role (`400 Bad Request`).
- **Expired Session Handling:** Frontend `apiFetch` intercepts `401 Unauthorized` responses and logs out cleanly to `/login`.

---

## 6. Historical 7-Day Chart Definition & Relation to Live State
- Each `DailyOccupancySnapshot` record stores `(date, occupied_count, free_count)` where `occupied_count + free_count = 24` (representing the 24 storage bays `A2–E5`).
- **`seed_demo`:** Reproducibly seeds the previous 6 days (`today - 6` through `today - 1`) with synthetic end-of-day occupancy counts (`[9, 11, 14, 12, 10, 8]`) using `get_or_create` so existing history is never overwritten.
- **Live Sync (`today`):** `sync_today_snapshot()` runs during `seed_demo` and inside every `Load` and `Unload` transaction, updating today's `DailyOccupancySnapshot` to match the exact live occupied/free counts in the database.

---

## 7. Trade-offs & Deferred Work
- **Polling (3s) vs. WebSockets:** Chose active-tab 3-second polling (`document.visibilityState === 'visible'`) over Django Channels/Redis to guarantee ≤5-second cross-session updates on stateless free-tier hosting without extra infrastructure.
- **Deleting Active `Pallet` on Unload:** Unloaded pallets are removed from `Pallet` (allowing a `pallet_number` to re-enter later if needed) while `MovementLog` retains the full historical record.
- **Deferred Work:** Pagination on `MovementLog` and user tables, server-side search filtering for very large inventories, and optimistic UI updates.
