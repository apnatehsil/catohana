export type RoleCode = 'SUPER_ADMIN' | 'MANAGER' | 'EMPLOYEE' | 'ACCOUNTANT' | 'CLIENT';

export type ClientCategory =
  | 'INDIVIDUAL'
  | 'PROPRIETORSHIP'
  | 'PARTNERSHIP'
  | 'LLP'
  | 'PRIVATE_LIMITED'
  | 'PUBLIC_LIMITED'
  | 'TRUST_SOCIETY'
  | 'OTHER';

export type PaymentMode =
  | 'CASH'
  | 'UPI'
  | 'NEFT'
  | 'RTGS'
  | 'IMPS'
  | 'CHEQUE'
  | 'BANK_TRANSFER'
  | 'OTHER';

export type PaymentStatus = 'UNPAID' | 'PARTIALLY_PAID' | 'PAID' | 'CANCELLED';

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface ClientGstin {
  id: string;
  gstin: string;
  stateCode: string;
  tradeName?: string;
  isActive: boolean;
}

export interface ClientEntity {
  id: string;
  legalName: string;
  pan?: string;
  category: ClientCategory;
  gstins: ClientGstin[];
}

export interface Client {
  id: string;
  clientCode: string; // e.g., CL-2026-0001
  name: string;
  primaryContactName: string;
  mobile: string;
  email?: string;
  category: ClientCategory;
  assignedManagerName?: string;
  assignedEmployeeName?: string;
  billingPreference: 'SERVICE_WISE' | 'MONTHLY_RETAINERSHIP' | 'ANNUAL_RETAINERSHIP' | 'HYBRID';
  isActive: boolean;
  entitiesCount: number;
  gstinCount: number;
  outstandingAmount: string; // NUMERIC(14,2)
  advanceBalance: string;    // NUMERIC(14,2)
}

export interface OpenInvoiceSummary {
  id: string;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string;
  totalAmount: string;
  outstandingAmount: string;
  paymentStatus: PaymentStatus;
  isOverdue: boolean;
}

export interface DashboardMetrics {
  clients: { total: number; active: number; newThisMonth: number };
  work: { total: number; inProgress: number; completed: number; pending: number; overdue: number };
  finance: {
    totalBilled: string;
    totalCollected: string;
    totalOutstanding: string;
    overdueOutstanding: string;
    advanceReceived: string;
    monthlyRevenue: string;
    monthlyCollection: string;
  };
  monthlyTrend: Array<{ month: string; revenue: number; collection: number }>;
  ageingBuckets: Array<{ bucket: string; amount: number }>;
  topOutstandingClients: Array<{ clientId: string; clientCode: string; name: string; outstanding: string }>;
  upcomingCompliance: Array<{ id: string; clientName: string; complianceName: string; dueDate: string; status: string }>;
  recentPayments: Array<{ id: string; receiptNumber: string; clientName: string; amount: string; mode: PaymentMode; date: string }>;
}
