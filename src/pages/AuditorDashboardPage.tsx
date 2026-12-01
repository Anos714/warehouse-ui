import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Search } from 'lucide-react';
import { apiFetch, ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { AuditorDashboardData } from '../types';

export const AuditorDashboardPage: React.FC = () => {
  const { logout } = useAuth();
  const [data, setData] = useState<AuditorDashboardData | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<AuditorDashboardData>('/api/auditor/dashboard/', {}, logout)
      .then((res) => setData(res))
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : 'Unable to load auditor dashboard.');
      })
      .finally(() => setLoading(false));
  }, [logout]);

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
      <div className="mx-auto max-w-7xl px-4 py-10 text-center text-sm text-slate-500">
        Loading auditor dashboard...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-6">
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800">
          {error || 'Dashboard unavailable.'}
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-up mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Auditor Dashboard
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Read-only warehouse occupancy metrics, 7-day capacity history, and pallet inventory
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/90 border-l-4 border-l-rose-500 bg-white p-5 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Occupied Storage
          </div>
          <div className="mt-2 font-mono text-3xl font-bold text-rose-700" data-testid="auditor-occupied-count">
            {data.summary.occupied_count} / {data.summary.total_storage}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/90 border-l-4 border-l-emerald-500 bg-white p-5 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Free Capacity
          </div>
          <div className="mt-2 font-mono text-3xl font-bold text-emerald-700" data-testid="auditor-free-count">
            {data.summary.free_count} / {data.summary.total_storage}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/90 border-l-4 border-l-slate-900 bg-white p-5 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Utilization Rate
          </div>
          <div className="mt-2 font-mono text-3xl font-bold text-slate-900">
            {data.summary.occupancy_rate ?? 0}%
          </div>
        </div>
      </div>

      {/* 7-Day Occupancy Chart */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
        <div className="mb-5">
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            7-Day Occupancy & Free Capacity
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Daily snapshots of occupied vs. free storage bays (24 total bays; today reflects live stock).
          </p>
        </div>
        <div className="h-72 w-full" data-testid="auditor-history-chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.history_7_days} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 24]} allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  borderRadius: '0.75rem',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                }}
              />
              <Legend />
              <Bar dataKey="occupied_count" name="Occupied" stackId="capacity" fill="#e11d48" />
              <Bar dataKey="free_count" name="Free" stackId="capacity" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Active Pallets Table */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 id="active-pallets-heading" className="text-lg font-bold tracking-tight text-slate-900">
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
              className="w-full rounded-xl border border-slate-300 bg-slate-50/50 py-2 pl-9 pr-3 text-sm focus:border-slate-900 focus:bg-white focus:outline-none"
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
              <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <th className="px-3 py-3">Location</th>
                <th className="px-3 py-3">Pallet #</th>
                <th className="px-3 py-3">Barcode</th>
                <th className="px-3 py-3">Item / Product</th>
                <th className="px-3 py-3">Quantity</th>
                <th className="px-3 py-3">Loaded By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPallets.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-8 text-center text-slate-500">
                    No matching pallets in stock.
                  </td>
                </tr>
              ) : (
                filteredPallets.map((pallet) => (
                  <tr key={pallet.id} className="transition-colors hover:bg-slate-50/80">
                    <th scope="row" className="px-3 py-3 font-mono font-bold text-slate-900">
                      {pallet.location_code || '-'}
                    </th>
                    <td data-label="Pallet #" className="px-3 py-3 font-mono font-medium text-slate-900">
                      {pallet.pallet_number}
                    </td>
                    <td data-label="Barcode" className="px-3 py-3 font-mono text-slate-600">
                      {pallet.barcode}
                    </td>
                    <td data-label="Item / Product" className="px-3 py-3 font-medium text-slate-800">
                      {pallet.item_name}
                    </td>
                    <td data-label="Quantity" className="px-3 py-3 font-mono font-semibold text-slate-900">
                      {pallet.quantity}
                    </td>
                    <td data-label="Loaded By" className="px-3 py-3 text-slate-600">
                      {pallet.loaded_by_username || 'System'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
