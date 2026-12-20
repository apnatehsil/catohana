'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Lock, User, LogOut, CheckCircle2, Clock, AlertCircle,
  ExternalLink, Save, ArrowLeft,
} from 'lucide-react';
import { formatISTDate } from '@/lib/formatters';

type WorkStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';

interface Employee {
  id: string;
  name: string;
  role: string;
  mobile: string;
  email: string;
  specialization: string;
  username?: string;
  password?: string;
  isActive: boolean;
}

interface WorkOrder {
  id: string;
  workCode: string;
  clientId: string;
  clientName: string;
  serviceType: string;
  assignedTo: string;
  dueDate: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  status: WorkStatus;
  notes: string;
}

const EMPLOYEES_KEY = 'catohana_employees_v1';
const WORK_KEY = 'catohana_work_orders_v1';
const SESSION_KEY = 'catohana_emp_session_v1';

const SEED_EMPLOYEES: Employee[] = [
  {
    id: 'emp-1',
    name: 'Amit Sharma',
    role: 'ACCOUNTANT',
    mobile: '9812099001',
    email: 'amit@catohana.com',
    specialization: 'GST & Accounting',
    username: 'amit',
    password: '1234',
    isActive: true,
  },
  {
    id: 'emp-2',
    name: 'Neha Verma',
    role: 'ARTICLE',
    mobile: '9812099002',
    email: 'neha@catohana.com',
    specialization: 'ITR, TDS & Audit',
    username: 'neha',
    password: '1234',
    isActive: true,
  },
];

function getPortalLinks(serviceType: string) {
  const s = serviceType.toLowerCase();
  const links: { label: string; url: string; cls: string }[] = [];

  if (s.includes('gst')) {
    links.push({
      label: 'GST Portal',
      url: 'https://services.gst.gov.in/services/login',
      cls: 'bg-blue-600 hover:bg-blue-700 text-white',
    });
  }
  if (s.includes('itr') || s.includes('income tax') || s.includes('audit') || s.includes('advance tax')) {
    links.push({
      label: 'ITR Portal',
      url: 'https://eportal.incometax.gov.in/iec/foservices/#/login',
      cls: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    });
  }
  if (s.includes('tds')) {
    links.push({
      label: 'TRACES / TDS',
      url: 'https://www.tdscpc.gov.in/app/login.xhtml',
      cls: 'bg-amber-600 hover:bg-amber-700 text-white',
    });
  }
  if (s.includes('roc') || s.includes('mca')) {
    links.push({
      label: 'MCA Portal',
      url: 'https://www.mca.gov.in/content/mca/global/en/foportal/fologin.html',
      cls: 'bg-purple-600 hover:bg-purple-700 text-white',
    });
  }

  return links;
}

