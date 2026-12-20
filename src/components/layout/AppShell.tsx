'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  LayoutDashboard, Users, Briefcase, CreditCard, FileText,
  CalendarClock, FolderLock, UserCog, Receipt, BarChart3,
  Settings, Menu, X, Sun, Moon, LogIn, LogOut, Lock, User,
  Eye, EyeOff, Globe, ArrowLeft, Cloud,
} from 'lucide-react';
import { db, startFirebaseSync } from '@/lib/firebase';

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

const ADMIN_CREDS_KEY = 'catohana_admin_creds_v1';
const ADMIN_SESSION_KEY = 'catohana_admin_session_v1';

interface AdminCreds {
  username: string;
  password: string;
}

const DEFAULT_ADMIN: AdminCreds = {
  username: 'admin',
  password: 'catohana123',
};

function CaLogoIcon() {
  return (
    <div className="h-10 w-10 rounded-xl bg-white border border-slate-200 dark:border-slate-700 flex items-center justify-center shadow-[0_4px_0_#1e3a8a,0_8px_16px_rgba(30,58,138,0.22)] shrink-0 overflow-hidden">
      <svg viewBox="0 0 64 64" className="h-9 w-9" aria-label="CA India Logo" role="img">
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
  const queryClient = useQueryClient();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [fy, setFy] = useState('FY 2026-27');

  // Admin Authentication State
  const [authChecked, setAuthChecked] = useState(false);
  const [isAdminAuthed, setIsAdminAuthed] = useState(false);
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Sync trigger counter for re-rendering child pages when remote Firestore data arrives
  const [syncVersion, setSyncVersion] = useState(0);
  const isCloudConnected = Boolean(db);

  const cleanPath = (pathname || '').replace(/\/+$/, '') || '/';

  // Public Website, Employee Portal, and Client Payment pages do not require Admin Login
  const isStandalonePage =
    cleanPath === '/' ||
    cleanPath === '/employee-portal' ||
    cleanPath.startsWith('/employee-portal/') ||
    cleanPath === '/pay' ||
    cleanPath.startsWith('/pay/');

  useEffect(() => {
    const active = window.sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true';
    setIsAdminAuthed(active);
    setAuthChecked(true);
  }, []);

  // Start real-time Firebase sync for all pages (Admin, Employee Portal, Public Website)
  useEffect(() => {
    const stopSync = startFirebaseSync(() => {
      queryClient.invalidateQueries();
      setSyncVersion((v) => v + 1);
    });
    return () => stopSync();
  }, [queryClient]);

  if (isStandalonePage) {
    return (
      <div key={syncVersion} className="min-h-screen text-slate-900 dark:text-slate-100">
        {children}
      </div>
    );
  }

  const getStoredCreds = (): AdminCreds => {
    const raw = window.localStorage.getItem(ADMIN_CREDS_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as AdminCreds;
        if (parsed.username && parsed.password) return parsed;
      } catch {
        // fallback
      }
    }
    return DEFAULT_ADMIN;
  };

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const creds = getStoredCreds();

    if (
      loginUser.trim().toLowerCase() === creds.username.trim().toLowerCase() &&
      loginPass === creds.password
    ) {
      window.sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
      setIsAdminAuthed(true);
      setLoginPass('');
    } else {
      setLoginError('Invalid Admin username or password.');
    }
  };

  const handleAdminLogout = () => {
    window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
    setIsAdminAuthed(false);
  };

  const toggleDark = () => {
    setDarkMode((prev) => {
      document.documentElement.classList.toggle('dark', !prev);
      return !prev;
    });
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">
        Verifying access...
      </div>
    );
  }

  // Admin Login Gate
  if (!isAdminAuthed) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 text-slate-900 dark:text-slate-100">
        <div className="card-3d rounded-3xl w-full max-w-md p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="flex justify-center">
              <CaLogoIcon />
            </div>
            <h1 className="text-xl font-bold tracking-tight">C.A. TOHANA</h1>
            <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              Admin Panel — Authorized Login Only
            </p>
          </div>

          {loginError && (
            <div className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-950/40 dark:border-red-900 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
              {loginError}
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1">Admin Username</label>
              <div className="relative">
                <User className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  required
                  value={loginUser}
                  onChange={(e) => setLoginUser(e.target.value)}
                  placeholder="Enter admin username"
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Admin Password</label>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  required
                  type={showPass ? 'text' : 'password'}
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full pl-9 pr-10 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((p) => !p)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn-3d w-full py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
            >
              Sign In to Admin Panel
            </button>
          </form>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
            <Link href="/" className="inline-flex items-center gap-1 hover:text-indigo-600">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Website
            </Link>
            <Link href="/employee-portal" className="hover:text-emerald-600 font-medium">
              Employee Login →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-slate-900 dark:text-slate-100 flex">
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 w-64 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-r border-slate-200/80 dark:border-slate-800 shadow-[6px_0_24px_-8px_rgba(15,23,42,0.12)] transform transition-transform lg:translate-x-0 lg:static flex flex-col shrink-0 ${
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
            const active = cleanPath === href || cleanPath.startsWith(`${href}/`);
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

        <div className="p-3 border-t border-slate-200/80 dark:border-slate-800 space-y-2">
          <Link
            href="/"
            className="flex items-center justify-center gap-2 w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition"
          >
            <Globe className="h-3.5 w-3.5" />
            View Public Website
          </Link>
          <Link
            href="/employee-portal"
            className="flex items-center justify-center gap-2 w-full px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900 text-xs font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition"
          >
            <LogIn className="h-3.5 w-3.5" />
            Employee Portal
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

          <div className="ml-auto flex items-center gap-2.5">
            {isCloudConnected && (
              <span
                title="Connected to Firebase Cloud Sync"
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300"
              >
                <Cloud className="h-3.5 w-3.5" />
                Cloud Sync Live
              </span>
            )}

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

            <button
              onClick={handleAdminLogout}
              title="Lock & Logout Admin Panel"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 text-xs font-semibold hover:bg-rose-100 transition"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </header>

        <main key={syncVersion} className="p-4 lg:p-6 flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}
