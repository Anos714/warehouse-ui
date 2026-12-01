import React from 'react';
import { useLocation } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Warehouse Floor Map',
  '/shuttle': 'Shuttle Telemetry',
  '/auditor': 'Auditor Dashboard',
  '/admin/users': 'User Administration',
};

export const TopBar: React.FC = () => {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const pageTitle = ROUTE_TITLES[pathname] || 'Control Center';

  return (
    <div className="hidden h-12 items-center justify-between border-b border-slate-200/70 bg-white/60 px-6 backdrop-blur-sm dark:border-slate-800/70 dark:bg-[#090d16]/80 md:flex">
      <div className="flex items-center gap-1.5 text-xs">
        <span className="font-mono font-semibold text-slate-400 dark:text-slate-500">
          AEGIS WMS
        </span>
        <ChevronRight className="h-3.5 w-3.5 text-slate-300 dark:text-slate-600" aria-hidden="true" />
        <span className="font-semibold text-slate-700 dark:text-slate-200">{pageTitle}</span>
      </div>

      <div className="flex items-center gap-3 text-xs">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50/80 px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-300">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
          System Online
        </span>
        {user && (
          <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
            @{user.username}
          </span>
        )}
      </div>
    </div>
  );
};
