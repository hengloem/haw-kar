import { Injectable, inject, signal } from '@angular/core';
import { GiftSummary, WeddingGift } from '../models/gift.model';
import { GasApiService } from './gas-api.service';

@Injectable({
  providedIn: 'root'
})
export class GiftService {
  private readonly gasApi = inject(GasApiService);
  private readonly STORAGE_GIFTS_KEY = 'hl_wedding_gifts_ledger';
  private readonly STORAGE_EXCHANGE_KEY = 'hl_wedding_gifts_exchange_rate';

  readonly exchangeRate = signal<number>(this.loadExchangeRate());

  readonly defaultGifts: WeddingGift[] = [
    {
      id: 'g1',
      planId: 'plan_hl_engagement_2026',
      receiptNo: 'GFT-001',
      guestTitle: 'ឯកឧត្តម',
      guestName: 'ជា សុផារ៉ា',
      side: 'groom',
      amountUSD: 200,
      amountKHR: 0,
      paymentMethod: 'KHQR USD',
      notes: 'ជូនពរគូថ្មីមានសុភមង្គលជានិរន្តរ៍ និងជោគជ័យគ្រប់ការងារ!',
      thanked: true,
      timestamp: '2026-03-01T08:30:00.000Z'
    },
    {
      id: 'g2',
      planId: 'plan_hl_engagement_2026',
      receiptNo: 'GFT-002',
      guestTitle: 'លោកជំទាវ',
      guestName: 'ម៉ែន សំអាន',
      side: 'bride',
      amountUSD: 200,
      amountKHR: 0,
      paymentMethod: 'KHQR USD',
      notes: 'ស្រឡាញ់គ្នារហូតដល់ចាស់កោងខ្នង រកស៊ីមានបាន!',
      thanked: true,
      timestamp: '2026-03-01T08:45:00.000Z'
    },
    {
      id: 'g3',
      planId: 'plan_hl_engagement_2026',
      receiptNo: 'GFT-003',
      guestTitle: 'លោក',
      guestName: 'ចាន់ សុផល',
      side: 'groom',
      amountUSD: 50,
      amountKHR: 0,
      paymentMethod: 'Cash USD',
      notes: 'ចងដៃដោយមេត្រីភាព និងអបអរសាទរថ្ងៃមង្គល',
      thanked: false,
      timestamp: '2026-03-01T09:10:00.000Z'
    },
    {
      id: 'g4',
      planId: 'plan_hl_engagement_2026',
      receiptNo: 'GFT-004',
      guestTitle: 'សម្លាញ់',
      guestName: 'ប៊ុន រ៉ុង',
      side: 'mutual',
      amountUSD: 0,
      amountKHR: 200000,
      paymentMethod: 'KHQR KHR',
      notes: 'អបអរសាទរគូដណ្តឹងថ្មី! ជូនពរស្រឡាញ់គ្នាមាំមួន',
      thanked: true,
      timestamp: '2026-03-01T09:30:00.000Z'
    },
    {
      id: 'g5',
      planId: 'plan_hl_engagement_2026',
      receiptNo: 'GFT-005',
      guestTitle: 'អ្នកស្រី',
      guestName: 'លី ស្រីមុំ',
      side: 'bride',
      amountUSD: 0,
      amountKHR: 100000,
      paymentMethod: 'Cash KHR',
      notes: 'ជូនពរមានកូនប្រុសស្រីពេញផ្ទះ សម្បូរទ្រព្យស្តុកស្តម្ភ',
      thanked: false,
      timestamp: '2026-03-01T10:00:00.000Z'
    },
    {
      id: 'g6',
      planId: 'plan_hl_engagement_2026',
      receiptNo: 'GFT-006',
      guestTitle: 'លោកគ្រូ',
      guestName: 'ប៉ែន សំបូរ',
      side: 'groom',
      amountUSD: 30,
      amountKHR: 0,
      paymentMethod: 'Cash USD',
      notes: 'រីករាយថ្ងៃមង្គល ជូនពរទទួលបានសេចក្តីសុខ',
      thanked: true,
      timestamp: '2026-03-01T10:15:00.000Z'
    }
  ];

  readonly gifts = signal<WeddingGift[]>(this.loadGifts());

  constructor() {
    this.syncGiftsFromSheet();
  }

  async syncGiftsFromSheet(): Promise<void> {
    const remoteGifts = await this.gasApi.getGifts();
    if (remoteGifts && remoteGifts.length > 0) {
      this.gifts.set(remoteGifts);
      this.saveGifts(remoteGifts);
    }
  }

  getGiftsByPlan(planId: string): WeddingGift[] {
    return this.gifts().filter(g => g.planId === planId);
  }

  setExchangeRate(rate: number): void {
    if (rate > 0) {
      this.exchangeRate.set(rate);
      try {
        localStorage.setItem(this.STORAGE_EXCHANGE_KEY, rate.toString());
      } catch (e) {}
    }
  }

