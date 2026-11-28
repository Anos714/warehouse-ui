import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRightLeft, CheckCircle2, Package, Plus, RefreshCw, Truck } from 'lucide-react';
import { apiFetch, ApiError } from '../api/client';
import { ModalDialog } from '../components/ModalDialog';
import { useAuth } from '../context/AuthContext';
import type { WarehouseLocation, WarehouseSummary } from '../types';

const POLL_INTERVAL_MS = 3000;

export const WarehouseMapPage: React.FC = () => {
  const { user, logout } = useAuth();
  const [locations, setLocations] = useState<WarehouseLocation[]>([]);
  const [summary, setSummary] = useState<WarehouseSummary>({
    total_storage: 24,
    occupied_count: 0,
    free_count: 24,
  });
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Load dialog state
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

  const freeLocations = useMemo(
    () => locations.filter((loc) => loc.status === 'FREE'),
    [locations],
  );

  const selectedLocation = useMemo(
    () => locations.find((loc) => loc.code === selectedCode) || null,
    [locations, selectedCode],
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

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Warehouse Floor Map</h1>
          <p className="text-sm text-slate-600">
            5×5 grid ({summary.occupied_count} occupied / {summary.free_count} free of{' '}
            {summary.total_storage} storage slots) • Auto-syncs every 3s
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={fetchLocations}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Refresh
          </button>
          {canOperateStock && (
            <button
              type="button"
              onClick={() => openLoadDialog()}
              disabled={freeLocations.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Load Pallet
            </button>
          )}
        </div>
      </div>

      {banner && (
        <div
          role="status"
          className={`mb-5 flex items-center justify-between rounded-lg border px-4 py-3 text-sm ${
            banner.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-rose-200 bg-rose-50 text-rose-900'
          }`}
        >
          <span>{banner.text}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="ml-4 text-xs font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Legend */}
      <div className="mb-5 flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-medium text-slate-700">
        <span className="font-semibold uppercase tracking-wide text-slate-500">Legend:</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3.5 w-3.5 rounded border border-sky-600 bg-sky-100" />
          A1 Transfer Point (Entry/Exit)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3.5 w-3.5 rounded border border-emerald-600 bg-emerald-100" />
          Free Storage (Available)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3.5 w-3.5 rounded border border-rose-600 bg-rose-100" />
          Occupied Storage (Holds 1 Pallet)
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* 5x5 Warehouse Grid */}
        <div className="lg:col-span-2">
          <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-5">
            {loading ? (
              <div className="py-16 text-center text-sm text-slate-500">Loading warehouse grid...</div>
            ) : (
              <div className="grid grid-cols-5 gap-2 sm:gap-3" role="grid" aria-label="5 by 5 warehouse floor grid">
                {locations.map((loc) => {
                  const isSelected = selectedCode === loc.code;
                  let cardClasses =
                    'border-emerald-500 bg-emerald-50 text-emerald-950 hover:bg-emerald-100';
                  if (loc.is_transfer_point) {
                    cardClasses = 'border-sky-500 bg-sky-50 text-sky-950 hover:bg-sky-100';
                  } else if (loc.status === 'OCCUPIED') {
                    cardClasses = 'border-rose-500 bg-rose-50 text-rose-950 hover:bg-rose-100';
                  }

                  return (
                    <button
                      key={loc.code}
                      type="button"
                      data-testid={`location-cell-${loc.code}`}
                      data-status={loc.status}
                      onClick={() => setSelectedCode(loc.code)}
                      className={`flex min-h-[82px] flex-col justify-between rounded-lg border-2 p-2 text-left transition-all sm:min-h-[100px] sm:p-3 ${cardClasses} ${
                        isSelected ? 'ring-2 ring-slate-900 ring-offset-2' : ''
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-1">
                        <span className="text-sm font-bold sm:text-base">{loc.code}</span>
                        {loc.is_transfer_point ? (
                          <ArrowRightLeft className="h-4 w-4 shrink-0 text-sky-700" aria-hidden="true" />
                        ) : loc.status === 'OCCUPIED' ? (
                          <Package className="h-4 w-4 shrink-0 text-rose-700" aria-hidden="true" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                        )}
                      </div>

                      <div className="mt-1">
                        {loc.is_transfer_point ? (
                          <span className="inline-block rounded bg-sky-200/70 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-sky-900 sm:text-xs">
                            Transfer
                          </span>
                        ) : loc.status === 'OCCUPIED' && loc.pallet ? (
                          <div>
                            <span className="inline-block rounded bg-rose-200/80 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-rose-900 sm:text-xs">
                              Occupied
                            </span>
                            <div className="mt-1 truncate text-xs font-medium text-rose-950">
                              {loc.pallet.pallet_number}
                            </div>
                          </div>
                        ) : (
                          <span className="inline-block rounded bg-emerald-200/70 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-emerald-900 sm:text-xs">
                            Free
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Location Details Sidebar */}
        <aside className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" aria-label="Location details">
          <h2 className="text-lg font-semibold text-slate-900">Location Inspector</h2>
          {!selectedLocation ? (
            <p className="mt-3 text-sm text-slate-500">
              Select any location on the 5×5 grid to inspect its status or pallet details.
            </p>
          ) : selectedLocation.is_transfer_point ? (
            <div className="mt-4 space-y-3 text-sm text-slate-700">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-900">Location {selectedLocation.code}</span>
                <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-semibold text-sky-900">
                  Transfer Point
                </span>
              </div>
              <p>
                A1 is the transient entry/exit transfer point. Pallets are palletized here before the
                shuttle moves them to storage, and unloaded pallets return here to leave stock.
              </p>
            </div>
          ) : selectedLocation.status === 'OCCUPIED' && selectedLocation.pallet ? (
            <div className="mt-4 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-base font-bold text-slate-900">
                  Location {selectedLocation.code}
                </span>
                <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-900">
                  Occupied
                </span>
              </div>

              <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm">
                <div className="flex justify-between py-2">
                  <dt className="text-slate-500">Pallet Number</dt>
                  <dd className="font-semibold text-slate-900">{selectedLocation.pallet.pallet_number}</dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-slate-500">Barcode</dt>
                  <dd className="font-mono text-slate-900">{selectedLocation.pallet.barcode}</dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-slate-500">Item / Product</dt>
                  <dd className="font-medium text-slate-900">{selectedLocation.pallet.item_name}</dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-slate-500">Quantity</dt>
                  <dd className="font-semibold text-slate-900">{selectedLocation.pallet.quantity}</dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-slate-500">Loaded By</dt>
                  <dd className="text-slate-900">
                    {selectedLocation.pallet.loaded_by_username || 'System'}
                  </dd>
                </div>
              </dl>

              {canOperateStock && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleUnload(selectedLocation.code)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                >
                  <Truck className="h-4 w-4" aria-hidden="true" />
                  {submitting ? 'Unloading...' : `Unload ${selectedLocation.code}`}
                </button>
              )}
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-base font-bold text-slate-900">
                  Location {selectedLocation.code}
                </span>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-900">
                  Free
                </span>
              </div>
              <p className="text-sm text-slate-600">This storage location is currently empty.</p>
              {canOperateStock && (
                <button
                  type="button"
                  onClick={() => openLoadDialog(selectedLocation.code)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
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
      >
        <form onSubmit={handleLoadSubmit} className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800"
            >
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="pallet-number" className="mb-1 block text-sm font-medium text-slate-700">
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
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="barcode" className="mb-1 block text-sm font-medium text-slate-700">
              Barcode
            </label>
            <input
              id="barcode"
              type="text"
              required
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              placeholder="e.g. BC-992010"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="item-name" className="mb-1 block text-sm font-medium text-slate-700">
              Item / Product Name
            </label>
            <input
              id="item-name"
              type="text"
              required
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="e.g. Industrial Bearings"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="quantity" className="mb-1 block text-sm font-medium text-slate-700">
                Quantity
              </label>
              <input
                id="quantity"
                type="number"
                min={1}
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="destination" className="mb-1 block text-sm font-medium text-slate-700">
                Destination Location
              </label>
              <select
                id="destination"
                required
                value={destinationCode}
                onChange={(e) => setDestinationCode(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              >
                {freeLocations.map((loc) => (
                  <option key={loc.code} value={loc.code}>
                    {loc.code} (Free)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setLoadOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {submitting ? 'Transferring...' : 'Confirm Load'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
};
