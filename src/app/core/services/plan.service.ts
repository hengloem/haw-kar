import { Injectable, computed, inject, signal } from '@angular/core';
import { EventPlan, EventType } from '../models/plan.model';
import { AuthService } from './auth.service';
import { GasApiService } from './gas-api.service';

@Injectable({
  providedIn: 'root'
})
export class PlanService {
  private readonly authService = inject(AuthService);
  private readonly gasApi = inject(GasApiService);
  private readonly STORAGE_PLANS_KEY = 'hl_event_plans_db';
  private readonly STORAGE_ACTIVE_PLAN_ID = 'hl_active_plan_id';

  readonly defaultPlan: EventPlan = {
    id: 'plan_hl_engagement_2026',
    userId: 'usr_heng_loem',
    title: 'សិរីមង្គលពិធីភ្ជាប់ពាក្យ លឹម ហេង & រី គឹមលី',
    eventType: 'engagement',
    date: '2026-03-01',
    time: '08:00',
    lunarDate: 'ត្រូវនឹងថ្ងៃ ១៣កើត ខែផល្គុន ឆ្នាំម្សាញ់ សប្តស័ក ពុទ្ធសករាជ ២៥៦៩',
    location: 'គេហដ្ឋានខាងស្រី ភូមិអន្លង់ពីរ ឃុំត្រពាំងធំ ស្រុកប្រាសាទបាគង ខេត្តសៀមរាប',
    googleMapsUrl: 'https://maps.app.goo.gl/voYdkLfwYWiSCGKD7',

    brideName: 'រី គឹមលី',
    groomName: 'លឹម ហេង',
    groomParents: {
      father: 'អ៊ុំ លឹម',
      mother: 'ប៊ុត សំ'
    },
    brideParents: {
      father: 'ស៊ូ រិទ្ធ',
      mother: 'ឆោម ហ៊ាក់'
    },

    templateId: 'khmer-royal-gold',
    customization: {
      primaryColor: '#f5b80f',
      secondaryColor: '#1a2a4f',
      musicUrl: 'assets/music/nisai.mp3',
      musicTitle: 'និស្ស័យស្នេហ៍ (Nisai)',
      introVideoUrl: 'assets/videos/hl-intro.mp4',
      backgroundVideoUrl: 'assets/videos/hl-engaged-bg.mp4',
      khqrUsdImg: 'assets/images/usd.png',
      khqrKhrImg: 'assets/images/riel.png',
      agendaItems: [
        { time: '០៨:០០ នាទីព្រឹក', titleKm: '០៨:០០ នាទីព្រឹក', descKm: 'ជួបជុំភ្ញៀវកិត្តិយស និងញាតិមិត្តដើម្បីរៀបចំហែរជំនូន', icon: 'far fa-clock' },
        { time: '០៩:០០ នាទីព្រឹក', titleKm: '០៩:០០ នាទីព្រឹក', descKm: 'ពិធីភ្ជាប់ពាក្យ និងបំពាក់ចិញ្ចៀន', icon: 'fas fa-ring' },
        { time: '១០:០០ នាទីព្រឹក', titleKm: '១០:០០ នាទីព្រឹក', descKm: 'ពិធីសំពៈផ្ទឹម សែនចងដៃ', icon: 'fas fa-praying-hands' },
        { time: '១១:០០ ថ្ងៃត្រង់', titleKm: '១១:០០ ថ្ងៃត្រង់', descKm: 'ទទួលភ្ញៀវកិត្តិយសពិសាភោជនាហារ និងបញ្ចប់កម្មវិធី', icon: 'fas fa-utensils' }
      ]
    },

    targetBudgetUSD: 8500,
    createdAt: '2026-01-01T00:00:00.000Z'
  };

  readonly plans = signal<EventPlan[]>(this.loadPlans());
  readonly activePlanId = signal<string>(this.loadActivePlanId());

  readonly activePlan = computed(() => {
    const list = this.plans();
    const id = this.activePlanId();
    return list.find(p => p.id === id) || list[0] || this.defaultPlan;
  });

  readonly eventCount = computed(() => this.plans().length);

