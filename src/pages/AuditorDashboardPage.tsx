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
      <div className="mx-auto max-w-7xl px-4 py-8 text-center text-sm text-slate-500">
        Loading auditor dashboard...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-6">
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error || 'Dashboard unavailable.'}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Auditor Dashboard</h1>
        <p className="text-sm text-slate-600">
          Current warehouse capacity, 7-day daily occupancy history, and active pallet inventory
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="text-sm font-medium text-slate-500">Occupied Storage</div>
          <div className="mt-1 text-3xl font-bold text-rose-700" data-testid="auditor-occupied-count">
            {data.summary.occupied_count} / {data.summary.total_storage}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="text-sm font-medium text-slate-500">Free Capacity</div>
          <div className="mt-1 text-3xl font-bold text-emerald-700" data-testid="auditor-free-count">
            {data.summary.free_count} / {data.summary.total_storage}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="text-sm font-medium text-slate-500">Utilization Rate</div>
          <div className="mt-1 text-3xl font-bold text-slate-900">
            {data.summary.occupancy_rate ?? 0}%
          </div>
        </div>
      </div>

      {/* 7-Day Occupancy Chart */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-slate-900">
            7-Day Occupancy & Free Capacity
          </h2>
          <p className="text-xs text-slate-500">
            Daily snapshots of occupied vs. free storage slots (24 total slots; today reflects live state).
          </p>
        </div>
        <div className="h-72 w-full" data-testid="auditor-history-chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.history_7_days} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis domain={[0, 24]} allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="occupied_count" name="Occupied" stackId="capacity" fill="#e11d48" />
              <Bar dataKey="free_count" name="Free" stackId="capacity" fill="#10b981" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Active Pallets Table */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 id="active-pallets-heading" className="text-lg font-semibold text-slate-900">
            Current Pallet Inventory ({filteredPallets.length})
          </h2>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by pallet, barcode, item, or slot..."
            aria-label="Filter pallet inventory"
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm sm:w-72"
          />
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="active-pallets-heading"
          className="table-wrapper"
        >
          <table className="responsive-table text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
                <th className="px-3 py-2.5">Location</th>
                <th className="px-3 py-2.5">Pallet #</th>
                <th className="px-3 py-2.5">Barcode</th>
                <th className="px-3 py-2.5">Item / Product</th>
                <th className="px-3 py-2.5">Quantity</th>
                <th className="px-3 py-2.5">Loaded By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPallets.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-6 text-center text-slate-500">
                    No matching pallets in stock.
                  </td>
                </tr>
              ) : (
                filteredPallets.map((pallet) => (
                  <tr key={pallet.id} className="hover:bg-slate-50">
                    <th scope="row" className="px-3 py-2.5 font-bold text-slate-900">
                      {pallet.location_code || '-'}
                    </th>
                    <td data-label="Pallet #" className="px-3 py-2.5 font-medium text-slate-900">
                      {pallet.pallet_number}
                    </td>
                    <td data-label="Barcode" className="px-3 py-2.5 font-mono text-slate-700">
                      {pallet.barcode}
                    </td>
                    <td data-label="Item / Product" className="px-3 py-2.5 text-slate-800">
                      {pallet.item_name}
                    </td>
                    <td data-label="Quantity" className="px-3 py-2.5 font-semibold text-slate-900">
                      {pallet.quantity}
                    </td>
                    <td data-label="Loaded By" className="px-3 py-2.5 text-slate-600">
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
