'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { formatINR, formatISTDate } from '@/lib/formatters';

interface Expense {
  id: string;
  date: string;
  category: string;
  description: string;
  paymentMode: string;
  amount: number;
}

const STORAGE_KEY = 'catohana_expenses_v1';

const CATEGORIES = [
  'Staff Salaries & Stipend',
  'Office Rent',
  'Electricity & Internet',
  'Software & Subscriptions (Tally / Tax)',
  'Printing & Stationery',
  'Travel & Conveyance',
  'Office Maintenance',
  'Other Expense',
];

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    category: CATEGORIES[0],
    description: '',
    paymentMode: 'UPI',
    amount: '',
  });

  useEffect(() => {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        setExpenses(JSON.parse(raw) as Expense[]);
      } catch {
        setExpenses([]);
      }
    }
  }, []);

  const saveExpenses = (next: Expense[]) => {
    setExpenses(next);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const handleAdd = () => {
    const amt = Number(form.amount || 0);
    if (amt <= 0) return;

    const item: Expense = {
      id: `exp-${Date.now()}`,
      date: form.date,
      category: form.category,
      description: form.description.trim() || form.category,
      paymentMode: form.paymentMode,
      amount: amt,
    };

    saveExpenses([item, ...expenses]);
    setShowForm(false);
    setForm({ ...form, description: '', amount: '' });
  };

  const deleteExpense = (id: string) => {
    saveExpenses(expenses.filter((e) => e.id !== id));
  };

  const totalSpent = useMemo(
    () => expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0),
    [expenses]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Office Expenses</h1>
          <p className="text-sm text-slate-500">
            Record firm overheads — salaries, rent, software renewals, and utilities.
          </p>
        </div>
        <button
          onClick={() => setShowForm((prev) => !prev)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Add Expense
        </button>
      </div>

      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex items-center justify-between">
        <div>
          <p className="text-xs uppercase text-slate-500">Total Recorded Expenses</p>
          <p className="text-2xl font-bold mt-1">{formatINR(totalSpent)}</p>
        </div>
        <span className="text-xs text-slate-500">{expenses.length} entries</span>
      </div>

      {showForm && (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="Amount (₹) *"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
            <select
              value={form.paymentMode}
              onChange={(e) => setForm({ ...form, paymentMode: e.target.value })}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            >
              <option value="UPI">UPI</option>
              <option value="BANK_TRANSFER">Bank Transfer / NEFT</option>
              <option value="CASH">Cash</option>
              <option value="CARD">Card</option>
            </select>
            <input
              placeholder="Description / Paid To"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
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
              disabled={Number(form.amount || 0) <= 0}
              onClick={handleAdd}
              className="px-4 py-1.5 text-sm rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              Save Expense
            </button>
          </div>
        </div>
      )}

      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase text-slate-500 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Category & Details</th>
              <th className="px-4 py-3">Mode</th>
              <th className="px-4 py-3 text-right">Amount</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {expenses.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  No expenses logged yet. Click &quot;Add Expense&quot; to record one.
                </td>
              </tr>
            ) : (
              expenses.map((e) => (
                <tr key={e.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3 text-xs">{formatISTDate(e.date)}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{e.category}</p>
                    <p className="text-xs text-slate-500">{e.description}</p>
                  </td>
                  <td className="px-4 py-3 text-xs">{e.paymentMode}</td>
                  <td className="px-4 py-3 text-right font-semibold">{formatINR(e.amount)}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => deleteExpense(e.id)}
                      className="p-1.5 rounded text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
