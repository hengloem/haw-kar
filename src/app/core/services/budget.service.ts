import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { BudgetCategory, BudgetItem, BudgetSummary, PaymentStatus } from '../models/budget.model';
import { GasApiService } from './gas-api.service';
import { PlanService } from './plan.service';
import { exportXlsx } from '../utils/xlsx-export';

@Injectable({
  providedIn: 'root'
})
export class BudgetService {
  private readonly planService = inject(PlanService);
  private readonly gasApi = inject(GasApiService);
  private readonly LEGACY_ITEMS_KEY = 'hl_engagement_budget_items';
  private readonly LEGACY_CATS_KEY = 'hl_engagement_budget_categories';
  private readonly STORAGE_RATE_KEY = 'hl_engagement_exchange_rate';

  readonly defaultCategories: BudgetCategory[] = [
    { id: 'attire', nameKm: 'សម្លៀកបំពាក់ & គ្រឿងអលង្ការ', nameEn: 'Attire & Jewelry', icon: 'fa-gem', color: '#f59e0b', allocatedUSD: 1200 },
    { id: 'rings', nameKm: 'ចិញ្ចៀនភ្ជាប់ពាក្យ', nameEn: 'Engagement Rings', icon: 'fa-ring', color: '#eab308', allocatedUSD: 1500 },
    { id: 'monks', nameKm: 'ពិធីសូត្រមន្ត & ចង្ហាន់លោក', nameEn: 'Monk Blessings & Offerings', icon: 'fa-hands-praying', color: '#f97316', allocatedUSD: 300 },
    { id: 'procession', nameKm: 'ជំនូនផ្លែឈើ & ក្បួនហែរ', nameEn: 'Fruit Trays & Parade Gifts', icon: 'fa-apple-whole', color: '#10b981', allocatedUSD: 600 },
    { id: 'catering', nameKm: 'ម្ហូបអាហារ & ភេសជ្ជៈ', nameEn: 'Food, Catering & Drinks', icon: 'fa-utensils', color: '#ef4444', allocatedUSD: 2500 },
    { id: 'venue_decor', nameKm: 'រោងផ្កា & តុបតែងកន្លែង', nameEn: 'Tent & Floral Decoration', icon: 'fa-fan', color: '#8b5cf6', allocatedUSD: 900 },
    { id: 'photo_video', nameKm: 'ថតរូប & វីដេអូ', nameEn: 'Photo & Cinematography', icon: 'fa-camera', color: '#3b82f6', allocatedUSD: 700 },
    { id: 'music_mc', nameKm: 'ភ្លេងមង្គល & ពិធីករ', nameEn: 'Traditional Music & Emcee', icon: 'fa-music', color: '#ec4899', allocatedUSD: 400 },
    { id: 'invitations', nameKm: 'ធៀបការ & កាដូភ្ញៀវ', nameEn: 'Invitations & Guest Souvenirs', icon: 'fa-envelope-open-text', color: '#06b6d4', allocatedUSD: 350 },
    { id: 'misc', nameKm: 'ចំណាយផ្សេងៗ & បម្រុង', nameEn: 'Miscellaneous & Contingency', icon: 'fa-coins', color: '#64748b', allocatedUSD: 500 }
  ];

