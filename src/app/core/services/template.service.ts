import { Injectable, signal } from '@angular/core';
import { InvitationTemplate } from '../models/template.model';

@Injectable({
  providedIn: 'root'
})
export class TemplateService {
  private readonly STORAGE_UNLOCKED_TEMPLATES = 'hl_unlocked_templates';

  readonly templates: InvitationTemplate[] = [
    {
      id: 'khmer-royal-gold',
      nameKm: 'គំរូប្រពៃណីមាសខ្មែរ (Legacy Royal Gold)',
      nameEn: 'Khmer Traditional Royal Gold (Original)',
      tier: 'free',
      priceUSD: 0,
      previewImg: 'assets/images/og-cover.png',
      descriptionKm: 'គំរូដើមប្រពៃណីខ្មែរ (500px Phone View)៖ វីដេអូផ្ទៃខាងក្រោយ និងវីដេអូបើកឆាក អក្សរមូលខ្មែរពណ៌មាស ស៊ុមក្បាច់ខ្មែរ និងរាប់ថយក្រោយ',
      descriptionEn: 'Original Legacy Khmer Engagement Template (500px Phone View): background & intro videos, Khmer Muol Light gold typography, Kbach frames, and KHQR',
      themeClass: 'theme-royal-gold',
      palette: {
        primary: '#f5b80f',
        secondary: '#1a2a4f',
        background: '#ffffff',
        cardBg: 'rgba(255, 255, 255, 0.08)',
        text: '#f5b80f',
        accent: '#43652f'
      },
      features: ['ទម្រង់ទូរស័ព្ទ (500px Phone View)', 'វីដេអូបើកឆាក & វីដេអូផ្ទៃខាងក្រោយ', 'ក្បាច់ស៊ុមខ្មែរមាសបុរាណ', 'KHQR ដុល្លារ/រៀល & សារជូនពរ']
    },
    {
      id: 'khmer-sovereign-gold',
      nameKm: 'គំរូមហាក្សត្រមាសខ្មែរ (Khmer Sovereign Gold - VIP)',
      nameEn: 'Khmer Sovereign Gold (Premium Edition)',
      tier: 'premium',
      priceUSD: 19,
      previewImg: 'assets/images/hl-engaged-cover.png',
      descriptionKm: 'គំរូប្រណីតកម្រិត VIP (500px Phone View)៖ បំផុសគំនិតពីគំរូដើម ជាមួយស្លាកឈ្មោះគូស្នេហ៍អក្សរមូលមាស Dynamic កាតកញ្ចក់ស៊ុមមាស សាលរូបភាពអនុស្សាវរីយ៍ និងវីដេអូផ្ទៃខាងក្រោយ',
      descriptionEn: 'Legacy-inspired VIP 500px Phone Template: Dynamic Khmer gold calligraphy couple lockup, luxury glass-gold cards, portrait photo gallery, and fixed background video',
      themeClass: 'theme-sovereign-gold',
      palette: {
        primary: '#f5b80f',
        secondary: '#1a2a4f',
        background: '#ffffff',
        cardBg: 'rgba(255, 255, 255, 0.25)',
        text: '#f5b80f',
        accent: '#43652f'
      },
      features: [
        'ទម្រង់ទូរស័ព្ទ (500px Phone View)',
        'ឈ្មោះគូស្នេហ៍អក្សរមូលមាស Dynamic',
        'សាលរូបភាពអនុស្សាវរីយ៍ (Photo Gallery)',
        'កាតកញ្ចក់ស៊ុមមាសប្រណីត & KHQR'
      ]
    },
    {
      id: 'angkor-celestial',
      nameKm: 'គំរូមាសអង្គរប្រពៃណី (Angkor Classic Gold)',
      nameEn: 'Angkor Classic Gold',
      tier: 'free',
      priceUSD: 0,
      previewImg: 'assets/images/hl-engaged-cover.png',
      descriptionKm: 'រចនាបថស្រដៀងគំរូដើម ជាមួយពណ៌មាសឆ្អិនឆ្អៅ និងអក្សរមូលខ្មែរបុរាណ សម្រាប់ទូរស័ព្ទដៃ (500px)',
      descriptionEn: 'Classic Khmer golden kbach styling closely matching the legacy phone layout with warm amber gold tones',
      themeClass: 'theme-angkor-celestial',
      palette: {
        primary: '#eab308',
        secondary: '#1e293b',
        background: '#ffffff',
        cardBg: 'rgba(255, 255, 255, 0.08)',
        text: '#eab308',
        accent: '#43652f'
      },
      features: ['ទម្រង់ទូរស័ព្ទ (500px Phone View)', 'ក្បាច់ខ្មែរមាសបុរាណ', 'រាប់ថយក្រោយជាលេខខ្មែរ', 'KHQR ដុល្លារ/រៀល']
    },
    {
      id: 'floral-romance',
      nameKm: 'គំរូមាសផ្កាឈូកស្រាល (Warm Rose Gold)',
      nameEn: 'Traditional Warm Rose Gold',
      tier: 'free',
      priceUSD: 0,
      previewImg: 'assets/images/qr-code-cover.png',
      descriptionKm: 'រក្សាទម្រង់ដើមទាំងស្រុងលើទូរស័ព្ទដៃ (500px) ដោយបន្ថែមពណ៌មាសលាយផ្កាឈូកទន់ភ្លន់',
      descriptionEn: 'Preserves the exact legacy phone-view layout with warm champagne gold accents',
      themeClass: 'theme-floral-romance',
      palette: {
        primary: '#f59e0b',
        secondary: '#380710',
        background: '#ffffff',
        cardBg: 'rgba(255, 255, 255, 0.08)',
        text: '#f59e0b',
        accent: '#43652f'
      },
      features: ['ទម្រង់ទូរស័ព្ទ (500px Phone View)', 'ស៊ុមក្បាច់ខ្មែរដើម', 'ចាក់ភ្លេង & វីដេអូបុរាណ', 'KHQR ដុល្លារ/រៀល']
    }
  ];

  readonly unlockedTemplates = signal<Set<string>>(this.loadUnlocked());

  isTemplateAvailable(id: string): boolean {
    const t = this.getTemplateById(id);
    if (!t) return false;
    if (t.tier === 'free') return true;
    return this.unlockedTemplates().has(id);
  }

  getTemplateById(id: string): InvitationTemplate | undefined {
    return this.templates.find(t => t.id === id);
  }

  unlockTemplate(id: string): void {
    const set = new Set(this.unlockedTemplates());
    set.add(id);
    this.unlockedTemplates.set(set);
    localStorage.setItem(this.STORAGE_UNLOCKED_TEMPLATES, JSON.stringify(Array.from(set)));
  }

  private loadUnlocked(): Set<string> {
    const baseSet = new Set(['khmer-royal-gold', 'khmer-sovereign-gold', 'angkor-celestial', 'floral-romance']);
    const stored = localStorage.getItem(this.STORAGE_UNLOCKED_TEMPLATES);
    if (stored) {
      try {
        const parsed: string[] = JSON.parse(stored);
        parsed.forEach(id => baseSet.add(id));
      } catch (e) {}
    }
    return baseSet;
  }
}
