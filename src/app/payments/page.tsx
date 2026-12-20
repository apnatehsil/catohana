'use client';

import React, { useState, useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import { formatINR, formatISTDate, toPaise, fromPaise } from '@/lib/formatters';
import { OpenInvoiceSummary, PaymentMode } from '@/types/domain';

export default function PaymentsPage() {
  const queryClient = useQueryClient();
  const [clientId, setClientId] = useState('');
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [amount, setAmount] = useState('');
  const [tdsAmount, setTdsAmount] = useState('0');
  const [mode, setMode] = useState<PaymentMode>('NEFT');
  const [utr, setUtr] = useState('');
  const [remarks, setRemarks] = useState('');
  const [allocations, setAllocations] = useState<Record<string, string>>({});

  const { data: openInvoices = [] } = useQuery({
    queryKey: ['invoices', 'open', clientId],
    queryFn: () => api.get<OpenInvoiceSummary[]>(`/clients/${clientId}/open-invoices`),
    enabled: Boolean(clientId),
  });

  const totals = useMemo(() => {
    const receivedPaise = toPaise(amount);
    const allocatedPaise = Object.values(allocations).reduce((sum, val) => sum + toPaise(val), 0);
    const unallocatedPaise = receivedPaise - allocatedPaise;
    return {
      receivedPaise,
      allocatedPaise,
      unallocatedPaise,
      isOverAllocated: unallocatedPaise < 0,
    };
  }, [amount, allocations]);

  const recordPayment = useMutation({
    mutationFn: () =>
      api.post('/payments', {
        clientId,
        paymentDate,
        amount,
        tdsAmount,
        mode,
        transactionReference: utr,
        remarks,
        allocations: Object.entries(allocations)
          .filter(([, val]) => toPaise(val) > 0)
          .map(([invoiceId, allocatedAmount]) => ({ invoiceId, allocatedAmount })),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices', 'open', clientId] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setAmount('');
      setTdsAmount('0');
      setUtr('');
      setRemarks('');
      setAllocations({});
    },
  });

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Record Payment & Allocate</h1>
        <p className="text-sm text-slate-500">
          Allocate a single receipt across multiple invoices. Any unallocated amount is saved as Client Advance.
        </p>
      </div>

      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Client ID (UUID)</label>
            <input
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              placeholder="Select or paste Client ID"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Payment Date</label>
            <input
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Payment Mode</label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as PaymentMode)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            >
              {['NEFT', 'RTGS', 'IMPS', 'UPI', 'CHEQUE', 'BANK_TRANSFER', 'CASH', 'OTHER'].map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Amount Received (₹)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">TDS Deducted by Client (₹)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={tdsAmount}
              onChange={(e) => setTdsAmount(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">UTR / Cheque / Ref No.</label>
            <input
              value={utr}
              onChange={(e) => setUtr(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
          <h2 className="text-sm font-semibold mb-3">Allocate Against Open Invoices</h2>
          {openInvoices.length === 0 ? (
            <p className="text-sm text-slate-500">No open invoices loaded. Unallocated money will be recorded as Client Advance.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <th className="py-2">Invoice #</th>
                  <th className="py-2">Due Date</th>
                  <th className="py-2 text-right">Outstanding</th>
                  <th className="py-2 text-right">Allocate (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {openInvoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="py-2.5 font-medium">
                      {inv.invoiceNumber}
                      {inv.isOverdue && (
                        <span className="ml-2 text-xs px-2 py-0.5 rounded bg-red-100 text-red-700">Overdue</span>
                      )}
                    </td>
                    <td className="py-2.5">{formatISTDate(inv.dueDate)}</td>
                    <td className="py-2.5 text-right">{formatINR(inv.outstandingAmount)}</td>
                    <td className="py-2.5 text-right">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max={inv.outstandingAmount}
                        value={allocations[inv.id] || ''}
                        onChange={(e) => setAllocations((prev) => ({ ...prev, [inv.id]: e.target.value }))}
                        className="w-32 text-right rounded border border-slate-300 dark:border-slate-700 bg-transparent px-2 py-1"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 p-4 text-sm">
          <div>Allocated: <strong>{formatINR(fromPaise(totals.allocatedPaise))}</strong></div>
          <div>
            Unallocated (Client Advance):{' '}
            <strong className={totals.isOverAllocated ? 'text-red-600' : 'text-emerald-600'}>
              {formatINR(fromPaise(totals.unallocatedPaise))}
            </strong>
          </div>
          <button
            disabled={!clientId || totals.receivedPaise <= 0 || totals.isOverAllocated || recordPayment.isPending}
            onClick={() => recordPayment.mutate()}
            className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-700 disabled:opacity-50"
          >
            {recordPayment.isPending ? 'Saving...' : 'Save Payment & Allocations'}
          </button>
        </div>

        {recordPayment.isError && (
          <p className="text-sm text-red-600">{(recordPayment.error as Error).message}</p>
        )}
      </div>
    </div>
  );
}
