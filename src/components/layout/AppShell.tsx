'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Users, Briefcase, CreditCard, FileText,
  CalendarClock, FolderLock, UserCog, Receipt, BarChart3,
  Settings, Menu, X, Sun, Moon, LogIn,
} from 'lucide-react';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/clients', label: 'Clients', icon: Users },
  { href: '/work', label: 'Work Management', icon: Briefcase },
  { href: '/payments', label: 'Payments', icon: CreditCard },
  { href: '/invoices', label: 'Invoices', icon: FileText },
  { href: '/compliance', label: 'Compliance Calendar', icon: CalendarClock },
  { href: '/documents', label: 'Documents', icon: FolderLock },
  { href: '/employees', label: 'Employees', icon: UserCog },
  { href: '/expenses', label: 'Expenses', icon: Receipt },
  { href: '/reports', label: 'Reports', icon: BarChart3 },
  { href: '/settings', label: 'Settings', icon: Settings },
];

function CaLogoIcon() {
  return (
    <div className="h-10 w-10 rounded-xl bg-white border border-slate-200 dark:border-slate-700 flex items-center justify-center shadow-[0_4px_0_#1e3a8a,0_8px_16px_rgba(30,58,138,0.22)] shrink-0 overflow-hidden">
      <svg
        viewBox="0 0 64 64"
        className="h-9 w-9"
        aria-label="CA India Logo"
        role="img"
      >
        <text
          x="7"
          y="39"
          fontFamily="Arial, Helvetica, sans-serif"
          fontWeight="900"
          fontSize="30"
          fill="#1B4F9C"
          letterSpacing="-1"
        >
          CA
        </text>
        <path
          d="M12 46 L27 53 L54 38"
          fill="none"
          stroke="#138808"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M42 44.5 L54 38"
          fill="none"
          stroke="#FF9933"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [fy, setFy] = useState('FY 2026-27');

  // Hide Admin Sidebar on Employee Portal and Client Payment pages
  const isStandalonePage =
    pathname.startsWith('/employee-portal') || pathname.startsWith('/pay');

  if (isStandalonePage) {
    return (
      <div className="min-h-screen text-slate-900 dark:text-slate-100">
        {children}
      </div>
    );
  }

  const toggleDark = () => {
    setDarkMode((prev) => {
      document.documentElement.classList.toggle('dark', !prev);
      return !prev;
    });
  };

  return (
    <div className="min-h-screen text-slate-900 dark:text-slate-100 flex">
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 w-64 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-r border-slate-200/80 dark:border-slate-800 shadow-[6px_0_24px_-8px_rgba(15,23,42,0.12)] transform transition-transform lg:translate-x-0 lg:static flex flex-col ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-200/80 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5 font-bold tracking-tight text-slate-900 dark:text-white">
            <CaLogoIcon />
            <div>
              <span className="block leading-none text-base">C.A. TOHANA</span>
              <span className="text-[10px] font-medium text-indigo-600 dark:text-indigo-400">
                Admin Panel
              </span>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden p-1">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="p-3 space-y-1.5 overflow-y-auto flex-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-[0_4px_0_#3730a3,0_8px_16px_-4px_rgba(79,70,229,0.45)] -translate-y-0.5'
                    : 'text-slate-600 hover:bg-white hover:shadow-md dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200/80 dark:border-slate-800">
          <Link
            href="/employee-portal"
            className="flex items-center justify-center gap-2 w-full px-3 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900 text-xs font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition"
          >
            <LogIn className="h-4 w-4" />
            Open Employee Portal
          </Link>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print h-16 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 shadow-[0_4px_20px_-6px_rgba(15,23,42,0.08)] px-4 lg:px-6 flex items-center justify-between sticky top-0 z-30">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="ml-auto flex items-center gap-3">
            <select
              value={fy}
              onChange={(e) => setFy(e.target.value)}
              aria-label="Financial Year"
              className="text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 shadow-sm"
            >
              <option value="FY 2026-27">FY 2026-27 (Apr–Mar)</option>
              <option value="FY 2025-26">FY 2025-26 (Apr–Mar)</option>
            </select>

            <button
              onClick={toggleDark}
              aria-label="Toggle theme"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm hover:shadow-md transition"
            >
              {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-600" />}
            </button>
          </div>
        </header>

        <main className="p-4 lg:p-6 flex-1">{children}</main>
      </div>
    </div>
  );
}
