import { Injectable } from '@angular/core';
import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import {
  Auth,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getAuth,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup
} from 'firebase/auth';
import {
  Firestore,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch
} from 'firebase/firestore';
import { environment } from '../../../environments/environment';
import { BudgetCategory, BudgetItem } from '../models/budget.model';
import { WeddingGift } from '../models/gift.model';
import { Guest, GuestWish, RSVPPayload } from '../models/guest.model';
import { EventPlan } from '../models/plan.model';
import { ChecklistItem, TableSeating, TimelineEvent, VendorContact } from '../models/planning.model';
import { User } from '../models/user.model';
import { PlanningSheetData } from './gas-api.service';

@Injectable({
  providedIn: 'root'
})
export class FirebaseApiService {
  private readonly app: FirebaseApp;
  private readonly db: Firestore;
  private readonly auth: Auth;
  private authPromise: Promise<void> | null = null;

  constructor() {
    const existing = getApps();
    this.app = existing.length > 0 ? existing[0] : initializeApp(environment.firebaseConfig);
    this.db = getFirestore(this.app);
    this.auth = getAuth(this.app);
  }

  /**
   * Ensure client has a valid Firebase Auth session (anonymous or signed-in user)
   * so Firestore security rules (`request.auth != null`) succeed.
   */
  async ensureAuthenticated(): Promise<void> {
    // On page load Firebase restores a saved session asynchronously; wait for it, otherwise an
    // early write goes out unauthenticated (and a needless new anonymous user gets created).
    await this.auth.authStateReady();
    if (this.auth.currentUser) return;
    if (!this.authPromise) {
      this.authPromise = signInAnonymously(this.auth)
        .then(() => {})
        .catch(err => {
          console.warn('Firebase anonymous sign-in warning:', err);
        })
        .finally(() => {
          this.authPromise = null;
        });
    }
    return this.authPromise;
  }

  async signInWithEmail(email: string, password: string): Promise<string | null> {
    try {
      const cred = await signInWithEmailAndPassword(this.auth, email, password);
      return cred.user.uid;
    } catch {
      return null;
    }
  }

  async registerWithEmail(email: string, password: string): Promise<string | null> {
    try {
      const cred = await createUserWithEmailAndPassword(this.auth, email, password);
      return cred.user.uid;
    } catch {
      return null;
    }
  }

  async signInWithGooglePopup(): Promise<{
    uid: string;
    email: string;
    name: string;
    avatarUrl: string;
  } | null> {
    try {
      const provider = new GoogleAuthProvider();
      const cred = await signInWithPopup(this.auth, provider);
      return {
        uid: cred.user.uid,
        email: cred.user.email || '',
        name: cred.user.displayName || '',
        avatarUrl: cred.user.photoURL || ''
      };
    } catch (e) {
      console.warn('Google popup sign-in failed or closed', e);
      return null;
    }
  }

  private cleanUndefined<T extends Record<string, any>>(obj: T): T {
    const cleaned: any = {};
    for (const [k, v] of Object.entries(obj)) {
      if (v !== undefined) {
        cleaned[k] = v;
      }
    }
    return cleaned;
  }

  // ==========================================================================
  // 1. GUESTS & WISHES ("/guests" & "/wishes")
  // ==========================================================================

  async getAllGuests(planId?: string): Promise<Guest[] | null> {
    try {
      const colRef = collection(this.db, 'guests');
      const snap = await getDocs(colRef);
      const list: Guest[] = [];
      snap.forEach(d => {
        const g = d.data() as Guest;
        // Skip stub docs (e.g. an open/RSVP tracked for an unknown gid) that carry no guest name
        if (!this.isRealGuest(g)) return;
        if (!planId || g.planId === planId || (!g.planId && planId === 'plan_hl_engagement_2026')) {
          list.push(g);
        }
      });
      return list;
    } catch (e) {
      console.warn('Firestore getAllGuests error:', e);
      return null;
    }
  }

  async getGuest(gid: string): Promise<Guest | null> {
    try {
      const snap = await getDoc(doc(this.db, 'guests', gid));
      if (!snap.exists()) return null;
      const g = snap.data() as Guest;
      return this.isRealGuest(g) ? g : null;
    } catch (e) {
      console.warn('Firestore getGuest error:', e);
      return null;
    }
  }

  private isRealGuest(g: Partial<Guest> | undefined | null): g is Guest {
    return !!g && typeof g.name === 'string' && g.name.trim().length > 0;
  }

