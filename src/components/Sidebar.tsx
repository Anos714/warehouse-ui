import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  Bot,
  ChevronLeft,
  ChevronRight,
  Grid,
  LogOut,
  Menu,
  Users,
  Warehouse,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ThemeToggle } from './ThemeToggle';
import type { Role } from '../types';

const ROLE_BADGE_STYLES: Record<Role, string> = {
  ADMIN:
    'bg-violet-50 text-violet-700 ring-1 ring-inset ring-violet-600/20 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-400/30',
  AUDITOR:
    'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-600/20 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/30',
  TECHNICIAN:
    'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/30',
};

export const Sidebar: React.FC = () => {
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user) return null;

  const navItems = [
    { to: '/', label: 'Warehouse Map', icon: Grid, visible: true },
    { to: '/shuttle', label: 'Shuttle Status', icon: Bot, visible: true },
    {
      to: '/auditor',
      label: 'Auditor Dashboard',
      icon: BarChart3,
      visible: user.role === 'AUDITOR' || user.role === 'ADMIN',
    },
    {
      to: '/admin/users',
      label: 'User Admin',
      icon: Users,
      visible: user.role === 'ADMIN',
    },
  ].filter((item) => item.visible);

  const desktopLinkClass = ({ isActive }: { isActive: boolean }) =>
    `group flex items-center gap-3 rounded-xl px-3 py-2 text-sm whitespace-nowrap transition-all duration-150 ${
      collapsed ? 'justify-center px-0' : ''
    } ${
      isActive
        ? 'bg-slate-100 font-semibold text-slate-950 ring-1 ring-inset ring-slate-200/80 dark:bg-slate-800/90 dark:text-white dark:ring-slate-700/60'
        : 'font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-100'
    }`;

  const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm whitespace-nowrap transition-all duration-150 ${
      isActive
        ? 'bg-slate-100 font-semibold text-slate-950 ring-1 ring-inset ring-slate-200/80 dark:bg-slate-800/90 dark:text-white dark:ring-slate-700/60'
        : 'font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-100'
    }`;

  return (
    <>
      {/* Mobile Top Bar (< md) */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/90 md:hidden">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950">
            <Warehouse className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Aegis WMS
          </span>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside
            aria-label="Mobile navigation"
            className="fixed inset-y-0 left-0 flex w-72 flex-col justify-between border-r border-slate-200 bg-white p-4 shadow-2xl dark:border-slate-800 dark:bg-slate-950"
          >
            <div>
              <div className="mb-6 flex items-center justify-between px-1">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950">
                    <Warehouse className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      Aegis WMS
                    </div>
                    <div className="font-mono text-[10px] font-medium text-slate-500 dark:text-slate-400">
                      5×5 GRID CONTROL
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="space-y-1">
                {navItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    className={mobileLinkClass}
                    onClick={() => setMobileOpen(false)}
                  >
                    <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </nav>
            </div>

            <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
              <ThemeToggle fullWidth />
              <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 p-2.5 dark:bg-slate-900">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold uppercase text-white dark:bg-slate-100 dark:text-slate-950">
                  {user.username.slice(0, 2)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {user.username}
                  </div>
                  <span
                    className={`mt-0.5 inline-block rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                      ROLE_BADGE_STYLES[user.role]
                    }`}
                  >
                    {user.role}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={logout}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Sign out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Desktop Collapsible Sidebar (md+) */}
      <aside
        aria-label="Primary sidebar"
        className={`sticky top-0 hidden h-screen shrink-0 flex-col justify-between overflow-hidden border-r border-slate-200/80 bg-white transition-[width] duration-200 ease-out dark:border-slate-800/80 dark:bg-slate-950 md:flex ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        {/* Top Brand + Collapse Toggle */}
        <div className="flex flex-col gap-5 p-3.5">
          <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between'}`}>
            <div className="flex items-center gap-3 overflow-hidden">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm dark:bg-slate-100 dark:text-slate-950">
                <Warehouse className="h-5 w-5" aria-hidden="true" />
              </span>
              {!collapsed && (
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100">
                    Aegis WMS
                  </div>
                  <div className="truncate font-mono text-[10px] font-medium text-slate-500 dark:text-slate-400">
                    5×5 GRID CONTROL
                  </div>
                </div>
              )}
            </div>

            {!collapsed && (
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            )}
          </div>

          {collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="mx-auto flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          )}

          {/* Navigation Links */}
          <nav className="space-y-1" aria-label="Primary">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                title={collapsed ? item.label : undefined}
                aria-label={item.label}
                className={desktopLinkClass}
              >
                <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!collapsed && <span>{item.label}</span>}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Bottom Theme + Profile + Sign Out */}
        <div className="space-y-2.5 border-t border-slate-200/80 p-3.5 dark:border-slate-800/80">
          {collapsed ? <ThemeToggle compactCycle /> : <ThemeToggle fullWidth />}

          <div
            className={`flex items-center rounded-xl border border-slate-200/80 bg-slate-50/70 p-2 dark:border-slate-800 dark:bg-slate-900/80 ${
              collapsed ? 'justify-center' : 'gap-2.5'
            }`}
            title={collapsed ? `${user.username} (${user.role})` : undefined}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold uppercase text-white dark:bg-slate-100 dark:text-slate-950">
              {user.username.slice(0, 2)}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1 leading-tight">
                <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {user.username}
                </div>
                <span
                  className={`mt-0.5 inline-block rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                    ROLE_BADGE_STYLES[user.role]
                  }`}
                >
                  {user.role}
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={logout}
            title={collapsed ? 'Sign out' : undefined}
            aria-label="Sign out"
            className={`flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white ${
              collapsed ? 'px-0' : ''
            }`}
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {!collapsed && <span>Sign out</span>}
          </button>
        </div>
      </aside>
    </>
  );
};
