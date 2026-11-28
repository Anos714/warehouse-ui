import React, { useEffect, useState } from 'react';
import { BatteryCharging, Bot, RefreshCw } from 'lucide-react';
import { apiFetch, ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { Shuttle } from '../types';

export const ShuttleStatusPage: React.FC = () => {
  const { logout } = useAuth();
  const [shuttle, setShuttle] = useState<Shuttle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadShuttle = async () => {
    setError(null);
    try {
      const data = await apiFetch<Shuttle>('/api/shuttle/', {}, logout);
      setShuttle(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load shuttle status.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadShuttle();
  }, []);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Shuttle Status</h1>
          <p className="text-sm text-slate-600">
            Live telemetry record for the warehouse transfer shuttle (read-only)
          </p>
        </div>
        <button
          type="button"
          onClick={loadShuttle}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading shuttle telemetry...
        </div>
      ) : error ? (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      ) : shuttle ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
              <Bot className="h-4 w-4" aria-hidden="true" />
              Shuttle Identifier
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900" data-testid="shuttle-identifier">
              {shuttle.identifier}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="text-sm font-medium text-slate-500">Operational Status</div>
            <div className="mt-2">
              <span
                data-testid="shuttle-status"
                className="inline-flex rounded-full bg-emerald-100 px-3 py-1 text-sm font-semibold text-emerald-900"
              >
                {shuttle.status}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
              <BatteryCharging className="h-4 w-4" aria-hidden="true" />
              Battery Level
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900" data-testid="shuttle-battery">
                {shuttle.battery_percentage}%
              </span>
            </div>
            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all"
                style={{ width: `${Math.min(100, Math.max(0, shuttle.battery_percentage))}%` }}
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
