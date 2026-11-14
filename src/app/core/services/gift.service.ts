import { Injectable, computed, signal } from '@angular/core';
import { GiftSummary, PaymentMethod, WeddingGift } from '../models/gift.model';

@Injectable({
  providedIn: 'root'
})
export class GiftService {
  private readonly STORAGE_GIFTS_KEY = 'hl_wedding_gifts_ledger';

  readonly defaultGifts: WeddingGift[] = [
    { id: 'g1', planId: 'plan_hl_engagement_2026', guestName: 'ឯកឧត្តម ជា សុផារ៉ា', amountUSD: 200, amountKHR: 0, paymentMethod: 'KHQR USD', notes: 'ជូនពរគូថ្មីមានសុភមង្គល', timestamp: '2026-03-01T08:30:00.000Z' },
    { id: 'g2', planId: 'plan_hl_engagement_2026', guestName: 'លោកជំទាវ ម៉ែន សំអាន', amountUSD: 200, amountKHR: 0, paymentMethod: 'KHQR USD', notes: 'ស្រឡាញ់គ្នារហូតដល់ចាស់កោងខ្នង', timestamp: '2026-03-01T08:45:00.000Z' },
    { id: 'g3', planId: 'plan_hl_engagement_2026', guestName: 'លោក ចាន់ សុផល', amountUSD: 50, amountKHR: 0, paymentMethod: 'Cash USD', notes: 'ចងដៃដោយមេត្រីភាព', timestamp: '2026-03-01T09:10:00.000Z' },
    { id: 'g4', planId: 'plan_hl_engagement_2026', guestName: 'សម្លាញ់ ប៊ុន រ៉ុង', amountUSD: 0, amountKHR: 200000, paymentMethod: 'KHQR KHR', notes: 'អបអរសាទរគូដណ្តឹងថ្មី!', timestamp: '2026-03-01T09:30:00.000Z' },
    { id: 'g5', planId: 'plan_hl_engagement_2026', guestName: 'អ្នកស្រី លី ស្រីមុំ', amountUSD: 0, amountKHR: 100000, paymentMethod: 'Cash KHR', notes: 'ជូនពរមានកូនប្រុសស្រីពេញផ្ទះ', timestamp: '2026-03-01T10:00:00.000Z' },
    { id: 'g6', planId: 'plan_hl_engagement_2026', guestName: 'លោកគ្រូ ប៉ែន សំបូរ', amountUSD: 30, amountKHR: 0, paymentMethod: 'Cash USD', notes: 'រីករាយថ្ងៃមង្គល', timestamp: '2026-03-01T10:15:00.000Z' }
  ];

  readonly gifts = signal<WeddingGift[]>(this.loadGifts());

  getGiftsByPlan(planId: string): WeddingGift[] {
    return this.gifts().filter(g => g.planId === planId);
  }

  getSummary(planId: string): GiftSummary {
    const list = this.getGiftsByPlan(planId);
    let totalUSD = 0;
    let totalKHR = 0;
    let khqrCount = 0;
    let cashCount = 0;

    for (const g of list) {
      totalUSD += g.amountUSD || 0;
      totalKHR += g.amountKHR || 0;
      if (g.paymentMethod.startsWith('KHQR')) khqrCount++;
      else cashCount++;
    }

    const combinedTotalUSD = totalUSD + (totalKHR / 4100);

    return {
      totalUSD,
      totalKHR,
      combinedTotalUSD,
      totalGiftsCount: list.length,
      khqrCount,
      cashCount
    };
  }

  addGift(giftData: Omit<WeddingGift, 'id' | 'timestamp'>): void {
    const newGift: WeddingGift = {
      ...giftData,
      id: 'gift_' + Date.now(),
      timestamp: new Date().toISOString()
    };
    this.gifts.update(list => {
      const next = [newGift, ...list];
      this.saveGifts(next);
      return next;
    });
  }

  updateGift(updated: WeddingGift): void {
    this.gifts.update(list => {
      const next = list.map(g => g.id === updated.id ? updated : g);
      this.saveGifts(next);
      return next;
    });
  }

  deleteGift(id: string): void {
    this.gifts.update(list => {
      const next = list.filter(g => g.id !== id);
      this.saveGifts(next);
      return next;
    });
  }

  exportCSV(planId: string): void {
    const list = this.getGiftsByPlan(planId);
    const headers = ['Guest Name', 'Amount (USD)', 'Amount (KHR)', 'Payment Method', 'Notes', 'Date Time'];
    const rows = list.map(g => [
      `"${g.guestName.replace(/"/g, '""')}"`,
      g.amountUSD,
      g.amountKHR,
      `"${g.paymentMethod}"`,
      `"${(g.notes || '').replace(/"/g, '""')}"`,
      `"${new Date(g.timestamp).toLocaleString('en-US')}"`
    ].join(','));

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Wedding-Gifts-Ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  private loadGifts(): WeddingGift[] {
    const stored = localStorage.getItem(this.STORAGE_GIFTS_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {}
    }
    return this.defaultGifts;
  }

  private saveGifts(gifts: WeddingGift[]): void {
    localStorage.setItem(this.STORAGE_GIFTS_KEY, JSON.stringify(gifts));
  }
}
