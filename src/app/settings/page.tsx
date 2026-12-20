'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Download, Upload, Save, CheckCircle2, KeyRound } from 'lucide-react';

interface FirmProfile {
  firmName: string;
  address: string;
  gstin: string;
  phone: string;
  email: string;
  upiId: string;
}

const PROFILE_KEY = 'catohana_firm_profile_v1';
const ADMIN_CREDS_KEY = 'catohana_admin_creds_v1';

const ALL_KEYS = [
  'catohana_clients_v1',
  'catohana_payments_v1',
  'catohana_receipts_v1',
  'catohana_work_orders_v1',
  'catohana_invoices_v1',
  'catohana_compliance_v1',
  'catohana_documents_v1',
  'catohana_employees_v1',
  'catohana_expenses_v1',
  'catohana_client_folders_v1',
  'catohana_client_services_v1',
  PROFILE_KEY,
];

export default function SettingsPage() {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const [profile, setProfile] = useState<FirmProfile>({
    firmName: 'C.A. TOHANA',
    address: 'Tohana, District Fatehabad, Haryana - 125120',
    gstin: '',
    phone: '',
    email: 'office@catohana.com',
    upiId: '',
  });

  const [adminUser, setAdminUser] = useState('admin');
  const [adminPass, setAdminPass] = useState('catohana123');

  useEffect(() => {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (raw) {
      try {
        setProfile(JSON.parse(raw) as FirmProfile);
      } catch {
        // ignore
      }
    }

    const rawCreds = window.localStorage.getItem(ADMIN_CREDS_KEY);
    if (rawCreds) {
      try {
        const parsed = JSON.parse(rawCreds) as { username?: string; password?: string };
        if (parsed.username) setAdminUser(parsed.username);
        if (parsed.password) setAdminPass(parsed.password);
      } catch {
        // ignore
      }
    }
  }, []);

  const flashMsg = (msg: string) => {
    setSavedMsg(msg);
    setTimeout(() => setSavedMsg(null), 3500);
  };

  const handleSaveProfile = () => {
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    flashMsg('Firm profile saved. Public website, receipts & WhatsApp reminders updated.');
  };

  const handleSaveAdminCreds = () => {
    if (!adminUser.trim() || !adminPass.trim()) return;
    window.localStorage.setItem(
      ADMIN_CREDS_KEY,
      JSON.stringify({ username: adminUser.trim(), password: adminPass.trim() })
    );
    flashMsg('Admin username & password updated successfully.');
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
      flashMsg('Backup restored! Refreshing page...');
      setTimeout(() => window.location.reload(), 1000);
    } catch {
      flashMsg('Invalid backup JSON file.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Firm Settings &amp; Security</h1>
        <p className="text-sm text-slate-500">
          Update your public website contact details, Admin login password, and local database backups.
        </p>
      </div>

      {savedMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/30 dark:border-emerald-900 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{savedMsg}</span>
        </div>
      )}

      {/* Firm Profile */}
      <div className="card-3d rounded-2xl p-6 space-y-4">
        <h2 className="text-sm font-bold">Firm Profile (Public Website, Receipts &amp; UPI)</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            placeholder="Firm Name"
            value={profile.firmName}
            onChange={(e) => setProfile({ ...profile, firmName: e.target.value })}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
          />
          <input
            placeholder="Firm GSTIN"
            value={profile.gstin}
            onChange={(e) => setProfile({ ...profile, gstin: e.target.value.toUpperCase() })}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
          />
          <input
            placeholder="Phone / Office WhatsApp"
            value={profile.phone}
            onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
          />
          <input
            placeholder="Official Email"
            value={profile.email}
            onChange={(e) => setProfile({ ...profile, email: e.target.value })}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
          />
          <input
            placeholder="UPI ID (for client payments)"
            value={profile.upiId}
            onChange={(e) => setProfile({ ...profile, upiId: e.target.value })}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
          />
          <input
            placeholder="Office Address"
            value={profile.address}
            onChange={(e) => setProfile({ ...profile, address: e.target.value })}
            className="md:col-span-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
          />
        </div>
        <button
          onClick={handleSaveProfile}
          className="btn-3d inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium"
        >
          <Save className="h-4 w-4" />
          Save Profile
        </button>
      </div>

      {/* Admin Login Credentials */}
      <div className="card-3d rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-indigo-600" />
          <h2 className="text-sm font-bold">Admin Panel Login Security</h2>
        </div>
        <p className="text-xs text-slate-500">
          Change the username and password required to access your Admin Panel.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Admin Username</label>
            <input
              value={adminUser}
              onChange={(e) => setAdminUser(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Admin Password</label>
            <input
              value={adminPass}
              onChange={(e) => setAdminPass(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
          </div>
        </div>
        <button
          disabled={!adminUser.trim() || !adminPass.trim()}
          onClick={handleSaveAdminCreds}
          className="btn-3d inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium disabled:opacity-50"
        >
          <KeyRound className="h-4 w-4" />
          Update Admin Login
        </button>
      </div>

      {/* Local Backup & Restore */}
      <div className="card-3d rounded-2xl p-6 space-y-4">
        <h2 className="text-sm font-bold">Local Data Backup &amp; Restore</h2>
        <p className="text-xs text-slate-500">
          Download a full JSON backup regularly to keep a safe copy or move data between computers.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={handleBackup}
            className="btn-3d-emerald inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-medium"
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
            className="card-3d inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium"
          >
            <Upload className="h-4 w-4" />
            Restore from Backup
          </button>
        </div>
      </div>
    </div>
  );
}
