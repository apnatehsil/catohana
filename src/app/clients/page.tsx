'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as XLSX from 'xlsx';
import {
  Upload, Download, Plus, Search, Trash2, FileSpreadsheet, CheckCircle2,
  ChevronDown, ChevronRight, MessageCircle, RotateCcw, CalendarClock, UserCheck,
  Pencil, FolderOpen, FolderPlus, X, FileText, HardDrive,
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

// Minimal types for Chrome/Edge File System Access API
interface FsFileHandleLite {
  kind: 'file';
  name: string;
  getFile: () => Promise<File>;
}

interface FsDirHandleLite {
  kind: 'directory';
  name: string;
  values: () => AsyncIterable<FsFileHandleLite | FsDirHandleLite>;
  getDirectoryHandle: (name: string, options?: { create?: boolean }) => Promise<FsDirHandleLite>;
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

function sanitizeFolderName(name: string): string {
  return name.replace(/[<>:"/\\|?*]/g, '_').trim();
}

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

  // Edit Client Modal state
  const [editingClient, setEditingClient] = useState<StoredClient | null>(null);

  // PC Local Folder state (Chrome/Edge File System Access API)
  const [rootDirHandle, setRootDirHandle] = useState<FsDirHandleLite | null>(null);
  const [folderModal, setFolderModal] = useState<{
    client: StoredClient;
    folderName: string;
    exists: boolean;
    files: { name: string; handle: FsFileHandleLite }[];
  } | null>(null);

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

    const rawSrv = window.localStorage.getItem(SERVICES_KEY);
    if (rawSrv) {
      try {
        setServiceMap(JSON.parse(rawSrv) as Record<string, ClientServiceDue>);
      } catch {
        // ignore
      }
    }

    const rawProf = window.localStorage.getItem(PROFILE_KEY);
    if (rawProf) {
      try {
        setFirmProfile(JSON.parse(rawProf) as FirmProfileLite);
      } catch {
        // ignore
      }
    }
  }, []);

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

  // Connect Master Client Folder on PC
  const connectMasterFolder = async (): Promise<FsDirHandleLite | null> => {
    const picker = (window as unknown as { showDirectoryPicker?: (opts?: { mode?: string }) => Promise<FsDirHandleLite> })
      .showDirectoryPicker;
    if (!picker) {
      setErrorMsg('PC Folder access requires Google Chrome or Microsoft Edge on desktop.');
      return null;
    }
    try {
      const handle = await picker({ mode: 'readwrite' });
      setRootDirHandle(handle);
      setStatusMsg(`Connected PC Master Folder: "${handle.name}"`);
      return handle;
    } catch {
      return null;
    }
  };

  const openClientFolder = async (client: StoredClient) => {
    setErrorMsg(null);
    let dir = rootDirHandle;
    if (!dir) {
      dir = await connectMasterFolder();
      if (!dir) return;
    }

    const folderName = sanitizeFolderName(client.name);
    try {
      const subDir = await dir.getDirectoryHandle(folderName, { create: false });
      const files: { name: string; handle: FsFileHandleLite }[] = [];
      for await (const entry of subDir.values()) {
        if (entry.kind === 'file') {
          files.push({ name: entry.name, handle: entry });
        }
      }
      setFolderModal({ client, folderName, exists: true, files });
    } catch {
      setFolderModal({ client, folderName, exists: false, files: [] });
    }
  };

  const createClientFolderOnPC = async () => {
    if (!folderModal || !rootDirHandle) return;
    try {
      await rootDirHandle.getDirectoryHandle(folderModal.folderName, { create: true });
      setFolderModal({ ...folderModal, exists: true, files: [] });
      setStatusMsg(`Created folder "${folderModal.folderName}" inside "${rootDirHandle.name}" on your PC.`);
    } catch {
      setErrorMsg('Could not create folder. Please grant write permission when prompted by Chrome.');
    }
  };

  const previewLocalFile = async (fileHandle: FsFileHandleLite) => {
    const file = await fileHandle.getFile();
    const url = URL.createObjectURL(file);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleSaveEditedClient = () => {
    if (!editingClient) return;
    const next = clients.map((c) =>
      c.id === editingClient.id
        ? {
            ...editingClient,
            outstandingAmount: Number(editingClient.outstandingAmount || 0).toFixed(2),
            advanceBalance: Number(editingClient.advanceBalance || 0).toFixed(2),
          }
        : c
    );
    persistClientsDirect(next);
    setStatusMsg(`Updated details for "${editingClient.name}".`);
    setEditingClient(null);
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
      setErrorMsg(`Valid 10-digit mobile number is missing for ${c.name}. Click Edit to fix it.`);
      return;
    }
    const phone = digits.length === 10 ? `91${digits}` : digits;
    const amountNum = Number(c.outstandingAmount || 0);
    const firmName = firmProfile.firmName || 'CA TOHANA';
    const upiId = firmProfile.upiId?.trim() || '';

    const payParams = new URLSearchParams({
      f: firmName,
      n: c.name,
      c: c.clientCode,
    });
    if (amountNum > 0) payParams.set('a', amountNum.toFixed(2));
    if (upiId) payParams.set('u', upiId);

    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://catohana.com';
    const cleanPayLink = `${origin}/pay?${payParams.toString()}`;

    const lines = [
      `Dear *${c.primaryContactName || c.name}* (${c.name}),`,
      ``,
      `Greetings from *${firmName}*.`,
      amountNum > 0
        ? `Your pending professional fees: *${formatINR(amountNum)}*`
        : `This is a friendly payment reminder regarding your account with *${firmName}*.`,
      ``,
      `*Pay Instantly (GPay / PhonePe / Paytm / QR):*`,
      cleanPayLink,
      upiId ? `UPI ID: *${upiId}*` : '',
      ``,
      `Please share the payment screenshot for your official fee receipt.`,
      `Thank you!`,
    ].filter((line, i, arr) => !(line === '' && arr[i - 1] === ''));

    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener,noreferrer');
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

      {/* Edit Client Modal */}
      {editingClient && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="card-3d rounded-2xl w-full max-w-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h2 className="text-lg font-bold">Edit Client Details</h2>
              <button onClick={() => setEditingClient(null)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Client / Firm Name</label>
                <input
                  value={editingClient.name}
                  onChange={(e) => setEditingClient({ ...editingClient, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Contact Person</label>
                <input
                  value={editingClient.primaryContactName}
                  onChange={(e) => setEditingClient({ ...editingClient, primaryContactName: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Mobile Number (WhatsApp)</label>
                <input
                  value={editingClient.mobile}
                  onChange={(e) => setEditingClient({ ...editingClient, mobile: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Email</label>
                <input
                  value={editingClient.email || ''}
                  onChange={(e) => setEditingClient({ ...editingClient, email: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">GSTIN</label>
                <input
                  value={editingClient.gstin || ''}
                  onChange={(e) => setEditingClient({ ...editingClient, gstin: e.target.value.toUpperCase() })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">PAN Number</label>
                <input
                  value={editingClient.pan || ''}
                  onChange={(e) => setEditingClient({ ...editingClient, pan: e.target.value.toUpperCase() })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Outstanding Amount (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  value={editingClient.outstandingAmount}
                  onChange={(e) => setEditingClient({ ...editingClient, outstandingAmount: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Advance Balance (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  value={editingClient.advanceBalance}
                  onChange={(e) => setEditingClient({ ...editingClient, advanceBalance: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setEditingClient(null)}
                className="px-4 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEditedClient}
                className="btn-3d px-5 py-2 text-sm rounded-xl bg-indigo-600 text-white font-medium"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PC Client Folder Modal */}
      {folderModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="card-3d rounded-2xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <FolderOpen className="h-5 w-5 text-amber-500" />
                <div>
                  <h2 className="text-base font-bold">{folderModal.client.name}</h2>
                  <p className="text-xs text-slate-500">
                    PC Folder: {rootDirHandle?.name} / {folderModal.folderName}
                  </p>
                </div>
              </div>
              <button onClick={() => setFolderModal(null)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            {!folderModal.exists ? (
              <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 p-4 text-center space-y-3">
                <p className="text-sm text-amber-800 dark:text-amber-200">
                  No folder named <strong>{folderModal.folderName}</strong> exists yet in <strong>{rootDirHandle?.name}</strong>.
                </p>
                <button
                  onClick={createClientFolderOnPC}
                  className="btn-3d-emerald inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-medium"
                >
                  <FolderPlus className="h-4 w-4" />
                  Create Client Folder on PC
                </button>
              </div>
            ) : folderModal.files.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-6">
                Folder exists on your PC, but it is currently empty.
              </p>
            ) : (
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
                {folderModal.files.map((f) => (
                  <button
                    key={f.name}
                    onClick={() => previewLocalFile(f.handle)}
                    className="w-full px-4 py-2.5 flex items-center justify-between text-left text-sm hover:bg-indigo-50/50 dark:hover:bg-slate-800/60"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <FileText className="h-4 w-4 text-indigo-500 shrink-0" />
                      <span className="truncate">{f.name}</span>
                    </span>
                    <span className="text-xs text-indigo-600 font-medium shrink-0 ml-2">Open</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Client Database</h1>
          <p className="text-sm text-slate-500">
            Click any client name for service due dates, folder icon for PC files, or Edit to update details.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={connectMasterFolder}
            className="card-3d inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium"
          >
            <HardDrive className={`h-4 w-4 ${rootDirHandle ? 'text-emerald-600' : 'text-amber-500'}`} />
            {rootDirHandle ? `PC Folder: ${rootDirHandle.name}` : 'Connect PC Folder'}
          </button>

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
                <th className="px-4 py-3">Client / Folder</th>
                <th className="px-4 py-3">Handled By</th>
                <th className="px-4 py-3">Contact &amp; GSTIN/PAN</th>
                <th className="px-4 py-3 text-right">Outstanding</th>
                <th className="px-4 py-3 text-right">Actions</th>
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
                          <div className="flex items-start gap-2">
                            <button
                              onClick={() => openClientFolder(c)}
                              title="Open / Create Client Folder on PC"
                              className="mt-0.5 p-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600 hover:bg-amber-100 shrink-0"
                            >
                              <FolderOpen className="h-4 w-4" />
                            </button>

                            <button
                              onClick={() => setExpandedClientId(isExpanded ? null : c.id)}
                              className="flex items-start gap-1.5 text-left group"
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
                          </div>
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
                          {(c.gstin || c.pan) && (
                            <p className="font-mono text-[11px] text-slate-400">
                              {c.gstin || '—'} {c.pan ? `| ${c.pan}` : ''}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-3 text-right">
                          <p className="font-bold text-amber-600">{formatINR(c.outstandingAmount)}</p>
                          {Number(c.advanceBalance || 0) > 0 && (
                            <p className="text-[11px] text-emerald-600">Adv: {formatINR(c.advanceBalance)}</p>
                          )}
                        </td>

                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => setEditingClient({ ...c })}
                              title="Edit Mobile, GSTIN, PAN, Outstanding"
                              className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 hover:bg-indigo-100"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => sendWhatsAppReminder(c)}
                              title="Send Clean WhatsApp Payment Reminder"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium shadow-sm"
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