  readonly canCreatePlan = computed(() => {
    const user = this.authService.currentUser();
    const max = user?.maxEvents ?? 3;
    return this.eventCount() < max;
  });

  readonly remainingFreeEvents = computed(() => {
    const user = this.authService.currentUser();
    const max = user?.maxEvents ?? 3;
    return Math.max(0, max - this.eventCount());
  });

  constructor() {
    this.syncPlansFromSheet();
  }

  async syncPlansFromSheet(): Promise<void> {
    const remotePlans = await this.gasApi.getPlans();
    if (remotePlans && remotePlans.length > 0) {
      const localMap = new Map(this.plans().map(p => [p.id, p]));
      for (const rp of remotePlans) {
        localMap.set(rp.id, rp);
      }
      const merged = Array.from(localMap.values());
      this.plans.set(merged);
      this.savePlans(merged);
    }
  }

  createPlan(data: {
    title: string;
    eventType: EventType;
    brideName: string;
    groomName: string;
    date: string;
    time?: string;
    lunarDate?: string;
    location: string;
    googleMapsUrl?: string;
    targetBudgetUSD?: number;
    templateId?: string;
  }): { success: boolean; plan?: EventPlan; message?: string } {
    if (!this.canCreatePlan()) {
      return {
        success: false,
        message: 'អ្នកបានបង្កើតគ្រប់ចំនួន ៣ ព្រឹត្តិការណ៍ឥតគិតថ្លៃហើយ។ សូមដំឡើងគណនី Premium ដើម្បីបង្កើតមិនកំណត់!'
      };
    }

    const user = this.authService.currentUser();
    const newPlan: EventPlan = {
      id: 'plan_' + Date.now(),
      userId: user?.id || 'usr_guest',
      title: data.title.trim(),
      eventType: data.eventType,
      date: data.date,
      time: data.time || '08:00',
      lunarDate: data.lunarDate?.trim() || 'ត្រូវនឹងថ្ងៃមង្គលការ',
      location: data.location.trim(),
      googleMapsUrl: data.googleMapsUrl?.trim() || '',
      brideName: data.brideName.trim(),
      groomName: data.groomName.trim(),
      groomParents: { father: '', mother: '' },
      brideParents: { father: '', mother: '' },
      templateId: data.templateId || 'khmer-royal-gold',
      customization: {
        primaryColor: '#f5b80f',
        secondaryColor: '#7a1523',
        musicUrl: 'assets/music/nisai.mp3',
        musicTitle: 'និស្ស័យស្នេហ៍',
        khqrUsdImg: 'assets/images/usd.png',
        khqrKhrImg: 'assets/images/riel.png',
        agendaItems: [
          { time: '០៨:០០ ព្រឹក', titleKm: 'ជួបជុំភ្ញៀវកិត្តិយស', descKm: 'ជួបជុំញាតិមិត្ត', icon: 'fa-users' },
          { time: '០៩:០០ ព្រឹក', titleKm: 'ពិធីសិរីមង្គល', descKm: 'ពិធីបំពាក់ចិញ្ចៀន', icon: 'fa-ring' },
          { time: '១១:០០ ថ្ងៃត្រង់', titleKm: 'ពិសាភោជនាហារ', descKm: 'ទទួលទានអាហារថ្ងៃត្រង់', icon: 'fa-utensils' }
        ]
      },
      targetBudgetUSD: data.targetBudgetUSD || 5000,
      createdAt: new Date().toISOString()
    };

    this.plans.update(list => {
      const updated = [...list, newPlan];
      this.savePlans(updated);
      return updated;
    });

    this.setActivePlan(newPlan.id);
    this.gasApi.savePlan(newPlan).catch(() => {});
    return { success: true, plan: newPlan };
  }

  updatePlan(updated: EventPlan): void {
    this.plans.update(list => {
      const next = list.map(p => p.id === updated.id ? updated : p);
      this.savePlans(next);
      return next;
    });
    this.gasApi.savePlan(updated).catch(() => {});
  }

