import {
  Client,
  DashboardMetrics,
  OpenInvoiceSummary,
  PaymentMode,
} from '@/types/domain';

export type StoredClient = Client & {
  pan?: string;
  gstin?: string;
};

interface StoredPayment {
  id: string;
  receiptNumber: string;
  clientId: string;
  clientName: string;
  amount: string;
  mode: PaymentMode;
  date: string;
}

const STORAGE_KEYS = {
  clients: 'catohana_clients_v1',
  payments: 'catohana_payments_v1',
};

const SEED_CLIENTS: StoredClient[] = [
  {
    id: 'cl-1',
    clientCode: 'CL-2026-0001',
    name: 'Shree Balaji Agro Industries',
    primaryContactName: 'Rajesh Garg',
    mobile: '9812011223',
    email: 'accounts@balajiagro.in',
    category: 'PARTNERSHIP',
    assignedManagerName: 'Senior Partner',
    assignedEmployeeName: 'Amit Sharma',
    billingPreference: 'MONTHLY_RETAINERSHIP',
    isActive: true,
    entitiesCount: 1,
    gstinCount: 1,
    gstin: '06AABCS1429B1Z5',
    pan: 'AABCS1429B',
    outstandingAmount: '24500.00',
    advanceBalance: '0.00',
  },
  {
    id: 'cl-2',
    clientCode: 'CL-2026-0002',
    name: 'Haryana Cotton & Ginning Mills',
    primaryContactName: 'Suresh Bansal',
    mobile: '9812044556',
    email: 'finance@haryanacotton.com',
    category: 'PRIVATE_LIMITED',
    assignedManagerName: 'Senior Partner',
    assignedEmployeeName: 'Neha Verma',
    billingPreference: 'HYBRID',
    isActive: true,
    entitiesCount: 2,
    gstinCount: 2,
    gstin: '06AAACH1234F1Z2',
    pan: 'AAACH1234F',
    outstandingAmount: '48000.00',
    advanceBalance: '5000.00',
  },
  {
    id: 'cl-3',
    clientCode: 'CL-2026-0003',
    name: 'Tohana Traders & Commission Agents',
    primaryContactName: 'Vikram Singh',
    mobile: '9416077889',
    email: 'tohanatraders@gmail.com',
    category: 'PROPRIETORSHIP',
    assignedManagerName: 'Senior Partner',
    assignedEmployeeName: 'Amit Sharma',
    billingPreference: 'SERVICE_WISE',
    isActive: true,
    entitiesCount: 1,
    gstinCount: 1,
    gstin: '06AIVPS9876K1Z1',
    pan: 'AIVPS9876K',
    outstandingAmount: '12000.00',
    advanceBalance: '2500.00',
  },
];

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function readClients(): StoredClient[] {
  if (typeof window === 'undefined') return SEED_CLIENTS;
  const raw = window.localStorage.getItem(STORAGE_KEYS.clients);
  if (!raw) {
    window.localStorage.setItem(STORAGE_KEYS.clients, JSON.stringify(SEED_CLIENTS));
    return SEED_CLIENTS;
  }
  try {
    return JSON.parse(raw) as StoredClient[];
  } catch {
    return SEED_CLIENTS;
  }
}

function writeClients(clients: StoredClient[]): void {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(STORAGE_KEYS.clients, JSON.stringify(clients));
  }
}

function readPayments(): StoredPayment[] {
  if (typeof window === 'undefined') return [];
  const raw = window.localStorage.getItem(STORAGE_KEYS.payments);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as StoredPayment[];
  } catch {
    return [];
  }
}

function writePayments(payments: StoredPayment[]): void {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(STORAGE_KEYS.payments, JSON.stringify(payments));
  }
}

