import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { GASResponse, Guest, GuestWish, RSVPPayload } from '../models/guest.model';

@Injectable({
  providedIn: 'root'
})
export class GasApiService {
  private readonly baseUrl = `${environment.gasScriptUrl}${environment.gasScriptId}${environment.gasScriptExec}`;
  private readonly GUESTS_STORAGE_KEY = 'hl_engagement_guests_cache';
  private readonly MESSAGES_STORAGE_KEY = 'hl_engagement_messages_cache';

  // Sample mock guests for offline/demo reliability
  private readonly defaultMockGuests: Guest[] = [
    { gid: '001', title: 'ឯកឧត្តម', name: 'ជា សុផារ៉ា', rsvp: 'yes', pax: 2, note: 'សូមជូនពរឱ្យគូស្វាមីភរិយាថ្មីមានសុភមង្គលជានិរន្តរ៍!', qr_generated: 'yes', generated: true },
    { gid: '002', title: 'លោកជំទាវ', name: 'ម៉ែន សំអាន', rsvp: 'yes', pax: 2, note: 'សូមឱ្យស្រឡាញ់គ្នារហូតដល់ចាស់កោងខ្នង!', qr_generated: 'yes', generated: true },
    { gid: '003', title: 'លោក', name: 'ចាន់ សុផល', rsvp: 'pending', pax: 1, note: '', qr_generated: 'no', generated: false },
    { gid: '004', title: 'កញ្ញា', name: 'សុខ គីមហុង', rsvp: 'yes', pax: 1, note: 'រីករាយថ្ងៃភ្ជាប់ពាក្យ!', qr_generated: 'yes', generated: true },
    { gid: '005', title: 'លោក', name: 'រ៉េត វ៉ាន់ដា', rsvp: 'no', pax: 0, note: 'ជាប់ភារកិច្ចនៅភ្នំពេញ ជូនពរពីចម្ងាយ!', qr_generated: 'no', generated: false },
    { gid: '006', title: 'សម្លាញ់', name: 'ប៊ុន រ៉ុង', rsvp: 'yes', pax: 2, note: 'ចាំជួបគ្នាថ្ងៃអាទិត្យ ញ៉ាំឱ្យសប្បាយ!', qr_generated: 'yes', generated: true },
    { gid: '007', title: 'លោកគ្រូ', name: 'ប៉ែន សំបូរ', rsvp: 'pending', pax: 1, note: '', qr_generated: 'no', generated: false },
    { gid: '008', title: 'អ្នកស្រី', name: 'លី ស្រីមុំ', rsvp: 'yes', pax: 3, note: 'សូមឱ្យទទួលបានកូនប្រុសស្រីពេញផ្ទះ!', qr_generated: 'no', generated: false }
  ];

  /**
   * Fetch all guests via JSONP
   */
  async getAllGuests(): Promise<Guest[]> {
    try {
      const data = await this.jsonpRequest<GASResponse<Guest>>({ type: 'get_all_guest' });
      if (data.success && data.guests && data.guests.length > 0) {
        localStorage.setItem(this.GUESTS_STORAGE_KEY, JSON.stringify(data.guests));
        return data.guests;
      }
    } catch (err) {
      console.warn('Google Apps Script request failed, using cached/mock data', err);
    }

    // Fallback to local cache or default mock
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
    try {
      const data = await this.jsonpRequest<GASResponse<Guest>>({ type: 'get', gid });
      if (data.success && data.guest) {
        return data.guest;
      }
    } catch (err) {
      console.warn('Could not fetch guest online, checking local cache', err);
    }

    const guests = await this.getAllGuests();
    return guests.find(g => g.gid === gid) || null;
  }

