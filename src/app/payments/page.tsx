'use client';

import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Printer, CheckCircle2, Receipt, X, Trash2 } from 'lucide-react';
import { api, StoredClient } from '@/lib/api-client';
import { formatINR, formatISTDate } from '@/lib/formatters';
import { PaymentMode } from '@/types/domain';

interface FeeReceipt {
  id: string;
  receiptNumber: string;
  clientId: string;
  clientCode: string;
  clientName: string;
  clientMobile: string;
  serviceFor: string;
  paymentDate: string;
  paymentTime: string;
  totalFeeBefore: number;
  amountPaid: number;
  tdsAmount: number;
  remainingBalance: number;
  paymentStatus: 'FULLY_PAID' | 'PARTIALLY_PAID' | 'ADVANCE';
  mode: PaymentMode;
  utr: string;
  receivedBy: string;
  remarks: string;
}

interface FirmProfileLite {
  firmName?: string;
  address?: string;
  gstin?: string;
  phone?: string;
  email?: string;
}

const RECEIPTS_KEY = 'catohana_receipts_v1';
const PROFILE_KEY = 'catohana_firm_profile_v1';

const SERVICE_LIST = [
  'Income Tax Return (ITR) Filing',
  'GST Monthly / Quarterly Return',
  'Tax Audit (u/s 44AB)',
  'Accounting & Retainership Fees',
  'TDS Return (24Q / 26Q)',
  'Advance Tax & Consultation',
  'ROC / Company Compliance',
  'GST / MSME Registration',
  'Other Professional Services',
];

