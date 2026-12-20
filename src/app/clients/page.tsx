'use client';

import React, { useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as XLSX from 'xlsx';
import {
  Upload, Download, Plus, Search, Trash2, FileSpreadsheet, CheckCircle2,
} from 'lucide-react';
import { api, StoredClient } from '@/lib/api-client';
import { formatINR } from '@/lib/formatters';
import { ClientCategory } from '@/types/domain';

const VALID_CATEGORIES: ClientCategory[] = [
  'INDIVIDUAL',
  'PROPRIETORSHIP',
  'PARTNERSHIP',
  'LLP',
  'PRIVATE_LIMITED',
  'PUBLIC_LIMITED',
  'TRUST_SOCIETY',
  'OTHER',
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

  const [newClient, setNewClient] = useState({
    name: '',
    primaryContactName: '',
    mobile: '',
    email: '',
    category: 'PROPRIETORSHIP' as ClientCategory,
    gstin: '',
    pan: '',
    outstandingAmount: '0',
    advanceBalance: '0',
  });

  const { data: clients = [], isLoading } = useQuery({
    queryKey: ['clients'],
    queryFn: () => api.get<StoredClient[]>('/clients'),
  });

  const importMutation = useMutation({
    mutationFn: (payload: { rows: StoredClient[]; mode: 'merge' | 'replace' }) =>
      api.post<{ importedCount: number; totalCount: number }>('/clients/import', payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setErrorMsg(null);
      setStatusMsg(`Imported ${res.importedCount} clients. Total active database: ${res.totalCount} clients.`);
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
        gstin: '',
        pan: '',
        outstandingAmount: '0',
        advanceBalance: '0',
      });
      setStatusMsg('New client added and dashboard updated.');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/clients/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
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
          const employee = pickValue(row, ['employee', 'staff', 'assignedto', 'handler']) || 'Unassigned';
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
        setErrorMsg('Could not find a "Name" or "Client Name" column in your Excel sheet. Try downloading the sample template.');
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
        'Assigned Employee': 'Amit',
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
      'Assigned Employee': c.assignedEmployeeName || '',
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
        c.primaryContactName.toLowerCase().includes(q)
    );
  }, [clients, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Client Database</h1>
          <p className="text-sm text-slate-500">
            Upload your Excel sheet (.xlsx / .xls / .csv) to update your firm&apos;s clients and live dashboard locally.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={downloadTemplate}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            Sample Excel
          </button>

          <button
            onClick={exportClientsExcel}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Download className="h-4 w-4" />
            Export Excel
          </button>

          <button
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Add Client
          </button>
        </div>
      </div>

      {/* Excel Upload Box */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-sm font-semibold">Upload Client Excel Sheet</h2>
          <p className="text-xs text-slate-500">
            Supports columns like Name / Client Name, Mobile, Email, GSTIN, PAN, Category, Outstanding, and Advance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={importMode}
            onChange={(e) => setImportMode(e.target.value as 'merge' | 'replace')}
            className="text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2"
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
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700"
          >
            <Upload className="h-4 w-4" />
            Upload Excel File
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/30 dark:border-emerald-900 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-lg border border-red-200 bg-red-50 dark:bg-red-950/30 dark:border-red-900 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {showAddForm && (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <h2 className="text-sm font-semibold">Add Single Client</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              placeholder="Client / Firm Name *"
              value={newClient.name}
              onChange={(e) => setNewClient({ ...newClient, name: e.target.value })}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
            <input
              placeholder="Contact Person"
              value={newClient.primaryContactName}
              onChange={(e) => setNewClient({ ...newClient, primaryContactName: e.target.value })}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
            <input
              placeholder="Mobile Number"
              value={newClient.mobile}
              onChange={(e) => setNewClient({ ...newClient, mobile: e.target.value })}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
            <input
              placeholder="GSTIN"
              value={newClient.gstin}
              onChange={(e) => setNewClient({ ...newClient, gstin: e.target.value.toUpperCase() })}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
            <input
              placeholder="PAN"
              value={newClient.pan}
              onChange={(e) => setNewClient({ ...newClient, pan: e.target.value.toUpperCase() })}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
            <input
              type="number"
              placeholder="Opening Outstanding (₹)"
              value={newClient.outstandingAmount}
              onChange={(e) => setNewClient({ ...newClient, outstandingAmount: e.target.value })}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setShowAddForm(false)}
              className="px-3 py-1.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              disabled={!newClient.name.trim() || addMutation.isPending}
              onClick={() => addMutation.mutate()}
              className="px-4 py-1.5 text-sm rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              Save Client
            </button>
          </div>
        </div>
      )}

      {/* Search & Table */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full max-w-sm">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, mobile, GSTIN, PAN, or code..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
            />
          </div>
          <span className="text-xs text-slate-500">
            Showing {filtered.length} of {clients.length} clients
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase text-slate-500 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Client / Firm</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">GSTIN / PAN</th>
                <th className="px-4 py-3 text-right">Outstanding</th>
                <th className="px-4 py-3 text-right">Advance</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    Loading clients...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    No clients found. Upload an Excel file or click &quot;Add Client&quot;.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">{c.clientCode}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{c.name}</p>
                      <p className="text-xs text-slate-500">{c.category.replace('_', ' ')}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p>{c.primaryContactName}</p>
                      <p className="text-xs text-slate-500">{c.mobile}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p>{c.gstin || '—'}</p>
                      <p className="text-slate-500">{c.pan || ''}</p>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-amber-600">
                      {formatINR(c.outstandingAmount)}
                    </td>
                    <td className="px-4 py-3 text-right text-emerald-600">
                      {formatINR(c.advanceBalance)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => deleteMutation.mutate(c.id)}
                        title="Delete client"
                        className="p-1.5 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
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
