'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Trash2, UserCog } from 'lucide-react';

interface Employee {
  id: string;
  name: string;
  role: 'PARTNER' | 'MANAGER' | 'ARTICLE' | 'ACCOUNTANT' | 'EXECUTIVE';
  mobile: string;
  email: string;
  specialization: string;
  isActive: boolean;
}

const STORAGE_KEY = 'catohana_employees_v1';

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
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: '',
    role: 'ACCOUNTANT' as Employee['role'],
    mobile: '',
    email: '',
    specialization: '',
  });

  useEffect(() => {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        setEmployees(JSON.parse(raw) as Employee[]);
        return;
      } catch {
        // fallback
      }
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_EMPLOYEES));
    setEmployees(SEED_EMPLOYEES);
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Employees & Staff</h1>
          <p className="text-sm text-slate-500">
            Manage partners, articles, accountants, and staff roles across your firm.
          </p>
        </div>
        <button
          onClick={() => setShowForm((prev) => !prev)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Add Staff Member
        </button>
      </div>

      {showForm && (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              placeholder="Full Name *"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as Employee['role'] })}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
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
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
            <input
              placeholder="Email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
            <input
              placeholder="Specialization (e.g. GST, Audit, ITR)"
              value={form.specialization}
              onChange={(e) => setForm({ ...form, specialization: e.target.value })}
              className="md:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setShowForm(false)}
              className="px-3 py-1.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              disabled={!form.name.trim()}
              onClick={handleAdd}
              className="px-4 py-1.5 text-sm rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              Save Staff
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {employees.map((emp) => (
          <div
            key={emp.id}
            className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 flex items-center justify-center">
                  <UserCog className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-semibold">{emp.name}</p>
                  <p className="text-xs text-slate-500">{emp.role}</p>
                </div>
              </div>
              <button
                onClick={() => deleteEmployee(emp.id)}
                className="p-1 text-slate-400 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            <div className="text-xs text-slate-500 space-y-1">
              <p>Focus: <span className="text-slate-700 dark:text-slate-300">{emp.specialization}</span></p>
              <p>Mobile: {emp.mobile}</p>
              {emp.email && <p>Email: {emp.email}</p>}
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-between items-center">
              <span className="text-xs text-slate-500">Status</span>
              <button
                onClick={() => toggleActive(emp.id)}
                className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                  emp.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                }`}
              >
                {emp.isActive ? 'Active' : 'Inactive'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
