export interface Guest {
  gid: string;
  title?: string;
  name?: string;
  opened_at?: string | null;
  rsvp?: 'yes' | 'no' | 'pending' | string;
  pax?: string | number;
  note?: string; // Guest's congratulatory wish
  message?: string; // Admin personalized message to guest
  url?: string;
  qr_generated?: string | boolean;
  is_invited?: string | boolean;
  generated?: boolean;
  timestamp?: string;
  tableId?: string;
  side?: 'groom' | 'bride' | string;
}

export interface AddGuestPayload {
  type: 'add_guest';
  gid?: string;
  title?: string;
  name: string;
  url?: string;
  is_invited?: string;
  message?: string;
}

export interface UpdateGuestPayload {
  type: 'update_guest';
  gid: string;
  title?: string;
  name?: string;
  url?: string;
}

export interface RSVPPayload {
  type: 'rsvp';
  gid: string;
  rsvp: 'yes' | 'no';
  pax: string | number;
  note: string;
}

export interface GuestWish {
  title?: string;
  name: string;
  rsvp?: string;
  note: string;
  timestamp?: string;
}

export interface GASResponse<T = any> {
  success: boolean;
  count?: number;
  guests?: T[];
  guest?: T;
  messages?: GuestWish[];
  defaultMessage?: string;
  error?: string;
  rsvp?: boolean;
}
