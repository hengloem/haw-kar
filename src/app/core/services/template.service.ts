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
        'កាតកញ្ចក់ស៊ុមមាសប្រណីត & KHQR',
        'អក្សរមាសភ្លឺចាំងមានចលនា & ផ្កាភ្លើងមាស',
        'កាតធនាគារ ចុចចម្លងលេខគណនីបាន'
      ]
    },
    {
      id: 'angkor-celestial',
      nameKm: 'គំរូមាសអង្គររាត្រី (Angkor Night Gold)',
      nameEn: 'Angkor Night Gold',
      tier: 'free',
      priceUSD: 0,
      previewImg: 'assets/images/hl-engaged-cover.png',
      descriptionKm: 'រចនាបថប្រាសាទអង្គរពេលរាត្រី (500px)៖ ផ្ទៃខៀវចាស់ ផ្កាយភ្លឺព្រិចៗ កាតថ្មស៊ុមមាសពីរជាន់ និងអក្សរមូលមាសបុរាណ',
      descriptionEn: 'Angkor-at-night look (500px phone view): deep midnight-navy tint, twinkling stars, stone cards with double gold rules, and antique gold Muol lettering',
      themeClass: 'theme-angkor-celestial',
      palette: {
        primary: '#e9b949',
        secondary: '#f1e4c3',
        background: '#0b1428',
        cardBg: 'rgba(11, 20, 40, 0.72)',
        text: '#f1e4c3',
        accent: '#c08a2b'
      },
      features: ['ទម្រង់ទូរស័ព្ទ (500px Phone View)', 'ផ្ទៃខៀវរាត្រី & ផ្កាយភ្លឺ', 'កាតថ្មស៊ុមមាសពីរជាន់', 'KHQR ដុល្លារ/រៀល']
    },
    {
      id: 'floral-romance',
      nameKm: 'គំរូមាសផ្កាឈូកស្រាល (Warm Rose Gold)',
      nameEn: 'Warm Rose Gold',
      tier: 'free',
      priceUSD: 0,
      previewImg: 'assets/images/qr-code-cover.png',
      descriptionKm: 'រចនាបថផ្កាឈូកទន់ភ្លន់ (500px)៖ ផ្ទៃពណ៌ផ្កាឈូកស្រាល ផ្កាធ្លាក់រសាត់ៗ កាតមូលទន់ និងអក្សរពណ៌មាសផ្កាឈូក',
      descriptionEn: 'Soft blush & champagne look (500px phone view): rose-tinted background, drifting petals, rounded soft cards, and rose-gold lettering',
      themeClass: 'theme-floral-romance',
      palette: {
        primary: '#a4505f',
        secondary: '#5a1f2b',
        background: '#fff5f6',
        cardBg: 'rgba(255, 250, 251, 0.55)',
        text: '#5a1f2b',
        accent: '#e8c39e'
      },
      features: ['ទម្រង់ទូរស័ព្ទ (500px Phone View)', 'ផ្ទៃពណ៌ផ្កាឈូក & ផ្ការសាត់', 'កាតមូលទន់ភ្លន់', 'KHQR ដុល្លារ/រៀល']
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