  readonly defaultItems: BudgetItem[] = [
    { id: 'b1', categoryId: 'rings', titleKm: 'ចិញ្ចៀនមាសពេជ្រភ្ជាប់ពាក្យ (គូ)', titleEn: 'Gold/Diamond Ring Pair', estimatedUSD: 1500, actualUSD: 1450, paidUSD: 1450, status: 'paid', vendor: 'ហាងមាសពេជ្រ សុវណ្ណភូមិ', dueDate: '2026-02-15' },
    { id: 'b2', categoryId: 'attire', titleKm: 'ឈុតកូនកំលោះ និងកូនក្រមុំ (៣ ឈុត)', titleEn: 'Groom & Bride Traditional Outfits', estimatedUSD: 600, actualUSD: 600, paidUSD: 300, status: 'deposit', vendor: 'សំអាងការ សិរីមង្គល', dueDate: '2026-02-25' },
    { id: 'b3', categoryId: 'attire', titleKm: 'តុបតែងមុខ & ធ្វើសក់ កូនក្រមុំ', titleEn: 'Bridal Hair & Makeup', estimatedUSD: 250, actualUSD: 250, paidUSD: 100, status: 'deposit', vendor: 'Make-up Artist Lin' },
    { id: 'b4', categoryId: 'attire', titleKm: 'សម្លៀកបំពាក់មាតាបិតាទាំងសងខាង', titleEn: 'Parents Attire (Both Sides)', estimatedUSD: 350, actualUSD: 320, paidUSD: 320, status: 'paid' },
    { id: 'b5', categoryId: 'monks', titleKm: 'បច្ច័យប្រគេនព្រះសង្ឃ (៥ អង្គ)', titleEn: 'Monk Offerings (5 Monks)', estimatedUSD: 150, actualUSD: 150, paidUSD: 0, status: 'pending', dueDate: '2026-03-01' },
    { id: 'b6', categoryId: 'monks', titleKm: 'រៀបចំចង្ហាន់ និងស្លាដក់', titleEn: 'Monk Food & Slardork Hampers', estimatedUSD: 150, actualUSD: 140, paidUSD: 140, status: 'paid' },
    { id: 'b7', categoryId: 'procession', titleKm: 'ថាសផ្លែឈើជំនូន (២៤ មុខ)', titleEn: '24 Traditional Fruit & Cake Trays', estimatedUSD: 450, actualUSD: 450, paidUSD: 200, status: 'deposit', vendor: 'ផ្សារលើ សៀមរាប' },
    { id: 'b8', categoryId: 'procession', titleKm: 'ជ្រូកខ្វៃ ២ ក្បាលសម្រាប់ជំនូន', titleEn: '2 Roasted Pigs for Parade', estimatedUSD: 150, actualUSD: 160, paidUSD: 0, status: 'pending', dueDate: '2026-03-01' },
    { id: 'b9', categoryId: 'catering', titleKm: 'តុអាហារទទួលភ្ញៀវ (១៥ តុ)', titleEn: 'Reception Banquet (15 Tables)', estimatedUSD: 2100, actualUSD: 2100, paidUSD: 1000, status: 'deposit', vendor: 'ចុងភៅ មង្គលបាគង' },
    { id: 'b10', categoryId: 'catering', titleKm: 'ភេសជ្ជៈ ស្រាបៀរ ទឹកសុទ្ធ និងទឹកកក', titleEn: 'Beer, Soft Drinks & Ice', estimatedUSD: 400, actualUSD: 380, paidUSD: 0, status: 'pending' },
    { id: 'b11', categoryId: 'venue_decor', titleKm: 'រោងមង្គល ខ្លោងទ្វារ និងផ្កាស្រស់', titleEn: 'Floral Backdrop & Entrance Arch', estimatedUSD: 900, actualUSD: 850, paidUSD: 400, status: 'deposit', vendor: 'Siem Reap Wedding Decor' },
    { id: 'b12', categoryId: 'photo_video', titleKm: 'ថតរូប និងថតវីដេអូពេញកម្មវិធី', titleEn: 'Full Day Photography & Videography', estimatedUSD: 700, actualUSD: 700, paidUSD: 300, status: 'deposit', vendor: 'Angkor Lens Media' },
    { id: 'b13', categoryId: 'music_mc', titleKm: 'ភ្លេងប្រពៃណីខ្មែរ និងឧបករណ៍បំពងសំឡេង', titleEn: 'Traditional Music & Sound System', estimatedUSD: 400, actualUSD: 400, paidUSD: 150, status: 'deposit' },
    { id: 'b14', categoryId: 'invitations', titleKm: 'ធៀបការឌីជីថល និងកាដូអនុស្សាវរីយ៍ភ្ញៀវ', titleEn: 'Digital Invitation System & Favors', estimatedUSD: 350, actualUSD: 300, paidUSD: 300, status: 'paid' }
  ];

  // State Signals
  readonly categories = signal<BudgetCategory[]>(this.loadCategories());
  readonly items = signal<BudgetItem[]>(this.loadItems());
  readonly exchangeRateKHR = signal<number>(this.loadRate());
  readonly displayCurrency = signal<'USD' | 'KHR'>('USD');

  constructor() {
    effect(() => {
      const activeId = this.planService.activePlanId();
      if (activeId) {
        this.categories.set(this.loadCategories(activeId));
        this.items.set(this.loadItems(activeId));
        this.syncBudgetFromSheet(activeId);
      }
    });
  }

  async syncBudgetFromSheet(planId: string = this.activePlanId): Promise<void> {
    const remote = await this.gasApi.getBudget(planId);
    if (remote) {
      if (remote.items && remote.items.length > 0 && this.activePlanId === planId) {
        this.items.set(remote.items);
        this.saveItems(remote.items, planId);
      }
      if (remote.categories && remote.categories.length > 0 && this.activePlanId === planId) {
        this.categories.set(remote.categories);
        this.saveCategories(remote.categories, planId);
      }
    }
  }

