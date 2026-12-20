'use client';

import { useQuery } from '@tanstack/react-query';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
} from 'recharts';
import { api } from '@/lib/api-client';
import { formatINR, formatISTDate } from '@/lib/formatters';
import { DashboardMetrics } from '@/types/domain';
import { AlertCircle, RefreshCw } from 'lucide-react';

export default function DashboardPage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['dashboard', 'admin'],
    queryFn: () => api.get<DashboardMetrics>('/dashboard/admin'),
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 animate-pulse">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-28 rounded-xl bg-slate-200 dark:bg-slate-800" />
        ))}
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-950/30 dark:border-red-900 p-6 flex items-center justify-between">
        <div className="flex items-center gap-3 text-red-700 dark:text-red-300">
          <AlertCircle className="h-5 w-5" />
          <div>
            <p className="font-medium">Unable to load live dashboard metrics</p>
            <p className="text-sm opacity-80">{(error as Error)?.message || 'Verify backend API is running.'}</p>
          </div>
        </div>
        <button
          onClick={() => refetch()}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-red-600 text-white text-sm hover:bg-red-700"
        >
          <RefreshCw className="h-4 w-4" /> Retry
        </button>
      </div>
    );
  }

  const kpis = [
    { label: 'Active / Total Clients', value: `${data.clients.active} / ${data.clients.total}`, sub: `+${data.clients.newThisMonth} this month` },
    { label: 'Work In Progress / Overdue', value: `${data.work.inProgress} / ${data.work.overdue}`, sub: `${data.work.completed} completed` },
    { label: 'Total Billed (FY)', value: formatINR(data.finance.totalBilled), sub: `This month: ${formatINR(data.finance.monthlyRevenue)}` },
    { label: 'Total Collected (FY)', value: formatINR(data.finance.totalCollected), sub: `This month: ${formatINR(data.finance.monthlyCollection)}` },
    { label: 'Total Outstanding', value: formatINR(data.finance.totalOutstanding), sub: `Overdue: ${formatINR(data.finance.overdueOutstanding)}` },
    { label: 'Client Advance Held', value: formatINR(data.finance.advanceReceived), sub: 'Unallocated receipts' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Practice Overview</h1>
        <p className="text-sm text-slate-500">Live figures calculated from PostgreSQL ledger and work registers.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{kpi.label}</p>
            <p className="mt-2 text-2xl font-bold">{kpi.value}</p>
            <p className="mt-1 text-xs text-slate-500">{kpi.sub}</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
        <h2 className="text-base font-semibold mb-4">Month-wise Revenue vs Collection (INR)</h2>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.monthlyTrend}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip formatter={(val: number) => formatINR(val)} />
              <Bar dataKey="revenue" name="Billed" fill="#4f46e5" radius={[4, 4, 0, 0]} />
              <Bar dataKey="collection" name="Collected" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h2 className="text-base font-semibold mb-3">Top Outstanding Clients</h2>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
            {data.topOutstandingClients.map((c) => (
              <div key={c.clientId} className="py-2.5 flex justify-between">
                <div>
                  <span className="font-medium">{c.name}</span>
                  <span className="ml-2 text-xs text-slate-500">{c.clientCode}</span>
                </div>
                <span className="font-semibold text-amber-600">{formatINR(c.outstanding)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h2 className="text-base font-semibold mb-3">Upcoming Compliance Deadlines</h2>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
            {data.upcomingCompliance.map((item) => (
              <div key={item.id} className="py-2.5 flex justify-between items-center">
                <div>
                  <p className="font-medium">{item.complianceName}</p>
                  <p className="text-xs text-slate-500">{item.clientName}</p>
                </div>
                <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800">
                  Due {formatISTDate(item.dueDate)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