  async saveGuest(guest: Guest): Promise<boolean> {
    try {
      await this.ensureAuthenticated();
      const payload = this.cleanUndefined({
        ...guest,
        gid: String(guest.gid),
        name: guest.name || 'ភ្ញៀវកិត្តិយស',
        pax: Number(guest.pax ?? 1)
      });
      await setDoc(doc(this.db, 'guests', String(guest.gid)), payload, { merge: true });
      return true;
    } catch (e) {
      console.warn('Firestore saveGuest error:', e);
      return false;
    }
  }

  async updateGuest(gid: string, patch: Partial<Guest>): Promise<boolean> {
    try {
      await this.ensureAuthenticated();
      const cleaned = this.cleanUndefined({
        ...patch,
        gid: String(gid)
      });
      if (cleaned.pax !== undefined) {
        cleaned.pax = Number(cleaned.pax);
      }
      await setDoc(doc(this.db, 'guests', String(gid)), cleaned, { merge: true });
      return true;
    } catch (e) {
      console.warn('Firestore updateGuest error:', e);
      return false;
    }
  }

  async deleteGuest(gid: string): Promise<boolean> {
    try {
      await this.ensureAuthenticated();
      await deleteDoc(doc(this.db, 'guests', String(gid)));
      return true;
    } catch (e) {
      console.warn('Firestore deleteGuest error:', e);
      return false;
    }
  }

  async batchPatchGuests(gids: string[], patch: Partial<Guest>): Promise<boolean> {
    try {
      await this.ensureAuthenticated();
      const batch = writeBatch(this.db);
      const cleaned = this.cleanUndefined(patch);
      for (const gid of gids) {
        batch.set(doc(this.db, 'guests', String(gid)), { gid: String(gid), ...cleaned }, { merge: true });
      }
      await batch.commit();
      return true;
    } catch (e) {
      console.warn('Firestore batchPatchGuests error:', e);
      return false;
    }
  }

  async submitRSVP(payload: RSVPPayload): Promise<boolean> {
    try {
      await this.ensureAuthenticated();
      const rsvpPatch = this.cleanUndefined({
        rsvp: payload.rsvp,
        pax: Number(payload.pax || 0),
        note: payload.note || '',
        timestamp: new Date().toISOString()
      });
      // Only patch an existing guest record; never create a nameless stub for an unknown gid.
      const guest = await this.getGuest(payload.gid);
      if (guest) {
        await updateDoc(doc(this.db, 'guests', String(payload.gid)), rsvpPatch);
      }

      if (payload.note && payload.note.trim()) {
        await this.saveWish({
          // Known guests keep one wish per gid; anonymous visitors each get their own wish
          id: guest ? String(payload.gid) : `${payload.gid}_${Date.now()}`,
          gid: String(payload.gid),
          planId: payload.planId || guest?.planId || 'plan_hl_engagement_2026',
          title: guest?.title || '',
          name: guest?.name || 'ភ្ញៀវកិត្តិយស',
          rsvp: payload.rsvp,
          note: payload.note.trim(),
          timestamp: new Date().toISOString(),
          side: guest?.side || 'both',
          likes: 1
        });
      }
      return true;
    } catch (e) {
      console.warn('Firestore submitRSVP error:', e);
      return false;
    }
  }

  async trackOpen(gid: string): Promise<void> {
    try {
      await this.ensureAuthenticated();
      // updateDoc fails when the doc is missing, so unknown gids never create stub guests.
      await updateDoc(doc(this.db, 'guests', String(gid)), { opened_at: new Date().toISOString() });
    } catch {}
  }

  async getAllMessages(planId?: string): Promise<GuestWish[] | null> {
    try {
      const snap = await getDocs(collection(this.db, 'wishes'));
      const wishes: GuestWish[] = [];
      snap.forEach(d => {
        const w = d.data() as GuestWish;
        if (!planId || w.planId === planId || (!w.planId && planId === 'plan_hl_engagement_2026')) {
          wishes.push(w);
        }
      });
      wishes.sort((a, b) => {
        const tA = a.timestamp ? new Date(a.timestamp).getTime() : 0;
        const tB = b.timestamp ? new Date(b.timestamp).getTime() : 0;
        return tB - tA;
      });
      return wishes;
    } catch (e) {
      console.warn('Firestore getAllMessages error:', e);
      return null;
    }
  }