export default function EmployeePortalPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [loggedInEmp, setLoggedInEmp] = useState<Employee | null>(null);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | WorkStatus>('ALL');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savedToast, setSavedToast] = useState<string | null>(null);

  useEffect(() => {
    let empList = SEED_EMPLOYEES;
    const rawEmp = window.localStorage.getItem(EMPLOYEES_KEY);
    if (rawEmp) {
      try {
        empList = JSON.parse(rawEmp) as Employee[];
      } catch {
        empList = SEED_EMPLOYEES;
      }
    }
    setEmployees(empList);

    const rawWork = window.localStorage.getItem(WORK_KEY);
    if (rawWork) {
      try {
        setWorkOrders(JSON.parse(rawWork) as WorkOrder[]);
      } catch {
        setWorkOrders([]);
      }
    }

    const savedEmpId = window.sessionStorage.getItem(SESSION_KEY);
    if (savedEmpId) {
      const found = empList.find((e) => e.id === savedEmpId && e.isActive !== false);
      if (found) setLoggedInEmp(found);
    }
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const u = username.trim().toLowerCase();
    const p = password.trim();

    const matched = employees.find(
      (emp) =>
        emp.isActive !== false &&
        (emp.username || emp.name.toLowerCase().replace(/\s+/g, '')).toLowerCase() === u &&
        (emp.password || '1234') === p
    );

    if (!matched) {
      setLoginError('Invalid username or password, or account is inactive.');
      return;
    }

    setLoggedInEmp(matched);
    window.sessionStorage.setItem(SESSION_KEY, matched.id);
    setPassword('');
  };

  const handleLogout = () => {
    setLoggedInEmp(null);
    window.sessionStorage.removeItem(SESSION_KEY);
  };

  const updateTaskStatus = (taskId: string, newStatus: WorkStatus) => {
    const updated = workOrders.map((w) => (w.id === taskId ? { ...w, status: newStatus } : w));
    setWorkOrders(updated);
    window.localStorage.setItem(WORK_KEY, JSON.stringify(updated));
    setSavedToast('Task status updated.');
    setTimeout(() => setSavedToast(null), 2000);
  };

  const saveTaskNote = (taskId: string) => {
    const text = noteDrafts[taskId];
    if (text === undefined) return;
    const updated = workOrders.map((w) => (w.id === taskId ? { ...w, notes: text.trim() } : w));
    setWorkOrders(updated);
    window.localStorage.setItem(WORK_KEY, JSON.stringify(updated));
    setSavedToast('Work remarks saved.');
    setTimeout(() => setSavedToast(null), 2000);
  };

  const myTasks = useMemo(() => {
    if (!loggedInEmp) return [];
    const empName = loggedInEmp.name.trim().toLowerCase();
    return workOrders
      .filter((w) => (w.assignedTo || '').trim().toLowerCase() === empName)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [workOrders, loggedInEmp]);

  const visibleTasks = useMemo(() => {
    if (statusFilter === 'ALL') return myTasks;
    return myTasks.filter((w) => w.status === statusFilter);
  }, [myTasks, statusFilter]);

  const counts = useMemo(
    () => ({
      pending: myTasks.filter((w) => w.status === 'PENDING').length,
      inProgress: myTasks.filter((w) => w.status === 'IN_PROGRESS').length,
      completed: myTasks.filter((w) => w.status === 'COMPLETED').length,
    }),
    [myTasks]
  );

  // Login Screen
  if (!loggedInEmp) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="card-3d rounded-3xl w-full max-w-md p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="h-14 w-14 mx-auto rounded-2xl bg-white border border-slate-200 dark:border-slate-700 flex items-center justify-center shadow-[0_4px_0_#1e3a8a,0_8px_16px_rgba(30,58,138,0.22)]">
              <svg viewBox="0 0 64 64" className="h-11 w-11" aria-label="CA Logo" role="img">
                <text x="7" y="39" fontFamily="Arial, Helvetica, sans-serif" fontWeight="900" fontSize="30" fill="#1B4F9C" letterSpacing="-1">
                  CA
                </text>
                <path d="M12 46 L27 53 L54 38" fill="none" stroke="#138808" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M42 44.5 L54 38" fill="none" stroke="#FF9933" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            </div>
            <h1 className="text-xl font-bold tracking-tight">C.A. TOHANA</h1>
            <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
              Employee Task Portal — Staff Login
            </p>
          </div>

          {loginError && (
            <div className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-950/40 dark:border-red-900 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1">Username</label>
              <div className="relative">
                <User className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username (e.g. amit)"
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Password</label>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn-3d w-full py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
            >
              Sign In to My Tasks
            </button>
          </form>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 text-center">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-indigo-600"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Admin Panel
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Logged-In Employee Workspace
  return (
    <div className="min-h-screen flex flex-col">
      <header className="h-16 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 lg:px-8 flex items-center justify-between sticky top-0 z-30 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center shadow-sm">
            <span className="font-black text-sm text-[#1B4F9C]">CA</span>
          </div>
          <div>
            <p className="font-bold text-sm leading-none">C.A. TOHANA — Employee Panel</p>
            <p className="text-xs text-slate-500 mt-0.5">
              Welcome, <strong>{loggedInEmp.name}</strong> ({loggedInEmp.role})
            </p>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/30"
        >
          <LogOut className="h-3.5 w-3.5" />
          Logout
        </button>
      </header>

      <main className="max-w-5xl w-full mx-auto p-4 lg:p-8 space-y-6 flex-1">
        {savedToast && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/30 px-4 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            {savedToast}
          </div>
        )}

        {/* Employee Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            onClick={() => setStatusFilter('PENDING')}
            className="card-3d rounded-2xl p-4 flex items-center justify-between text-left"
          >
            <div>
              <p className="text-xs uppercase font-semibold text-slate-500">Pending</p>
              <p className="text-2xl font-bold mt-1 text-amber-600">{counts.pending}</p>
            </div>
            <AlertCircle className="h-7 w-7 text-amber-500" />
          </button>

          <button
            onClick={() => setStatusFilter('IN_PROGRESS')}
            className="card-3d rounded-2xl p-4 flex items-center justify-between text-left"
          >
            <div>
              <p className="text-xs uppercase font-semibold text-slate-500">In Progress</p>
              <p className="text-2xl font-bold mt-1 text-indigo-600">{counts.inProgress}</p>
            </div>
            <Clock className="h-7 w-7 text-indigo-500" />
          </button>

          <button
            onClick={() => setStatusFilter('COMPLETED')}
            className="card-3d rounded-2xl p-4 flex items-center justify-between text-left"
          >
            <div>
              <p className="text-xs uppercase font-semibold text-slate-500">Completed</p>
              <p className="text-2xl font-bold mt-1 text-emerald-600">{counts.completed}</p>
            </div>
            <CheckCircle2 className="h-7 w-7 text-emerald-500" />
          </button>
        </div>

        {/* Assigned Tasks List */}
        <div className="card-3d rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-bold">My Assigned Tasks ({visibleTasks.length})</h2>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'ALL' | WorkStatus)}
              className="text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5"
            >
              <option value="ALL">All Tasks ({myTasks.length})</option>
              <option value="PENDING">Pending ({counts.pending})</option>
              <option value="IN_PROGRESS">In Progress ({counts.inProgress})</option>
              <option value="COMPLETED">Completed ({counts.completed})</option>
            </select>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {visibleTasks.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No tasks found in this category.
              </div>
            ) : (
              visibleTasks.map((w) => {
                const portals = getPortalLinks(w.serviceType);
                const isOverdue =
                  w.status !== 'COMPLETED' &&
                  new Date(w.dueDate) < new Date(new Date().toDateString());
                const noteVal = noteDrafts[w.id] !== undefined ? noteDrafts[w.id] : w.notes || '';

                return (
                  <div key={w.id} className="p-5 space-y-3 hover:bg-indigo-50/20 dark:hover:bg-slate-800/30">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <span className="font-mono text-[11px] text-slate-400">{w.workCode}</span>
                        <h3 className="font-bold text-base">{w.clientName}</h3>
                        <p className="text-sm text-indigo-700 dark:text-indigo-300 font-medium">
                          {w.serviceType}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${
                            isOverdue
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          Deadline: {formatISTDate(w.dueDate)}
                          {isOverdue ? ' (Overdue)' : ''}
                        </span>

                        <select
                          value={w.status}
                          onChange={(e) => updateTaskStatus(w.id, e.target.value as WorkStatus)}
                          className="text-xs font-semibold rounded-lg border-2 border-indigo-400 bg-white dark:bg-slate-800 px-2.5 py-1"
                        >
                          <option value="PENDING">Pending</option>
                          <option value="IN_PROGRESS">In Progress</option>
                          <option value="COMPLETED">Completed</option>
                        </select>
                      </div>
                    </div>

                    {/* Remarks & Portal Links */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <div className="flex items-center gap-2 flex-1 min-w-[240px]">
                        <input
                          value={noteVal}
                          onChange={(e) => setNoteDrafts({ ...noteDrafts, [w.id]: e.target.value })}
                          placeholder="Add work update or pending document note..."
                          className="flex-1 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2"
                        />
                        <button
                          onClick={() => saveTaskNote(w.id)}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-medium hover:bg-indigo-600"
                        >
                          <Save className="h-3.5 w-3.5" />
                          Save
                        </button>
                      </div>

                      {portals.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {portals.map((p) => (
                            <a
                              key={p.label}
                              href={p.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold ${p.cls}`}
                            >
                              {p.label}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
