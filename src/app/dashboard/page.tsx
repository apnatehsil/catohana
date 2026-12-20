'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  Users, Briefcase, IndianRupee, AlertTriangle, ExternalLink,
  Clock, CheckCircle2, ArrowRight, Eye, EyeOff, Lock,
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
} from 'recharts';
import { api } from '@/lib/api-client';
import { formatINR, formatISTDate } from '@/lib/formatters';
import { DashboardMetrics } from '@/types/domain';

interface WorkOrderLite {
  id: string;
  workCode: string;
  clientId: string;
  clientName: string;
  serviceType: string;
  assignedTo: string;
  dueDate: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
  notes: string;
}

const WORK_KEY = 'catohana_work_orders_v1';

function getPortalLinks(serviceType: string) {
  const s = serviceType.toLowerCase();
  const links: { label: string; url: string; cls: string }[] = [];

  if (s.includes('gst')) {
    links.push({
      label: 'GST Portal',
      url: 'https://services.gst.gov.in/services/login',
      cls: 'bg-blue-600 hover:bg-blue-700 text-white',
    });
  }
  if (s.includes('itr') || s.includes('income tax') || s.includes('audit') || s.includes('advance tax')) {
    links.push({
      label: 'ITR Portal',
      url: 'https://eportal.incometax.gov.in/iec/foservices/#/login',
      cls: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    });
  }
  if (s.includes('tds')) {
    links.push({
      label: 'TRACES / TDS',
      url: 'https://www.tdscpc.gov.in/app/login.xhtml',
      cls: 'bg-amber-600 hover:bg-amber-700 text-white',
    });
  }
  if (s.includes('roc') || s.includes('mca')) {
    links.push({
      label: 'MCA Portal',
      url: 'https://www.mca.gov.in/content/mca/global/en/foportal/fologin.html',
      cls: 'bg-purple-600 hover:bg-purple-700 text-white',
    });
  }

  return links;
}

