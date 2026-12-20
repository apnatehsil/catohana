'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as XLSX from 'xlsx';
import {
  Upload, Download, Plus, Search, Trash2, FileSpreadsheet, CheckCircle2,
  ChevronDown, ChevronRight, MessageCircle, RotateCcw, CalendarClock, UserCheck,
} from 'lucide-react';
import { api, StoredClient } from '@/lib/api-client';
import { formatINR } from '@/lib/formatters';
import { ClientCategory } from '@/types/domain';

interface ClientServiceDue {
  itrDueDate: string;
  gstDueDate: string;
  advanceTaxDueDate: string;
  auditDueDate: string;
  tdsDueDate: string;
  otherServiceName: string;
  otherDueDate: string;
}

interface EmployeeLite {
  id: string;
  name: string;
  isActive?: boolean;
}

interface FirmProfileLite {
  firmName?: string;
  upiId?: string;
  phone?: string;
}

const CLIENTS_KEY = 'catohana_clients_v1';
const EMPLOYEES_KEY = 'catohana_employees_v1';
const SERVICES_KEY = 'catohana_client_services_v1';
const PROFILE_KEY = 'catohana_firm_profile_v1';

const DEFAULT_STAFF = ['Amit Sharma', 'Neha Verma', 'Senior Partner'];

const DEFAULT_SERVICE_DUE: ClientServiceDue = {
  itrDueDate: '2026-07-31',
  gstDueDate: '2027-01-20',
  advanceTaxDueDate: '2027-03-15',
  auditDueDate: '2026-09-30',
  tdsDueDate: '2027-01-31',
  otherServiceName: 'ROC / Annual Return',
  otherDueDate: '2026-10-30',
};

const VALID_CATEGORIES: ClientCategory[] = [
  'INDIVIDUAL', 'PROPRIETORSHIP', 'PARTNERSHIP', 'LLP',
  'PRIVATE_LIMITED', 'PUBLIC_LIMITED', 'TRUST_SOCIETY', 'OTHER',
];

function pickValue(row: Record<string, unknown>, keys: string[]): string {
  const normalizedEntries = Object.entries(row).map(([k, v]) => [
    k.toLowerCase().replace(/[^a-z0-9]/g, ''),
    v,
  ] as const);

  for (const key of keys) {
    const target = key.toLowerCase().replace(/[^a-z0-9]/g, '');
    const match = normalizedEntries.find(([k]) => k === target || k.includes(target));
    if (match && match[1] !== undefined && match[1] !== null && String(match[1]).trim() !== '') {
      return String(match[1]).trim();
    }
  }
  return '';
}

function normalizeCategory(raw: string): ClientCategory {
  const upper = raw.toUpperCase().replace(/[^A-Z]/g, '_');
  if (upper.includes('PVT') || upper.includes('PRIVATE')) return 'PRIVATE_LIMITED';
  if (upper.includes('PUBLIC')) return 'PUBLIC_LIMITED';
  if (upper.includes('LLP')) return 'LLP';
  if (upper.includes('PARTNER')) return 'PARTNERSHIP';
  if (upper.includes('PROP')) return 'PROPRIETORSHIP';
  if (upper.includes('INDIV')) return 'INDIVIDUAL';
  if (upper.includes('TRUST') || upper.includes('SOCIETY')) return 'TRUST_SOCIETY';
  return VALID_CATEGORIES.includes(upper as ClientCategory) ? (upper as ClientCategory) : 'PROPRIETORSHIP';
}