  private get activePlanId(): string {
    return this.planService.activePlanId() || 'plan_hl_engagement_2026';
  }

  private getItemsStorageKey(planId: string): string {
    return `hl_budget_items_${planId}`;
  }

  private getCatsStorageKey(planId: string): string {
    return `hl_budget_categories_${planId}`;
  }

  // Computed Summaries
  readonly totalAllocated = computed(() => {
    return this.categories().reduce((sum, c) => sum + (c.allocatedUSD || 0), 0);
  });

  readonly totalEstimated = computed(() => {
    return this.items().reduce((sum, item) => sum + (item.estimatedUSD || 0), 0);
  });

  readonly totalActual = computed(() => {
    return this.items().reduce((sum, item) => sum + (item.actualUSD || 0), 0);
  });

  readonly totalPaid = computed(() => {
    return this.items().reduce((sum, item) => sum + (item.paidUSD || 0), 0);
  });

  readonly totalDue = computed(() => {
    return Math.max(0, this.totalActual() - this.totalPaid());
  });

  readonly remainingBudget = computed(() => {
    return this.totalAllocated() - this.totalActual();
  });

  readonly utilizationRate = computed(() => {
    const allocated = this.totalAllocated();
    if (allocated <= 0) return 0;
    return Math.min(100, Math.round((this.totalActual() / allocated) * 100));
  });

  readonly summary = computed<BudgetSummary>(() => ({
    totalAllocatedUSD: this.totalAllocated(),
    totalEstimatedUSD: this.totalEstimated(),
    totalActualUSD: this.totalActual(),
    totalPaidUSD: this.totalPaid(),
    totalDueUSD: this.totalDue(),
    balanceUSD: this.remainingBudget(),
    utilizationRate: this.utilizationRate(),
    exchangeRateKHR: this.exchangeRateKHR()
  }));

  // Operations
  addItem(item: Omit<BudgetItem, 'id'>): void {
    const newItem: BudgetItem = {
      ...item,
      id: 'b_' + Date.now() + Math.random().toString(36).substring(2, 6)
    };
    this.items.update(list => {
      const updated = [newItem, ...list];
      this.saveItems(updated);
      return updated;
    });
    this.gasApi.saveBudgetItem(this.activePlanId, newItem).catch(() => {});
  }

  updateItem(updated: BudgetItem): void {
    this.items.update(list => {
      const next = list.map(item => item.id === updated.id ? updated : item);
      this.saveItems(next);
      return next;
    });
    this.gasApi.saveBudgetItem(this.activePlanId, updated).catch(() => {});
  }

  deleteItem(id: string): void {
    this.items.update(list => {
      const next = list.filter(item => item.id !== id);
      this.saveItems(next);
      return next;
    });
    this.gasApi.deleteBudgetItemFromSheet(id).catch(() => {});
  }

  updateCategory(category: BudgetCategory): void {
    this.categories.update(list => {
      const next = list.map(c => c.id === category.id ? category : c);
      this.saveCategories(next);
      return next;
    });
    this.gasApi.saveBudgetCategories(this.activePlanId, [category]).catch(() => {});
  }

  updateCategoryAllocations(allocations: { id: string; allocatedUSD: number }[]): void {
    const allocMap = new Map(allocations.map(a => [a.id, a.allocatedUSD]));
    let nextList: BudgetCategory[] = [];
    this.categories.update(list => {
      nextList = list.map(c => allocMap.has(c.id) ? { ...c, allocatedUSD: allocMap.get(c.id)! } : c);
      this.saveCategories(nextList);
      return nextList;
    });
    this.gasApi.saveBudgetCategories(this.activePlanId, nextList).catch(() => {});
  }

  recordPayment(itemId: string, additionalAmountUSD: number): void {
    if (additionalAmountUSD <= 0) return;
    let updatedItem: BudgetItem | undefined;
    this.items.update(list => {
      const next = list.map(item => {
        if (item.id !== itemId) return item;
        const newPaid = Math.min(item.actualUSD, (item.paidUSD || 0) + additionalAmountUSD);
        let newStatus: PaymentStatus = 'pending';
        if (newPaid >= item.actualUSD) {
          newStatus = 'paid';
        } else if (newPaid > 0) {
          newStatus = 'deposit';
        }
        updatedItem = {
          ...item,
          paidUSD: newPaid,
          status: newStatus
        };
        return updatedItem;
      });
      this.saveItems(next);
      return next;
    });
    if (updatedItem) {
      this.gasApi.saveBudgetItem(this.activePlanId, updatedItem).catch(() => {});
    }
  }