export default function PaymentsPage() {
  const queryClient = useQueryClient();

  const { data: clients = [] } = useQuery({
    queryKey: ['clients'],
    queryFn: () => api.get<StoredClient[]>('/clients'),
  });

  const [receipts, setReceipts] = useState<FeeReceipt[]>([]);
  const [selectedReceipt, setSelectedReceipt] = useState<FeeReceipt | null>(null);
  const [firm, setFirm] = useState<FirmProfileLite>({
    firmName: 'CA TOHANA',
    address: 'Tohana, District Fatehabad, Haryana - 125120',
  });

  const [clientId, setClientId] = useState('');
  const [serviceFor, setServiceFor] = useState(SERVICE_LIST[0]);
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [paymentTime, setPaymentTime] = useState(() =>
    new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
  );
  const [amount, setAmount] = useState('');
  const [tdsAmount, setTdsAmount] = useState('0');
  const [mode, setMode] = useState<PaymentMode>('UPI');
  const [utr, setUtr] = useState('');
  const [receivedBy, setReceivedBy] = useState('Office Cashier');
  const [remarks, setRemarks] = useState('');
  const [manualStatus, setManualStatus] = useState<'AUTO' | 'FULLY_PAID' | 'PARTIALLY_PAID' | 'ADVANCE'>('AUTO');

  useEffect(() => {
    const raw = window.localStorage.getItem(RECEIPTS_KEY);
    if (raw) {
      try {
        setReceipts(JSON.parse(raw) as FeeReceipt[]);
      } catch {
        setReceipts([]);
      }
    }
    const rawFirm = window.localStorage.getItem(PROFILE_KEY);
    if (rawFirm) {
      try {
        setFirm(JSON.parse(rawFirm) as FirmProfileLite);
      } catch {
        // ignore
      }
    }
  }, []);

  const selectedClient = clients.find((c) => c.id === clientId);
  const currentOutstanding = Number(selectedClient?.outstandingAmount || 0);
  const paidNum = Number(amount || 0);
  const tdsNum = Number(tdsAmount || 0);
  const totalSettled = paidNum + tdsNum;
  const remainingAfter = Math.max(0, currentOutstanding - totalSettled);

  const computedStatus: FeeReceipt['paymentStatus'] =
    manualStatus !== 'AUTO'
      ? manualStatus
      : currentOutstanding <= 0
      ? 'ADVANCE'
      : remainingAfter <= 0
      ? 'FULLY_PAID'
      : 'PARTIALLY_PAID';

  const recordPayment = useMutation({
    mutationFn: async () => {
      if (!selectedClient) throw new Error('Please select a client');

      await api.post('/payments', {
        clientId: selectedClient.id,
        paymentDate,
        amount: String(totalSettled),
        tdsAmount,
        mode,
        transactionReference: utr,
        remarks,
      });

      const receipt: FeeReceipt = {
        id: `rcpt-${Date.now()}`,
        receiptNumber: `CAT-RCPT-${String(receipts.length + 1).padStart(4, '0')}`,
        clientId: selectedClient.id,
        clientCode: selectedClient.clientCode,
        clientName: selectedClient.name,
        clientMobile: selectedClient.mobile,
        serviceFor,
        paymentDate,
        paymentTime,
        totalFeeBefore: currentOutstanding,
        amountPaid: paidNum,
        tdsAmount: tdsNum,
        remainingBalance: remainingAfter,
        paymentStatus: computedStatus,
        mode,
        utr: utr.trim() || '—',
        receivedBy: receivedBy.trim() || 'Office',
        remarks: remarks.trim(),
      };

      const next = [receipt, ...receipts];
      setReceipts(next);
      window.localStorage.setItem(RECEIPTS_KEY, JSON.stringify(next));
      return receipt;
    },
    onSuccess: (receipt) => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setSelectedReceipt(receipt);
      setAmount('');
      setTdsAmount('0');
      setUtr('');
      setRemarks('');
      setPaymentTime(
        new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
      );
    },
  });

  const deleteReceipt = (id: string) => {
    const next = receipts.filter((r) => r.id !== id);
    setReceipts(next);
    window.localStorage.setItem(RECEIPTS_KEY, JSON.stringify(next));
    if (selectedReceipt?.id === id) setSelectedReceipt(null);
  };

  const statusBadge = (s: FeeReceipt['paymentStatus']) => {
    if (s === 'FULLY_PAID') return { label: 'FULLY PAID', cls: 'bg-emerald-100 text-emerald-800 border-emerald-300' };
    if (s === 'PARTIALLY_PAID') return { label: 'PARTIALLY PAID', cls: 'bg-amber-100 text-amber-800 border-amber-300' };
    return { label: 'ADVANCE RECEIVED', cls: 'bg-indigo-100 text-indigo-800 border-indigo-300' };
  };

  return (
    <div className="space-y-6">
      {/* Printable Receipt Modal / Sheet */}
      {selectedReceipt && (
        <div className="print-only-receipt card-3d rounded-2xl p-6 lg:p-8 bg-white dark:bg-slate-900 border-2 border-indigo-500/40 space-y-6">
          <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-indigo-700 dark:text-indigo-400">
                {firm.firmName || 'CA TOHANA'}
              </h2>
              <p className="text-xs text-slate-500">{firm.address || 'Tohana, Haryana'}</p>
              {firm.gstin && <p className="text-xs text-slate-500">GSTIN: {firm.gstin}</p>}
              {firm.phone && <p className="text-xs text-slate-500">Phone: {firm.phone}</p>}
            </div>

            <div className="text-right space-y-1">
              <span className="inline-block text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-indigo-600 text-white">
                Official Fee Receipt
              </span>
              <p className="font-mono text-sm font-semibold">{selectedReceipt.receiptNumber}</p>
              <p className="text-xs text-slate-500">
                Date: {formatISTDate(selectedReceipt.paymentDate)} • {selectedReceipt.paymentTime}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="space-y-1">
              <p className="text-xs uppercase text-slate-400">Received From</p>
              <p className="font-semibold text-base">{selectedReceipt.clientName}</p>
              <p className="text-xs text-slate-500">
                Code: {selectedReceipt.clientCode} • Mobile: {selectedReceipt.clientMobile}
              </p>
            </div>

            <div className="md:text-right space-y-1">
              <p className="text-xs uppercase text-slate-400">Payment Status</p>
              <span
                className={`inline-block text-xs font-bold px-3 py-1 rounded-full border ${
                  statusBadge(selectedReceipt.paymentStatus).cls
                }`}
              >
                {statusBadge(selectedReceipt.paymentStatus).label}
              </span>
              <p className="text-xs text-slate-500">
                Mode: <strong>{selectedReceipt.mode}</strong> • Ref/UTR: {selectedReceipt.utr}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800 text-left text-xs uppercase text-slate-500">
                  <th className="px-4 py-2.5">Particulars / Service Paid For</th>
                  <th className="px-4 py-2.5 text-right">Amount (INR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                <tr>
                  <td className="px-4 py-3 font-medium">
                    {selectedReceipt.serviceFor}
                    {selectedReceipt.remarks && (
                      <p className="text-xs text-slate-500 font-normal mt-0.5">{selectedReceipt.remarks}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold">{formatINR(selectedReceipt.amountPaid)}</td>
                </tr>
                {selectedReceipt.tdsAmount > 0 && (
                  <tr>
                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">TDS Deducted by Client</td>
                    <td className="px-4 py-2.5 text-right">{formatINR(selectedReceipt.tdsAmount)}</td>
                  </tr>
                )}
                <tr className="bg-slate-50/70 dark:bg-slate-800/40">
                  <td className="px-4 py-2.5 text-xs text-slate-500">Previous Outstanding Balance</td>
                  <td className="px-4 py-2.5 text-right text-xs">{formatINR(selectedReceipt.totalFeeBefore)}</td>
                </tr>
                <tr className="bg-indigo-50/60 dark:bg-indigo-950/30 font-bold">
                  <td className="px-4 py-3">Balance Pending After Payment</td>
                  <td className="px-4 py-3 text-right text-indigo-700 dark:text-indigo-300">
                    {formatINR(selectedReceipt.remainingBalance)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="flex items-end justify-between pt-4 text-xs text-slate-500">
            <div>
              <p>Received By: <strong>{selectedReceipt.receivedBy}</strong></p>
              <p className="mt-1 italic">This is a computer-generated fee receipt.</p>
            </div>
            <div className="text-right">
              <div className="h-8 border-b border-slate-400 w-40 mb-1" />
              <p className="font-medium text-slate-700 dark:text-slate-300">Authorized Signatory</p>
            </div>
          </div>

          <div className="no-print flex justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              onClick={() => setSelectedReceipt(null)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm"
            >
              <X className="h-4 w-4" />
              Close
            </button>
            <button
              onClick={() => window.print()}
              className="btn-3d inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium"
            >
              <Printer className="h-4 w-4" />
              Print / Save PDF Receipt
            </button>
          </div>
        </div>
      )}

      {/* Payment Entry Form */}
      <div className="no-print space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Record Payment &amp; Print Fee Receipt</h1>
          <p className="text-sm text-slate-500">
            Save client fee payments with date, time, service, and payment status — then print an instant receipt.
          </p>
        </div>

        <div className="card-3d rounded-2xl p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Select Client *</label>
              <select
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              >
                <option value="">Choose Client...</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} (Due: {formatINR(c.outstandingAmount)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Paid For Service *</label>
              <select
                value={serviceFor}
                onChange={(e) => setServiceFor(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              >
                {SERVICE_LIST.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Payment Status</label>
              <select
                value={manualStatus}
                onChange={(e) =>
                  setManualStatus(e.target.value as 'AUTO' | 'FULLY_PAID' | 'PARTIALLY_PAID' | 'ADVANCE')
                }
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              >
                <option value="AUTO">Auto ({computedStatus.replace('_', ' ')})</option>
                <option value="FULLY_PAID">Fully Paid</option>
                <option value="PARTIALLY_PAID">Partially Paid</option>
                <option value="ADVANCE">Advance</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Payment Date</label>
              <input
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Payment Time</label>
              <input
                value={paymentTime}
                onChange={(e) => setPaymentTime(e.target.value)}
                placeholder="e.g. 03:15 PM"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Payment Mode</label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as PaymentMode)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              >
                {['UPI', 'CASH', 'NEFT', 'RTGS', 'IMPS', 'CHEQUE', 'BANK_TRANSFER', 'OTHER'].map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Amount Paid (₹) *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">TDS Deducted (₹)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={tdsAmount}
                onChange={(e) => setTdsAmount(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">UTR / UPI Ref / Cheque No.</label>
              <input
                value={utr}
                onChange={(e) => setUtr(e.target.value)}
                placeholder="Transaction Reference"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Received By</label>
              <input
                value={receivedBy}
                onChange={(e) => setReceivedBy(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium mb-1">Remarks / Narration</label>
              <input
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="e.g. Received via GPay for FY 2025-26 ITR"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4 text-sm">
            <div>Current Due: <strong>{formatINR(currentOutstanding)}</strong></div>
            <div>Balance After Payment: <strong className="text-indigo-600">{formatINR(remainingAfter)}</strong></div>
            <button
              disabled={!clientId || paidNum <= 0 || recordPayment.isPending}
              onClick={() => recordPayment.mutate()}
              className="btn-3d inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-medium disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              {recordPayment.isPending ? 'Saving...' : 'Save Payment & Generate Receipt'}
            </button>
          </div>
        </div>

        {/* Receipt History Table */}
        <div className="card-3d rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
            <Receipt className="h-4 w-4 text-indigo-600" />
            <h2 className="text-sm font-semibold">Recent Fee Receipts (Click Print Anytime)</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase text-slate-500 bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
                  <th className="px-4 py-3">Receipt #</th>
                  <th className="px-4 py-3">Date &amp; Time</th>
                  <th className="px-4 py-3">Client &amp; Service</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Paid</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {receipts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                      No fee receipts recorded yet. Record a payment above to print a receipt.
                    </td>
                  </tr>
                ) : (
                  receipts.map((r) => (
                    <tr key={r.id} className="hover:bg-indigo-50/30 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-mono text-xs font-medium">{r.receiptNumber}</td>
                      <td className="px-4 py-3 text-xs">
                        <p>{formatISTDate(r.paymentDate)}</p>
                        <p className="text-slate-500">{r.paymentTime}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{r.clientName}</p>
                        <p className="text-xs text-slate-500">{r.serviceFor} • {r.mode}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${statusBadge(r.paymentStatus).cls}`}>
                          {statusBadge(r.paymentStatus).label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-emerald-600">
                        {formatINR(r.amountPaid)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => setSelectedReceipt(r)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            Print
                          </button>
                          <button
                            onClick={() => deleteReceipt(r.id)}
                            title="Delete Fee Receipt"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