  /**
   * Submit RSVP
   */
  async submitRSVP(payload: RSVPPayload): Promise<boolean> {
    try {
      await fetch(this.baseUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      return true;
    } catch (err) {
      console.error('Error submitting RSVP:', err);
      return false;
    }
  }

  /**
   * Track invitation open
   */
  trackOpen(gid: string): void {
    if (!gid) return;
    try {
      fetch(this.baseUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'open', gid })
      }).catch(e => console.warn('Open tracking error', e));
    } catch (e) {}
  }

  /**
   * Fetch all guest wishes / messages
   */
  async getAllMessages(): Promise<GuestWish[]> {
    try {
      const data = await this.jsonpRequest<GASResponse>({ type: 'get_all_messages' });
      if (data.success && data.messages) {
        localStorage.setItem(this.MESSAGES_STORAGE_KEY, JSON.stringify(data.messages));
        return data.messages;
      }
    } catch (err) {
      console.warn('Could not fetch online messages, loading local cache', err);
    }

    const cached = localStorage.getItem(this.MESSAGES_STORAGE_KEY);
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch (e) {}
    }

    // Default wishes from mock guests
    return this.defaultMockGuests
      .filter(g => !!g.note && g.note.trim() !== '')
      .map(g => ({
        title: g.title,
        name: g.name || '',
        rsvp: g.rsvp,
        note: g.note || '',
        timestamp: new Date().toISOString()
      }));
  }

  /**
   * Add new guest to Google Sheet
   */
  async addGuest(payload: { gid?: string; title?: string; name: string; url?: string; is_invited?: string; message?: string }): Promise<string> {
    const gid = payload.gid || 'G' + Date.now();
    const guestData = {
      ...payload,
      gid,
      url: payload.url || `https://engagement.loemheng.com/?gid=${gid}`,
      is_invited: payload.is_invited || 'yes'
    };

    // Optimistically update local cache
    const cached = localStorage.getItem(this.GUESTS_STORAGE_KEY);
    let list: Guest[] = [];
    if (cached) {
      try { list = JSON.parse(cached); } catch (e) {}
    }
    const newGuest: Guest = {
      gid,
      title: guestData.title || '',
      name: guestData.name,
      url: guestData.url,
      qr_generated: 'no',
      is_invited: guestData.is_invited,
      message: guestData.message || '',
      generated: false
    };
    list.unshift(newGuest);
    localStorage.setItem(this.GUESTS_STORAGE_KEY, JSON.stringify(list));

    // Send to Google Apps Script
    await this.postRequest({
      type: 'add_guest',
      ...guestData
    });

    return gid;
  }

  /**
   * Delete guest from Google Sheet
   */
  async deleteGuest(gid: string): Promise<boolean> {
    // Update local cache
    const cached = localStorage.getItem(this.GUESTS_STORAGE_KEY);
    if (cached) {
      try {
        const list: Guest[] = JSON.parse(cached);
        const filtered = list.filter(g => g.gid !== gid);
        localStorage.setItem(this.GUESTS_STORAGE_KEY, JSON.stringify(filtered));
      } catch (e) {}
    }

    return this.postRequest({
      type: 'delete_guest',
      gid
    });
  }

  /**
   * Update guest information in Google Sheet
   */
  async updateGuest(gid: string, data: { title?: string; name?: string; url?: string }): Promise<boolean> {
    // Update local cache
    const cached = localStorage.getItem(this.GUESTS_STORAGE_KEY);
    if (cached) {
      try {
        const list: Guest[] = JSON.parse(cached);
        const idx = list.findIndex(g => g.gid === gid);
        if (idx >= 0) {
          list[idx] = { ...list[idx], ...data };
          localStorage.setItem(this.GUESTS_STORAGE_KEY, JSON.stringify(list));
        }
      } catch (e) {}
    }

    return this.postRequest({
      type: 'update_guest',
      gid,
      ...data
    });
  }

  /**
   * Update QR generated status in Google Sheet
   */
  async updateGenerated(gid: string, generated: boolean): Promise<boolean> {
    const cached = localStorage.getItem(this.GUESTS_STORAGE_KEY);
    if (cached) {
      try {
        const list: Guest[] = JSON.parse(cached);
        const idx = list.findIndex(g => g.gid === gid);
        if (idx >= 0) {
          list[idx].qr_generated = generated ? 'yes' : 'no';
          list[idx].generated = generated;
          localStorage.setItem(this.GUESTS_STORAGE_KEY, JSON.stringify(list));
        }
      } catch (e) {}
    }

    return this.postRequest({
      type: 'update_generated',
      gid,
      generated
    });
  }

  /**
   * Update is_invited status in Google Sheet
   */
  async updateInvited(gid: string, is_invited: boolean): Promise<boolean> {
    const cached = localStorage.getItem(this.GUESTS_STORAGE_KEY);
    if (cached) {
      try {
        const list: Guest[] = JSON.parse(cached);
        const idx = list.findIndex(g => g.gid === gid);
        if (idx >= 0) {
          list[idx].is_invited = is_invited ? 'yes' : 'no';
          localStorage.setItem(this.GUESTS_STORAGE_KEY, JSON.stringify(list));
        }
      } catch (e) {}
    }

    return this.postRequest({
      type: 'update_invited',
      gid,
      is_invited
    });
  }

  /**
   * Update message in Google Sheet
   */
  async updateGuestMessage(gid: string, message: string): Promise<boolean> {
    return this.postRequest({
      type: 'update_message',
      gid,
      message
    });
  }

  /**
   * Copy message to selected guests in Google Sheet
   */
  async copyMessageToGuests(message: string, guestIds: string[]): Promise<boolean> {
    return this.postRequest({
      type: 'copy_message_to_guests',
      message,
      guests: guestIds
    });
  }

  /**
   * Batch update messages in Google Sheet
   */
  async batchUpdateMessage(message?: string, guestIds?: string[], force: boolean = false): Promise<boolean> {
    return this.postRequest({
      type: 'batch_update_message',
      message,
      guests: guestIds,
      force
    });
  }

  /**
   * Update default message template in Google Sheet
   */
  async updateDefaultMessage(message: string): Promise<boolean> {
    return this.postRequest({
      type: 'update_default_message',
      message
    });
  }

  /**
   * Get default template from Google Sheet
   */
  async getDefaultMessage(): Promise<string> {
    try {
      const data = await this.jsonpRequest<GASResponse>({ type: 'get_default_message' });
      if (data.success && data.defaultMessage) {
        return data.defaultMessage;
      }
    } catch (e) {}
    return `សួស្តី {title} {name}! 

សូមគោរពអញ្ជើញ ចូលរួមជាភ្ញៀវកិត្តយសក្នុងពិធីសិរីមង្គលពីធីភ្ជាប់ពាក្យ របស់យើងខ្ញុំ 🥂💍👰♀️🤵♂️

💌 ធៀបអេឡិចត្រូនិច https://engagement.loemheng.com/?gid={gid}

🗓️ ថ្ងៃទី១ ខែមីនា ឆ្នាំ២០២៦

📌 ទីតាំងកម្មវិធី : គេហដ្ឋានខាងស្រី ភូមិអន្លង់ពីរ ឃុំត្រពាំងធំ ស្រុកប្រាសាទបាគង ខេត្ដសៀមរាប

📍 Google Map: https://maps.app.goo.gl/9e1QWZQr4gvRi6U17

ជួបគ្នាថ្ងៃអាទិត្យ សូមអរគុណ ។ 🙏🏻`;
  }

  /**
   * Check RSVP status for GID
   */
  async checkRsvp(gid: string): Promise<{ attendance: string; pax: string; note: string } | null> {
    try {
      const data = await this.jsonpRequest<any>({ type: 'check_rsvp', gid });
      if (data.success && data.rsvp) {
        return data.rsvp;
      }
    } catch (e) {}
    return null;
  }

  /**
   * Private POST helper for Google Apps Script
   */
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

  /**
   * Generic JSONP helper
   */
  private jsonpRequest<T>(params: Record<string, string>): Promise<T> {
    return new Promise((resolve, reject) => {
      const callbackName = 'ng_jsonp_' + Math.round(1000000 * Math.random());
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
      }, 8000);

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
