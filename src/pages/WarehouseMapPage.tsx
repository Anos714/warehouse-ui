import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  CheckCircle2,
  Package,
  Plus,
  Truck,
} from 'lucide-react';
import { apiFetch, ApiError } from '../api/client';
import { ModalDialog } from '../components/ModalDialog';
import { RefreshButton } from '../components/RefreshButton';
import { useAuth } from '../context/AuthContext';
import type { WarehouseLocation, WarehouseSummary } from '../types';

const POLL_INTERVAL_MS = 3000;
const COLUMNS = ['A', 'B', 'C', 'D', 'E'] as const;
const ROWS = [1, 2, 3, 4, 5] as const;

type BayFilter = 'ALL' | 'OCCUPIED' | 'FREE';

export const WarehouseMapPage: React.FC = () => {
  const { user, logout } = useAuth();
  const [locations, setLocations] = useState<WarehouseLocation[]>([]);
  const [summary, setSummary] = useState<WarehouseSummary>({
    total_storage: 24,
    occupied_count: 0,
    free_count: 24,
  });
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [bayFilter, setBayFilter] = useState<BayFilter>('ALL');
  const [loading, setLoading] = useState(true);
  const [lastSynced, setLastSynced] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [loadOpen, setLoadOpen] = useState(false);
  const [palletNumber, setPalletNumber] = useState('');
  const [barcode, setBarcode] = useState('');
  const [itemName, setItemName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [destinationCode, setDestinationCode] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const canOperateStock = user?.role === 'TECHNICIAN' || user?.role === 'ADMIN';

  const fetchLocations = useCallback(async () => {
    try {
      const data = await apiFetch<{ locations: WarehouseLocation[]; summary: WarehouseSummary }>(
        '/api/warehouse/locations/',
        {},
        logout,
      );
      setLocations(data.locations);
      setSummary(data.summary);
      setLastSynced(new Date().toLocaleTimeString());
    } catch (err) {
      if (err instanceof ApiError && err.status !== 401) {
        setBanner({ type: 'error', text: err.message });
      }
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    fetchLocations();
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchLocations();
      }
    }, POLL_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, [fetchLocations]);

  const locationByCode = useMemo(() => {
    const map = new Map<string, WarehouseLocation>();
    for (const loc of locations) {
      map.set(loc.code, loc);
    }
    return map;
  }, [locations]);

  const freeLocations = useMemo(
    () => locations.filter((loc) => loc.status === 'FREE'),
    [locations],
  );

  const selectedLocation = useMemo(
    () => (selectedCode ? locationByCode.get(selectedCode) || null : null),
    [locationByCode, selectedCode],
  );

  const openLoadDialog = (preselectedCode?: string) => {
    setFormError(null);
    setPalletNumber('');
    setBarcode('');
    setItemName('');
    setQuantity('1');
    const defaultDest =
      preselectedCode && freeLocations.some((l) => l.code === preselectedCode)
        ? preselectedCode
        : freeLocations[0]?.code || '';
    setDestinationCode(defaultDest);
    setLoadOpen(true);
  };

  const handleLoadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const parsedQty = Number(quantity);
    if (!Number.isInteger(parsedQty) || parsedQty <= 0) {
      setFormError('Quantity must be a positive whole number.');
      return;
    }
    if (!destinationCode) {
      setFormError('Please select a free destination storage location.');
      return;
    }

    setSubmitting(true);
    try {
      const resp = await apiFetch<{ message: string; location: WarehouseLocation }>(
        '/api/warehouse/load/',
        {
          method: 'POST',
          body: JSON.stringify({
            pallet_number: palletNumber.trim(),
            barcode: barcode.trim(),
            item_name: itemName.trim(),
            quantity: parsedQty,
            destination_code: destinationCode,
          }),
        },
        logout,
      );
      setLoadOpen(false);
      setSelectedCode(resp.location.code);
      setBanner({ type: 'success', text: resp.message });
      await fetchLocations();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Failed to load pallet.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnload = async (locationCode: string) => {
    setSubmitting(true);
    setBanner(null);
    try {
      const resp = await apiFetch<{ message: string; location: WarehouseLocation }>(
        '/api/warehouse/unload/',
        {
          method: 'POST',
          body: JSON.stringify({ location_code: locationCode }),
        },
        logout,
      );
      setBanner({ type: 'success', text: resp.message });
      await fetchLocations();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Failed to unload pallet.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const utilizationPct = Math.round((summary.occupied_count / summary.total_storage) * 100);

  return (
    <div className="animate-fade-up mx-auto max-w-7xl px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-1.5 inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-600 shadow-sm dark:border-slate-800 dark:bg-[#0f1623] dark:text-slate-300">
            <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
            Live floor sync (3s){lastSynced ? ` · ${lastSynced}` : ''}
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Warehouse Floor Map
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            <span className="font-mono font-semibold tabular-nums text-rose-600 dark:text-rose-400">
              {summary.occupied_count}
            </span>{' '}
            occupied ·{' '}
            <span className="font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
              {summary.free_count}
            </span>{' '}
            free of {summary.total_storage} storage bays ({utilizationPct}% utilized)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <RefreshButton onRefresh={fetchLocations} />
          {canOperateStock && (
            <button
              type="button"
              onClick={() => openLoadDialog()}
              disabled={freeLocations.length === 0}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white shadow-sm transition-all hover:bg-slate-800 active:scale-[0.98] disabled:opacity-50 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Load Pallet
            </button>
          )}
        </div>
      </div>

      {banner && (
        <div
          role="status"
          className={`animate-fade-up mb-5 flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium shadow-sm ${
            banner.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
              : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300'
          }`}
        >
          <span>{banner.text}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="ml-4 text-xs font-semibold underline underline-offset-2"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Legend + Quick Bay Highlight Filter */}
      <div className="surface-card mb-5 flex flex-col justify-between gap-3 px-4 py-3 sm:flex-row sm:items-center sm:px-5">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-700 dark:text-slate-300">
          <span className="inline-flex items-center gap-2">
            <span className="inline-flex h-4 w-4 items-center justify-center rounded border border-sky-500 bg-sky-100 dark:bg-sky-500/20">
              <ArrowRightLeft className="h-2.5 w-2.5 text-sky-700 dark:text-sky-300" aria-hidden="true" />
            </span>
            A1 Transfer Point
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="inline-flex h-4 w-4 items-center justify-center rounded border border-emerald-500 bg-emerald-100 dark:bg-emerald-500/20">
              <CheckCircle2 className="h-2.5 w-2.5 text-emerald-700 dark:text-emerald-300" aria-hidden="true" />
            </span>
            Free Storage
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="inline-flex h-4 w-4 items-center justify-center rounded border border-rose-500 bg-rose-100 dark:bg-rose-500/20">
              <Package className="h-2.5 w-2.5 text-rose-700 dark:text-rose-300" aria-hidden="true" />
            </span>
            Occupied Storage
          </span>
        </div>

        <div
          role="group"
          aria-label="Highlight bays"
          className="inline-flex w-fit items-center rounded-xl border border-slate-200/80 bg-slate-100/70 p-0.5 dark:border-slate-800 dark:bg-slate-950/70"
        >
          {(['ALL', 'OCCUPIED', 'FREE'] as BayFilter[]).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setBayFilter(f)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all ${
                bayFilter === f
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {f === 'ALL' ? 'All (25)' : f === 'OCCUPIED' ? `Occupied (${summary.occupied_count})` : `Free (${summary.free_count})`}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* 5x5 Digital-Twin Floor Grid */}
        <div className="lg:col-span-2">
          <div className="surface-card p-2.5 sm:p-6">
            {loading ? (
              <div className="grid grid-cols-5 gap-1.5 sm:gap-3">
                {Array.from({ length: 25 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-20 animate-pulse rounded-xl border border-slate-100 bg-slate-100 dark:border-slate-800 dark:bg-slate-800/60 sm:h-24"
                  />
                ))}
              </div>
            ) : (
              <div>
                <div className="mb-1.5 grid grid-cols-[1.1rem_1fr] gap-1.5 sm:mb-2 sm:grid-cols-[2rem_1fr] sm:gap-2">
                  <div />
                  <div className="grid grid-cols-5 gap-1.5 sm:gap-3">
                    {COLUMNS.map((col) => (
                      <div
                        key={col}
                        className="text-center font-mono text-[11px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500 sm:text-xs"
                      >
                        {col}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5 sm:space-y-3" role="grid" aria-label="5 by 5 warehouse floor grid">
                  {ROWS.map((row) => (
                    <div
                      key={row}
                      className="grid grid-cols-[1.1rem_1fr] items-center gap-1.5 sm:grid-cols-[2rem_1fr] sm:gap-2"
                    >
                      <div className="text-center font-mono text-[11px] font-semibold text-slate-400 dark:text-slate-500 sm:text-xs">
                        {row}
                      </div>
                      <div className="grid grid-cols-5 gap-1.5 sm:gap-3">
                        {COLUMNS.map((col) => {
                          const code = `${col}${row}`;
                          const loc = locationByCode.get(code);
                          if (!loc) return null;

                          const isSelected = selectedCode === loc.code;
                          const dimmed =
                            (bayFilter === 'OCCUPIED' && loc.status !== 'OCCUPIED') ||
                            (bayFilter === 'FREE' && loc.status !== 'FREE');

                          let cardClasses =
                            'border-emerald-300/90 bg-emerald-50/75 text-emerald-950 hover:border-emerald-500 hover:bg-emerald-100/80 dark:border-emerald-500/35 dark:bg-emerald-500/[0.08] dark:text-emerald-100 dark:hover:border-emerald-400 dark:hover:bg-emerald-500/15';
                          if (loc.is_transfer_point) {
                            cardClasses =
                              'border-dashed border-sky-400 bg-sky-50/85 text-sky-950 hover:border-sky-500 hover:bg-sky-100/80 dark:border-sky-500/50 dark:bg-sky-500/[0.09] dark:text-sky-100 dark:hover:border-sky-400 dark:hover:bg-sky-500/15';
                          } else if (loc.status === 'OCCUPIED') {
                            cardClasses =
                              'border-rose-300/90 bg-rose-50/75 text-rose-950 hover:border-rose-500 hover:bg-rose-100/80 dark:border-rose-500/35 dark:bg-rose-500/[0.08] dark:text-rose-100 dark:hover:border-rose-400 dark:hover:bg-rose-500/15';
                          }

                          return (
                            <button
                              key={loc.code}
                              type="button"
                              data-testid={`location-cell-${loc.code}`}
                              data-status={loc.status}
                              onClick={() => setSelectedCode(loc.code)}
                              className={`group flex min-h-[64px] flex-col justify-between overflow-hidden rounded-lg border-[1.5px] p-1.5 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-slate-100 sm:min-h-[100px] sm:rounded-xl sm:p-2.5 ${cardClasses} ${
                                dimmed ? 'opacity-30' : 'opacity-100'
                              } ${
                                isSelected
                                  ? 'scale-[1.02] shadow-md ring-2 ring-slate-900 ring-offset-2 dark:ring-slate-100 dark:ring-offset-[#0f1623]'
                                  : 'hover:-translate-y-0.5 hover:shadow-sm'
                              }`}
                            >
                              <div className="flex w-full items-center justify-between gap-0.5">
                                <span className="font-mono text-[11px] font-bold sm:text-sm">
                                  {loc.code}
                                </span>
                                {loc.is_transfer_point ? (
                                  <ArrowRightLeft
                                    className="h-3 w-3 shrink-0 text-sky-700 dark:text-sky-300 sm:h-4 sm:w-4"
                                    aria-hidden="true"
                                  />
                                ) : loc.status === 'OCCUPIED' ? (
                                  <Package
                                    className="h-3 w-3 shrink-0 text-rose-700 dark:text-rose-300 sm:h-4 sm:w-4"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <CheckCircle2
                                    className="h-3 w-3 shrink-0 text-emerald-700 dark:text-emerald-300 sm:h-4 sm:w-4"
                                    aria-hidden="true"
                                  />
                                )}
                              </div>

                              <div className="mt-1 min-w-0">
                                {loc.is_transfer_point ? (
                                  <span className="inline-block rounded bg-sky-200/80 px-1 py-0.5 font-mono text-[9px] font-semibold uppercase text-sky-900 dark:bg-sky-500/25 dark:text-sky-200 sm:rounded-md sm:px-1.5 sm:text-[10px]">
                                    Transfer
                                  </span>
                                ) : loc.status === 'OCCUPIED' && loc.pallet ? (
                                  <div className="min-w-0">
                                    <span className="inline-block rounded bg-rose-200/80 px-1 py-0.5 font-mono text-[9px] font-semibold uppercase text-rose-900 dark:bg-rose-500/25 dark:text-rose-200 sm:rounded-md sm:px-1.5 sm:text-[10px]">
                                      Occupied
                                    </span>
                                    <div className="mt-1 hidden truncate font-mono text-[11px] font-semibold text-rose-950 dark:text-rose-100 sm:block">
                                      {loc.pallet.pallet_number}
                                    </div>
                                  </div>
                                ) : (
                                  <span className="inline-block rounded bg-emerald-200/75 px-1 py-0.5 font-mono text-[9px] font-semibold uppercase text-emerald-900 dark:bg-emerald-500/25 dark:text-emerald-200 sm:rounded-md sm:px-1.5 sm:text-[10px]">
                                    Free
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sticky Location Inspector */}
        <aside
          className="surface-card h-fit p-6 lg:sticky lg:top-6"
          aria-label="Location details"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800/80">
            <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
              Location Inspector
            </h2>
            {selectedLocation && (
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                BAY {selectedLocation.code}
              </span>
            )}
          </div>

          {!selectedLocation ? (
            <div className="py-10 text-center">
              <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-400 dark:bg-slate-800/80">
                <Package className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">No location selected</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Click any cell on the 5×5 grid to inspect pallet details or perform stock actions.
              </p>
            </div>
          ) : selectedLocation.is_transfer_point ? (
            <div className="mt-4 space-y-3 text-sm text-slate-600 dark:text-slate-400">
              <div className="flex items-center justify-between">
                <span className="font-mono text-base font-bold text-slate-900 dark:text-white">
                  {selectedLocation.code}
                </span>
                <span className="rounded-full bg-sky-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-sky-900 dark:bg-sky-500/20 dark:text-sky-200">
                  Transfer Point
                </span>
              </div>
              <p className="leading-relaxed">
                <strong className="text-slate-800 dark:text-slate-200">A1</strong> is the transient
                entry/exit transfer point. Pallets enter here for shuttle dispatch to storage, and
                unloaded pallets return here before leaving stock.
              </p>
            </div>
          ) : selectedLocation.status === 'OCCUPIED' && selectedLocation.pallet ? (
            <div className="mt-4 space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-lg font-bold text-slate-900 dark:text-white">
                  {selectedLocation.code}
                </span>
                <span className="rounded-full bg-rose-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-rose-900 dark:bg-rose-500/20 dark:text-rose-200">
                  Occupied
                </span>
              </div>

              <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 text-sm dark:divide-slate-800/80 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="flex justify-between py-2.5">
                  <dt className="text-slate-500 dark:text-slate-400">Pallet Number</dt>
                  <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                    {selectedLocation.pallet.pallet_number}
                  </dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-slate-500 dark:text-slate-400">Barcode</dt>
                  <dd className="font-mono text-slate-900 dark:text-slate-200">
                    {selectedLocation.pallet.barcode}
                  </dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-slate-500 dark:text-slate-400">Item / Product</dt>
                  <dd className="text-right font-semibold text-slate-900 dark:text-slate-100">
                    {selectedLocation.pallet.item_name}
                  </dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-slate-500 dark:text-slate-400">Quantity</dt>
                  <dd className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {selectedLocation.pallet.quantity}
                  </dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-slate-500 dark:text-slate-400">Loaded By</dt>
                  <dd className="text-slate-800 dark:text-slate-300">
                    {selectedLocation.pallet.loaded_by_username || 'System'}
                  </dd>
                </div>
              </dl>

              {canOperateStock && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleUnload(selectedLocation.code)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-rose-700 active:scale-[0.99] disabled:opacity-50"
                >
                  <Truck className="h-4 w-4" aria-hidden="true" />
                  {submitting ? 'Unloading...' : `Unload ${selectedLocation.code}`}
                </button>
              )}
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-lg font-bold text-slate-900 dark:text-white">
                  {selectedLocation.code}
                </span>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-200">
                  Free
                </span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Storage bay {selectedLocation.code} is empty and ready to receive a pallet from A1.
              </p>
              {canOperateStock && (
                <button
                  type="button"
                  onClick={() => openLoadDialog(selectedLocation.code)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-slate-800 active:scale-[0.99] dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Load Pallet to {selectedLocation.code}
                </button>
              )}
            </div>
          )}
        </aside>
      </div>

      {/* Load Pallet Modal */}
      <ModalDialog
        open={loadOpen}
        onClose={() => setLoadOpen(false)}
        title="Load Pallet via A1 Transfer Point"
        subtitle="Palletizes stock at A1 and dispatches the shuttle to the selected storage bay."
      >
        <form onSubmit={handleLoadSubmit} className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
            >
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="pallet-number" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
              Pallet Number
            </label>
            <input
              id="pallet-number"
              type="text"
              required
              autoFocus
              value={palletNumber}
              onChange={(e) => setPalletNumber(e.target.value)}
              placeholder="e.g. PLT-2040"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-slate-400"
            />
          </div>

          <div>
            <label htmlFor="barcode" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
              Barcode
            </label>
            <input
              id="barcode"
              type="text"
              required
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              placeholder="e.g. BC-992010"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-slate-400"
            />
          </div>

          <div>
            <label htmlFor="item-name" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
              Item / Product Name
            </label>
            <input
              id="item-name"
              type="text"
              required
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="e.g. Industrial Bearings"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-slate-400"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="quantity" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
                Quantity
              </label>
              <input
                id="quantity"
                type="number"
                min={1}
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-slate-400"
              />
            </div>

            <div>
              <label htmlFor="destination" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
                Destination Location
              </label>
              <select
                id="destination"
                required
                value={destinationCode}
                onChange={(e) => setDestinationCode(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-slate-400"
              >
                {freeLocations.map((loc) => (
                  <option key={loc.code} value={loc.code}>
                    {loc.code} (Free)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setLoadOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"
            >
              {submitting ? 'Transferring...' : 'Confirm Load'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
};
