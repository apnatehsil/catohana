'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Plus, Search, Trash2, CheckCircle2, Clock, AlertCircle, Pencil, Check, X,
} from 'lucide-react';
import { api, StoredClient } from '@/lib/api-client';
import { formatISTDate } from '@/lib/formatters';

type WorkStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
type WorkPriority = 'LOW' | 'MEDIUM' | 'HIGH';

interface WorkOrder {
  id: string;
  workCode: string;
  clientId: string;
  clientName: string;
  serviceType: string;
  assignedTo: string;
  dueDate: string;
  priority: WorkPriority;
  status: WorkStatus;
  notes: string;
}

interface EmployeeLite {
  id: string;
  name: string;
  isActive?: boolean;
}

const STORAGE_KEY = 'catohana_work_orders_v1';
const EMPLOYEES_KEY = 'catohana_employees_v1';
const DEFAULT_STAFF = ['Amit Sharma', 'Neha Verma', 'Senior Partner'];

const SERVICE_OPTIONS = [
  'GST Monthly Return (GSTR-1 & 3B)',
  'Income Tax Return (ITR)',
  'Tax Audit (44AB)',
  'TDS Return (24Q / 26Q)',
  'Advance Tax Calculation',
  'ROC / MCA Annual Filing',
  'Accounting & Bookkeeping',
  'GST Registration / Amendment',
  'Other Advisory',
];

const SEED_WORK: WorkOrder[] = [
  {
    id: 'wk-1',
    workCode: 'WK-2026-0001',
    clientId: 'cl-1',
    clientName: 'Shree Balaji Agro Industries',
    serviceType: 'GST Monthly Return (GSTR-1 & 3B)',
    assignedTo: 'Amit Sharma',
    dueDate: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
    priority: 'HIGH',
    status: 'IN_PROGRESS',
    notes: 'Purchase register reconciliation pending.',
  },
];

