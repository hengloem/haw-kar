import { Injectable, inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { BudgetCategory, BudgetItem } from '../models/budget.model';
import { WeddingGift } from '../models/gift.model';
import { GASResponse, Guest, GuestWish, RSVPPayload } from '../models/guest.model';
import { EventPlan } from '../models/plan.model';
import { ChecklistItem, TableSeating, TimelineEvent, VendorContact } from '../models/planning.model';
import { User } from '../models/user.model';
import { FirebaseApiService } from './firebase-api.service';

export interface PlanningSheetData {
  planId: string;
  timeline?: TimelineEvent[] | null;
  checklist?: ChecklistItem[] | null;
  vendors?: VendorContact[] | null;
  seating?: TableSeating[] | null;
  updatedAt?: string;
}

@Injectable({
  providedIn: 'root'
})
export class GasApiService {
  private readonly firebaseApi = inject(FirebaseApiService);
  private readonly baseUrl = `${environment.gasScriptUrl}${environment.gasScriptId}${environment.gasScriptExec}`;
  private readonly GUESTS_STORAGE_KEY = 'hl_engagement_guests_cache';
  private readonly MESSAGES_STORAGE_KEY = 'hl_engagement_messages_cache';

  private get useFirebase(): boolean {
    return environment.dataBackend === 'firebase' || environment.dataBackend === 'both';
  }

  private get useSheets(): boolean {
    return environment.dataBackend === 'sheets' || environment.dataBackend === 'both';
  }

  // Sample mock guests for offline/demo reliability
  private readonly defaultMockGuests: Guest[] = [
    { gid: '001', planId: 'plan_hl_engagement_2026', title: 'ឯកឧត្តម', name: 'ជា សុផារ៉ា', phone: '012 888 999', rsvp: 'yes', pax: 2, side: 'groom', tableId: 'តុ VIP 1', note: 'សូមជូនពរឱ្យគូស្វាមីភរិយាថ្មីមានសុភមង្គលជានិរន្តរ៍!', qr_generated: 'yes', generated: true, is_invited: 'yes' },
    { gid: '002', planId: 'plan_hl_engagement_2026', title: 'លោកជំទាវ', name: 'ម៉ែន សំអាន', phone: '012 777 666', rsvp: 'yes', pax: 2, side: 'bride', tableId: 'តុ VIP 1', note: 'សូមឱ្យស្រឡាញ់គ្នារហូតដល់ចាស់កោងខ្នង!', qr_generated: 'yes', generated: true, is_invited: 'yes' },
    { gid: '003', planId: 'plan_hl_engagement_2026', title: 'លោក', name: 'ចាន់ សុផល', phone: '097 555 123', rsvp: 'pending', pax: 1, side: 'groom', tableId: 'តុ 02', note: '', qr_generated: 'no', generated: false, is_invited: 'no' },
    { gid: '004', planId: 'plan_hl_engagement_2026', title: 'កញ្ញា', name: 'សុខ គីមហុង', phone: '086 444 321', rsvp: 'yes', pax: 1, side: 'bride', tableId: 'តុ 03', note: 'រីករាយថ្ងៃភ្ជាប់ពាក្យ!', qr_generated: 'yes', generated: true, is_invited: 'yes' },
    { gid: '005', planId: 'plan_hl_engagement_2026', title: 'លោក', name: 'រ៉េត វ៉ាន់ដា', phone: '092 333 222', rsvp: 'no', pax: 0, side: 'groom', tableId: '', note: 'ជាប់ភារកិច្ចនៅភ្នំពេញ ជូនពរពីចម្ងាយ!', qr_generated: 'no', generated: false, is_invited: 'yes' },
    { gid: '006', planId: 'plan_hl_engagement_2026', title: 'សម្លាញ់', name: 'ប៊ុន រ៉ុង', phone: '010 111 222', rsvp: 'yes', pax: 2, side: 'groom', tableId: 'តុ មិត្តភក្តិ', note: 'ចាំជួបគ្នាថ្ងៃអាទិត្យ ញ៉ាំឱ្យសប្បាយ!', qr_generated: 'yes', generated: true, is_invited: 'yes' },
    { gid: '007', planId: 'plan_hl_engagement_2026', title: 'លោកគ្រូ', name: 'ប៉ែន សំបូរ', phone: '077 999 000', rsvp: 'pending', pax: 1, side: 'mutual', tableId: 'តុ 04', note: '', qr_generated: 'no', generated: false, is_invited: 'no' },
    { gid: '008', planId: 'plan_hl_engagement_2026', title: 'អ្នកស្រី', name: 'លី ស្រីមុំ', phone: '015 666 777', rsvp: 'yes', pax: 3, side: 'bride', tableId: 'តុ 05', note: 'សូមឱ្យទទួលបានកូនប្រុសស្រីពេញផ្ទះ!', qr_generated: 'no', generated: false, is_invited: 'yes' }
  ];

  // ==========================================================================
  // 1. GUESTS & WISHES ("/guests" & "Sheet" tab)
  // ==========================================================================

  /**
   * Fetch all guests from Firebase Firestore and/or Google Sheets
   */
  async getAllGuests(planId?: string): Promise<Guest[]> {
    // 1. Try Firebase Firestore first if enabled
    if (this.useFirebase) {
      const fbGuests = await this.firebaseApi.getAllGuests(planId);
      if (fbGuests && fbGuests.length > 0) {
        localStorage.setItem(this.GUESTS_STORAGE_KEY, JSON.stringify(fbGuests));
        return fbGuests;
      }
    }

    // 2. Try Google Sheets if enabled
    if (this.useSheets) {
      try {
        const params: Record<string, string> = { type: 'get_all_guest' };
        if (planId) params['planId'] = planId;
        const data = await this.jsonpRequest<GASResponse<Guest>>(params);
        if (data.success && data.guests && data.guests.length > 0) {
          localStorage.setItem(this.GUESTS_STORAGE_KEY, JSON.stringify(data.guests));
          // Backfill into Firestore if dual-sync is enabled
          if (this.useFirebase) {
            for (const g of data.guests) {
              this.firebaseApi.saveGuest(g).catch(() => {});
            }
          }
          return data.guests;
        }
      } catch (err) {
        console.warn('Google Apps Script request failed, using cached/mock data', err);
      }
    }

    // 3. Fallback to local cache or default mock
    const cached = localStorage.getItem(this.GUESTS_STORAGE_KEY);
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch (e) {}
    }
    return this.defaultMockGuests;
  }

  /**
   * Fetch single guest by ID
   */
  async getGuest(gid: string): Promise<Guest | null> {
    if (this.useFirebase) {
      const fbGuest = await this.firebaseApi.getGuest(gid);
      if (fbGuest) return fbGuest;
    }

    if (this.useSheets) {
      try {
        const data = await this.jsonpRequest<GASResponse<Guest>>({ type: 'get', gid });
        if (data.success && data.guest) {
          if (this.useFirebase) {
            this.firebaseApi.saveGuest({ ...data.guest, gid }).catch(() => {});
          }
          return data.guest;
        }
      } catch (err) {
        console.warn('Could not fetch guest online, checking local cache', err);
      }
    }

    const guests = await this.getAllGuests();
    return guests.find(g => g.gid === gid) || null;
  }

  /**
   * Submit RSVP
   */
  async submitRSVP(payload: RSVPPayload): Promise<boolean> {
    const results: boolean[] = [];
    if (this.useFirebase) {
      results.push(await this.firebaseApi.submitRSVP(payload));
    }
    if (this.useSheets) {
      results.push(await this.postRequest(payload));
    }
    return results.some(Boolean);
  }

  /**
   * Track invitation open
   */
  trackOpen(gid: string): void {
    if (!gid) return;
    if (this.useFirebase) {
      this.firebaseApi.trackOpen(gid).catch(() => {});
    }
    if (this.useSheets) {
      this.postRequest({ type: 'open', gid }).catch(() => {});
    }
  }

  /**
   * Fetch all guest wishes / messages
   */
  async getAllMessages(planId?: string): Promise<GuestWish[]> {
    if (this.useFirebase) {
      const fbWishes = await this.firebaseApi.getAllMessages(planId);
      if (fbWishes && fbWishes.length > 0) {
        localStorage.setItem(this.MESSAGES_STORAGE_KEY, JSON.stringify(fbWishes));
        return this.enrichWishesWithLikes(fbWishes);
      }
    }

    if (this.useSheets) {
      try {
        const params: Record<string, string> = { type: 'get_all_messages' };
        if (planId) params['planId'] = planId;
        const data = await this.jsonpRequest<GASResponse>(params);
        if (data.success && data.messages && data.messages.length > 0) {
          localStorage.setItem(this.MESSAGES_STORAGE_KEY, JSON.stringify(data.messages));
          if (this.useFirebase) {
            for (const m of data.messages) {
              this.firebaseApi.saveWish(m).catch(() => {});
            }
          }
          return this.enrichWishesWithLikes(data.messages);
        }
      } catch (err) {
        console.warn('Could not fetch online messages, loading local cache', err);
      }
    }

    const cached = localStorage.getItem(this.MESSAGES_STORAGE_KEY);
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return this.enrichWishesWithLikes(parsed);
        }
      } catch (e) {}
    }

    const now = Date.now();
    const defaults: GuestWish[] = [
      {
        id: 'wish-001',
        planId: 'plan_hl_engagement_2026',
        title: 'ឯកឧត្តម',
        name: 'ជា សុផារ៉ា',
        rsvp: 'yes',
        note: 'សូមប្រសិទ្ធិពរជ័យ សិរីសួស្តី ជ័យមង្គល វិបុលសុខ មហាប្រសើរ ជូនដល់គូស្វាមីភរិយាថ្មី ឱ្យស្រឡាញ់គ្នាដល់ចាស់កោងខ្នង!',
        timestamp: new Date(now - 1000 * 60 * 25).toISOString(),
        side: 'groom',
        likes: 18
      },
      {
        id: 'wish-002',
        planId: 'plan_hl_engagement_2026',
        title: 'លោកជំទាវ',
        name: 'ម៉ែន សំអាន',
        rsvp: 'yes',
        note: 'សូមឱ្យចំណងអាពាហ៍ពិពាហ៍នេះពោរពេញដោយសុភមង្គល រកទទួលទានមានបាន ត្រជាក់ត្រជុំដូចទឹកអង្គរ!',
        timestamp: new Date(now - 1000 * 60 * 120).toISOString(),
        side: 'bride',
        likes: 24
      },
      {
        id: 'wish-004',
        planId: 'plan_hl_engagement_2026',
        title: 'កញ្ញា',
        name: 'សុខ គីមហុង',
        rsvp: 'yes',
        note: 'រីករាយថ្ងៃភ្ជាប់ពាក្យមិត្តសម្លាញ់! សមគ្នាខ្លាំងណាស់ សុំឱ្យកាន់ដៃគ្នាជារៀងរហូតណា៎ ❤️✨',
        timestamp: new Date(now - 1000 * 60 * 360).toISOString(),
        side: 'bride',
        likes: 15
      },
      {
        id: 'wish-005',
        planId: 'plan_hl_engagement_2026',
        title: 'លោក',
        name: 'រ៉េត វ៉ាន់ដា',
        rsvp: 'no',
        note: 'ជាប់ភារកិច្ចនៅភ្នំពេញ មិនអាចទៅចូលរួមផ្ទាល់បានទេ ជូនពរពីចម្ងាយឱ្យគូស្វាមីថ្មីជួបតែសេចក្តីសុខចម្រើន!',
        timestamp: new Date(now - 1000 * 60 * 60 * 18).toISOString(),
        side: 'groom',
        likes: 9
      },
      {
        id: 'wish-006',
        planId: 'plan_hl_engagement_2026',
        title: 'សម្លាញ់',
        name: 'ប៊ុន រ៉ុង',
        rsvp: 'yes',
        note: 'ចាំជួបគ្នាថ្ងៃអាទិត្យ ញ៉ាំឱ្យសប្បាយ! ជូនពរឱ្យមានកូនប្រុសស្រីពេញផ្ទះ ឆាប់ៗនេះ!',
        timestamp: new Date(now - 1000 * 60 * 60 * 28).toISOString(),
        side: 'groom',
        likes: 12
      },
      {
        id: 'wish-008',
        planId: 'plan_hl_engagement_2026',
        title: 'អ្នកស្រី',
        name: 'លី ស្រីមុំ',
        rsvp: 'yes',
        note: 'សូមជូនពរឱ្យមានសុភមង្គល និងទ្រព្យសម្បត្តិហូរហៀរ ជោគជ័យគ្រប់ភារកិច្ចទាំងក្នុងគ្រួសារ និងការងារ!',
        timestamp: new Date(now - 1000 * 60 * 60 * 48).toISOString(),
        side: 'bride',
        likes: 11
      }
    ];

    localStorage.setItem(this.MESSAGES_STORAGE_KEY, JSON.stringify(defaults));
    return this.enrichWishesWithLikes(defaults);
  }

  /**
   * Add a new wish directly
   */
  async addWish(payload: GuestWish): Promise<GuestWish> {
    const now = new Date().toISOString();
    const newWish: GuestWish = {
      id: payload.id || 'wish_' + Date.now(),
      planId: payload.planId,
      title: payload.title || '',
      name: payload.name.trim(),
      rsvp: payload.rsvp || 'yes',
      note: payload.note.trim(),
      timestamp: payload.timestamp || now,
      side: payload.side || 'both',
      likes: payload.likes ?? 1
    };

    const cached = localStorage.getItem(this.MESSAGES_STORAGE_KEY);
    let list: GuestWish[] = [];
    if (cached) {
      try { list = JSON.parse(cached); } catch (e) {}
    }
    if (!list.length) {
      list = await this.getAllMessages();
    }
    list.unshift(newWish);
    localStorage.setItem(this.MESSAGES_STORAGE_KEY, JSON.stringify(list));

    if (this.useFirebase) {
      this.firebaseApi.saveWish(newWish).catch(() => {});
    }

    if (this.useSheets) {
      try {
        await this.postRequest({
          type: 'rsvp',
          gid: newWish.id,
          planId: newWish.planId,
          title: newWish.title,
          name: newWish.name,
          rsvp: newWish.rsvp,
          pax: 1,
          note: newWish.note,
          side: newWish.side,
          likes: newWish.likes
        });
      } catch (e) {}
    }

    return newWish;
  }

  private enrichWishesWithLikes(wishes: GuestWish[]): GuestWish[] {
    const likesMap = this.getLikesMap();
    return wishes.map((w, idx) => {
      const key = w.id || w.gid || `${w.name}_${w.timestamp || idx}`;
      const savedLikes = likesMap[key];
      return {
        ...w,
        id: w.id || w.gid || key,
        likes: savedLikes !== undefined ? savedLikes : (w.likes ?? 0)
      };
    });
  }

  getLikesMap(): Record<string, number> {
    try {
      const raw = localStorage.getItem('hl_wishes_likes_map');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  getUserLikedSet(): Set<string> {
    try {
      const raw = localStorage.getItem('hl_user_liked_wishes');
      return raw ? new Set(JSON.parse(raw)) : new Set();
    } catch {
      return new Set();
    }
  }

  toggleWishLike(wishId: string, currentCount: number): { likes: number; liked: boolean } {
    const likedSet = this.getUserLikedSet();
    const likesMap = this.getLikesMap();
    const isLiked = likedSet.has(wishId);

    let nextCount = currentCount;
    if (isLiked) {
      likedSet.delete(wishId);
      nextCount = Math.max(0, currentCount - 1);
    } else {
      likedSet.add(wishId);
      nextCount = currentCount + 1;
    }

    likesMap[wishId] = nextCount;
    localStorage.setItem('hl_wishes_likes_map', JSON.stringify(likesMap));
    localStorage.setItem('hl_user_liked_wishes', JSON.stringify(Array.from(likedSet)));

    const cached = localStorage.getItem(this.MESSAGES_STORAGE_KEY);
    if (cached) {
      try {
        const list: GuestWish[] = JSON.parse(cached);
        const target = list.find(w => (w.id || w.gid || w.name) === wishId);
        if (target) {
          target.likes = nextCount;
          localStorage.setItem(this.MESSAGES_STORAGE_KEY, JSON.stringify(list));
        }
      } catch (e) {}
    }

    if (this.useFirebase) {
      this.firebaseApi.updateWishLikes(wishId, nextCount).catch(() => {});
    }
    if (this.useSheets) {
      this.postRequest({
        type: 'update_wish_likes',
        gid: wishId,
        likes: nextCount
      }).catch(() => {});
    }

    return { likes: nextCount, liked: !isLiked };
  }

  saveGuestsToStorage(guests: Guest[]): void {
    try {
      localStorage.setItem(this.GUESTS_STORAGE_KEY, JSON.stringify(guests));
    } catch (e) {
      console.warn('Error saving guests to storage', e);
    }
  }

  /**
   * Add new guest to Firebase, Google Sheet & cache
   */
  async addGuest(payload: {
    gid?: string;
    planId?: string;
    title?: string;
    name: string;
    phone?: string;
    url?: string;
    is_invited?: string;
    message?: string;
    side?: string;
    tableId?: string;
    pax?: string | number;
    rsvp?: string;
  }): Promise<string> {
    const gid = payload.gid || 'G' + Date.now();
    const guestData = {
      ...payload,
      gid,
      url: payload.url || `https://engagement.loemheng.com/?gid=${gid}`,
      is_invited: payload.is_invited || 'no',
      side: payload.side || 'groom',
      tableId: payload.tableId || '',
      pax: payload.pax !== undefined ? payload.pax : 1,
      rsvp: payload.rsvp || 'pending'
    };

    const cached = localStorage.getItem(this.GUESTS_STORAGE_KEY);
    let list: Guest[] = [];
    if (cached) {
      try { list = JSON.parse(cached); } catch (e) {}
    }
    const newGuest: Guest = {
      gid,
      planId: guestData.planId,
      title: guestData.title || '',
      name: guestData.name,
      phone: guestData.phone || '',
      url: guestData.url,
      qr_generated: 'no',
      is_invited: guestData.is_invited,
      message: guestData.message || '',
      generated: false,
      side: guestData.side,
      tableId: guestData.tableId,
      pax: guestData.pax,
      rsvp: guestData.rsvp
    };
    list.unshift(newGuest);
    this.saveGuestsToStorage(list);

    if (this.useFirebase) {
      this.firebaseApi.saveGuest(newGuest).catch(() => {});
    }
    if (this.useSheets) {
      await this.postRequest({
        type: 'add_guest',
        ...guestData
      });
    }

    return gid;
  }

  /**
   * Delete guest from Firebase, Google Sheet & cache
   */
  async deleteGuest(gid: string): Promise<boolean> {
    const cached = localStorage.getItem(this.GUESTS_STORAGE_KEY);
    if (cached) {
      try {
        const list: Guest[] = JSON.parse(cached);
        const filtered = list.filter(g => g.gid !== gid);
        this.saveGuestsToStorage(filtered);
      } catch (e) {}
    }

    if (this.useFirebase) {
      this.firebaseApi.deleteGuest(gid).catch(() => {});
    }
    if (this.useSheets) {
      return this.postRequest({
        type: 'delete_guest',
        gid
      });
    }
    return true;
  }

  /**
   * Update guest information in Firebase, Google Sheet & cache
   */
  async updateGuest(gid: string, data: Partial<Guest>): Promise<boolean> {
    const cached = localStorage.getItem(this.GUESTS_STORAGE_KEY);
    if (cached) {
      try {
        const list: Guest[] = JSON.parse(cached);
        const idx = list.findIndex(g => g.gid === gid);
        if (idx >= 0) {
          list[idx] = { ...list[idx], ...data };
          this.saveGuestsToStorage(list);
        }
      } catch (e) {}
    }

    if (this.useFirebase) {
      this.firebaseApi.updateGuest(gid, data).catch(() => {});
    }
    if (this.useSheets) {
      return this.postRequest({
        type: 'update_guest',
        gid,
        ...data
      });
    }
    return true;
  }

  async updateGuestRSVP(gid: string, rsvp: string, pax?: number | string): Promise<boolean> {
    const patch: Partial<Guest> = { rsvp };
    if (pax !== undefined) {
      patch.pax = pax;
    }
    return this.updateGuest(gid, patch);
  }

  async batchUpdateInvited(gids: string[], is_invited: boolean): Promise<boolean> {
    const flag = is_invited ? 'yes' : 'no';
    const cached = localStorage.getItem(this.GUESTS_STORAGE_KEY);
    if (cached) {
      try {
        const list: Guest[] = JSON.parse(cached);
        const set = new Set(gids);
        list.forEach(g => {
          if (set.has(g.gid)) g.is_invited = flag;
        });
        this.saveGuestsToStorage(list);
      } catch (e) {}
    }
    if (this.useFirebase) {
      this.firebaseApi.batchPatchGuests(gids, { is_invited: flag }).catch(() => {});
    }
    if (this.useSheets) {
      return this.postRequest({
        type: 'batch_patch_guests',
        gids,
        patch: { is_invited: flag }
      });
    }
    return true;
  }

  async batchAssignTable(gids: string[], tableId: string): Promise<boolean> {
    const cached = localStorage.getItem(this.GUESTS_STORAGE_KEY);
    if (cached) {
      try {
        const list: Guest[] = JSON.parse(cached);
        const set = new Set(gids);
        list.forEach(g => {
          if (set.has(g.gid)) g.tableId = tableId;
        });
        this.saveGuestsToStorage(list);
      } catch (e) {}
    }
    if (this.useFirebase) {
      this.firebaseApi.batchPatchGuests(gids, { tableId }).catch(() => {});
    }
    if (this.useSheets) {
      return this.postRequest({
        type: 'batch_patch_guests',
        gids,
        patch: { tableId }
      });
    }
    return true;
  }

  async batchAssignSide(gids: string[], side: string): Promise<boolean> {
    const cached = localStorage.getItem(this.GUESTS_STORAGE_KEY);
    if (cached) {
      try {
        const list: Guest[] = JSON.parse(cached);
        const set = new Set(gids);
        list.forEach(g => {
          if (set.has(g.gid)) g.side = side;
        });
        this.saveGuestsToStorage(list);
      } catch (e) {}
    }
    if (this.useFirebase) {
      this.firebaseApi.batchPatchGuests(gids, { side }).catch(() => {});
    }
    if (this.useSheets) {
      return this.postRequest({
        type: 'batch_patch_guests',
        gids,
        patch: { side }
      });
    }
    return true;
  }

  async batchDeleteGuests(gids: string[]): Promise<boolean> {
    const set = new Set(gids);
    const cached = localStorage.getItem(this.GUESTS_STORAGE_KEY);
    if (cached) {
      try {
        const list: Guest[] = JSON.parse(cached);
        const filtered = list.filter(g => !set.has(g.gid));
        this.saveGuestsToStorage(filtered);
      } catch (e) {}
    }
    for (const gid of gids) {
      if (this.useFirebase) {
        this.firebaseApi.deleteGuest(gid).catch(() => {});
      }
      if (this.useSheets) {
        this.postRequest({ type: 'delete_guest', gid }).catch(() => {});
      }
    }
    return true;
  }

  async updateGenerated(gid: string, generated: boolean): Promise<boolean> {
    const flag = generated ? 'yes' : 'no';
    const cached = localStorage.getItem(this.GUESTS_STORAGE_KEY);
    if (cached) {
      try {
        const list: Guest[] = JSON.parse(cached);
        const idx = list.findIndex(g => g.gid === gid);
        if (idx >= 0) {
          list[idx].qr_generated = flag;
          list[idx].generated = generated;
          localStorage.setItem(this.GUESTS_STORAGE_KEY, JSON.stringify(list));
        }
      } catch (e) {}
    }

    if (this.useFirebase) {
      this.firebaseApi.updateGuest(gid, { qr_generated: flag, generated }).catch(() => {});
    }
    if (this.useSheets) {
      return this.postRequest({
        type: 'update_generated',
        gid,
        generated
      });
    }
    return true;
  }

  async updateInvited(gid: string, is_invited: boolean): Promise<boolean> {
    const flag = is_invited ? 'yes' : 'no';
    const cached = localStorage.getItem(this.GUESTS_STORAGE_KEY);
    if (cached) {
      try {
        const list: Guest[] = JSON.parse(cached);
        const idx = list.findIndex(g => g.gid === gid);
        if (idx >= 0) {
          list[idx].is_invited = flag;
          localStorage.setItem(this.GUESTS_STORAGE_KEY, JSON.stringify(list));
        }
      } catch (e) {}
    }

    if (this.useFirebase) {
      this.firebaseApi.updateGuest(gid, { is_invited: flag }).catch(() => {});
    }
    if (this.useSheets) {
      return this.postRequest({
        type: 'update_invited',
        gid,
        is_invited
      });
    }
    return true;
  }

  async updateGuestMessage(gid: string, message: string): Promise<boolean> {
    if (this.useFirebase) {
      this.firebaseApi.updateGuest(gid, { message }).catch(() => {});
    }
    if (this.useSheets) {
      return this.postRequest({
        type: 'update_message',
        gid,
        message
      });
    }
    return true;
  }

  async copyMessageToGuests(message: string, guestIds: string[]): Promise<boolean> {
    if (this.useSheets) {
      return this.postRequest({
        type: 'copy_message_to_guests',
        message,
        guests: guestIds
      });
    }
    return true;
  }

  async batchUpdateMessage(message?: string, guestIds?: string[], force: boolean = false): Promise<boolean> {
    if (this.useSheets) {
      return this.postRequest({
        type: 'batch_update_message',
        message,
        guests: guestIds,
        force
      });
    }
    return true;
  }

  async updateDefaultMessage(message: string): Promise<boolean> {
    if (this.useSheets) {
      return this.postRequest({
        type: 'update_default_message',
        message
      });
    }
    return true;
  }

  async getDefaultMessage(): Promise<string> {
    if (this.useSheets) {
      try {
        const data = await this.jsonpRequest<GASResponse>({ type: 'get_default_message' });
        if (data.success && data.defaultMessage) {
          return data.defaultMessage;
        }
      } catch (e) {}
    }
    return `សួស្តី {title} {name}! 

សូមគោរពអញ្ជើញ ចូលរួមជាភ្ញៀវកិត្តយសក្នុងពិធីសិរីមង្គលពីធីភ្ជាប់ពាក្យ របស់យើងខ្ញុំ 🥂💍👰♀️🤵♂️

💌 ធៀបអេឡិចត្រូនិច https://engagement.loemheng.com/?gid={gid}

🗓️ ថ្ងៃទី១ ខែមីនា ឆ្នាំ២០២៦

📌 ទីតាំងកម្មវិធី : គេហដ្ឋានខាងស្រី ភូមិអន្លង់ពីរ ឃុំត្រពាំងធំ ស្រុកប្រាសាទបាគង ខេត្ដសៀមរាប

📍 Google Map: https://maps.app.goo.gl/9e1QWZQr4gvRi6U17

ជួបគ្នាថ្ងៃអាទិត្យ សូមអរគុណ ។ 🙏🏻`;
  }

  async checkRsvp(gid: string): Promise<{ attendance: string; pax: string; note: string } | null> {
    if (this.useFirebase) {
      const g = await this.firebaseApi.getGuest(gid);
      if (g && g.rsvp && g.rsvp !== 'pending') {
        return {
          attendance: String(g.rsvp),
          pax: String(g.pax || '0'),
          note: String(g.note || '')
        };
      }
    }
    if (this.useSheets) {
      try {
        const data = await this.jsonpRequest<any>({ type: 'check_rsvp', gid });
        if (data.success && data.rsvp) {
          return data.rsvp;
        }
      } catch (e) {}
    }
    return null;
  }

  // ==========================================================================
  // 2. PLANS ("/plans" & "Plans" tab)
  // ==========================================================================

  async getPlans(): Promise<EventPlan[] | null> {
    if (this.useFirebase) {
      const fbPlans = await this.firebaseApi.getPlans();
      if (fbPlans && fbPlans.length > 0) {
        return fbPlans;
      }
    }
    if (this.useSheets) {
      try {
        const res = await this.jsonpRequest<{ success: boolean; plans?: EventPlan[] }>({ type: 'get_plans' });
        if (res.success && Array.isArray(res.plans) && res.plans.length > 0) {
          if (this.useFirebase) {
            for (const p of res.plans) {
              this.firebaseApi.savePlan(p).catch(() => {});
            }
          }
          return res.plans;
        }
      } catch (e) {
        console.warn('Could not fetch plans from Google Sheet', e);
      }
    }
    return null;
  }

  async savePlan(plan: EventPlan): Promise<boolean> {
    if (this.useFirebase) {
      this.firebaseApi.savePlan(plan).catch(() => {});
    }
    if (this.useSheets) {
      return this.postRequest({
        type: 'save_plan',
        plan
      });
    }
    return true;
  }

  async deletePlanFromSheet(planId: string): Promise<boolean> {
    if (this.useFirebase) {
      this.firebaseApi.deletePlan(planId).catch(() => {});
    }
    if (this.useSheets) {
      return this.postRequest({
        type: 'delete_plan',
        planId
      });
    }
    return true;
  }

  // ==========================================================================
  // 3. GIFTS LEDGER ("/gifts" & "Gifts" tab)
  // ==========================================================================

  async getGifts(planId?: string): Promise<WeddingGift[] | null> {
    if (this.useFirebase) {
      const fbGifts = await this.firebaseApi.getGifts(planId);
      if (fbGifts && fbGifts.length > 0) {
        return fbGifts;
      }
    }
    if (this.useSheets) {
      try {
        const params: Record<string, string> = { type: 'get_gifts' };
        if (planId) params['planId'] = planId;
        const res = await this.jsonpRequest<{ success: boolean; gifts?: WeddingGift[] }>(params);
        if (res.success && Array.isArray(res.gifts)) {
          if (this.useFirebase) {
            for (const g of res.gifts) {
              this.firebaseApi.saveGift(g).catch(() => {});
            }
          }
          return res.gifts;
        }
      } catch (e) {
        console.warn('Could not fetch gifts from Google Sheet', e);
      }
    }
    return null;
  }

  async saveGift(gift: WeddingGift): Promise<boolean> {
    if (this.useFirebase) {
      this.firebaseApi.saveGift(gift).catch(() => {});
    }
    if (this.useSheets) {
      return this.postRequest({
        type: 'save_gift',
        gift
      });
    }
    return true;
  }

  async deleteGiftFromSheet(id: string): Promise<boolean> {
    if (this.useFirebase) {
      this.firebaseApi.deleteGift(id).catch(() => {});
    }
    if (this.useSheets) {
      return this.postRequest({
        type: 'delete_gift',
        id
      });
    }
    return true;
  }

  // ==========================================================================
  // 4. BUDGET ("/budget_items", "/budget_categories" & "Budget" tabs)
  // ==========================================================================

  async getBudget(planId: string): Promise<{ items: BudgetItem[]; categories: BudgetCategory[] } | null> {
    if (this.useFirebase) {
      const fbBudget = await this.firebaseApi.getBudget(planId);
      if (fbBudget && (fbBudget.items.length > 0 || fbBudget.categories.length > 0)) {
        return fbBudget;
      }
    }
    if (this.useSheets) {
      try {
        const res = await this.jsonpRequest<{
          success: boolean;
          items?: BudgetItem[];
          categories?: BudgetCategory[];
        }>({ type: 'get_budget', planId });
        if (res.success) {
          const items = res.items || [];
          const categories = res.categories || [];
          if (this.useFirebase) {
            for (const item of items) {
              this.firebaseApi.saveBudgetItem(planId, item).catch(() => {});
            }
            if (categories.length > 0) {
              this.firebaseApi.saveBudgetCategories(planId, categories).catch(() => {});
            }
          }
          return { items, categories };
        }
      } catch (e) {
        console.warn('Could not fetch budget from Google Sheet', e);
      }
    }
    return null;
  }

  async saveBudgetItem(planId: string, item: BudgetItem): Promise<boolean> {
    if (this.useFirebase) {
      this.firebaseApi.saveBudgetItem(planId, item).catch(() => {});
    }
    if (this.useSheets) {
      return this.postRequest({
        type: 'save_budget_item',
        planId,
        item
      });
    }
    return true;
  }

  async deleteBudgetItemFromSheet(id: string): Promise<boolean> {
    if (this.useFirebase) {
      this.firebaseApi.deleteBudgetItem(id).catch(() => {});
    }
    if (this.useSheets) {
      return this.postRequest({
        type: 'delete_budget_item',
        id
      });
    }
    return true;
  }

  async saveBudgetCategories(planId: string, categories: BudgetCategory[]): Promise<boolean> {
    if (this.useFirebase) {
      this.firebaseApi.saveBudgetCategories(planId, categories).catch(() => {});
    }
    if (this.useSheets) {
      return this.postRequest({
        type: 'save_budget_categories',
        planId,
        categories
      });
    }
    return true;
  }

  // ==========================================================================
  // 5. PLANNING ("/planning/{planId}" & "Planning" tab)
  // ==========================================================================

  async getPlanning(planId: string): Promise<PlanningSheetData | null> {
    if (this.useFirebase) {
      const fbPlanning = await this.firebaseApi.getPlanning(planId);
      if (fbPlanning) {
        return fbPlanning;
      }
    }
    if (this.useSheets) {
      try {
        const res = await this.jsonpRequest<{
          success: boolean;
          planning?: PlanningSheetData | null;
        }>({ type: 'get_planning', planId });
        if (res.success && res.planning) {
          if (this.useFirebase) {
            this.firebaseApi.savePlanning(planId, {
              timeline: res.planning.timeline || undefined,
              checklist: res.planning.checklist || undefined,
              vendors: res.planning.vendors || undefined,
              seating: res.planning.seating || undefined
            }).catch(() => {});
          }
          return res.planning;
        }
      } catch (e) {
        console.warn('Could not fetch planning data from Google Sheet', e);
      }
    }
    return null;
  }

  async savePlanning(
    planId: string,
    patch: {
      timeline?: TimelineEvent[];
      checklist?: ChecklistItem[];
      vendors?: VendorContact[];
      seating?: TableSeating[];
    }
  ): Promise<boolean> {
    if (this.useFirebase) {
      this.firebaseApi.savePlanning(planId, patch).catch(() => {});
    }
    if (this.useSheets) {
      return this.postRequest({
        type: 'save_planning',
        planId,
        ...patch
      });
    }
    return true;
  }

  // ==========================================================================
  // 6. USERS ("/users/{userId}" & "Users" tab)
  // ==========================================================================

  async getUsers(): Promise<User[] | null> {
    if (this.useFirebase) {
      const fbUsers = await this.firebaseApi.getUsers();
      if (fbUsers && fbUsers.length > 0) {
        return fbUsers;
      }
    }
    if (this.useSheets) {
      try {
        const res = await this.jsonpRequest<{ success: boolean; users?: User[] }>({ type: 'get_users' });
        if (res.success && Array.isArray(res.users) && res.users.length > 0) {
          if (this.useFirebase) {
            for (const u of res.users) {
              this.firebaseApi.saveUser(u).catch(() => {});
            }
          }
          return res.users;
        }
      } catch (e) {
        console.warn('Could not fetch users from Google Sheet', e);
      }
    }
    return null;
  }

  async saveUser(user: User): Promise<boolean> {
    if (this.useFirebase) {
      this.firebaseApi.saveUser(user).catch(() => {});
    }
    if (this.useSheets) {
      return this.postRequest({
        type: 'save_user',
        user
      });
    }
    return true;
  }

  // ==========================================================================
  // PRIVATE TRANSPORT HELPERS (POST & JSONP)
  // ==========================================================================

  private async postRequest(payload: any): Promise<boolean> {
    try {
      await fetch(this.baseUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });
      return true;
    } catch (err) {
      console.error('GAS POST Error:', err);
      return false;
    }
  }

  private jsonpRequest<T>(params: Record<string, string>): Promise<T> {
    return new Promise((resolve, reject) => {
      const callbackName = 'ng_jsonp_' + Math.round(1000000 * Math.random()) + '_' + Date.now();
      const queryParams = new URLSearchParams({ ...params, callback: callbackName });
      const script = document.createElement('script');
      script.src = `${this.baseUrl}?${queryParams.toString()}`;

      (window as any)[callbackName] = (data: T) => {
        cleanup();
        resolve(data);
      };

      script.onerror = (err) => {
        cleanup();
        reject(err);
      };

      const timer = setTimeout(() => {
        cleanup();
        reject(new Error('JSONP Timeout'));
      }, 10000);

      const cleanup = () => {
        clearTimeout(timer);
        delete (window as any)[callbackName];
        if (script.parentNode) {
          script.parentNode.removeChild(script);
        }
      };

      document.body.appendChild(script);
    });
  }
}
