'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, Printer } from 'lucide-react';
import { api, StoredClient } from '@/lib/api-client';
import { formatINR, formatISTDate } from '@/lib/formatters';

interface StoredInvoice {
  id: string;
  invoiceNumber: string;
  clientId: string;
  clientName: string;
  clientGstin: string;
  invoiceDate: string;
  dueDate: string;
  description: string;
  taxableAmount: number;
  gstType: 'INTRA' | 'INTER' | 'NONE';
  gstRate: number;
  taxAmount: number;
  totalAmount: number;
  status: 'UNPAID' | 'PAID';
}

const INVOICES_KEY = 'catohana_invoices_v1';
const CLIENTS_KEY = 'catohana_clients_v1';

export default function InvoicesPage() {
  const queryClient = useQueryClient();
  const { data: clients = [] } = useQuery({
    queryKey: ['clients'],
    queryFn: () => api.get<StoredClient[]>('/clients'),
  });

  const [invoices, setInvoices] = useState<StoredInvoice[]>([]);
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    clientId: '',
    invoiceDate: new Date().toISOString().slice(0, 10),
    dueDate: new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
    description: 'Professional Fees — GST & Accounting Retainership',
    taxableAmount: '',
    gstType: 'INTRA' as 'INTRA' | 'INTER' | 'NONE',
    gstRate: 18,
  });

  useEffect(() => {
    const raw = window.localStorage.getItem(INVOICES_KEY);
    if (raw) {
      try {
        setInvoices(JSON.parse(raw) as StoredInvoice[]);
      } catch {
        setInvoices([]);
      }
    }
  }, []);

  const saveInvoices = (next: StoredInvoice[]) => {
    setInvoices(next);
    window.localStorage.setItem(INVOICES_KEY, JSON.stringify(next));
  };

  const preview = useMemo(() => {
    const taxable = Number(form.taxableAmount || 0);
    const rate = form.gstType === 'NONE' ? 0 : Number(form.gstRate || 0);
    const tax = (taxable * rate) / 100;
    return { taxable, tax, total: taxable + tax };
  }, [form.taxableAmount, form.gstType, form.gstRate]);

  const handleCreateInvoice = () => {
    const selected = clients.find((c) => c.id === form.clientId);
    if (!selected || preview.taxable <= 0) return;

    const newInv: StoredInvoice = {
      id: `inv-${Date.now()}`,
      invoiceNumber: `CAT/26-27/${String(invoices.length + 1).padStart(4, '0')}`,
      clientId: selected.id,
      clientName: selected.name,
      clientGstin: selected.gstin || 'Unregistered',
      invoiceDate: form.invoiceDate,
      dueDate: form.dueDate,
      description: form.description.trim() || 'Professional Services',
      taxableAmount: preview.taxable,
      gstType: form.gstType,
      gstRate: form.gstType === 'NONE' ? 0 : form.gstRate,
      taxAmount: preview.tax,
      totalAmount: preview.total,
      status: 'UNPAID',
    };

    saveInvoices([newInv, ...invoices]);

    // Also add invoice total to the client's outstanding balance in local storage
    const rawClients = window.localStorage.getItem(CLIENTS_KEY);
    if (rawClients) {
      try {
        const list = JSON.parse(rawClients) as StoredClient[];
        const updated = list.map((c) =>
          c.id === selected.id
            ? {
                ...c,
                outstandingAmount: (Number(c.outstandingAmount || 0) + preview.total).toFixed(2),
              }
            : c
        );
        window.localStorage.setItem(CLIENTS_KEY, JSON.stringify(updated));
        queryClient.invalidateQueries({ queryKey: ['clients'] });
        queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      } catch {
        // ignore storage error
      }
    }

    setShowForm(false);
    setForm({ ...form, clientId: '', taxableAmount: '' });
  };

  const togglePaid = (id: string) => {
    saveInvoices(
      invoices.map((inv) =>
        inv.id === id ? { ...inv, status: inv.status === 'PAID' ? 'UNPAID' : 'PAID' } : inv
      )
    );
  };

  const deleteInvoice = (id: string) => {
    saveInvoices(invoices.filter((inv) => inv.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">GST Invoices</h1>
          <p className="text-sm text-slate-500">
            Create service-wise or retainership invoices with auto CGST/SGST/IGST calculation.
          </p>
        </div>
        <button
          onClick={() => setShowForm((prev) => !prev)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Create Invoice
        </button>
      </div>

      {showForm && (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <h2 className="text-sm font-semibold">New Tax Invoice</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <select
              value={form.clientId}
              onChange={(e) => setForm({ ...form, clientId: e.target.value })}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            >
              <option value="">Select Client *</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.clientCode})
                </option>
              ))}
            </select>

            <input
              type="date"
              value={form.invoiceDate}
              onChange={(e) => setForm({ ...form, invoiceDate: e.target.value })}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />

            <input
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />

            <input
              placeholder="Service Description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="md:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />

            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="Taxable Amount (₹) *"
              value={form.taxableAmount}
              onChange={(e) => setForm({ ...form, taxableAmount: e.target.value })}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />

            <select
              value={form.gstType}
              onChange={(e) =>
                setForm({ ...form, gstType: e.target.value as 'INTRA' | 'INTER' | 'NONE' })
              }
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            >
              <option value="INTRA">Intra-State (CGST + SGST)</option>
              <option value="INTER">Inter-State (IGST)</option>
              <option value="NONE">Without GST (Bill of Supply)</option>
            </select>

            {form.gstType !== 'NONE' && (
              <select
                value={form.gstRate}
                onChange={(e) => setForm({ ...form, gstRate: Number(e.target.value) })}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              >
                <option value={18}>18% GST</option>
                <option value={12}>12% GST</option>
                <option value={5}>5% GST</option>
              </select>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 p-4 text-sm">
            <div>Taxable: <strong>{formatINR(preview.taxable)}</strong></div>
            <div>
              {form.gstType === 'INTRA'
                ? `CGST (${form.gstRate / 2}%) + SGST (${form.gstRate / 2}%): `
                : form.gstType === 'INTER'
                ? `IGST (${form.gstRate}%): `
                : 'Tax: '}
              <strong>{formatINR(preview.tax)}</strong>
            </div>
            <div className="text-base">
              Grand Total: <strong className="text-indigo-600">{formatINR(preview.total)}</strong>
            </div>
            <button
              disabled={!form.clientId || preview.taxable <= 0}
              onClick={handleCreateInvoice}
              className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-700 disabled:opacity-50"
            >
              Generate & Save Invoice
            </button>
          </div>
        </div>
      )}

      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase text-slate-500 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
                <th className="px-4 py-3">Invoice #</th>
                <th className="px-4 py-3">Client & Service</th>
                <th className="px-4 py-3">Date / Due</th>
                <th className="px-4 py-3 text-right">Taxable</th>
                <th className="px-4 py-3 text-right">GST</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {invoices.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                    No invoices generated yet. Click &quot;Create Invoice&quot; to raise your first bill.
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono text-xs font-medium">{inv.invoiceNumber}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{inv.clientName}</p>
                      <p className="text-xs text-slate-500">{inv.description}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p>{formatISTDate(inv.invoiceDate)}</p>
                      <p className="text-slate-500">Due: {formatISTDate(inv.dueDate)}</p>
                    </td>
                    <td className="px-4 py-3 text-right">{formatINR(inv.taxableAmount)}</td>
                    <td className="px-4 py-3 text-right text-xs text-slate-500">
                      {formatINR(inv.taxAmount)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold">{formatINR(inv.totalAmount)}</td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => togglePaid(inv.id)}
                        className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                          inv.status === 'PAID'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {inv.status}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right space-x-1">
                      <button
                        onClick={() => window.print()}
                        title="Print"
                        className="p-1.5 rounded text-slate-400 hover:text-indigo-600"
                      >
                        <Printer className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => deleteInvoice(inv.id)}
                        title="Delete"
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
    </div>
  );
}
