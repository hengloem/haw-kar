export type PaymentMethod = 'KHQR USD' | 'KHQR KHR' | 'Cash USD' | 'Cash KHR';

export interface WeddingGift {
  id: string;
  planId: string;
  guestName: string;
  guestTitle?: string;
  amountUSD: number;
  amountKHR: number;
  paymentMethod: PaymentMethod;
  notes?: string;
  timestamp: string;
}

export interface GiftSummary {
  totalUSD: number;
  totalKHR: number;
  combinedTotalUSD: number; // calculated at 1 USD = 4100 KHR
  totalGiftsCount: number;
  khqrCount: number;
  cashCount: number;
}
