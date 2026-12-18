export interface TimelineEvent {
  id: string;
  time: string;
  titleKm: string;
  titleEn: string;
  descKm: string;
  descEn: string;
  icon: string;
  leadPerson?: string;
  completed: boolean;
  notes?: string;
  tag?: string;
}

export type ChecklistPhase =
  | '3_months'
  | '1_month'
  | '1_week'
  | 'day_before'
  | 'event_day'
  | 'post_event';

export interface ChecklistItem {
  id: string;
  phase: ChecklistPhase;
  taskKm: string;
  taskEn: string;
  priority: 'high' | 'medium' | 'low';
  completed: boolean;
  dueDate?: string;
  assignedTo?: string;
  notes?: string;
}

export interface VendorContact {
  id: string;
  categoryKm: string;
  categoryEn: string;
  name: string;
  contactPerson: string;
  phone: string;
  telegram?: string;
  status: 'inquired' | 'booked' | 'completed';
  quotedPriceUSD: number;
  depositUSD: number;
  remainingUSD: number;
  notes?: string;
}

export interface TableSeating {
  id: string;
  tableNumber: number;
  tableNameKm: string;
  tableNameEn: string;
  capacity: number;
  assignedGuests: string[]; // List of guest names
  notes?: string;
  category?: 'vip' | 'groom_family' | 'bride_family' | 'friends' | 'colleagues' | 'general' | string;
}
