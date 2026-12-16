import { hrApiFetch } from "./hr-api";

export interface ApiFinanceDashboardResponse {
  kpis: {
    totalCollectionsEgp: number;
    approvedPaymentsCount: number;
    pendingPaymentsCount: number;
    activeTempApprovalsCount: number;
    pendingRefundsCount: number;
    pendingWithdrawalsCount: number;
    pendingLoansCount: number;
    activeWalletsCount: number;
    totalWalletsBalanceEgp: number;
    subscriptionsCount: number;
    treasuryAvailableEgp: number;
  };
  recentPayments: Array<{
    id: string;
    code: string;
    paymentCategory: "standard" | "proxy";
    studentName: string;
    parentName: string;
    amount: number;
    currency: string;
    method: string;
    bankReference: string;
    status: "pending" | "approved" | "rejected";
    createdAt?: string;
  }>;
  recentAudit: Array<Record<string, unknown>>;
}

export interface ApiEmployeeLoanItem {
  id: string;
  orderCode: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  departmentId: string;
  departmentLabel: string;
  jobTitle: string;
  amountEgp: number;
  installmentMonths: number;
  monthlyInstallment: number;
  reason: string;
  status: "pending" | "approved" | "rejected";
  rawStatus: string;
  decidedBy?: string | null;
  decidedAt?: string | null;
  decisionNote?: string;
  createdAt?: string;
}

export const financeApi = {
  getDashboard: () =>
    hrApiFetch<ApiFinanceDashboardResponse>("/finance/dashboard"),

  listSubscriptions: () =>
    hrApiFetch<{ items: Array<Record<string, unknown>> }>("/finance/subscriptions"),
  sendSubscriptionReminder: (id: string) =>
    hrApiFetch<{ subscription: Record<string, unknown> }>(
      `/finance/subscriptions/${encodeURIComponent(id)}/reminder`,
      { method: "POST" },
    ),
  transferSubscriptionToCs: (id: string) =>
    hrApiFetch<{ subscription: Record<string, unknown> }>(
      `/finance/subscriptions/${encodeURIComponent(id)}/transfer-cs`,
      { method: "POST" },
    ),

  listPayments: (category?: "standard" | "proxy") =>
    hrApiFetch<{ items: Array<Record<string, unknown>> }>(
      category ? `/finance/payments?category=${category}` : "/finance/payments",
    ),
  approvePayment: (id: string) =>
    hrApiFetch<{ payment: Record<string, unknown>; walletCreditedAmount: number }>(
      `/finance/payments/${encodeURIComponent(id)}/approve`,
      { method: "POST" },
    ),
  rejectPayment: (id: string, reason: string) =>
    hrApiFetch<{ payment: Record<string, unknown> }>(
      `/finance/payments/${encodeURIComponent(id)}/reject`,
      { method: "POST", body: JSON.stringify({ reason }) },
    ),
  batchApprovePayments: (ids: string[]) =>
    hrApiFetch<{ results: Array<{ id: string; ok: boolean }> }>(
      "/finance/payments/batch-approve",
      { method: "POST", body: JSON.stringify({ ids }) },
    ),

  listTemporaryApprovals: () =>
    hrApiFetch<{ items: Array<Record<string, unknown>> }>(
      "/finance/temporary-approvals",
    ),
  grantTemporaryApproval: (
    paymentId: string,
    durationHours: number,
    reason: string,
  ) =>
    hrApiFetch<{ temporaryApproval: Record<string, unknown> }>(
      "/finance/temporary-approvals",
      {
        method: "POST",
        body: JSON.stringify({ paymentId, durationHours, reason }),
      },
    ),
  extendTemporaryApproval: (id: string, addedHours: number, reason: string) =>
    hrApiFetch<{ temporaryApproval: Record<string, unknown> }>(
      `/finance/temporary-approvals/${encodeURIComponent(id)}/extend`,
      { method: "PATCH", body: JSON.stringify({ addedHours, reason }) },
    ),
  revokeTemporaryApproval: (id: string) =>
    hrApiFetch<{ temporaryApproval: Record<string, unknown> }>(
      `/finance/temporary-approvals/${encodeURIComponent(id)}/revoke`,
      { method: "POST" },
    ),

  listWallets: () =>
    hrApiFetch<{ items: Array<Record<string, unknown>> }>("/finance/wallets"),
  getWalletDetail: (id: string) =>
    hrApiFetch<{
      wallet: Record<string, unknown>;
      ledger: Array<Record<string, unknown>>;
    }>(`/finance/wallets/${encodeURIComponent(id)}`),
  adjustWallet: (
    id: string,
    payload: {
      type: "credit" | "debit" | "reversal";
      amount: number;
      description: string;
    },
  ) =>
    hrApiFetch<{ wallet: Record<string, unknown> }>(
      `/finance/wallets/${encodeURIComponent(id)}/adjust`,
      { method: "POST", body: JSON.stringify(payload) },
    ),
  updateWalletStatus: (
    id: string,
    status: "active" | "disabled",
    reason?: string,
  ) =>
    hrApiFetch<{ wallet: Record<string, unknown> }>(
      `/finance/wallets/${encodeURIComponent(id)}/status`,
      { method: "PATCH", body: JSON.stringify({ status, reason }) },
    ),

  listRefunds: () =>
    hrApiFetch<{ items: Array<Record<string, unknown>> }>("/finance/refunds"),
  executeRefund: (id: string, bankSettlementRef?: string) =>
    hrApiFetch<{ refund: Record<string, unknown> }>(
      `/finance/refunds/${encodeURIComponent(id)}/execute`,
      { method: "POST", body: JSON.stringify({ bankSettlementRef }) },
    ),
  listWithdrawals: () =>
    hrApiFetch<{ items: Array<Record<string, unknown>> }>("/finance/withdrawals"),
  executeWithdrawal: (id: string, bankArnRef?: string) =>
    hrApiFetch<{ withdrawal: Record<string, unknown> }>(
      `/finance/withdrawals/${encodeURIComponent(id)}/execute`,
      { method: "POST", body: JSON.stringify({ bankArnRef }) },
    ),

  listEmployeeLoans: () =>
    hrApiFetch<{
      treasuryAvailableEgp: number;
      currency: string;
      items: ApiEmployeeLoanItem[];
    }>("/finance/employee-loans"),
  decideEmployeeLoan: (
    id: string,
    decision: "approve" | "reject",
    note?: string,
  ) =>
    hrApiFetch<{
      loan: Record<string, unknown>;
      treasuryAvailableEgp: number;
    }>(`/finance/employee-loans/${encodeURIComponent(id)}/decision`, {
      method: "POST",
      body: JSON.stringify({ decision, note }),
    }),

  listTeacherDues: (periodKey?: string) =>
    hrApiFetch<{ items: Array<Record<string, unknown>> }>(
      periodKey
        ? `/finance/teacher-dues?periodKey=${encodeURIComponent(periodKey)}`
        : "/finance/teacher-dues",
    ),
  batchPrepareDues: (ids: string[]) =>
    hrApiFetch<{ modifiedCount: number }>("/finance/teacher-dues/batch-prepare", {
      method: "POST",
      body: JSON.stringify({ ids }),
    }),
  markDuePaid: (id: string, referenceCode?: string) =>
    hrApiFetch<{ due: Record<string, unknown> }>(
      `/finance/teacher-dues/${encodeURIComponent(id)}/mark-paid`,
      { method: "POST", body: JSON.stringify({ referenceCode }) },
    ),
};