function buildDashboardMetrics(): DashboardMetrics {
  const clients = readClients();
  const payments = readPayments();

  const activeClients = clients.filter((c) => c.isActive).length;
  const totalOutstanding = clients.reduce((sum, c) => sum + Number(c.outstandingAmount || 0), 0);
  const totalAdvance = clients.reduce((sum, c) => sum + Number(c.advanceBalance || 0), 0);
  const recordedPaymentsTotal = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const totalCollected = 185000 + recordedPaymentsTotal;
  const totalBilled = totalCollected + totalOutstanding;

  const topOutstandingClients = [...clients]
    .filter((c) => Number(c.outstandingAmount || 0) > 0)
    .sort((a, b) => Number(b.outstandingAmount) - Number(a.outstandingAmount))
    .slice(0, 6)
    .map((c) => ({
      clientId: c.id,
      clientCode: c.clientCode,
      name: c.name,
      outstanding: Number(c.outstandingAmount || 0).toFixed(2),
    }));

  const upcomingCompliance = clients.slice(0, 5).map((c, idx) => ({
    id: `comp-${c.id}`,
    clientName: c.name,
    complianceName: idx % 2 === 0 ? 'GSTR-3B Monthly Filing' : 'TDS Return (24Q/26Q)',
    dueDate: new Date(Date.now() + (idx + 3) * 86400000).toISOString(),
    status: 'PENDING',
  }));

  return {
    clients: {
      total: clients.length,
      active: activeClients,
      newThisMonth: Math.min(clients.length, 4),
    },
    work: {
      total: clients.length * 2,
      inProgress: Math.max(2, Math.round(clients.length * 0.6)),
      completed: Math.max(1, Math.round(clients.length * 1.1)),
      pending: Math.max(1, Math.round(clients.length * 0.3)),
      overdue: Math.min(3, topOutstandingClients.length),
    },
    finance: {
      totalBilled: totalBilled.toFixed(2),
      totalCollected: totalCollected.toFixed(2),
      totalOutstanding: totalOutstanding.toFixed(2),
      overdueOutstanding: (totalOutstanding * 0.4).toFixed(2),
      advanceReceived: totalAdvance.toFixed(2),
      monthlyRevenue: (totalBilled / 6).toFixed(2),
      monthlyCollection: (totalCollected / 6).toFixed(2),
    },
    monthlyTrend: [
      { month: 'Jul', revenue: 42000, collection: 38000 },
      { month: 'Aug', revenue: 51000, collection: 46000 },
      { month: 'Sep', revenue: 64000, collection: 59000 },
      { month: 'Oct', revenue: 48000, collection: 44000 },
      { month: 'Nov', revenue: 58000, collection: 52000 },
      { month: 'Dec', revenue: Math.round(totalBilled / 4), collection: Math.round(totalCollected / 4) },
    ],
    ageingBuckets: [
      { bucket: '0–30 Days', amount: Math.round(totalOutstanding * 0.5) },
      { bucket: '31–60 Days', amount: Math.round(totalOutstanding * 0.3) },
      { bucket: '61+ Days', amount: Math.round(totalOutstanding * 0.2) },
    ],
    topOutstandingClients,
    upcomingCompliance,
    recentPayments: payments.slice(0, 5),
  };
}

async function localGet<T>(path: string): Promise<T> {
  if (path === '/dashboard/admin') {
    return buildDashboardMetrics() as T;
  }
  if (path === '/clients') {
    return readClients() as T;
  }
  const openInvMatch = path.match(/^\/clients\/([^/]+)\/open-invoices$/);
  if (openInvMatch) {
    const client = readClients().find(
      (c) => c.id === openInvMatch[1] || c.clientCode.toLowerCase() === openInvMatch[1].toLowerCase()
    );
    if (!client || Number(client.outstandingAmount) <= 0) return [] as T;
    const inv: OpenInvoiceSummary[] = [
      {
        id: `inv-${client.id}`,
        invoiceNumber: `INV-2627-${client.clientCode.slice(-4)}`,
        invoiceDate: new Date(Date.now() - 15 * 86400000).toISOString(),
        dueDate: new Date(Date.now() + 10 * 86400000).toISOString(),
        totalAmount: client.outstandingAmount,
        outstandingAmount: client.outstandingAmount,
        paymentStatus: 'UNPAID',
        isOverdue: false,
      },
    ];
    return inv as T;
  }
  return [] as T;
}

