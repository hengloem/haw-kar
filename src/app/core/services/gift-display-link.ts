/**
 * Live link between the Gifts Ledger (presenter) and the guest-facing gift display.
 *
 * Two transports run side by side:
 *  - BroadcastChannel: instant, for a display window on the same computer
 *    (e.g. dragged onto a second monitor or projector).
 *  - Firestore (`gift_displays/{planId}`), when a remote is given: for a display on
 *    another device such as a tablet, TV browser or phone.
 * The presenter's settings are also saved in localStorage, so a display that reloads
 * keeps the last settings even if the ledger is closed.
 *
 * Each thank-you carries a random key, so one that arrives over both transports is
 * shown once. Presence over Firestore is judged by when the presenter *saw* the
 * display's heartbeat change (by its own clock), so devices with different clocks still agree.
 */

export type GiftDisplayScreen = 'qr' | 'welcome';
export type GiftDisplayCurrency = 'USD' | 'KHR' | 'both';

export interface GiftDisplayState {
  screen: GiftDisplayScreen;
  currency: GiftDisplayCurrency;
  /** Show a thank-you on the display each time a gift is recorded. */
  autoThanks: boolean;
  /** Include the gift amount in the thank-you (off by default for privacy). */
  showAmount: boolean;
}

export interface GiftThanksPayload {
  id: string;
  guestTitle?: string;
  guestName: string;
  amountText: string;
  /** Unique per send; set by the link. */
  key?: string;
}

/** Firestore access the link needs; implemented by FirebaseApiService. */
export interface GiftDisplayRemote {
  watchGiftDisplay(planId: string, onData: (data: Record<string, any> | null) => void): () => void;
  updateGiftDisplay(planId: string, patch: Record<string, any>): Promise<boolean>;
}

type LinkMessage =
  | { planId: string; kind: 'hello' }
  | { planId: string; kind: 'bye' }
  | { planId: string; kind: 'state'; state: GiftDisplayState }
  | { planId: string; kind: 'thanks'; gift: GiftThanksPayload };

export const DEFAULT_GIFT_DISPLAY_STATE: GiftDisplayState = {
  screen: 'qr',
  currency: 'both',
  autoThanks: true,
  showAmount: false
};

const CHANNEL_NAME = 'haw-kar-gift-display';
/** How often a display reports in over Firestore (the presenter allows ~2.5× this). */
export const REMOTE_HEARTBEAT_MS = 20000;
const storageKey = (planId: string) => `hl_gift_display_state_${planId}`;

export function loadGiftDisplayState(planId: string): GiftDisplayState {
  try {
    const raw = localStorage.getItem(storageKey(planId));
    if (raw) return sanitizeState(JSON.parse(raw));
  } catch {}
  return { ...DEFAULT_GIFT_DISPLAY_STATE };
}

function sanitizeState(raw: any): GiftDisplayState {
  const d = DEFAULT_GIFT_DISPLAY_STATE;
  return {
    screen: raw?.screen === 'welcome' || raw?.screen === 'qr' ? raw.screen : d.screen,
    currency: ['USD', 'KHR', 'both'].includes(raw?.currency) ? raw.currency : d.currency,
    autoThanks: typeof raw?.autoThanks === 'boolean' ? raw.autoThanks : d.autoThanks,
    showAmount: typeof raw?.showAmount === 'boolean' ? raw.showAmount : d.showAmount
  };
}

export interface GiftDisplayHandlers {
  onState?: (state: GiftDisplayState) => void;
  onThanks?: (gift: GiftThanksPayload) => void;
  /** Presenter side: a display said hello (opened, reloaded or heartbeat), on this computer or another device. */
  onHello?: (via: 'local' | 'remote') => void;
  /** Presenter side: a display on this computer closed. */
  onBye?: () => void;
}

export class GiftDisplayLink {
  private channel: BroadcastChannel | null = null;
  private stopRemote: (() => void) | null = null;
  private remoteReady = false;
  private lastRemoteSeen: string | null = null;
  private lastRemoteHeartbeat = 0;
  private readonly seenThanks = new Set<string>();

  private readonly onStorage = (e: StorageEvent) => {
    if (e.key === storageKey(this.planId) && e.newValue && this.handlers.onState) {
      try {
        this.handlers.onState(sanitizeState(JSON.parse(e.newValue)));
      } catch {}
    }
  };