  toggleCurrency(): void {
    this.displayCurrency.update(curr => curr === 'USD' ? 'KHR' : 'USD');
  }

  setExchangeRate(rate: number): void {
    if (rate > 0) {
      this.exchangeRateKHR.set(rate);
      localStorage.setItem(this.STORAGE_RATE_KEY, rate.toString());
    }
  }

  resetToDefaults(): void {
    const isDefault = this.activePlanId === 'plan_hl_engagement_2026';
    const items = isDefault ? this.defaultItems : [];
    const categories = isDefault
      ? this.defaultCategories
      : this.defaultCategories.map(c => ({ ...c, allocatedUSD: 0 }));

    this.items.set(items);
    this.categories.set(categories);
    this.saveItems(items);
    this.saveCategories(categories);
    this.gasApi.saveBudgetCategories(this.activePlanId, categories).catch(() => {});
  }

  exportExcel(): Promise<void> {
    const items = this.items();
    const categories = this.categories();
    const plan = this.planService.activePlan();

    const rows = items.map(item => {
      const cat = categories.find(c => c.id === item.categoryId)?.nameEn || item.categoryId;
      const due = Math.max(0, item.actualUSD - item.paidUSD);
      return [
        cat,
        item.titleKm,
        item.titleEn,
        item.estimatedUSD,
        item.actualUSD,
        item.paidUSD,
        due,
        item.status,
        item.vendor || '',
        item.notes || ''
      ];
    });

    return exportXlsx({
      filename: `Budget-${plan?.title ? plan.title.replace(/[\\/:*?"<>|\s]+/g, '_') : 'Plan'}-${new Date().toISOString().slice(0, 10)}`,
      sheetName: 'Budget',
      columns: [
        { header: 'Category' },
        { header: 'Item (Khmer)' },
        { header: 'Item (English)' },
        { header: 'Estimated (USD)', numberFormat: 'money' },
        { header: 'Actual (USD)', numberFormat: 'money' },
        { header: 'Paid (USD)', numberFormat: 'money' },
        { header: 'Due (USD)', numberFormat: 'money' },
        { header: 'Status' },
        { header: 'Vendor' },
        { header: 'Notes', width: 40 }
      ],
      rows
    });
  }

  formatMoney(amountUSD: number, forceCurrency?: 'USD' | 'KHR'): string {
    const curr = forceCurrency || this.displayCurrency();
    if (curr === 'KHR') {
      const khr = Math.round(amountUSD * this.exchangeRateKHR());
      return khr.toLocaleString('en-US') + ' ៛';
    }
    return '$' + amountUSD.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  private loadItems(planId: string = this.activePlanId): BudgetItem[] {
    const key = this.getItemsStorageKey(planId);
    const data = localStorage.getItem(key);
    if (data) {
      try { return JSON.parse(data); } catch (e) {}
    }
    if (planId === 'plan_hl_engagement_2026') {
      const legacy = localStorage.getItem(this.LEGACY_ITEMS_KEY);
      if (legacy) {
        try {
          const parsed = JSON.parse(legacy);
          this.saveItems(parsed, planId);
          return parsed;
        } catch (e) {}
      }
      return this.defaultItems;
    }
    return [];
  }

  private saveItems(items: BudgetItem[], planId: string = this.activePlanId): void {
    localStorage.setItem(this.getItemsStorageKey(planId), JSON.stringify(items));
  }

  private loadCategories(planId: string = this.activePlanId): BudgetCategory[] {
    const key = this.getCatsStorageKey(planId);
    const data = localStorage.getItem(key);
    if (data) {
      try { return JSON.parse(data); } catch (e) {}
    }
    if (planId === 'plan_hl_engagement_2026') {
      const legacy = localStorage.getItem(this.LEGACY_CATS_KEY);
      if (legacy) {
        try {
          const parsed = JSON.parse(legacy);
          this.saveCategories(parsed, planId);
          return parsed;
        } catch (e) {}
      }
      return this.defaultCategories;
    }
    return this.defaultCategories.map(c => ({ ...c, allocatedUSD: 0 }));
  }

  private saveCategories(categories: BudgetCategory[], planId: string = this.activePlanId): void {
    localStorage.setItem(this.getCatsStorageKey(planId), JSON.stringify(categories));
  }

  private loadRate(): number {
    const data = localStorage.getItem(this.STORAGE_RATE_KEY);
    if (data) {
      const parsed = parseFloat(data);
      if (!isNaN(parsed) && parsed > 0) return parsed;
    }
    return 4100;
  }
}
