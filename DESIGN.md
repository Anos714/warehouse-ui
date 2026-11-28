# System Design & Engineering Decisions

## 1. Interpretation of the Brief
The system models a 5×5 automated warehouse floor (`A–E` columns, `1–5` rows):
- **`A1` (Transfer Point):** Transient entry/exit cell. It never holds inventory at rest. Loading palletizes at `A1` and moves the pallet to one of the 24 storage slots (`A2–E5`). Unloading returns a pallet from a storage slot to `A1` and removes it from active stock immediately without a separate tray-clear step.
- **24 Storage Locations:** Each holds at most one pallet. States are distinguished by both color (green = Free, red = Occupied, sky blue = Transfer Point) and explicit text badges + icons for accessibility.

## 2. Architecture & Data Model
- **Backend (`warehouse-api`):** Django + DRF with JWT authentication (`SimpleJWT`).
  - `User` (`AbstractUser` + `role`: `ADMIN`, `AUDITOR`, `TECHNICIAN`, `is_active`).
  - `Location` (`code`, `column`, `row`, `is_transfer_point`, `current_pallet` OneToOne).
  - `Pallet` (`pallet_number` unique, `barcode`, `item_name`, `quantity`, `loaded_at`, `loaded_by`).
  - `Shuttle` (`identifier`, `status`, `battery_percentage`, `updated_at`).
  - `DailyOccupancySnapshot` (`date`, `occupied_count`, `free_count`, `notes`).
  - `MovementLog` (`action`, `location_code`, `pallet_number`, `barcode`, `item_name`, `quantity`, `performed_by`, `created_at`).
- **Frontend (`warehouse-ui`):** React 18 + TypeScript + Vite + Tailwind CSS + Recharts.

## 3. Permissions Matrix (Enforced on Backend & Reflected in UI)
| Capability | Admin | Auditor | Technician |
| --- | --- | --- | --- |
| View Warehouse Map, Pallet Details, Shuttle Status | Yes | Yes | Yes |
| Load / Unload Pallets | Yes | No (`403`) | Yes |
| Auditor Dashboard & 7-Day Chart | Yes | Yes | No (`403`) |
| User Administration (Create, Role, Password, Remove) | Yes | No (`403`) | No (`403`) |

## 4. Validation, Concurrency & Failure Handling
- **Atomic Slot Locking:** `POST /api/warehouse/load/` and `POST /api/warehouse/unload/` wrap mutations in `@transaction.atomic` with `select_for_update()` on `Location`, preventing concurrent requests from double-allocating a slot.
- **Domain Guards:** Loading into `A1`, loading into an occupied slot (`409`), duplicate `pallet_number` (`409`), or non-positive `quantity` (`400`) are rejected with clear messages.
- **Self-Lockout Guard:** Admins cannot delete themselves or remove their own `ADMIN` role/active status (`400`).

## 5. Historical 7-Day Chart Definition
`DailyOccupancySnapshot` records `(occupied_count, free_count)` per calendar date out of 24 storage slots (`occupied_count + free_count == 24`).
- `seed_demo` reproducibly seeds the prior 6 days (`today - 6` through `today - 1`) with synthetic end-of-day occupancy counts (`[9, 11, 14, 12, 10, 8]`).
- Today's bar is always synchronized with live database state via `sync_today_snapshot()` on every seed, load, and unload operation.

## 6. Real-Time Sync & Trade-offs
- **3-Second Polling vs. WebSockets:** Chosen to meet the ≤5-second cross-session update requirement reliably on free-tier HTTP hosting without needing Redis/Django Channels. Pauses automatically when the browser tab is hidden.
- **Deferred Work:** Pagination on movement logs, shuttle task queue animation, and WebSocket push updates were deferred to keep the scope focused and reliable.