  async saveWish(wish: GuestWish): Promise<boolean> {
    try {
      await this.ensureAuthenticated();
      const wishId = String(wish.id || wish.gid || 'wish_' + Date.now());
      const cleaned = this.cleanUndefined({
        id: wishId,
        gid: wish.gid || wishId,
        planId: wish.planId || 'plan_hl_engagement_2026',
        title: wish.title || '',
        name: wish.name || 'ភ្ញៀវកិត្តិយស',
        rsvp: wish.rsvp || 'yes',
        note: wish.note || '',
        timestamp: wish.timestamp || new Date().toISOString(),
        side: wish.side || 'both',
        likes: Number(wish.likes ?? 1)
      });
      await setDoc(doc(this.db, 'wishes', wishId), cleaned, { merge: true });
      return true;
    } catch (e) {
      console.warn('Firestore saveWish error:', e);
      return false;
    }
  }

  async updateWishLikes(wishId: string, likes: number): Promise<boolean> {
    try {
      await this.ensureAuthenticated();
      await setDoc(doc(this.db, 'wishes', String(wishId)), { likes: Number(likes) }, { merge: true });
      return true;
    } catch (e) {
      console.warn('Firestore updateWishLikes error:', e);
      return false;
    }
  }

  // ==========================================================================
  // 2. PLANS ("/plans/{planId}")
  // ==========================================================================

  async getPlans(): Promise<EventPlan[] | null> {
    try {
      const snap = await getDocs(collection(this.db, 'plans'));
      const list: EventPlan[] = [];
      snap.forEach(d => list.push(d.data() as EventPlan));
      return list;
    } catch (e) {
      console.warn('Firestore getPlans error:', e);
      return null;
    }
  }

  async savePlan(plan: EventPlan): Promise<boolean> {
    try {
      await this.ensureAuthenticated();
      const cleaned = this.cleanUndefined({
        ...plan,
        targetBudgetUSD: Number(plan.targetBudgetUSD || 0)
      });
      await setDoc(doc(this.db, 'plans', plan.id), cleaned, { merge: true });
      return true;
    } catch (e) {
      console.warn('Firestore savePlan error:', e);
      return false;
    }
  }

  async deletePlan(planId: string): Promise<boolean> {
    try {
      await this.ensureAuthenticated();
      await deleteDoc(doc(this.db, 'plans', planId));
      return true;
    } catch (e) {
      console.warn('Firestore deletePlan error:', e);
      return false;
    }
  }

  // ==========================================================================
  // 3. GIFTS ("/gifts/{giftId}")
  // ==========================================================================

  async getGifts(planId?: string): Promise<WeddingGift[] | null> {
    try {
      await this.ensureAuthenticated();
      const colRef = collection(this.db, 'gifts');
      const q = planId ? query(colRef, where('planId', '==', planId)) : colRef;
      const snap = await getDocs(q);
      const list: WeddingGift[] = [];
      snap.forEach(d => list.push(d.data() as WeddingGift));
      return list;
    } catch (e) {
      console.warn('Firestore getGifts error:', e);
      return null;
    }
  }

  // ---------------------------------------------------------------- Live gift display (second screen)

  /**
   * Listen to the live guest-screen document of a plan (`gift_displays/{planId}`).
   * Returns a function that stops listening.
   */
  watchGiftDisplay(planId: string, onData: (data: Record<string, any> | null) => void): () => void {
    let unsubscribe: (() => void) | null = null;
    let stopped = false;
    this.ensureAuthenticated().then(() => {
      if (stopped) return;
      unsubscribe = onSnapshot(
        doc(this.db, 'gift_displays', planId),
        snap => onData(snap.exists() ? snap.data() : null),
        err => console.warn('Firestore gift display listener error:', err)
      );
    });
    return () => {
      stopped = true;
      unsubscribe?.();
    };
  }

  /** Merge fields into the live guest-screen document of a plan. */
  async updateGiftDisplay(planId: string, patch: Record<string, any>): Promise<boolean> {
    try {
      await this.ensureAuthenticated();
      const cleaned = this.cleanUndefined({ ...patch, planId, updatedAt: new Date().toISOString() });
      await setDoc(doc(this.db, 'gift_displays', planId), cleaned, { merge: true });
      return true;
    } catch (e) {
      console.warn('Firestore gift display update error:', e);
      return false;
    }
  }

  async saveGift(gift: WeddingGift): Promise<boolean> {
    try {
      await this.ensureAuthenticated();
      const cleaned = this.cleanUndefined({
        ...gift,
        amountUSD: Number(gift.amountUSD || 0),
        amountKHR: Number(gift.amountKHR || 0),
        thanked: Boolean(gift.thanked)
      });
      await setDoc(doc(this.db, 'gifts', gift.id), cleaned, { merge: true });
      return true;
    } catch (e) {
      console.warn('Firestore saveGift error:', e);
      return false;
    }
  }