export default function ClientsPage() {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [search, setSearch] = useState('');
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [expandedClientId, setExpandedClientId] = useState<string | null>(null);

  const [staffList, setStaffList] = useState<string[]>(DEFAULT_STAFF);
  const [serviceMap, setServiceMap] = useState<Record<string, ClientServiceDue>>({});
  const [firmProfile, setFirmProfile] = useState<FirmProfileLite>({ firmName: 'CA TOHANA', upiId: '' });

  // 30-second Undo / Restore state
  const [deletedItem, setDeletedItem] = useState<{ client: StoredClient; index: number } | null>(null);
  const [restoreSeconds, setRestoreSeconds] = useState(0);

  const [newClient, setNewClient] = useState({
    name: '',
    primaryContactName: '',
    mobile: '',
    email: '',
    category: 'PROPRIETORSHIP' as ClientCategory,
    assignedEmployeeName: '',
    gstin: '',
    pan: '',
    outstandingAmount: '0',
    advanceBalance: '0',
  });

  useEffect(() => {
    // Load staff dropdown from Employees tab
    const rawEmp = window.localStorage.getItem(EMPLOYEES_KEY);
    if (rawEmp) {
      try {
        const list = JSON.parse(rawEmp) as EmployeeLite[];
        const names = list.filter((e) => e.isActive !== false).map((e) => e.name);
        if (names.length > 0) setStaffList(names);
      } catch {
        // fallback
      }
    }

    // Load per-client service due dates
    const rawSrv = window.localStorage.getItem(SERVICES_KEY);
    if (rawSrv) {
      try {
        setServiceMap(JSON.parse(rawSrv) as Record<string, ClientServiceDue>);
      } catch {
        // ignore
      }
    }

    // Load firm profile for WhatsApp + UPI link
    const rawProf = window.localStorage.getItem(PROFILE_KEY);
    if (rawProf) {
      try {
        setFirmProfile(JSON.parse(rawProf) as FirmProfileLite);
      } catch {
        // ignore
      }
    }
  }, []);

  // Countdown timer for 30-second restore
  useEffect(() => {
    if (!deletedItem || restoreSeconds <= 0) {
      if (restoreSeconds <= 0 && deletedItem) setDeletedItem(null);
      return;
    }
    const timer = window.setInterval(() => {
      setRestoreSeconds((prev) => {
        if (prev <= 1) {
          setDeletedItem(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [deletedItem, restoreSeconds]);

  const { data: clients = [], isLoading } = useQuery({
    queryKey: ['clients'],
    queryFn: () => api.get<StoredClient[]>('/clients'),
  });

  const persistClientsDirect = (next: StoredClient[]) => {
    window.localStorage.setItem(CLIENTS_KEY, JSON.stringify(next));
    queryClient.invalidateQueries({ queryKey: ['clients'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const handleAssignEmployee = (clientId: string, employeeName: string) => {
    const next = clients.map((c) =>
      c.id === clientId ? { ...c, assignedEmployeeName: employeeName } : c
    );
    persistClientsDirect(next);
  };

  const handleDeleteWithUndo = (client: StoredClient) => {
    const idx = clients.findIndex((c) => c.id === client.id);
    const next = clients.filter((c) => c.id !== client.id);
    persistClientsDirect(next);
    setDeletedItem({ client, index: idx });
    setRestoreSeconds(30);
  };

  const handleRestoreDeleted = () => {
    if (!deletedItem) return;
    const next = [...clients];
    const insertAt = Math.min(Math.max(0, deletedItem.index), next.length);
    next.splice(insertAt, 0, deletedItem.client);
    persistClientsDirect(next);
    setStatusMsg(`Restored "${deletedItem.client.name}" back to Client Database.`);
    setDeletedItem(null);
    setRestoreSeconds(0);
  };

  const updateServiceField = (clientId: string, field: keyof ClientServiceDue, value: string) => {
    const current = serviceMap[clientId] || { ...DEFAULT_SERVICE_DUE };
    const updated = { ...serviceMap, [clientId]: { ...current, [field]: value } };
    setServiceMap(updated);
    window.localStorage.setItem(SERVICES_KEY, JSON.stringify(updated));
  };

  const sendWhatsAppReminder = (c: StoredClient) => {
    const digits = (c.mobile || '').replace(/\D/g, '');
    if (digits.length < 10) {
      setErrorMsg(`Valid 10-digit mobile number is missing for ${c.name}.`);
      return;
    }
    const phone = digits.length === 10 ? `91${digits}` : digits;
    const amountNum = Number(c.outstandingAmount || 0);
    const firmName = firmProfile.firmName || 'CA TOHANA';
    const upiId = firmProfile.upiId?.trim() || 'your-upi-id@upi';

    const upiParams = new URLSearchParams({
      pa: upiId,
      pn: firmName,
      cu: 'INR',
      tn: `Fees-${c.clientCode}`,
    });
    if (amountNum > 0) upiParams.set('am', amountNum.toFixed(2));

    const upiLink = `upi://pay?${upiParams.toString()}`;
    const gpayLink = `tez://upi/pay?${upiParams.toString()}`;
    const phonepeLink = `phonepe://pay?${upiParams.toString()}`;
    const paytmLink = `paytmmp://pay?${upiParams.toString()}`;

    const amountLine =
      amountNum > 0
        ? `Pending Professional Fees: *${formatINR(amountNum)}*`
        : `This is a friendly reminder regarding your account with *${firmName}*.`;

    const msg = [
      `Dear *${c.primaryContactName || c.name}* (${c.name}),`,
      ``,
      `Greetings from *${firmName}*.`,
      amountLine,
      ``,
      `*Pay Directly via Any UPI App:*`,
      `UPI ID: *${upiId}*`,
      `Direct UPI Link: ${upiLink}`,
      `Google Pay: ${gpayLink}`,
      `PhonePe: ${phonepeLink}`,
      `Paytm: ${paytmLink}`,
      ``,
      `After payment, please share the screenshot for your official fee receipt.`,
      `Thank you!`,
    ].join('\n');

    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  const importMutation = useMutation({
    mutationFn: (payload: { rows: StoredClient[]; mode: 'merge' | 'replace' }) =>
      api.post<{ importedCount: number; totalCount: number }>('/clients/import', payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setErrorMsg(null);
      setStatusMsg(`Imported ${res.importedCount} clients. Total database: ${res.totalCount} clients.`);
    },
    onError: (err) => {
      setErrorMsg((err as Error).message || 'Failed to import Excel file.');
    },
  });

  const addMutation = useMutation({
    mutationFn: () => api.post<StoredClient>('/clients', newClient),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setShowAddForm(false);
      setNewClient({
        name: '',
        primaryContactName: '',
        mobile: '',
        email: '',
        category: 'PROPRIETORSHIP',
        assignedEmployeeName: '',
        gstin: '',
        pan: '',
        outstandingAmount: '0',
        advanceBalance: '0',
      });
      setStatusMsg('New client added and dashboard updated.');
    },
  });

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusMsg(null);
    setErrorMsg(null);

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheet = workbook.SheetNames[0];
      const sheet = workbook.Sheets[firstSheet];
      const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

      if (rawRows.length === 0) {
        setErrorMsg('The uploaded Excel sheet is empty.');
        return;
      }

      const timestamp = Date.now();
      const parsedClients: StoredClient[] = rawRows
        .map((row, idx): StoredClient | null => {
          const name = pickValue(row, ['clientname', 'name', 'partyname', 'firmname', 'trade', 'company']);
          if (!name) return null;

          const contact = pickValue(row, ['contactperson', 'primarycontact', 'proprietor', 'owner', 'contact']) || name;
          const mobile = pickValue(row, ['mobile', 'phone', 'whatsapp', 'cell', 'contactno']) || '—';
          const email = pickValue(row, ['email', 'mail']);
          const gstin = pickValue(row, ['gstin', 'gstno', 'gst']);
          const pan = pickValue(row, ['pan', 'panno']);
          const category = normalizeCategory(pickValue(row, ['category', 'type', 'constitution', 'entity']));
          const employee = pickValue(row, ['employee', 'staff', 'assignedto', 'handledby', 'handler']) || 'Unassigned';
          const code = pickValue(row, ['clientcode', 'code', 'id']) || `CL-2026-${String(idx + 1).padStart(4, '0')}`;
          const outRaw = pickValue(row, ['outstanding', 'balance', 'due', 'receivable', 'pendingamount']).replace(/[^0-9.-]/g, '');
          const advRaw = pickValue(row, ['advance', 'advancebalance']).replace(/[^0-9.-]/g, '');

          return {
            id: `cl-${timestamp}-${idx}`,
            clientCode: code,
            name,
            primaryContactName: contact,
            mobile,
            email,
            category,
            assignedManagerName: 'Partner',
            assignedEmployeeName: employee,
            billingPreference: 'SERVICE_WISE' as const,
            isActive: true,
            entitiesCount: 1,
            gstinCount: gstin ? 1 : 0,
            gstin,
            pan,
            outstandingAmount: Number(outRaw || 0).toFixed(2),
            advanceBalance: Number(advRaw || 0).toFixed(2),
          };
        })
        .filter((item): item is StoredClient => item !== null);

      if (parsedClients.length === 0) {
        setErrorMsg('Could not find a "Name" or "Client Name" column in your Excel sheet.');
        return;
      }

      importMutation.mutate({ rows: parsedClients, mode: importMode });
    } catch {
      setErrorMsg('Unable to read file. Please upload a valid .xlsx, .xls, or .csv file.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const downloadTemplate = () => {
    const sample = [
      {
        'Client Code': 'CL-2026-0101',
        'Client Name': 'M/s Sharma Enterprises',
        'Contact Person': 'Ramesh Sharma',
        'Mobile': '9812012345',
        'Email': 'sharma@example.com',
        'Category': 'PROPRIETORSHIP',
        'GSTIN': '06ABCDE1234F1Z5',
        'PAN': 'ABCDE1234F',
        'Handled By': 'Amit Sharma',
        'Outstanding': 15000,
        'Advance': 0,
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sample);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Clients');
    XLSX.writeFile(wb, 'CA_Tohana_Client_Template.xlsx');
  };

  const exportClientsExcel = () => {
    const rows = clients.map((c) => ({
      'Client Code': c.clientCode,
      'Client Name': c.name,
      'Contact Person': c.primaryContactName,
      'Mobile': c.mobile,
      'Email': c.email || '',
      'Category': c.category,
      'GSTIN': c.gstin || '',
      'PAN': c.pan || '',
      'Handled By': c.assignedEmployeeName || '',
      'Outstanding': Number(c.outstandingAmount || 0),
      'Advance': Number(c.advanceBalance || 0),
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Clients');
    XLSX.writeFile(wb, `CA_Tohana_Clients_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.clientCode.toLowerCase().includes(q) ||
        c.mobile.toLowerCase().includes(q) ||
        (c.gstin || '').toLowerCase().includes(q) ||
        (c.pan || '').toLowerCase().includes(q) ||
        (c.assignedEmployeeName || '').toLowerCase().includes(q) ||
        c.primaryContactName.toLowerCase().includes(q)
    );
  }, [clients, search]);

  return (
    <div className="space-y-6">
      {/* 30-Second Restore Banner */}
      {deletedItem && restoreSeconds > 0 && (
        <div className="fixed bottom-5 right-5 z-50 rounded-2xl bg-slate-900 text-white px-5 py-3.5 shadow-2xl border border-indigo-500/50 flex items-center gap-4">
          <div className="text-sm">
            Deleted <strong>{deletedItem.client.name}</strong>
            <span className="ml-2 text-xs text-amber-300">({restoreSeconds}s left)</span>
          </div>
          <button
            onClick={handleRestoreDeleted}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-semibold"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restore
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Client Database</h1>
          <p className="text-sm text-slate-500">
            Click any client name to view &amp; edit ITR, GST, Advance Tax &amp; Audit due dates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={downloadTemplate}
            className="card-3d inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            Sample Excel
          </button>

          <button
            onClick={exportClientsExcel}
            className="card-3d inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium"
          >
            <Download className="h-4 w-4 text-indigo-600" />
            Export Excel
          </button>

          <button
            onClick={() => setShowAddForm((prev) => !prev)}
            className="btn-3d inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium"
          >
            <Plus className="h-4 w-4" />
            Add Client
          </button>
        </div>
      </div>

      {/* Excel Upload Box */}
      <div className="card-3d rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-sm font-semibold">Upload Client Excel Sheet</h2>
          <p className="text-xs text-slate-500">
            Supports Name, Mobile, Email, GSTIN, PAN, Handled By (Employee), Outstanding &amp; Advance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={importMode}
            onChange={(e) => setImportMode(e.target.value as 'merge' | 'replace')}
            className="text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2"
          >
            <option value="merge">Add to existing clients</option>
            <option value="replace">Replace entire database</option>
          </select>

          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleExcelUpload}
            className="hidden"
          />

          <button
            onClick={() => fileInputRef.current?.click()}
            className="btn-3d-emerald inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-medium"
          >
            <Upload className="h-4 w-4" />
            Upload Excel File
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/30 dark:border-emerald-900 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-950/30 dark:border-red-900 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {showAddForm && (
        <div className="card-3d rounded-2xl p-5 space-y-4">
          <h2 className="text-sm font-semibold">Add Single Client</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              placeholder="Client / Firm Name *"
              value={newClient.name}
              onChange={(e) => setNewClient({ ...newClient, name: e.target.value })}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
            <input
              placeholder="Contact Person"
              value={newClient.primaryContactName}
              onChange={(e) => setNewClient({ ...newClient, primaryContactName: e.target.value })}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
            <input
              placeholder="Mobile Number (WhatsApp)"
              value={newClient.mobile}
              onChange={(e) => setNewClient({ ...newClient, mobile: e.target.value })}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
            <select
              value={newClient.assignedEmployeeName}
              onChange={(e) => setNewClient({ ...newClient, assignedEmployeeName: e.target.value })}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            >
              <option value="">Handled By (Select Staff)</option>
              {staffList.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <input
              placeholder="GSTIN"
              value={newClient.gstin}
              onChange={(e) => setNewClient({ ...newClient, gstin: e.target.value.toUpperCase() })}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
            <input
              placeholder="PAN"
              value={newClient.pan}
              onChange={(e) => setNewClient({ ...newClient, pan: e.target.value.toUpperCase() })}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
            <input
              type="number"
              placeholder="Opening Outstanding (₹)"
              value={newClient.outstandingAmount}
              onChange={(e) => setNewClient({ ...newClient, outstandingAmount: e.target.value })}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setShowAddForm(false)}
              className="px-3 py-1.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              disabled={!newClient.name.trim() || addMutation.isPending}
              onClick={() => addMutation.mutate()}
              className="btn-3d px-4 py-1.5 text-sm rounded-xl bg-indigo-600 text-white disabled:opacity-50"
            >
              Save Client
            </button>
          </div>
        </div>
      )}

      {/* Search & Table */}
      <div className="card-3d rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full max-w-sm">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, mobile, GSTIN, staff..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
            />
          </div>
          <span className="text-xs text-slate-500">
            Showing {filtered.length} of {clients.length} clients
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase text-slate-500 bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
                <th className="px-4 py-3">Client / Firm (Click to Expand)</th>
                <th className="px-4 py-3">Handled By</th>
                <th className="px-4 py-3">Contact &amp; GSTIN</th>
                <th className="px-4 py-3 text-right">Outstanding</th>
                <th className="px-4 py-3 text-right">Reminder &amp; Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    Loading clients...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    No clients found. Upload an Excel file or click &quot;Add Client&quot;.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => {
                  const isExpanded = expandedClientId === c.id;
                  const due = serviceMap[c.id] || DEFAULT_SERVICE_DUE;
                  return (
                    <React.Fragment key={c.id}>
                      <tr className="hover:bg-indigo-50/40 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="px-4 py-3">
                          <button
                            onClick={() => setExpandedClientId(isExpanded ? null : c.id)}
                            className="flex items-start gap-2 text-left group"
                          >
                            {isExpanded ? (
                              <ChevronDown className="h-4 w-4 mt-0.5 text-indigo-600 shrink-0" />
                            ) : (
                              <ChevronRight className="h-4 w-4 mt-0.5 text-slate-400 group-hover:text-indigo-600 shrink-0" />
                            )}
                            <div>
                              <p className="font-semibold text-indigo-700 dark:text-indigo-300 group-hover:underline">
                                {c.name}
                              </p>
                              <p className="text-xs text-slate-500">
                                {c.clientCode} • {c.category.replace('_', ' ')}
                              </p>
                            </div>
                          </button>
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <UserCheck className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                            <select
                              value={c.assignedEmployeeName || ''}
                              onChange={(e) => handleAssignEmployee(c.id, e.target.value)}
                              className="text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1"
                            >
                              <option value="">Unassigned</option>
                              {Array.from(new Set([...staffList, c.assignedEmployeeName || ''].filter(Boolean))).map(
                                (s) => (
                                  <option key={s} value={s}>{s}</option>
                                )
                              )}
                            </select>
                          </div>
                        </td>

                        <td className="px-4 py-3 text-xs">
                          <p className="font-medium text-slate-700 dark:text-slate-200">{c.primaryContactName}</p>
                          <p className="text-slate-500">{c.mobile}</p>
                          {c.gstin && <p className="font-mono text-[11px] text-slate-400">{c.gstin}</p>}
                        </td>

                        <td className="px-4 py-3 text-right">
                          <p className="font-bold text-amber-600">{formatINR(c.outstandingAmount)}</p>
                          {Number(c.advanceBalance || 0) > 0 && (
                            <p className="text-[11px] text-emerald-600">Adv: {formatINR(c.advanceBalance)}</p>
                          )}
                        </td>

                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              onClick={() => sendWhatsAppReminder(c)}
                              title="Send WhatsApp Payment Reminder with UPI Link"
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium shadow-sm"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              Remind
                            </button>
                            <button
                              onClick={() => handleDeleteWithUndo(c)}
                              title="Delete client (30s undo available)"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Expanded Service Due Dates Drawer */}
                      {isExpanded && (
                        <tr className="bg-indigo-50/50 dark:bg-slate-800/50">
                          <td colSpan={5} className="px-6 py-4">
                            <div className="space-y-3">
                              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-indigo-700 dark:text-indigo-300">
                                <CalendarClock className="h-4 w-4" />
                                <span>Service Due Dates for {c.name} (Auto-Saved)</span>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-3 shadow-sm">
                                  <label className="block text-xs font-medium text-slate-500 mb-1">ITR Due Date</label>
                                  <input
                                    type="date"
                                    value={due.itrDueDate}
                                    onChange={(e) => updateServiceField(c.id, 'itrDueDate', e.target.value)}
                                    className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-2.5 py-1.5"
                                  />
                                </div>

                                <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-3 shadow-sm">
                                  <label className="block text-xs font-medium text-slate-500 mb-1">GST Return Due Date</label>
                                  <input
                                    type="date"
                                    value={due.gstDueDate}
                                    onChange={(e) => updateServiceField(c.id, 'gstDueDate', e.target.value)}
                                    className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-2.5 py-1.5"
                                  />
                                </div>

                                <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-3 shadow-sm">
                                  <label className="block text-xs font-medium text-slate-500 mb-1">Advance Tax Due Date</label>
                                  <input
                                    type="date"
                                    value={due.advanceTaxDueDate}
                                    onChange={(e) => updateServiceField(c.id, 'advanceTaxDueDate', e.target.value)}
                                    className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-2.5 py-1.5"
                                  />
                                </div>

                                <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-3 shadow-sm">
                                  <label className="block text-xs font-medium text-slate-500 mb-1">Tax Audit (44AB) Due Date</label>
                                  <input
                                    type="date"
                                    value={due.auditDueDate}
                                    onChange={(e) => updateServiceField(c.id, 'auditDueDate', e.target.value)}
                                    className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-2.5 py-1.5"
                                  />
                                </div>

                                <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-3 shadow-sm">
                                  <label className="block text-xs font-medium text-slate-500 mb-1">TDS Return Due Date</label>
                                  <input
                                    type="date"
                                    value={due.tdsDueDate}
                                    onChange={(e) => updateServiceField(c.id, 'tdsDueDate', e.target.value)}
                                    className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-2.5 py-1.5"
                                  />
                                </div>

                                <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-3 shadow-sm space-y-1.5">
                                  <input
                                    value={due.otherServiceName}
                                    onChange={(e) => updateServiceField(c.id, 'otherServiceName', e.target.value)}
                                    placeholder="Other Service Name"
                                    className="w-full text-xs font-medium text-slate-600 dark:text-slate-300 bg-transparent border-b border-slate-200 dark:border-slate-700 pb-0.5 focus:outline-none"
                                  />
                                  <input
                                    type="date"
                                    value={due.otherDueDate}
                                    onChange={(e) => updateServiceField(c.id, 'otherDueDate', e.target.value)}
                                    className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-2.5 py-1.5"
                                  />
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
