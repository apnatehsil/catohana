'use client';

import React, { useEffect, useState } from 'react';
import {
  Plus, Trash2, UserCog, Briefcase, CheckCircle2, Clock, ChevronDown, ChevronUp,
} from 'lucide-react';
import { formatISTDate } from '@/lib/formatters';

interface Employee {
  id: string;
  name: string;
  role: 'PARTNER' | 'MANAGER' | 'ARTICLE' | 'ACCOUNTANT' | 'EXECUTIVE';
  mobile: string;
  email: string;
  specialization: string;
  isActive: boolean;
}

interface WorkOrderLite {
  id: string;
  workCode: string;
  clientId: string;
  clientName: string;
  serviceType: string;
  assignedTo: string;
  dueDate: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
  notes: string;
}

const STORAGE_KEY = 'catohana_employees_v1';
const WORK_KEY = 'catohana_work_orders_v1';

const SEED_EMPLOYEES: Employee[] = [
  {
    id: 'emp-1',
    name: 'Amit Sharma',
    role: 'ACCOUNTANT',
    mobile: '9812099001',
    email: 'amit@catohana.com',
    specialization: 'GST & Accounting',
    isActive: true,
  },
  {
    id: 'emp-2',
    name: 'Neha Verma',
    role: 'ARTICLE',
    mobile: '9812099002',
    email: 'neha@catohana.com',
    specialization: 'ITR, TDS & Audit',
    isActive: true,
  },
];

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [workOrders, setWorkOrders] = useState<WorkOrderLite[]>([]);
  const [expandedEmpId, setExpandedEmpId] = useState<string | null>(null);
  const [trayTab, setTrayTab] = useState<Record<string, 'PENDING' | 'COMPLETED'>>({});
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    name: '',
    role: 'ACCOUNTANT' as Employee['role'],
    mobile: '',
    email: '',
    specialization: '',
  });

  useEffect(() => {
    const rawEmp = window.localStorage.getItem(STORAGE_KEY);
    if (rawEmp) {
      try {
        setEmployees(JSON.parse(rawEmp) as Employee[]);
      } catch {
        setEmployees(SEED_EMPLOYEES);
      }
    } else {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_EMPLOYEES));
      setEmployees(SEED_EMPLOYEES);
    }

    const rawWork = window.localStorage.getItem(WORK_KEY);
    if (rawWork) {
      try {
        setWorkOrders(JSON.parse(rawWork) as WorkOrderLite[]);
      } catch {
        setWorkOrders([]);
      }
    }
  }, []);

  const saveEmployees = (next: Employee[]) => {
    setEmployees(next);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const handleAdd = () => {
    if (!form.name.trim()) return;
    const item: Employee = {
      id: `emp-${Date.now()}`,
      name: form.name.trim(),
      role: form.role,
      mobile: form.mobile.trim() || '—',
      email: form.email.trim(),
      specialization: form.specialization.trim() || 'General Practice',
      isActive: true,
    };
    saveEmployees([item, ...employees]);
    setShowForm(false);
    setForm({ name: '', role: 'ACCOUNTANT', mobile: '', email: '', specialization: '' });
  };

  const toggleActive = (id: string) => {
    saveEmployees(employees.map((e) => (e.id === id ? { ...e, isActive: !e.isActive } : e)));
  };

  const deleteEmployee = (id: string) => {
    saveEmployees(employees.filter((e) => e.id !== id));
  };

  const getEmployeeWork = (empName: string) => {
    const target = empName.trim().toLowerCase();
    const matched = workOrders.filter((w) => (w.assignedTo || '').trim().toLowerCase() === target);
    const pending = matched
      .filter((w) => w.status !== 'COMPLETED')
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    const completed = matched
      .filter((w) => w.status === 'COMPLETED')
      .sort((a, b) => b.dueDate.localeCompare(a.dueDate));
    return { pending, completed };
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Employees &amp; Staff</h1>
          <p className="text-sm text-slate-500">
            Manage staff roles and inspect each employee&apos;s pending work tray, deadlines, and completed work.
          </p>
        </div>
        <button
          onClick={() => setShowForm((prev) => !prev)}
          className="btn-3d inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium"
        >
          <Plus className="h-4 w-4" />
          Add Staff Member
        </button>
      </div>

      {showForm && (
        <div className="card-3d rounded-2xl p-5 space-y-4">
          <h2 className="text-sm font-semibold">Add New Staff Member</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              placeholder="Full Name *"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as Employee['role'] })}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            >
              <option value="PARTNER">Partner</option>
              <option value="MANAGER">Manager</option>
              <option value="ACCOUNTANT">Accountant</option>
              <option value="ARTICLE">Article Assistant</option>
              <option value="EXECUTIVE">Office Executive</option>
            </select>
            <input
              placeholder="Mobile Number"
              value={form.mobile}
              onChange={(e) => setForm({ ...form, mobile: e.target.value })}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
            <input
              placeholder="Email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
            <input
              placeholder="Specialization (e.g. GST, Audit, ITR)"
              value={form.specialization}
              onChange={(e) => setForm({ ...form, specialization: e.target.value })}
              className="md:col-span-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setShowForm(false)}
              className="px-3 py-1.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              disabled={!form.name.trim()}
              onClick={handleAdd}
              className="btn-3d px-4 py-1.5 text-sm rounded-xl bg-indigo-600 text-white disabled:opacity-50"
            >
              Save Staff
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-start">
        {employees.map((emp) => {
          const { pending, completed } = getEmployeeWork(emp.name);
          const isOpen = expandedEmpId === emp.id;
          const activeTab = trayTab[emp.id] || 'PENDING';

          return (
            <div key={emp.id} className="card-3d rounded-2xl p-5 space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 flex items-center justify-center shrink-0">
                    <UserCog className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-base">{emp.name}</p>
                    <p className="text-xs text-slate-500">{emp.role}</p>
                  </div>
                </div>
                <button
                  onClick={() => deleteEmployee(emp.id)}
                  title="Delete Staff"
                  className="p-1 text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="text-xs text-slate-500 space-y-1">
                <p>
                  Focus:{' '}
                  <span className="text-slate-700 dark:text-slate-300 font-medium">
                    {emp.specialization}
                  </span>
                </p>
                <p>Mobile: {emp.mobile}</p>
                {emp.email && <p>Email: {emp.email}</p>}
              </div>

              {/* Work Tray Summary Badges */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/50 px-3 py-2 flex items-center justify-between">
                  <span className="text-xs text-amber-700 dark:text-amber-300 font-medium flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    Pending
                  </span>
                  <span className="text-sm font-bold text-amber-700 dark:text-amber-300">
                    {pending.length}
                  </span>
                </div>
                <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/50 px-3 py-2 flex items-center justify-between">
                  <span className="text-xs text-emerald-700 dark:text-emerald-300 font-medium flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Done
                  </span>
                  <span className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
                    {completed.length}
                  </span>
                </div>
              </div>

              {/* Footer: Status & Work Tray Toggle */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                <button
                  onClick={() => toggleActive(emp.id)}
                  className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                    emp.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {emp.isActive ? 'Active' : 'Inactive'}
                </button>

                <button
                  onClick={() => setExpandedEmpId(isOpen ? null : emp.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-xs font-semibold hover:bg-indigo-100 dark:hover:bg-indigo-900/50"
                >
                  <Briefcase className="h-3.5 w-3.5" />
                  <span>{isOpen ? 'Hide Work Tray' : 'View Work Tray'}</span>
                  {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>
              </div>

              {/* Expandable Employee Work Tray */}
              {isOpen && (
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 text-xs font-medium">
                    <button
                      onClick={() => setTrayTab({ ...trayTab, [emp.id]: 'PENDING' })}
                      className={`flex-1 py-1.5 rounded-lg transition ${
                        activeTab === 'PENDING'
                          ? 'bg-white dark:bg-slate-900 text-amber-600 shadow-sm font-semibold'
                          : 'text-slate-500'
                      }`}
                    >
                      Pending ({pending.length})
                    </button>
                    <button
                      onClick={() => setTrayTab({ ...trayTab, [emp.id]: 'COMPLETED' })}
                      className={`flex-1 py-1.5 rounded-lg transition ${
                        activeTab === 'COMPLETED'
                          ? 'bg-white dark:bg-slate-900 text-emerald-600 shadow-sm font-semibold'
                          : 'text-slate-500'
                      }`}
                    >
                      Completed ({completed.length})
                    </button>
                  </div>

                  {activeTab === 'PENDING' ? (
                    pending.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-3">
                        No pending work in {emp.name}&apos;s tray.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                        {pending.map((w) => {
                          const isOverdue = new Date(w.dueDate) < new Date(new Date().toDateString());
                          return (
                            <div
                              key={w.id}
                              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 p-2.5 text-xs space-y-1"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <p className="font-semibold text-slate-800 dark:text-slate-100">
                                  {w.clientName}
                                </p>
                                <span
                                  className={`shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                    isOverdue
                                      ? 'bg-rose-100 text-rose-700'
                                      : 'bg-amber-100 text-amber-700'
                                  }`}
                                >
                                  Due: {formatISTDate(w.dueDate)}
                                </span>
                              </div>
                              <p className="text-slate-500">{w.serviceType}</p>
                              <p className="text-[10px] uppercase tracking-wide text-indigo-600 dark:text-indigo-400 font-semibold">
                                {w.status.replace('_', ' ')}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )
                  ) : completed.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-3">
                      No completed work recorded yet.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {completed.map((w) => (
                        <div
                          key={w.id}
                          className="rounded-xl border border-emerald-200/70 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 p-2.5 text-xs space-y-1"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-semibold text-slate-800 dark:text-slate-100">
                              {w.clientName}
                            </p>
                            <span className="shrink-0 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                              {formatISTDate(w.dueDate)}
                            </span>
                          </div>
                          <p className="text-slate-500">{w.serviceType}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
