'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FolderLock, Plus, Search, Trash2, CheckCircle2, Clock } from 'lucide-react';
import { api, StoredClient } from '@/lib/api-client';
import { formatISTDate } from '@/lib/formatters';

type DocStatus = 'RECEIVED' | 'PENDING' | 'VERIFIED';

interface ClientDocument {
  id: string;
  clientId: string;
  clientName: string;
  docType: string;
  fy: string;
  status: DocStatus;
  updatedAt: string;
  remarks: string;
}

const STORAGE_KEY = 'catohana_documents_v1';

const DOC_TYPES = [
  'PAN Card Copy',
  'GST Registration Certificate',
  'Bank Statement (Full FY)',
  'Sales & Purchase Register',
  'Previous Year ITR & Computation',
  'Balance Sheet & P&L',
  'Partnership Deed / MOA & AOA',
  'TDS Certificates (Form 16 / 16A)',
  'Other Document',
];

export default function DocumentsPage() {
  const { data: clients = [] } = useQuery({
    queryKey: ['clients'],
    queryFn: () => api.get<StoredClient[]>('/clients'),
  });

  const [docs, setDocs] = useState<ClientDocument[]>([]);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    clientId: '',
    docType: DOC_TYPES[0],
    fy: 'FY 2026-27',
    status: 'RECEIVED' as DocStatus,
    remarks: '',
  });

  useEffect(() => {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        setDocs(JSON.parse(raw) as ClientDocument[]);
      } catch {
        setDocs([]);
      }
    }
  }, []);

  const saveDocs = (next: ClientDocument[]) => {
    setDocs(next);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const handleAdd = () => {
    const client = clients.find((c) => c.id === form.clientId);
    if (!client) return;

    const item: ClientDocument = {
      id: `doc-${Date.now()}`,
      clientId: client.id,
      clientName: client.name,
      docType: form.docType,
      fy: form.fy,
      status: form.status,
      updatedAt: new Date().toISOString(),
      remarks: form.remarks.trim(),
    };

    saveDocs([item, ...docs]);
    setShowForm(false);
    setForm({ ...form, clientId: '', remarks: '' });
  };

  const updateStatus = (id: string, status: DocStatus) => {
    saveDocs(
      docs.map((d) => (d.id === id ? { ...d, status, updatedAt: new Date().toISOString() } : d))
    );
  };

  const deleteDoc = (id: string) => {
    saveDocs(docs.filter((d) => d.id !== id));
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return docs;
    return docs.filter(
      (d) =>
        d.clientName.toLowerCase().includes(q) ||
        d.docType.toLowerCase().includes(q) ||
        d.fy.toLowerCase().includes(q) ||
        d.remarks.toLowerCase().includes(q)
    );
  }, [docs, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Documents & Checklist</h1>
          <p className="text-sm text-slate-500">
            Track received, pending, and verified KYC, GST, and Audit documents per client.
          </p>
        </div>
        <button
          onClick={() => setShowForm((prev) => !prev)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Log Document
        </button>
      </div>

      {showForm && (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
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

            <select
              value={form.docType}
              onChange={(e) => setForm({ ...form, docType: e.target.value })}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            >
              {DOC_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              value={form.fy}
              onChange={(e) => setForm({ ...form, fy: e.target.value })}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            >
              <option value="FY 2026-27">FY 2026-27</option>
              <option value="FY 2025-26">FY 2025-26</option>
              <option value="FY 2024-25">FY 2024-25</option>
              <option value="Permanent KYC">Permanent KYC</option>
            </select>

            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as DocStatus })}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            >
              <option value="PENDING">Pending from Client</option>
              <option value="RECEIVED">Received</option>
              <option value="VERIFIED">Verified</option>
            </select>

            <input
              placeholder="Folder / File Reference or Remarks"
              value={form.remarks}
              onChange={(e) => setForm({ ...form, remarks: e.target.value })}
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
              disabled={!form.clientId}
              onClick={handleAdd}
              className="px-4 py-1.5 text-sm rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              Save Record
            </button>
          </div>
        </div>
      )}

      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="relative w-full max-w-sm">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search client, document type, or FY..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
            />
          </div>
          <span className="text-xs text-slate-500">{filtered.length} records</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase text-slate-500 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Document & Remarks</th>
                <th className="px-4 py-3">FY</th>
                <th className="px-4 py-3">Updated</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    <FolderLock className="h-6 w-6 mx-auto mb-2 opacity-40" />
                    No documents logged yet. Click &quot;Log Document&quot; to start tracking.
                  </td>
                </tr>
              ) : (
                filtered.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-medium">{d.clientName}</td>
                    <td className="px-4 py-3">
                      <p>{d.docType}</p>
                      {d.remarks && <p className="text-xs text-slate-500">{d.remarks}</p>}
                    </td>
                    <td className="px-4 py-3 text-xs">{d.fy}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatISTDate(d.updatedAt)}</td>
                    <td className="px-4 py-3">
                      <select
                        value={d.status}
                        onChange={(e) => updateStatus(d.id, e.target.value as DocStatus)}
                        className="text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1"
                      >
                        <option value="PENDING">Pending</option>
                        <option value="RECEIVED">Received</option>
                        <option value="VERIFIED">Verified</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => deleteDoc(d.id)}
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

      <div className="flex items-center gap-6 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 text-amber-500" />
          Pending: {docs.filter((d) => d.status === 'PENDING').length}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
          Verified: {docs.filter((d) => d.status === 'VERIFIED').length}
        </span>
      </div>
    </div>
  );
}
