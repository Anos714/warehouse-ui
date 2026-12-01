import React, { useState } from 'react';
import { RefreshCw } from 'lucide-react';

interface RefreshButtonProps {
  onRefresh: () => Promise<void> | void;
}

/**
 * Fixed-width refresh button that performs one smooth 360° rotation per click
 * without shifting layout or changing label width.
 */
export const RefreshButton: React.FC<RefreshButtonProps> = ({ onRefresh }) => {
  const [spinCount, setSpinCount] = useState(0);
  const [busy, setBusy] = useState(false);

  const handleClick = async () => {
    if (busy) return;
    setSpinCount((c) => c + 1);
    setBusy(true);
    try {
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-busy={busy}
      className="inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-slate-200/90 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98] dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-200 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)] dark:hover:border-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
    >
      <RefreshCw
        className="h-3.5 w-3.5 shrink-0"
        style={{
          transform: `rotate(${spinCount * 360}deg)`,
          transition: 'transform 550ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        aria-hidden="true"
      />
      <span>Refresh</span>
    </button>
  );
};
