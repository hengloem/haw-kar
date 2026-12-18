export type PaymentMethod = 'KHQR USD' | 'KHQR KHR' | 'Cash USD' | 'Cash KHR';
export type GuestSide = 'groom' | 'bride' | 'mutual';

export interface WeddingGift {
  id: string;
  planId: string;
  guestId?: string;
  receiptNo?: string;
  guestTitle?: string;
  guestName: string;
  side?: GuestSide;
  amountUSD: number;
  amountKHR: number;
  paymentMethod: PaymentMethod;
  notes?: string;
  thanked?: boolean;
  timestamp: string;
}

export interface GiftSummary {
  totalUSD: number;
  totalKHR: number;
  combinedTotalUSD: number;
  combinedTotalKHR: number;
  exchangeRate: number;
  totalGiftsCount: number;
  khqrCount: number;
  cashCount: number;
  khqrTotalUSD: number;
  cashTotalUSD: number;
  groomSideTotalUSD: number;
  brideSideTotalUSD: number;
  mutualSideTotalUSD: number;
  avgGiftUSD: number;
  highestGiftUSD: number;
  thankedCount: number;
}
