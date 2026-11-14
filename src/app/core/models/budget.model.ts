export type PaymentStatus = 'pending' | 'deposit' | 'paid';

export interface BudgetItem {
  id: string;
  categoryId: string;
  titleKm: string;
  titleEn: string;
  estimatedUSD: number;
  actualUSD: number;
  paidUSD: number;
  status: PaymentStatus;
  vendor?: string;
  notes?: string;
  dueDate?: string;
}

export interface BudgetCategory {
  id: string;
  nameKm: string;
  nameEn: string;
  icon: string;
  color: string;
  allocatedUSD: number;
}

export interface BudgetSummary {
  totalAllocatedUSD: number;
  totalEstimatedUSD: number;
  totalActualUSD: number;
  totalPaidUSD: number;
  totalDueUSD: number;
  balanceUSD: number;
  utilizationRate: number;
  exchangeRateKHR: number;
}