  getSummary(planId: string): GiftSummary {
    const list = this.getGiftsByPlan(planId);
    const rate = this.exchangeRate() || 4100;

    let totalUSD = 0;
    let totalKHR = 0;
    let khqrCount = 0;
    let cashCount = 0;
    let khqrTotalUSD = 0;
    let cashTotalUSD = 0;
    let groomSideTotalUSD = 0;
    let brideSideTotalUSD = 0;
    let mutualSideTotalUSD = 0;
    let highestGiftUSD = 0;
    let thankedCount = 0;

    for (const g of list) {
      const gUSD = g.amountUSD || 0;
      const gKHR = g.amountKHR || 0;
      const convertedUSD = gUSD + (gKHR / rate);

      totalUSD += gUSD;
      totalKHR += gKHR;

      if (g.paymentMethod.startsWith('KHQR')) {
        khqrCount++;
        khqrTotalUSD += convertedUSD;
      } else {
        cashCount++;
        cashTotalUSD += convertedUSD;
      }

      if (g.side === 'groom') {
        groomSideTotalUSD += convertedUSD;
      } else if (g.side === 'bride') {
        brideSideTotalUSD += convertedUSD;
      } else {
        mutualSideTotalUSD += convertedUSD;
      }

      if (convertedUSD > highestGiftUSD) {
        highestGiftUSD = convertedUSD;
      }

      if (g.thanked) {
        thankedCount++;
      }
    }

    const combinedTotalUSD = totalUSD + (totalKHR / rate);
    const combinedTotalKHR = (totalUSD * rate) + totalKHR;
    const avgGiftUSD = list.length > 0 ? (combinedTotalUSD / list.length) : 0;

    return {
      totalUSD,
      totalKHR,
      combinedTotalUSD,
      combinedTotalKHR,
      exchangeRate: rate,
      totalGiftsCount: list.length,
      khqrCount,
      cashCount,
      khqrTotalUSD,
      cashTotalUSD,
      groomSideTotalUSD,
      brideSideTotalUSD,
      mutualSideTotalUSD,
      avgGiftUSD,
      highestGiftUSD,
      thankedCount
    };
  }

  addGift(giftData: Omit<WeddingGift, 'id' | 'timestamp' | 'receiptNo'> & { receiptNo?: string }): WeddingGift {
    const list = this.gifts();
    const planGifts = list.filter(g => g.planId === giftData.planId);
    const receiptNum = (planGifts.length + 1).toString().padStart(3, '0');
    const receiptNo = giftData.receiptNo || `GFT-${receiptNum}`;

    const newGift: WeddingGift = {
      ...giftData,
      id: 'gift_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      receiptNo,
      thanked: giftData.thanked ?? false,
      timestamp: new Date().toISOString()
    };

    this.gifts.update(current => {
      const next = [newGift, ...current];
      this.saveGifts(next);
      return next;
    });

    this.gasApi.saveGift(newGift).catch(() => {});
    return newGift;
  }

  updateGift(updated: WeddingGift): void {
    this.gifts.update(list => {
      const next = list.map(g => g.id === updated.id ? updated : g);
      this.saveGifts(next);
      return next;
    });
    this.gasApi.saveGift(updated).catch(() => {});
  }

  toggleThanked(id: string): void {
    let targetGift: WeddingGift | undefined;
    this.gifts.update(list => {
      const next = list.map(g => {
        if (g.id === id) {
          targetGift = { ...g, thanked: !g.thanked };
          return targetGift;
        }
        return g;
      });
      this.saveGifts(next);
      return next;
    });
    if (targetGift) {
      this.gasApi.saveGift(targetGift).catch(() => {});
    }
  }

  deleteGift(id: string): void {
    this.gifts.update(list => {
      const next = list.filter(g => g.id !== id);
      this.saveGifts(next);
      return next;
    });
    this.gasApi.deleteGiftFromSheet(id).catch(() => {});
  }

  resetToDefault(planId: string): void {
    const customizedDefaults = this.defaultGifts.map(g => ({ ...g, planId }));
    this.gifts.update(list => {
      const otherPlans = list.filter(g => g.planId !== planId);
      const next = [...customizedDefaults, ...otherPlans];
      this.saveGifts(next);
      return next;
    });
    for (const g of customizedDefaults) {
      this.gasApi.saveGift(g).catch(() => {});
    }
  }

  exportCSV(planId: string, eventTitle = 'Engagement'): void {
    const list = this.getGiftsByPlan(planId);
    const headers = [
      'Receipt No',
      'Guest Title',
      'Guest Name',
      'Affiliation / Side',
      'Amount (USD)',
      'Amount (KHR)',
      'Payment Method',
      'Thanked Status',
      'Blessing Notes',
      'Date & Time'
    ];

    const rows = list.map(g => [
      `"${g.receiptNo || ''}"`,
      `"${(g.guestTitle || '').replace(/"/g, '""')}"`,
      `"${g.guestName.replace(/"/g, '""')}"`,
      `"${g.side === 'groom' ? 'ខាងកូនកំលោះ (Groom)' : g.side === 'bride' ? 'ខាងកូនក្រមុំ (Bride)' : 'ទាំងសងខាង (Mutual)'}"`,
      g.amountUSD,
      g.amountKHR,
      `"${g.paymentMethod}"`,
      `"${g.thanked ? 'បានថ្លែងអំណរគុណ' : 'មិនទាន់'}"`,
      `"${(g.notes || '').replace(/"/g, '""')}"`,
      `"${new Date(g.timestamp).toLocaleString('km-KH')}"`
    ].join(','));

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const sanitizedTitle = eventTitle.replace(/[^a-zA-Z0-9_\u1780-\u17FF]/g, '_');
    a.download = `Wedding-Gifts-Ledger-${sanitizedTitle}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  private loadExchangeRate(): number {
    try {
      const stored = localStorage.getItem(this.STORAGE_EXCHANGE_KEY);
      if (stored) {
        const val = Number(stored);
        if (!isNaN(val) && val > 0) return val;
      }
    } catch (e) {}
    return 4100;
  }

  private loadGifts(): WeddingGift[] {
    try {
      const stored = localStorage.getItem(this.STORAGE_GIFTS_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return this.defaultGifts;
  }

  private saveGifts(gifts: WeddingGift[]): void {
    try {
      localStorage.setItem(this.STORAGE_GIFTS_KEY, JSON.stringify(gifts));
    } catch (e) {}
  }
}
