export type EventType = 'engagement' | 'wedding' | 'anniversary' | 'ceremony';

export interface CeremonyAgendaItem {
  time: string;
  titleKm: string;
  descKm: string;
  icon: string;
}

export interface TemplateCustomization {
  primaryColor?: string;
  secondaryColor?: string;
  fontFamily?: string;
  musicUrl?: string;
  musicTitle?: string;
  introVideoUrl?: string;
  backgroundVideoUrl?: string;
  khqrUsdImg?: string;
  khqrKhrImg?: string;
  agendaItems?: CeremonyAgendaItem[];
  dressCode?: string;
  contactPhone?: string;
  accountName?: string;
  bankNumber?: string;
  welcomeMessage?: string;
  banquetTime?: string;
  hashtag?: string;
  coupleNameDisplay?: 'artwork' | 'calligraphy';
  galleryPhotos?: string[];
  mapImageUrl?: string;
  groomFatherTitle?: string;
  groomMotherTitle?: string;
  brideFatherTitle?: string;
  brideMotherTitle?: string;
}

export interface EventPlan {
  id: string;
  userId: string;
  title: string;
  eventType: EventType;
  date: string; // YYYY-MM-DD
  time: string; // e.g. "08:00"
  lunarDate?: string;
  location: string;
  googleMapsUrl?: string;

  // Couple Info
  brideName: string;
  groomName: string;
  groomParents: {
    father: string;
    mother: string;
  };
  brideParents: {
    father: string;
    mother: string;
  };

  // Template & Customization
  templateId: string; // 'khmer-royal-gold', 'floral-romance', 'modern-luxury', etc.
  customization: TemplateCustomization;

  // Financial
  targetBudgetUSD: number;

  createdAt: string;
}
