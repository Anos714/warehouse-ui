import React, { useId, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart2, TrendingUp } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import type { DailyOccupancySnapshot } from '../types';

interface EvilOccupancyChartProps {
  data: DailyOccupancySnapshot[];
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number;
    dataKey?: string;
    color?: string;
  }>;
  label?: string;
}

const EvilTooltip: React.FC<CustomTooltipProps> = ({ active, payload, label }) => {
  if (!active || !payload || payload.length === 0) return null;
  const occupied = payload.find((p) => p.dataKey === 'occupied_count')?.value ?? 0;
  const free = payload.find((p) => p.dataKey === 'free_count')?.value ?? 0;
  const pct = Math.round((occupied / 24) * 100);

  return (
    <div className="rounded-xl border border-slate-200/90 bg-white/95 p-3 shadow-xl backdrop-blur-md dark:border-slate-700/80 dark:bg-slate-900/95">
      <div className="mb-2 flex items-center justify-between gap-4 border-b border-slate-100 pb-1.5 dark:border-slate-800">
        <span className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100">
          {label}
        </span>
        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          {pct}% full
        </span>
      </div>
      <div className="space-y-1 text-xs">
        <div className="flex items-center justify-between gap-5">
          <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <span className="h-2 w-2 rounded-full bg-rose-500" />
            Occupied
          </span>
          <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
            {occupied} bays
          </span>
        </div>
        <div className="flex items-center justify-between gap-5">
          <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Free
          </span>
          <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
            {free} bays
          </span>
        </div>
      </div>
    </div>
  );
};

/**
 * EvilCharts-inspired animated gradient Area & Hatched Bar chart for 7-day warehouse occupancy.
 */
export const EvilOccupancyChart: React.FC<EvilOccupancyChartProps> = ({ data }) => {
  const [chartType, setChartType] = useState<'area' | 'bar'>('area');
  const { resolvedTheme } = useTheme();
  const uid = useId().replace(/:/g, '');
  const isDark = resolvedTheme === 'dark';

  const gridStroke = isDark ? '#1e293b' : '#e2e8f0';
  const axisColor = isDark ? '#94a3b8' : '#64748b';

  return (
    <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm transition-colors duration-200 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
              7-Day Occupancy & Free Capacity
            </h2>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300">
              24 Bays
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Animated daily capacity trend; today&apos;s data point reflects live warehouse stock.
          </p>
        </div>

        <div
          role="group"
          aria-label="Chart visualization style"
          className="inline-flex w-fit items-center rounded-xl border border-slate-200 bg-slate-100/80 p-0.5 dark:border-slate-800 dark:bg-slate-950"
        >
          <button
            type="button"
            onClick={() => setChartType('area')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
              chartType === 'area'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
            Gradient Area
          </button>
          <button
            type="button"
            onClick={() => setChartType('bar')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
              chartType === 'bar'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <BarChart2 className="h-3.5 w-3.5" aria-hidden="true" />
            Hatched Bar
          </button>
        </div>
      </div>

      <div className="h-72 w-full" data-testid="auditor-history-chart">
        <ResponsiveContainer width="100%" height="100%">
          {chartType === 'area' ? (
            <AreaChart data={data} margin={{ top: 10, right: 16, left: -12, bottom: 5 }}>
              <defs>
                <linearGradient id={`occGrad-${uid}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.45} />
                  <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id={`freeGrad-${uid}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 12, fill: axisColor }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={[0, 24]}
                allowDecimals={false}
                tick={{ fontSize: 12, fill: axisColor }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<EvilTooltip />} />
              <Area
                type="monotone"
                dataKey="free_count"
                name="Free"
                stroke="#10b981"
                strokeWidth={2.5}
                fill={`url(#freeGrad-${uid})`}
                activeDot={{ r: 5, strokeWidth: 2, stroke: isDark ? '#0f172a' : '#ffffff' }}
                isAnimationActive={true}
                animationDuration={850}
                animationEasing="ease-out"
              />
              <Area
                type="monotone"
                dataKey="occupied_count"
                name="Occupied"
                stroke="#f43f5e"
                strokeWidth={2.5}
                fill={`url(#occGrad-${uid})`}
                activeDot={{ r: 5, strokeWidth: 2, stroke: isDark ? '#0f172a' : '#ffffff' }}
                isAnimationActive={true}
                animationDuration={850}
                animationEasing="ease-out"
              />
            </AreaChart>
          ) : (
            <BarChart data={data} margin={{ top: 10, right: 16, left: -12, bottom: 5 }}>
              <defs>
                <pattern
                  id={`hatchOcc-${uid}`}
                  width="6"
                  height="6"
                  patternTransform="rotate(45 0 0)"
                  patternUnits="userSpaceOnUse"
                >
                  <rect width="6" height="6" fill="#f43f5e" fillOpacity={0.85} />
                  <line x1="0" y1="0" x2="0" y2="6" stroke="#ffffff" strokeOpacity={0.25} strokeWidth="2" />
                </pattern>
                <linearGradient id={`barFree-${uid}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={0.95} />
                  <stop offset="100%" stopColor="#059669" stopOpacity={0.75} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 12, fill: axisColor }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={[0, 24]}
                allowDecimals={false}
                tick={{ fontSize: 12, fill: axisColor }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<EvilTooltip />} cursor={{ fill: isDark ? 'rgb(30 41 59 / 0.4)' : 'rgb(241 245 249 / 0.7)' }} />
              <Bar
                dataKey="occupied_count"
                name="Occupied"
                stackId="capacity"
                fill={`url(#hatchOcc-${uid})`}
                radius={[0, 0, 4, 4]}
                isAnimationActive={true}
                animationDuration={800}
              />
              <Bar
                dataKey="free_count"
                name="Free"
                stackId="capacity"
                fill={`url(#barFree-${uid})`}
                radius={[6, 6, 0, 0]}
                isAnimationActive={true}
                animationDuration={800}
              />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>

      <div className="mt-4 flex items-center justify-center gap-6 text-xs font-medium text-slate-600 dark:text-slate-400">
        <span className="inline-flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
          Occupied Bays
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
          Free Capacity
        </span>
      </div>
    </section>
  );
};