  duplicatePlan(planId: string): { success: boolean; plan?: EventPlan; message?: string } {
    if (!this.canCreatePlan()) {
      return {
        success: false,
        message: 'អ្នកបានបង្កើតគ្រប់ចំនួន ៣ ព្រឹត្តិការណ៍ឥតគិតថ្លៃហើយ។ សូមដំឡើងគណនី Premium ដើម្បីបង្កើតមិនកំណត់!'
      };
    }
    const source = this.getPlanById(planId);
    if (!source) {
      return { success: false, message: 'រកមិនឃើញព្រឹត្តិការណ៍ដែលត្រូវចម្លងឡើយ' };
    }

    const clonedPlan: EventPlan = {
      ...JSON.parse(JSON.stringify(source)),
      id: 'plan_' + Date.now(),
      title: `${source.title} (ចម្លង)`,
      createdAt: new Date().toISOString()
    };

    // Deep copy budget and planning data to new plan
    this.cloneStorageData(source.id, clonedPlan.id);

    this.plans.update(list => {
      const updated = [...list, clonedPlan];
      this.savePlans(updated);
      return updated;
    });

    this.gasApi.savePlan(clonedPlan).catch(() => {});
    return { success: true, plan: clonedPlan };
  }

  deletePlan(planId: string): boolean {
    if (this.plans().length <= 1) {
      alert('មិនអាចលុបព្រឹត្តិការណ៍ចុងក្រោយបានទេ');
      return false;
    }

    this.cleanupStorageData(planId);

    this.plans.update(list => {
      const next = list.filter(p => p.id !== planId);
      this.savePlans(next);
      return next;
    });

    if (this.activePlanId() === planId) {
      this.setActivePlan(this.plans()[0].id);
    }

    this.gasApi.deletePlanFromSheet(planId).catch(() => {});
    return true;
  }

  private cloneStorageData(fromPlanId: string, toPlanId: string): void {
    const prefixes = [
      'hl_budget_items_',
      'hl_budget_categories_',
      'hl_timeline_',
      'hl_checklist_',
      'hl_vendors_',
      'hl_seating_'
    ];
    for (const prefix of prefixes) {
      let val = localStorage.getItem(prefix + fromPlanId);
      if (!val && fromPlanId === this.defaultPlan.id) {
        if (prefix === 'hl_budget_items_') val = localStorage.getItem('hl_engagement_budget_items');
        if (prefix === 'hl_budget_categories_') val = localStorage.getItem('hl_engagement_budget_categories');
        if (prefix === 'hl_timeline_') val = localStorage.getItem('hl_engagement_timeline');
        if (prefix === 'hl_checklist_') val = localStorage.getItem('hl_engagement_checklist');
        if (prefix === 'hl_vendors_') val = localStorage.getItem('hl_engagement_vendors');
        if (prefix === 'hl_seating_') val = localStorage.getItem('hl_engagement_seating');
      }
      if (val) {
        localStorage.setItem(prefix + toPlanId, val);
      }
    }
  }

  private cleanupStorageData(planId: string): void {
    const prefixes = [
      'hl_budget_items_',
      'hl_budget_categories_',
      'hl_timeline_',
      'hl_checklist_',
      'hl_vendors_',
      'hl_seating_'
    ];
    for (const prefix of prefixes) {
      localStorage.removeItem(prefix + planId);
    }
  }

  setActivePlan(planId: string): void {
    const found = this.plans().find(p => p.id === planId);
    if (found) {
      this.activePlanId.set(planId);
      localStorage.setItem(this.STORAGE_ACTIVE_PLAN_ID, planId);
    }
  }

  getPlanById(id: string): EventPlan | undefined {
    return this.plans().find(p => p.id === id);
  }

  private loadPlans(): EventPlan[] {
    const stored = localStorage.getItem(this.STORAGE_PLANS_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch (e) {}
    }
    return [this.defaultPlan];
  }

  private savePlans(plans: EventPlan[]): void {
    localStorage.setItem(this.STORAGE_PLANS_KEY, JSON.stringify(plans));
  }

  private loadActivePlanId(): string {
    const stored = localStorage.getItem(this.STORAGE_ACTIVE_PLAN_ID);
    if (stored) return stored;
    return this.defaultPlan.id;
  }
}