  constructor(
    private readonly planId: string,
    private readonly handlers: GiftDisplayHandlers,
    private readonly remote: GiftDisplayRemote | null = null
  ) {
    if (typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel(CHANNEL_NAME);
      this.channel.onmessage = (e: MessageEvent<LinkMessage>) => this.receive(e.data);
    }
    window.addEventListener('storage', this.onStorage);
    if (this.remote) {
      this.stopRemote = this.remote.watchGiftDisplay(planId, data => this.receiveRemote(data));
    }
  }

  /** Presenter: push new settings to every open display (and remember them). */
  publishState(state: GiftDisplayState): void {
    try {
      localStorage.setItem(storageKey(this.planId), JSON.stringify(state));
    } catch {}
    this.post({ planId: this.planId, kind: 'state', state });
    this.remote?.updateGiftDisplay(this.planId, { ...state });
  }

  /** Presenter: show a thank-you for a guest on the display. */
  sendThanks(gift: GiftThanksPayload): void {
    const key = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    this.seenThanks.add(key);
    this.post({ planId: this.planId, kind: 'thanks', gift: { ...gift, key } });
    if (this.remote) {
      // Firestore rejects undefined values, so only send the fields that are set.
      const thanks: Record<string, string> = {
        key,
        id: gift.id,
        guestName: gift.guestName,
        amountText: gift.amountText || '',
        at: new Date().toISOString()
      };
      if (gift.guestTitle) thanks['guestTitle'] = gift.guestTitle;
      this.remote.updateGiftDisplay(this.planId, { thanks });
    }
  }

  /** Display: announce presence (on open and as a heartbeat) so the presenter can show "connected". */
  sayHello(): void {
    this.post({ planId: this.planId, kind: 'hello' });
    if (this.remote && Date.now() - this.lastRemoteHeartbeat >= REMOTE_HEARTBEAT_MS - 500) {
      this.lastRemoteHeartbeat = Date.now();
      this.remote.updateGiftDisplay(this.planId, { displaySeenAt: new Date().toISOString() }).then(ok => {
        // Retry on the next hello (a few seconds) instead of waiting a full heartbeat period.
        if (!ok) this.lastRemoteHeartbeat = 0;
      });
    }
  }

  sayBye(): void {
    this.post({ planId: this.planId, kind: 'bye' });
  }

  close(): void {
    window.removeEventListener('storage', this.onStorage);
    this.channel?.close();
    this.channel = null;
    this.stopRemote?.();
    this.stopRemote = null;
  }

  private post(msg: LinkMessage): void {
    this.channel?.postMessage(msg);
  }

  private receive(msg: LinkMessage): void {
    if (!msg || msg.planId !== this.planId) return;
    switch (msg.kind) {
      case 'hello':
        this.handlers.onHello?.('local');
        break;
      case 'bye':
        this.handlers.onBye?.();
        break;
      case 'state':
        this.handlers.onState?.(sanitizeState(msg.state));
        break;
      case 'thanks':
        this.deliverThanks(msg.gift);
        break;
    }
  }

  private receiveRemote(data: Record<string, any> | null): void {
    const first = !this.remoteReady;
    this.remoteReady = true;
    if (!data) return;

    if (data['screen'] !== undefined) {
      const state = sanitizeState(data);
      try {
        localStorage.setItem(storageKey(this.planId), JSON.stringify(state));
      } catch {}
      this.handlers.onState?.(state);
    }

    const thanks = data['thanks'];
    if (thanks?.key) {
      if (first) {
        // A thank-you already in the document is old: don't replay it when a screen opens.
        this.seenThanks.add(thanks.key);
      } else {
        this.deliverThanks({
          key: thanks.key,
          id: String(thanks.id ?? ''),
          guestTitle: thanks.guestTitle || undefined,
          guestName: String(thanks.guestName ?? ''),
          amountText: String(thanks.amountText ?? '')
        });
      }
    }

    const seen = data['displaySeenAt'];
    if (typeof seen === 'string' && seen !== this.lastRemoteSeen) {
      this.lastRemoteSeen = seen;
      // Only a heartbeat that changes while we watch proves a display is open right now.
      if (!first) this.handlers.onHello?.('remote');
    }
  }

  private deliverThanks(gift: GiftThanksPayload): void {
    if (gift.key) {
      if (this.seenThanks.has(gift.key)) return;
      this.seenThanks.add(gift.key);
    }
    this.handlers.onThanks?.(gift);
  }
}