  async deleteGift(id: string): Promise<boolean> {
    try {
      await this.ensureAuthenticated();
      await deleteDoc(doc(this.db, 'gifts', id));
      return true;
    } catch (e) {
      console.warn('Firestore deleteGift error:', e);
      return false;
    }
  }

  // ==========================================================================
  // 4. BUDGET ("/budget_items/{itemId}" & "/budget_categories/{planId}")
  // ==========================================================================

  async getBudget(planId: string): Promise<{ items: BudgetItem[]; categories: BudgetCategory[] } | null> {
    try {
      await this.ensureAuthenticated();
      const itemsQuery = query(collection(this.db, 'budget_items'), where('planId', '==', planId));
      const itemsSnap = await getDocs(itemsQuery);
      const items: BudgetItem[] = [];
      itemsSnap.forEach(d => items.push(d.data() as BudgetItem));

      const catSnap = await getDoc(doc(this.db, 'budget_categories', planId));
      const categories: BudgetCategory[] = catSnap.exists()
        ? ((catSnap.data()['categories'] as BudgetCategory[]) || [])
        : [];

      return { items, categories };
    } catch (e) {
      console.warn('Firestore getBudget error:', e);
      return null;
    }
  }

  async saveBudgetItem(planId: string, item: BudgetItem): Promise<boolean> {
    try {
      await this.ensureAuthenticated();
      const cleaned = this.cleanUndefined({
        ...item,
        planId,
        estimatedUSD: Number(item.estimatedUSD || 0),
        actualUSD: Number(item.actualUSD || 0),
        paidUSD: Number(item.paidUSD || 0)
      });
      await setDoc(doc(this.db, 'budget_items', item.id), cleaned, { merge: true });
      return true;
    } catch (e) {
      console.warn('Firestore saveBudgetItem error:', e);
      return false;
    }
  }

  async deleteBudgetItem(id: string): Promise<boolean> {
    try {
      await this.ensureAuthenticated();
      await deleteDoc(doc(this.db, 'budget_items', id));
      return true;
    } catch (e) {
      console.warn('Firestore deleteBudgetItem error:', e);
      return false;
    }
  }

  async saveBudgetCategories(planId: string, categories: BudgetCategory[]): Promise<boolean> {
    try {
      await this.ensureAuthenticated();
      await setDoc(
        doc(this.db, 'budget_categories', planId),
        {
          id: planId,
          planId,
          categories: categories.map(c => this.cleanUndefined(c)),
          updatedAt: new Date().toISOString()
        },
        { merge: true }
      );
      return true;
    } catch (e) {
      console.warn('Firestore saveBudgetCategories error:', e);
      return false;
    }
  }

  // ==========================================================================
  // 5. PLANNING ("/planning/{planId}")
  // ==========================================================================

  async getPlanning(planId: string): Promise<PlanningSheetData | null> {
    try {
      await this.ensureAuthenticated();
      const snap = await getDoc(doc(this.db, 'planning', planId));
      return snap.exists() ? (snap.data() as PlanningSheetData) : null;
    } catch (e) {
      console.warn('Firestore getPlanning error:', e);
      return null;
    }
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
    try {
      await this.ensureAuthenticated();
      const cleaned = this.cleanUndefined({
        planId,
        ...patch,
        updatedAt: new Date().toISOString()
      });
      await setDoc(doc(this.db, 'planning', planId), cleaned, { merge: true });
      return true;
    } catch (e) {
      console.warn('Firestore savePlanning error:', e);
      return false;
    }
  }

  // ==========================================================================
  // 6. USERS ("/users/{userId}")
  // ==========================================================================

  async getUsers(): Promise<User[] | null> {
    try {
      await this.ensureAuthenticated();
      const snap = await getDocs(collection(this.db, 'users'));
      const list: User[] = [];
      snap.forEach(d => list.push(d.data() as User));
      return list;
    } catch (e) {
      console.warn('Firestore getUsers error:', e);
      return null;
    }
  }

  async saveUser(user: User): Promise<boolean> {
    try {
      await this.ensureAuthenticated();
      const cleaned = this.cleanUndefined({
        ...user,
        maxEvents: Number(user.maxEvents || 3)
      });
      await setDoc(doc(this.db, 'users', user.id), cleaned, { merge: true });
      return true;
    } catch (e) {
      console.warn('Firestore saveUser error:', e);
      return false;
    }
  }
}
