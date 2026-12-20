'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Download, Upload, Save, CheckCircle2 } from 'lucide-react';

interface FirmProfile {
  firmName: string;
  address: string;
  gstin: string;
  phone: string;
  email: string;
  upiId: string;
}

const PROFILE_KEY = 'catohana_firm_profile_v1';
const ALL_KEYS = [
  'catohana_clients_v1',
  'catohana_payments_v1',
  'catohana_work_orders_v1',
  'catohana_invoices_v1',
  'catohana_compliance_v1',
  'catohana_documents_v1',
  'catohana_employees_v1',
  'catohana_expenses_v1',
  PROFILE_KEY,
];

export default function SettingsPage() {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [profile, setProfile] = useState<FirmProfile>({
    firmName: 'CA TOHANA',
    address: 'Tohana, District Fatehabad, Haryana - 125120',
    gstin: '',
    phone: '',
    email: 'office@catohana.com',
    upiId: '',
  });

  useEffect(() => {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (raw) {
      try {
        setProfile(JSON.parse(raw) as FirmProfile);
      } catch {
        // ignore
      }
    }
  }, []);

  const handleSave = () => {
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    setSavedMsg('Firm profile saved.');
    setTimeout(() => setSavedMsg(null), 3000);
  };

  const handleBackup = () => {
    const backup: Record<string, unknown> = {};
    for (const key of ALL_KEYS) {
      const val = window.localStorage.getItem(key);
      if (val) {
        try {
          backup[key] = JSON.parse(val);
        } catch {
          backup[key] = val;
        }
      }
    }
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CA_Tohana_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Record<string, unknown>;
      for (const key of ALL_KEYS) {
        if (parsed[key] !== undefined) {
          window.localStorage.setItem(key, JSON.stringify(parsed[key]));
        }
      }
      setSavedMsg('Backup restored! Refreshing page...');
      setTimeout(() => window.location.reload(), 1000);
    } catch {
      setSavedMsg('Invalid backup JSON file.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Firm Settings & Backup</h1>
        <p className="text-sm text-slate-500">
          Update your CA firm details and download/restore full local database backups.
        </p>
      </div>

      {savedMsg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/30 dark:border-emerald-900 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          <span>{savedMsg}</span>
        </div>
      )}

      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <h2 className="text-sm font-semibold">Firm Profile</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            placeholder="Firm Name"
            value={profile.firmName}
            onChange={(e) => setProfile({ ...profile, firmName: e.target.value })}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
          />
          <input
            placeholder="Firm GSTIN"
            value={profile.gstin}
            onChange={(e) => setProfile({ ...profile, gstin: e.target.value.toUpperCase() })}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
          />
          <input
            placeholder="Phone / Office Mobile"
            value={profile.phone}
            onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
          />
          <input
            placeholder="Official Email"
            value={profile.email}
            onChange={(e) => setProfile({ ...profile, email: e.target.value })}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
          />
          <input
            placeholder="UPI ID (for client payments)"
            value={profile.upiId}
            onChange={(e) => setProfile({ ...profile, upiId: e.target.value })}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
          />
          <input
            placeholder="Office Address"
            value={profile.address}
            onChange={(e) => setProfile({ ...profile, address: e.target.value })}
            className="md:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
          />
        </div>
        <button
          onClick={handleSave}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
        >
          <Save className="h-4 w-4" />
          Save Profile
        </button>
      </div>

      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <h2 className="text-sm font-semibold">Local Data Backup & Restore</h2>
        <p className="text-xs text-slate-500">
          Since the app runs in Local Mode, download a JSON backup regularly to move data between computers or keep a safe copy.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={handleBackup}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700"
          >
            <Download className="h-4 w-4" />
            Download Full Backup (.json)
          </button>

          <input
            ref={fileRef}
            type="file"
            accept=".json"
            onChange={handleRestore}
            className="hidden"
          />
          <button
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Upload className="h-4 w-4" />
            Restore from Backup
          </button>
        </div>
      </div>
    </div>
  );
}
