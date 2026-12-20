'use client';

import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import * as XLSX from 'xlsx';
import { Download } from 'lucide-react';
import { api, StoredClient } from '@/lib/api-client';
import { formatINR } from '@/lib/formatters';

export default function ReportsPage() {
  const { data: clients = [] } = useQuery({
    queryKey: ['clients'],
    queryFn: () => api.get<StoredClient[]>('/clients'),
  });

  const summary = useMemo(() => {
    const totalOutstanding = clients.reduce((s, c) => s + Number(c.outstandingAmount || 0), 0);
    const totalAdvance = clients.reduce((s, c) => s + Number(c.advanceBalance || 0), 0);
    const withDues = clients
      .filter((c) => Number(c.outstandingAmount || 0) > 0)
      .sort((a, b) => Number(b.outstandingAmount) - Number(a.outstandingAmount));

    return { totalOutstanding, totalAdvance, withDues };
  }, [clients]);

  const exportOutstandingExcel = () => {
    const rows = summary.withDues.map((c) => ({
      'Client Code': c.clientCode,
      'Client Name': c.name,
      'Mobile': c.mobile,
      'GSTIN': c.gstin || '',
      'Outstanding (INR)': Number(c.outstandingAmount || 0),
      'Advance (INR)': Number(c.advanceBalance || 0),
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Outstanding Report');
    XLSX.writeFile(wb, `CA_Tohana_Outstanding_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Practice Reports</h1>
          <p className="text-sm text-slate-500">
            Live receivables summary and 1-click Excel export from your client database.
          </p>
        </div>
        <button
          onClick={exportOutstandingExcel}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700"
        >
          <Download className="h-4 w-4" />
          Export Outstanding Excel
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <p className="text-xs uppercase text-slate-500">Total Clients</p>
          <p className="text-2xl font-bold mt-1">{clients.length}</p>
        </div>
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <p className="text-xs uppercase text-slate-500">Total Receivables (Outstanding)</p>
          <p className="text-2xl font-bold mt-1 text-amber-600">{formatINR(summary.totalOutstanding)}</p>
        </div>
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <p className="text-xs uppercase text-slate-500">Total Client Advance Held</p>
          <p className="text-2xl font-bold mt-1 text-emerald-600">{formatINR(summary.totalAdvance)}</p>
        </div>
      </div>

      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-sm font-semibold">Client-wise Outstanding Receivables</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase text-slate-500 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Client Name</th>
                <th className="px-4 py-3">Mobile</th>
                <th className="px-4 py-3 text-right">Outstanding</th>
                <th className="px-4 py-3 text-right">Advance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {summary.withDues.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    No outstanding balances found.
                  </td>
                </tr>
              ) : (
                summary.withDues.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">{c.clientCode}</td>
                    <td className="px-4 py-3 font-medium">{c.name}</td>
                    <td className="px-4 py-3 text-xs">{c.mobile}</td>
                    <td className="px-4 py-3 text-right font-semibold text-amber-600">
                      {formatINR(c.outstandingAmount)}
                    </td>
                    <td className="px-4 py-3 text-right text-emerald-600">
                      {formatINR(c.advanceBalance)}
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
