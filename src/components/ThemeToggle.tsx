import React from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme, type ThemeMode } from '../context/ThemeContext';

const OPTIONS: { value: ThemeMode; label: string; icon: React.FC<{ className?: string }> }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'system', label: 'System', icon: Monitor },
  { value: 'dark', label: 'Dark', icon: Moon },
];

interface ThemeToggleProps {
  fullWidth?: boolean;
  compactCycle?: boolean;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  fullWidth = false,
  compactCycle = false,
}) => {
  const { mode, resolvedTheme, setMode } = useTheme();

  if (compactCycle) {
    const nextMode: ThemeMode = mode === 'light' ? 'system' : mode === 'system' ? 'dark' : 'light';
    const CurrentIcon = mode === 'light' ? Sun : mode === 'dark' ? Moon : Monitor;
    const label =
      mode === 'system'
        ? `Theme: System (${resolvedTheme}) — click to switch`
        : `Theme: ${mode} — click to switch`;

    return (
      <button
        type="button"
        onClick={() => setMode(nextMode)}
        title={label}
        aria-label={label}
        className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
      >
        <CurrentIcon className="h-4 w-4" aria-hidden="true" />
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label="Color theme"
      className={`items-center rounded-xl border border-slate-200/80 bg-slate-100/70 p-0.5 dark:border-slate-800 dark:bg-slate-900/90 ${
        fullWidth ? 'grid w-full grid-cols-3' : 'inline-flex'
      }`}
    >
      {OPTIONS.map((opt) => {
        const active = mode === opt.value;
        const Icon = opt.icon;
        const title =
          opt.value === 'system'
            ? `System theme (currently ${resolvedTheme})`
            : `${opt.label} theme`;
        return (
          <button
            key={opt.value}
            type="button"
            title={title}
            aria-label={title}
            aria-pressed={active}
            onClick={() => setMode(opt.value)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium whitespace-nowrap transition-all duration-150 ${
              active
                ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/60 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-700/60'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {fullWidth && <span>{opt.label}</span>}
          </button>
        );
      })}
    </div>
  );
};
