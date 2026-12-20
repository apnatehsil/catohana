import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, doc, setDoc, onSnapshot } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCDI776YN_W4B_VmqWdidGKZNZ-N8UReIY",
  authDomain: "catohana-5ff3e.firebaseapp.com",
  projectId: "catohana-5ff3e",
  storageBucket: "catohana-5ff3e.firebasestorage.app",
  messagingSenderId: "47777453511",
  appId: "1:47777453511:web:69903c64a4449aea5475e2",

};

const isConfigured =
  firebaseConfig.apiKey !== 'PASTE_YOUR_API_KEY_HERE' &&
  Boolean(firebaseConfig.projectId);

const app = isConfigured
  ? getApps().length > 0
    ? getApp()
    : initializeApp(firebaseConfig)
  : null;

export const db = app ? getFirestore(app) : null;

export const SYNC_KEYS = [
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
  'catohana_firm_profile_v1',
  'catohana_admin_creds_v1',
] as const;

let bridgeStarted = false;
let isApplyingRemote = false;

/**
 * Starts a real-time 2-way sync between Firestore and localStorage
 * so Admin PC and Employee PCs stay automatically synchronized.
 */
export function startFirebaseSync(onRemoteUpdate?: () => void): () => void {
  if (typeof window === 'undefined' || !db || bridgeStarted) {
    return () => {};
  }
  bridgeStarted = true;

  const originalSetItem = window.localStorage.setItem.bind(window.localStorage);

  // Push any local write on synced keys directly to Firestore
  window.localStorage.setItem = (key: string, value: string) => {
    originalSetItem(key, value);
    if (!isApplyingRemote && (SYNC_KEYS as readonly string[]).includes(key)) {
      setDoc(
        doc(db, 'catohana_store', key),
        {
          value,
          updatedAt: Date.now(),
        },
        { merge: true }
      ).catch((err) => console.error('Firebase sync write error:', err));
    }
  };

  // Listen for real-time updates from other computers/phones
  const unsubscribers = SYNC_KEYS.map((key) =>
    onSnapshot(doc(db, 'catohana_store', key), (snap) => {
      if (!snap.exists()) {
        // First-time seed: push existing local data to Firestore if present
        const localVal = window.localStorage.getItem(key);
        if (localVal) {
          setDoc(doc(db, 'catohana_store', key), {
            value: localVal,
            updatedAt: Date.now(),
          }).catch(() => {});
        }
        return;
      }

      const remoteVal = snap.data()?.value;
      if (typeof remoteVal === 'string' && window.localStorage.getItem(key) !== remoteVal) {
        isApplyingRemote = true;
        try {
          originalSetItem(key, remoteVal);
          onRemoteUpdate?.();
        } finally {
          isApplyingRemote = false;
        }
      }
    })
  );

  return () => {
    unsubscribers.forEach((unsub) => unsub());
    bridgeStarted = false;
  };
}
