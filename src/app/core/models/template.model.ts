export type TemplateTier = 'free' | 'premium';

export interface ThemePalette {
  primary: string;
  secondary: string;
  background: string;
  cardBg: string;
  text: string;
  accent: string;
}

export interface InvitationTemplate {
  id: string;
  nameKm: string;
  nameEn: string;
  tier: TemplateTier;
  priceUSD: number; // 0 for free, e.g. 19 for premium
  previewImg: string;
  descriptionKm: string;
  descriptionEn: string;
  themeClass: string;
  palette: ThemePalette;
  features: string[];
}