async function localPost<T>(path: string, body: unknown): Promise<T> {
  if (path === '/clients') {
    const clients = readClients();
    const payload = body as Partial<StoredClient>;
    const nextNum = String(clients.length + 1).padStart(4, '0');
    const newClient: StoredClient = {
      id: `cl-${Date.now()}`,
      clientCode: payload.clientCode || `CL-2026-${nextNum}`,
      name: payload.name || 'Unnamed Client',
      primaryContactName: payload.primaryContactName || payload.name || '—',
      mobile: payload.mobile || '—',
      email: payload.email || '',
      category: payload.category || 'PROPRIETORSHIP',
      assignedManagerName: payload.assignedManagerName || 'Partner',
      assignedEmployeeName: payload.assignedEmployeeName || 'Unassigned',
      billingPreference: payload.billingPreference || 'SERVICE_WISE',
      isActive: payload.isActive ?? true,
      entitiesCount: 1,
      gstinCount: payload.gstin ? 1 : 0,
      gstin: payload.gstin || '',
      pan: payload.pan || '',
      outstandingAmount: Number(payload.outstandingAmount || 0).toFixed(2),
      advanceBalance: Number(payload.advanceBalance || 0).toFixed(2),
    };
    writeClients([newClient, ...clients]);
    return newClient as T;
  }

  if (path === '/clients/import') {
    const { rows, mode } = body as { rows: StoredClient[]; mode: 'merge' | 'replace' };
    const existing = mode === 'replace' ? [] : readClients();
    const updated = [...rows, ...existing];
    writeClients(updated);
    return { importedCount: rows.length, totalCount: updated.length } as T;
  }

  if (path === '/payments') {
    const payload = body as {
      clientId: string;
      paymentDate: string;
      amount: string;
      mode: PaymentMode;
    };
    const clients = readClients();
    const paidNum = Number(payload.amount || 0);
    let matchedName = payload.clientId;

    const updatedClients = clients.map((c) => {
      if (c.id === payload.clientId || c.clientCode.toLowerCase() === payload.clientId.toLowerCase()) {
        matchedName = c.name;
        const currentOut = Number(c.outstandingAmount || 0);
        const remainingOut = Math.max(0, currentOut - paidNum);
        const extraAdvance = Math.max(0, paidNum - currentOut);
        return {
          ...c,
          outstandingAmount: remainingOut.toFixed(2),
          advanceBalance: (Number(c.advanceBalance || 0) + extraAdvance).toFixed(2),
        };
      }
      return c;
    });
    writeClients(updatedClients);

    const payments = readPayments();
    const receipt: StoredPayment = {
      id: `pay-${Date.now()}`,
      receiptNumber: `RCPT-${String(payments.length + 1).padStart(4, '0')}`,
      clientId: payload.clientId,
      clientName: matchedName,
      amount: paidNum.toFixed(2),
      mode: payload.mode,
      date: payload.paymentDate,
    };
    writePayments([receipt, ...payments]);
    return receipt as T;
  }

  return {} as T;
}

async function localDelete<T>(path: string): Promise<T> {
  const match = path.match(/^\/clients\/([^/]+)$/);
  if (match) {
    const filtered = readClients().filter((c) => c.id !== match[1]);
    writeClients(filtered);
    return { deleted: true } as T;
  }
  return {} as T;
}

export const api = {
  get: <T>(path: string) => localGet<T>(path),
  post: <T>(path: string, body: unknown) => localPost<T>(path, body),
  patch: <T>(path: string, body: unknown) => localPost<T>(path, body),
  delete: <T>(path: string) => localDelete<T>(path),
};