export default function WorkManagementPage() {
  const { data: clients = [] } = useQuery({
    queryKey: ['clients'],
    queryFn: () => api.get<StoredClient[]>('/clients'),
  });

  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [staffList, setStaffList] = useState<string[]>(DEFAULT_STAFF);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | WorkStatus>('ALL');
  const [showForm, setShowForm] = useState(false);

  // Edit / Reassign state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Partial<WorkOrder>>({});

  // Quick "Add More Services" modal for an existing client row
  const [addMoreFor, setAddMoreFor] = useState<{
    clientId: string;
    clientName: string;
    assignedTo: string;
  } | null>(null);
  const [extraServices, setExtraServices] = useState<string[]>([]);
  const [extraDueDate, setExtraDueDate] = useState(() =>
    new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10)
  );
  const [extraStaff, setExtraStaff] = useState('');
  const [extraNotes, setExtraNotes] = useState('');

  // Multi-service state for New Work Order form
  const [selectedServices, setSelectedServices] = useState<string[]>([SERVICE_OPTIONS[0]]);
  const [form, setForm] = useState({
    clientId: '',
    assignedTo: '',
    dueDate: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
    priority: 'MEDIUM' as WorkPriority,
    notes: '',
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

    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        setWorkOrders(JSON.parse(raw) as WorkOrder[]);
        return;
      } catch {
        // fallback
      }
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_WORK));
    setWorkOrders(SEED_WORK);
  }, []);

  const saveWorkOrders = (next: WorkOrder[]) => {
    setWorkOrders(next);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const toggleService = (service: string) => {
    setSelectedServices((prev) =>
      prev.includes(service) ? prev.filter((s) => s !== service) : [...prev, service]
    );
  };

  const toggleExtraService = (service: string) => {
    setExtraServices((prev) =>
      prev.includes(service) ? prev.filter((s) => s !== service) : [...prev, service]
    );
  };

  const handleAdd = () => {
    const selectedClient = clients.find((c) => c.id === form.clientId);
    if (!selectedClient || selectedServices.length === 0) return;

    const now = Date.now();
    const created: WorkOrder[] = selectedServices.map((srv, idx) => ({
      id: `wk-${now}-${idx}`,
      workCode: `WK-2026-${String(workOrders.length + idx + 1).padStart(4, '0')}`,
      clientId: selectedClient.id,
      clientName: selectedClient.name,
      serviceType: srv,
      assignedTo: form.assignedTo || selectedClient.assignedEmployeeName || staffList[0] || 'Unassigned',
      dueDate: form.dueDate,
      priority: form.priority,
      status: 'PENDING',
      notes: form.notes.trim(),
    }));

    saveWorkOrders([...created, ...workOrders]);
    setShowForm(false);
    setSelectedServices([SERVICE_OPTIONS[0]]);
    setForm({
      clientId: '',
      assignedTo: '',
      dueDate: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
      priority: 'MEDIUM',
      notes: '',
    });
  };

  const openAddMoreModal = (w: WorkOrder) => {
    setAddMoreFor({
      clientId: w.clientId,
      clientName: w.clientName,
      assignedTo: w.assignedTo,
    });
    setExtraStaff(w.assignedTo);
    setExtraServices([]);
    setExtraNotes('');
  };

  const handleSaveExtraServices = () => {
    if (!addMoreFor || extraServices.length === 0) return;
    const now = Date.now();
    const created: WorkOrder[] = extraServices.map((srv, idx) => ({
      id: `wk-${now}-${idx}`,
      workCode: `WK-2026-${String(workOrders.length + idx + 1).padStart(4, '0')}`,
      clientId: addMoreFor.clientId,
      clientName: addMoreFor.clientName,
      serviceType: srv,
      assignedTo: extraStaff || addMoreFor.assignedTo || staffList[0] || 'Unassigned',
      dueDate: extraDueDate,
      priority: 'MEDIUM',
      status: 'PENDING',
      notes: extraNotes.trim(),
    }));
    saveWorkOrders([...created, ...workOrders]);
    setAddMoreFor(null);
    setExtraServices([]);
  };

  const startEdit = (w: WorkOrder) => {
    setEditingId(w.id);
    setEditDraft({ ...w });
  };

  const saveEdit = () => {
    if (!editingId) return;
    saveWorkOrders(
      workOrders.map((w) =>
        w.id === editingId
          ? {
              ...w,
              serviceType: editDraft.serviceType || w.serviceType,
              assignedTo: editDraft.assignedTo || w.assignedTo,
              dueDate: editDraft.dueDate || w.dueDate,
              notes: editDraft.notes ?? w.notes,
            }
          : w
      )
    );
    setEditingId(null);
    setEditDraft({});
  };

  const updateStatus = (id: string, status: WorkStatus) => {
    saveWorkOrders(workOrders.map((w) => (w.id === id ? { ...w, status } : w)));
  };

  const deleteWork = (id: string) => {
    saveWorkOrders(workOrders.filter((w) => w.id !== id));
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workOrders.filter((w) => {
      const matchesStatus = statusFilter === 'ALL' || w.status === statusFilter;
      const matchesQuery =
        !q ||
        w.clientName.toLowerCase().includes(q) ||
        w.workCode.toLowerCase().includes(q) ||
        w.serviceType.toLowerCase().includes(q) ||
        w.assignedTo.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [workOrders, search, statusFilter]);

  const counts = useMemo(
    () => ({
      pending: workOrders.filter((w) => w.status === 'PENDING').length,
      inProgress: workOrders.filter((w) => w.status === 'IN_PROGRESS').length,
      completed: workOrders.filter((w) => w.status === 'COMPLETED').length,
    }),
    [workOrders]
  );

  return (
    <div className="space-y-6">
      {/* Quick Add More Services Modal for Existing Client */}
      {addMoreFor && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="card-3d rounded-2xl w-full max-w-xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h2 className="text-base font-bold">Add More Services</h2>
                <p className="text-xs text-slate-500">Client: {addMoreFor.clientName}</p>
              </div>
              <button onClick={() => setAddMoreFor(null)} className="p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-500">
                Tap to select 1 or more additional services ({extraServices.length} selected):
              </p>
              <div className="flex flex-wrap gap-2">
                {SERVICE_OPTIONS.map((srv) => {
                  const active = extraServices.includes(srv);
                  return (
                    <button
                      type="button"
                      key={srv}
                      onClick={() => toggleExtraService(srv)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition ${
                        active
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                          : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {active ? '✓ ' : '+ '}
                      {srv}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Assign To Staff</label>
                <select
                  value={extraStaff}
                  onChange={(e) => setExtraStaff(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                >
                  {Array.from(new Set([...staffList, addMoreFor.assignedTo].filter(Boolean))).map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Due Date</label>
                <input
                  type="date"
                  value={extraDueDate}
                  onChange={(e) => setExtraDueDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
                />
              </div>
            </div>

            <input
              value={extraNotes}
              onChange={(e) => setExtraNotes(e.target.value)}
              placeholder="Notes / Pending Documents (optional)"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setAddMoreFor(null)}
                className="px-4 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                disabled={extraServices.length === 0}
                onClick={handleSaveExtraServices}
                className="btn-3d-emerald px-5 py-2 text-sm rounded-xl bg-emerald-600 text-white font-medium disabled:opacity-50"
              >
                Add {extraServices.length} Service{extraServices.length === 1 ? '' : 's'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Work Management</h1>
          <p className="text-sm text-slate-500">
            Click <strong>+</strong> in front of any client to add more services, or <strong>Edit</strong> to reassign staff.
          </p>
        </div>
        <button
          onClick={() => setShowForm((prev) => !prev)}
          className="btn-3d inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium"
        >
          <Plus className="h-4 w-4" />
          New Work Order
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card-3d rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs uppercase font-semibold text-slate-500">Pending</p>
            <p className="text-2xl font-bold mt-1">{counts.pending}</p>
          </div>
          <AlertCircle className="h-7 w-7 text-amber-500" />
        </div>
        <div className="card-3d rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs uppercase font-semibold text-slate-500">In Progress</p>
            <p className="text-2xl font-bold mt-1">{counts.inProgress}</p>
          </div>
          <Clock className="h-7 w-7 text-indigo-500" />
        </div>
        <div className="card-3d rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs uppercase font-semibold text-slate-500">Completed</p>
            <p className="text-2xl font-bold mt-1">{counts.completed}</p>
          </div>
          <CheckCircle2 className="h-7 w-7 text-emerald-500" />
        </div>
      </div>

      {showForm && (
        <div className="card-3d rounded-2xl p-5 space-y-4">
          <h2 className="text-sm font-semibold">Create Work Order (Select 1 or More Services)</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <select
              value={form.clientId}
              onChange={(e) => {
                const cid = e.target.value;
                const found = clients.find((c) => c.id === cid);
                setForm({
                  ...form,
                  clientId: cid,
                  assignedTo: found?.assignedEmployeeName || form.assignedTo,
                });
              }}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            >
              <option value="">Select Client *</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.clientCode})
                </option>
              ))}
            </select>

            <select
              value={form.assignedTo}
              onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            >
              <option value="">Select Assigned Staff *</option>
              {staffList.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            <input
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-500">
              Select Services ({selectedServices.length} selected):
            </p>
            <div className="flex flex-wrap gap-2">
              {SERVICE_OPTIONS.map((srv) => {
                const active = selectedServices.includes(srv);
                return (
                  <button
                    type="button"
                    key={srv}
                    onClick={() => toggleService(srv)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition ${
                      active
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                        : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {active ? '✓ ' : '+ '}
                    {srv}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <select
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value as WorkPriority })}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            >
              <option value="HIGH">High Priority</option>
              <option value="MEDIUM">Medium Priority</option>
              <option value="LOW">Low Priority</option>
            </select>

            <input
              placeholder="Notes / Pending Documents"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="md:col-span-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              onClick={() => setShowForm(false)}
              className="px-3 py-1.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              disabled={!form.clientId || selectedServices.length === 0}
              onClick={handleAdd}
              className="btn-3d px-4 py-1.5 text-sm rounded-xl bg-indigo-600 text-white disabled:opacity-50"
            >
              Save {selectedServices.length > 1 ? `${selectedServices.length} Work Orders` : 'Work Order'}
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="card-3d rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full max-w-sm">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search work code, client, service, or staff..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | WorkStatus)}
            className="text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="COMPLETED">Completed</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase text-slate-500 bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
                <th className="px-4 py-3">Work #</th>
                <th className="px-4 py-3">Actions / Client &amp; Service</th>
                <th className="px-4 py-3">Assigned Staff</th>
                <th className="px-4 py-3">Due Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Delete</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No work orders found.
                  </td>
                </tr>
              ) : (
                filtered.map((w) => {
                  const isEditing = editingId === w.id;
                  return (
                    <tr key={w.id} className="hover:bg-indigo-50/30 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-mono text-xs text-slate-500">{w.workCode}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-start gap-2">
                          {!isEditing ? (
                            <div className="flex items-center gap-1 mt-0.5 shrink-0">
                              <button
                                onClick={() => startEdit(w)}
                                title="Edit / Reassign Staff"
                                className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 hover:bg-indigo-100"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => openAddMoreModal(w)}
                                title="Add More Services for this Client"
                                className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 hover:bg-emerald-100"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1 mt-0.5 shrink-0">
                              <button
                                onClick={saveEdit}
                                title="Save changes"
                                className="p-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => setEditingId(null)}
                                title="Cancel"
                                className="p-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}

                          <div className="space-y-1 flex-1">
                            <p className="font-semibold">{w.clientName}</p>
                            {isEditing ? (
                              <div className="space-y-1.5">
                                <select
                                  value={editDraft.serviceType || w.serviceType}
                                  onChange={(e) => setEditDraft({ ...editDraft, serviceType: e.target.value })}
                                  className="w-full text-xs rounded-lg border border-indigo-400 bg-white dark:bg-slate-800 px-2 py-1"
                                >
                                  {SERVICE_OPTIONS.map((s) => (
                                    <option key={s} value={s}>{s}</option>
                                  ))}
                                </select>
                                <input
                                  value={editDraft.notes ?? w.notes}
                                  onChange={(e) => setEditDraft({ ...editDraft, notes: e.target.value })}
                                  placeholder="Handover note / remarks..."
                                  className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-2 py-1"
                                />
                              </div>
                            ) : (
                              <>
                                <p className="text-xs text-slate-500">{w.serviceType}</p>
                                {w.notes && <p className="text-xs text-slate-400">{w.notes}</p>}
                              </>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        {isEditing ? (
                          <select
                            value={editDraft.assignedTo || w.assignedTo}
                            onChange={(e) => setEditDraft({ ...editDraft, assignedTo: e.target.value })}
                            className="text-xs rounded-lg border-2 border-indigo-500 bg-white dark:bg-slate-800 px-2.5 py-1.5 font-medium"
                          >
                            {Array.from(new Set([...staffList, w.assignedTo].filter(Boolean))).map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        ) : (
                          <span className="inline-flex px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium">
                            {w.assignedTo}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3 text-xs">
                        {isEditing ? (
                          <input
                            type="date"
                            value={editDraft.dueDate || w.dueDate}
                            onChange={(e) => setEditDraft({ ...editDraft, dueDate: e.target.value })}
                            className="text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-2 py-1"
                          />
                        ) : (
                          formatISTDate(w.dueDate)
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <select
                          value={w.status}
                          onChange={(e) => updateStatus(w.id, e.target.value as WorkStatus)}
                          className="text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1"
                        >
                          <option value="PENDING">Pending</option>
                          <option value="IN_PROGRESS">In Progress</option>
                          <option value="COMPLETED">Completed</option>
                        </select>
                      </td>

                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => deleteWork(w.id)}
                          title="Delete"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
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
