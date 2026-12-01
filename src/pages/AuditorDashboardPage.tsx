import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, RefreshCw, Search } from 'lucide-react';
import { apiFetch, ApiError } from '../api/client';
import { EvilOccupancyChart } from '../components/EvilOccupancyChart';
import { useAuth } from '../context/AuthContext';
import type { AuditorDashboardData } from '../types';

export const AuditorDashboardPage: React.FC = () => {
  const { logout } = useAuth();
  const [data, setData] = useState<AuditorDashboardData | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastSynced, setLastSynced] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(
    async (manual = false) => {
      if (manual) setRefreshing(true);
      setError(null);
      try {
        const res = await apiFetch<AuditorDashboardData>('/api/auditor/dashboard/', {}, logout);
        setData(res);
        setLastSynced(new Date().toLocaleTimeString());
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Unable to load auditor dashboard.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [logout],
  );

  useEffect(() => {
    loadDashboard(false);
  }, [loadDashboard]);

  const filteredPallets = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    if (!q) return data.pallets;
    return data.pallets.filter(
      (p) =>
        p.pallet_number.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q) ||
        p.item_name.toLowerCase().includes(q) ||
        (p.location_code || '').toLowerCase().includes(q),
    );
  }, [data, search]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
        Loading auditor dashboard...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-6">
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
        >
          {error || 'Dashboard unavailable.'}
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-up mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
            Auditor Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Read-only warehouse occupancy metrics, 7-day capacity history, and pallet inventory
            {lastSynced && (
              <span className="ml-2 font-mono text-xs text-slate-400 dark:text-slate-500">
                · Synced {lastSynced}
              </span>
            )}
          </p>
        </div>

        <button
          type="button"
          disabled={refreshing}
          onClick={() => loadDashboard(true)}
          className="inline-flex w-fit items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/90 border-l-4 border-l-rose-500 bg-white p-5 shadow-sm transition-colors dark:border-slate-800 dark:border-l-rose-500 dark:bg-slate-900">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Occupied Storage
          </div>
          <div
            className="mt-2 font-mono text-3xl font-bold text-rose-700 dark:text-rose-400"
            data-testid="auditor-occupied-count"
          >
            {data.summary.occupied_count} / {data.summary.total_storage}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/90 border-l-4 border-l-emerald-500 bg-white p-5 shadow-sm transition-colors dark:border-slate-800 dark:border-l-emerald-500 dark:bg-slate-900">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Free Capacity
          </div>
          <div
            className="mt-2 font-mono text-3xl font-bold text-emerald-700 dark:text-emerald-400"
            data-testid="auditor-free-count"
          >
            {data.summary.free_count} / {data.summary.total_storage}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/90 border-l-4 border-l-slate-900 bg-white p-5 shadow-sm transition-colors dark:border-slate-800 dark:border-l-sky-400 dark:bg-slate-900">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Utilization Rate
          </div>
          <div className="mt-2 font-mono text-3xl font-bold text-slate-900 dark:text-slate-100">
            {data.summary.occupancy_rate ?? 0}%
          </div>
        </div>
      </div>

      {/* EvilCharts Animated 7-Day Occupancy Graph */}
      <EvilOccupancyChart data={data.history_7_days} />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Active Pallets Table */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900 xl:col-span-2">
          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <h2 id="active-pallets-heading" className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Current Pallet Inventory ({filteredPallets.length})
            </h2>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter pallet, barcode, item, slot..."
                aria-label="Filter pallet inventory"
                className="w-full rounded-xl border border-slate-300 bg-slate-50/50 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-slate-400"
              />
            </div>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-labelledby="active-pallets-heading"
            className="table-wrapper"
          >
            <table className="responsive-table text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                  <th className="px-3 py-3">Location</th>
                  <th className="px-3 py-3">Pallet #</th>
                  <th className="px-3 py-3">Barcode</th>
                  <th className="px-3 py-3">Item / Product</th>
                  <th className="px-3 py-3">Quantity</th>
                  <th className="px-3 py-3">Loaded By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredPallets.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-3 py-8 text-center text-slate-500 dark:text-slate-400">
                      No matching pallets in stock.
                    </td>
                  </tr>
                ) : (
                  filteredPallets.map((pallet) => (
                    <tr key={pallet.id} className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/50">
                      <th scope="row" className="px-3 py-3 font-mono font-bold text-slate-900 dark:text-slate-100">
                        {pallet.location_code || '-'}
                      </th>
                      <td data-label="Pallet #" className="px-3 py-3 font-mono font-medium text-slate-900 dark:text-slate-200">
                        {pallet.pallet_number}
                      </td>
                      <td data-label="Barcode" className="px-3 py-3 font-mono text-slate-600 dark:text-slate-400">
                        {pallet.barcode}
                      </td>
                      <td data-label="Item / Product" className="px-3 py-3 font-medium text-slate-800 dark:text-slate-200">
                        {pallet.item_name}
                      </td>
                      <td data-label="Quantity" className="px-3 py-3 font-mono font-semibold text-slate-900 dark:text-slate-100">
                        {pallet.quantity}
                      </td>
                      <td data-label="Loaded By" className="px-3 py-3 text-slate-600 dark:text-slate-400">
                        {pallet.loaded_by_username || 'System'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Recent Floor Movements */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-4 text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Recent Movements
          </h2>
          {data.recent_movements.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
              No movements recorded yet.
            </p>
          ) : (
            <ul className="space-y-3">
              {data.recent_movements.slice(0, 8).map((m) => {
                const isLoad = m.action === 'LOAD';
                return (
                  <li
                    key={m.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/60"
                  >
                    <div className="flex items-start gap-2.5">
                      <span
                        className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
                          isLoad
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                            : 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                        }`}
                      >
                        {isLoad ? (
                          <ArrowDownLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </span>
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {isLoad ? 'Loaded' : 'Unloaded'}{' '}
                          <span className="font-mono">{m.pallet_number}</span>
                        </div>
                        <div className="mt-0.5 text-slate-500 dark:text-slate-400">
                          {m.item_name} (×{m.quantity}) ·{' '}
                          <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                            {m.location_code}
                          </span>
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-slate-400">
                      {m.performed_by_username || 'sys'}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
