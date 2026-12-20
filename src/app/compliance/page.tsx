'use client';

import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Circle, Plus, Trash2 } from 'lucide-react';
import { formatISTDate } from '@/lib/formatters';

interface ComplianceEvent {
  id: string;
  title: string;
  category: 'GST' | 'INCOME_TAX' | 'TDS' | 'ROC' | 'PF_ESIC';
  dueDate: string;
  applicability: string;
  completed: boolean;
}

const STORAGE_KEY = 'catohana_compliance_v1';

const SEED_EVENTS: ComplianceEvent[] = [
  {
    id: 'cmp-1',
    title: 'TDS / TCS Payment for Previous Month',
    category: 'TDS',
    dueDate: '2027-01-07',
    applicability: 'All Deductors',
    completed: false,
  },
  {
    id: 'cmp-2',
    title: 'GSTR-1 Monthly Return Filing',
    category: 'GST',
    dueDate: '2027-01-11',
    applicability: 'Regular Monthly GST Taxpayers',
    completed: false,
  },
  {
    id: 'cmp-3',
    title: 'PF & ESIC Monthly Contribution',
    category: 'PF_ESIC',
    dueDate: '2027-01-15',
    applicability: 'Registered Employers',
    completed: false,
  },
  {
    id: 'cmp-4',
    title: 'GSTR-3B Monthly Return & Tax Payment',
    category: 'GST',
    dueDate: '2027-01-20',
    applicability: 'Regular Monthly GST Taxpayers',
    completed: false,
  },
  {
    id: 'cmp-5',
    title: 'Quarterly TDS Return (24Q / 26Q) — Q3',
    category: 'TDS',
    dueDate: '2027-01-31',
    applicability: 'All TDS Deductors',
    completed: false,
  },
];

export default function ComplianceCalendarPage() {
  const [events, setEvents] = useState<ComplianceEvent[]>([]);
  const [filter, setFilter] = useState<'ALL' | ComplianceEvent['category']>('ALL');
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    title: '',
    category: 'GST' as ComplianceEvent['category'],
    dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    applicability: 'All Applicable Clients',
  });

  useEffect(() => {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        setEvents(JSON.parse(raw) as ComplianceEvent[]);
        return;
      } catch {
        // fallback
      }
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_EVENTS));
    setEvents(SEED_EVENTS);
  }, []);

  const saveEvents = (next: ComplianceEvent[]) => {
    const sorted = [...next].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    setEvents(sorted);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sorted));
  };

  const handleAdd = () => {
    if (!form.title.trim()) return;
    const item: ComplianceEvent = {
      id: `cmp-${Date.now()}`,
      title: form.title.trim(),
      category: form.category,
      dueDate: form.dueDate,
      applicability: form.applicability.trim() || 'All Applicable Clients',
      completed: false,
    };
    saveEvents([...events, item]);
    setShowForm(false);
    setForm({ ...form, title: '' });
  };

  const toggleDone = (id: string) => {
    saveEvents(events.map((e) => (e.id === id ? { ...e, completed: !e.completed } : e)));
  };

  const removeEvent = (id: string) => {
    saveEvents(events.filter((e) => e.id !== id));
  };

  const visible = filter === 'ALL' ? events : events.filter((e) => e.category === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Compliance Calendar</h1>
          <p className="text-sm text-slate-500">
            Track statutory GST, Income Tax, TDS, ROC, and PF/ESIC due dates.
          </p>
        </div>
        <button
          onClick={() => setShowForm((prev) => !prev)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Add Due Date
        </button>
      </div>

      {showForm && (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <input
              placeholder="Compliance Title (e.g. Advance Tax Q4)"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="md:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
            <select
              value={form.category}
              onChange={(e) =>
                setForm({ ...form, category: e.target.value as ComplianceEvent['category'] })
              }
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            >
              <option value="GST">GST</option>
              <option value="INCOME_TAX">Income Tax</option>
              <option value="TDS">TDS / TCS</option>
              <option value="ROC">ROC / MCA</option>
              <option value="PF_ESIC">PF / ESIC</option>
            </select>
            <input
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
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
              disabled={!form.title.trim()}
              onClick={handleAdd}
              className="px-4 py-1.5 text-sm rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              Save Due Date
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {(['ALL', 'GST', 'INCOME_TAX', 'TDS', 'ROC', 'PF_ESIC'] as const).map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
              filter === cat
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {cat.replace('_', ' ')}
          </button>
        ))}
      </div>

      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800">
        {visible.map((ev) => (
          <div key={ev.id} className="p-4 flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <button onClick={() => toggleDone(ev.id)} className="mt-0.5 text-indigo-600">
                {ev.completed ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                ) : (
                  <Circle className="h-5 w-5 text-slate-400" />
                )}
              </button>
              <div>
                <p className={`font-medium text-sm ${ev.completed ? 'line-through text-slate-400' : ''}`}>
                  {ev.title}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {ev.category.replace('_', ' ')} • {ev.applicability}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800">
                <Calendar className="h-3.5 w-3.5" />
                {formatISTDate(ev.dueDate)}
              </span>
              <button
                onClick={() => removeEvent(ev.id)}
                className="p-1.5 rounded text-slate-400 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