export default function DashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api.get<DashboardMetrics>('/dashboard/admin'),
  });

  const [pendingWork, setPendingWork] = useState<WorkOrderLite[]>([]);
  // Hidden by default for privacy
  const [showAmounts, setShowAmounts] = useState(false);

  useEffect(() => {
    const raw = window.localStorage.getItem(WORK_KEY);
    if (raw) {
      try {
        const all = JSON.parse(raw) as WorkOrderLite[];
        const active = all
          .filter((w) => w.status !== 'COMPLETED')
          .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
        setPendingWork(active);
      } catch {
        setPendingWork([]);
      }
    }
  }, []);

  const hasPendingGst = pendingWork.some((w) => w.serviceType.toLowerCase().includes('gst'));
  const hasPendingItr = pendingWork.some((w) => {
    const s = w.serviceType.toLowerCase();
    return s.includes('itr') || s.includes('income tax') || s.includes('audit') || s.includes('advance tax');
  });

  if (isLoading || !data) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading dashboard...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Practice Dashboard</h1>
          <p className="text-sm text-slate-500">
            Live overview of pending client work, filing deadlines, and fee collections.
          </p>
        </div>

        {/* Privacy Toggle & Quick Portal Links */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowAmounts((prev) => !prev)}
            className="card-3d inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            {showAmounts ? (
              <>
                <EyeOff className="h-3.5 w-3.5 text-rose-500" />
                Hide Amounts
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5 text-indigo-600" />
                Show Receivables &amp; Amounts
              </>
            )}
          </button>

          {hasPendingGst && (
            <a
              href="https://services.gst.gov.in/services/login"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-3d inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
            >
              GST Portal Login
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
          {hasPendingItr && (
            <a
              href="https://eportal.incometax.gov.in/iec/foservices/#/login"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-3d-emerald inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
            >
              ITR Portal Login
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>

      {/* Clickable KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          href="/clients"
          className="card-3d rounded-2xl p-5 flex items-center justify-between cursor-pointer group"
        >
          <div>
            <p className="text-xs uppercase font-semibold text-slate-500 group-hover:text-indigo-600">
              Active Clients
            </p>
            <p className="text-2xl font-bold mt-1">{data.clients.active}</p>
          </div>
          <Users className="h-7 w-7 text-indigo-500" />
        </Link>

        <Link
          href="/work"
          className="card-3d rounded-2xl p-5 flex items-center justify-between cursor-pointer group"
        >
          <div>
            <p className="text-xs uppercase font-semibold text-slate-500 group-hover:text-amber-600">
              Pending Work
            </p>
            <p className="text-2xl font-bold mt-1 text-amber-600">{pendingWork.length}</p>
          </div>
          <Briefcase className="h-7 w-7 text-amber-500" />
        </Link>

        <Link
          href="/payments"
          className="card-3d rounded-2xl p-5 flex items-center justify-between cursor-pointer group"
        >
          <div>
            <p className="text-xs uppercase font-semibold text-slate-500 group-hover:text-emerald-600">
              Total Collected
            </p>
            <p className="text-2xl font-bold mt-1 text-emerald-600">
              {showAmounts ? formatINR(data.finance.totalCollected) : '₹ ••••••'}
            </p>
          </div>
          <IndianRupee className="h-7 w-7 text-emerald-500" />
        </Link>

        <Link
          href="/reports"
          className="card-3d rounded-2xl p-5 flex items-center justify-between cursor-pointer group"
        >
          <div>
            <div className="flex items-center gap-2">
              <p className="text-xs uppercase font-semibold text-slate-500 group-hover:text-rose-600">
                Total Receivables
              </p>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setShowAmounts((prev) => !prev);
                }}
                title={showAmounts ? 'Hide Receivables' : 'Show Receivables'}
                className="p-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-indigo-600"
              >
                {showAmounts ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
            <p className="text-2xl font-bold mt-1 text-rose-600">
              {showAmounts ? formatINR(data.finance.totalOutstanding) : '₹ ••••••'}
            </p>
          </div>
          <AlertTriangle className="h-7 w-7 text-rose-500" />
        </Link>
      </div>

      {/* Pending Client Work & Direct Portal Links */}
      <div className="card-3d rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-amber-500" />
            <h2 className="text-sm font-semibold">Pending Client Work &amp; Deadlines</h2>
          </div>
          <Link
            href="/work"
            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline"
          >
            Manage All Work
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase text-slate-500 bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Pending Service</th>
                <th className="px-4 py-3">Staff</th>
                <th className="px-4 py-3">Deadline</th>
                <th className="px-4 py-3 text-right">Quick Portal Link</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {pendingWork.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    <CheckCircle2 className="h-6 w-6 mx-auto mb-1 text-emerald-500" />
                    All client work is up to date! Add new tasks in Work Management.
                  </td>
                </tr>
              ) : (
                pendingWork.map((w) => {
                  const portals = getPortalLinks(w.serviceType);
                  const isOverdue = new Date(w.dueDate) < new Date(new Date().toDateString());
                  return (
                    <tr key={w.id} className="hover:bg-indigo-50/30 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-medium">{w.clientName}</td>
                      <td className="px-4 py-3">
                        <p className="text-sm">{w.serviceType}</p>
                        <span
                          className={`inline-block mt-0.5 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                            w.status === 'IN_PROGRESS'
                              ? 'bg-indigo-100 text-indigo-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {w.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                        {w.assignedTo}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <span
                          className={`font-semibold ${
                            isOverdue ? 'text-rose-600' : 'text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {formatISTDate(w.dueDate)}
                        </span>
                        {isOverdue && (
                          <span className="ml-1.5 text-[10px] font-bold text-rose-600 uppercase">
                            Overdue
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          {portals.length > 0 ? (
                            portals.map((p) => (
                              <a
                                key={p.label}
                                href={p.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium ${p.cls}`}
                              >
                                {p.label}
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            ))
                          ) : (
                            <Link
                              href="/work"
                              className="text-xs text-indigo-600 hover:underline font-medium"
                            >
                              Open Task
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Revenue Chart & Top Outstanding */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card-3d rounded-2xl p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold">Monthly Billing vs. Collection</h2>
            {!showAmounts && (
              <button
                onClick={() => setShowAmounts(true)}
                className="text-xs text-indigo-600 hover:underline font-medium"
              >
                Reveal Chart
              </button>
            )}
          </div>

          {showAmounts ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.monthlyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="revenue" name="Billed" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="collection" name="Collected" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center gap-2 text-slate-500">
              <Lock className="h-6 w-6 opacity-50" />
              <p className="text-xs">Financial figures are hidden by default.</p>
              <button
                onClick={() => setShowAmounts(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700"
              >
                <Eye className="h-3.5 w-3.5" />
                Show Amounts
              </button>
            </div>
          )}
        </div>

        <div className="card-3d rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Top Receivables</h2>
            <Link href="/clients" className="text-xs text-indigo-600 hover:underline">
              View All
            </Link>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {data.topOutstandingClients.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">No pending dues.</p>
            ) : (
              data.topOutstandingClients.map((c) => (
                <div key={c.clientId} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                  <div className="truncate">
                    <p className="font-medium truncate">{c.name}</p>
                    <p className="text-xs text-slate-400">{c.clientCode}</p>
                  </div>
                  <span className="font-bold text-amber-600 shrink-0">
                    {showAmounts ? formatINR(c.outstanding) : '₹ ••••'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
