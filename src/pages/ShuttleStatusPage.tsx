import React, { useCallback, useEffect, useState } from 'react';
import { Activity, BatteryCharging, Bot, Clock, RefreshCw, Server } from 'lucide-react';
import { apiFetch, ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { Shuttle } from '../types';

export const ShuttleStatusPage: React.FC = () => {
  const { logout } = useAuth();
  const [shuttle, setShuttle] = useState<Shuttle | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastSynced, setLastSynced] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadShuttle = useCallback(
    async (manual = false) => {
      if (manual) setRefreshing(true);
      setError(null);
      try {
        const data = await apiFetch<Shuttle>('/api/shuttle/', {}, logout);
        setShuttle(data);
        setLastSynced(new Date().toLocaleTimeString());
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Unable to load shuttle status.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [logout],
  );

  useEffect(() => {
    loadShuttle(false);
  }, [loadShuttle]);

  return (
    <div className="animate-fade-up mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
            Shuttle Status
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Database-backed telemetry for the automated floor shuttle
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
          onClick={() => loadShuttle(true)}
          className="inline-flex w-fit items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
        >
          {error}
        </div>
      ) : shuttle ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                <Bot className="h-4 w-4 text-slate-400" aria-hidden="true" />
                Shuttle Identifier
              </div>
              <div
                className="mt-3 font-mono text-2xl font-bold text-slate-900 dark:text-slate-100"
                data-testid="shuttle-identifier"
              >
                {shuttle.identifier}
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Active floor unit</p>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                <Activity className="h-4 w-4 text-slate-400" aria-hidden="true" />
                Operational Status
              </div>
              <div className="mt-3">
                <span
                  data-testid="shuttle-status"
                  className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 font-mono text-sm font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/30"
                >
                  <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                  {shuttle.status}
                </span>
              </div>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Ready for A1 dispatch</p>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                <BatteryCharging className="h-4 w-4 text-slate-400" aria-hidden="true" />
                Battery Level
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span
                  className="font-mono text-2xl font-bold text-slate-900 dark:text-slate-100"
                  data-testid="shuttle-battery"
                >
                  {shuttle.battery_percentage}%
                </span>
              </div>
              <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(0, shuttle.battery_percentage))}%` }}
                />
              </div>
            </div>
          </div>

          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Unit Specifications
            </h2>
            <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <Server className="h-3.5 w-3.5" aria-hidden="true" />
                  Operating Zone
                </dt>
                <dd className="mt-1 font-mono font-semibold text-slate-900 dark:text-slate-100">
                  5×5 Grid (A1–E5)
                </dd>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Home Transfer Bay
                </dt>
                <dd className="mt-1 font-mono font-semibold text-sky-700 dark:text-sky-400">
                  A1 (Entry / Exit)
                </dd>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  Record Updated
                </dt>
                <dd className="mt-1 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {new Date(shuttle.updated_at).toLocaleString()}
                </dd>
              </div>
            </dl>
          </section>
        </div>
      ) : null}
    </div>
  );
};
