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
      nameKm: 'គំរូប្រពៃណីមាសខ្មែរ (Royal Gold)',
      nameEn: 'Khmer Traditional Royal Gold',
      tier: 'free',
      priceUSD: 0,
      previewImg: 'assets/images/og-cover.png',
      descriptionKm: 'ក្បាច់ខ្មែរបុរាណពណ៌មាស អក្សរមូលខ្មែរ និងសាច់ក្រណាត់ពណ៌ឈាមជ្រូកស័ក្តិសមសម្រាប់ពិធីភ្ជាប់ពាក្យ និងមង្គលការប្រពៃណីខ្មែរ',
      descriptionEn: 'Traditional Khmer golden kbach ornaments, Khmer Muol Light calligraphy, and deep burgundy royal tones',
      themeClass: 'theme-royal-gold',
      palette: {
        primary: '#f5b80f',
        secondary: '#7a1523',
        background: '#1a080d',
        cardBg: 'rgba(38, 10, 18, 0.95)',
        text: '#f8fafc',
        accent: '#fde68a'
      },
      features: ['ក្បាច់ខ្មែរមាសបុរាណ', 'រាប់ថយក្រោយជាលេខខ្មែរ', 'ចាក់ភ្លេង & វីដេអូបុរាណ', 'KHQR ដុល្លារ/រៀល']
    },
    {
      id: 'floral-romance',
      nameKm: 'គំរូមនោសញ្ចេតនាផ្កាកុលាប (Pastel Rose)',
      nameEn: 'Floral Romance & Pastel Rose',
      tier: 'free',
      priceUSD: 0,
      previewImg: 'assets/images/qr-code-cover.png',
      descriptionKm: 'រចនាបថបែបផ្កាស្រស់ពណ៌ផ្កាឈូកទន់ភ្លន់ លាយជាមួយពណ៌មាសស្រាល រ៉ូមែនទិក និងទាក់ទាញ',
      descriptionEn: 'Soft blush pink floral patterns, champagne gold accents, modern clean romantic typography',
      themeClass: 'theme-floral-romance',
      palette: {
        primary: '#e11d48',
        secondary: '#fda4af',
        background: '#2a0814',
        cardBg: 'rgba(48, 12, 24, 0.95)',
        text: '#fff1f2',
        accent: '#fbcfe8'
      },
      features: ['ផ្កាតុបតែងបែបទំនើប', 'កាតអញ្ជើញពណ៌ផ្កាឈូក', 'អក្សរទន់ភ្លន់រ៉ូមែនទិក', 'ប៊ូតុងចុចបែបកញ្ចក់រលោង']
    },
    {
      id: 'modern-luxury',
      nameKm: 'គំរូប្រណីតទំនើប (Modern Luxury)',
      nameEn: 'Minimalist Modern Luxury',
      tier: 'free',
      priceUSD: 0,
      previewImg: 'assets/images/hl-engaged-countdown.png',
      descriptionKm: 'ភាពប្រណីតបែបសម័យថ្មី ពណ៌បៃតងត្បូងមរកត កាត់ជាមួយមាស និងបន្ទាត់ស៊ុមស្តើងផ្ចិតផ្ចង់',
      descriptionEn: 'Contemporary luxury aesthetic with deep emerald accents, champagne borders, and clean minimalist lines',
      themeClass: 'theme-modern-luxury',
      palette: {
        primary: '#10b981',
        secondary: '#064e3b',
        background: '#041710',
        cardBg: 'rgba(6, 36, 26, 0.95)',
        text: '#ecfdf5',
        accent: '#6ee7b7'
      },
      features: ['រចនាបថត្បូងមរកតទំនើប', 'ស៊ុមមាសស្តើងឆើតឆាយ', 'សមស្របសម្រាប់សណ្ឋាគារ', 'ទម្រង់ឆ្លើយតបងាយស្រួល']
    },
    {
      id: 'angkor-celestial',
      nameKm: 'គំរូព្រះបរមរាជវាំងមហានគរ (Royal Angkor Palace)',
      nameEn: 'Royal Angkor Palace & Celestial Gold',
      tier: 'premium',
      priceUSD: 19,
      previewImg: 'assets/images/hl-engaged-cover.png',
      descriptionKm: 'កម្រិតពិសេស VIP: ចលនារលកពន្លឺ 3D មាសចែងចាំង ភ្លេងប្រពៃណីពិណពាទ្យ និងផ្ទាំងបើកសំបុត្រមានចលនា 3D',
      descriptionEn: 'VIP Luxury Edition: 3D shimmering gold foil, traditional Pinpeat ambient audio, animated 3D envelope opening',
      themeClass: 'theme-angkor-celestial',
      palette: {
        primary: '#fbbf24',
        secondary: '#92400e',
        background: '#1c1304',
        cardBg: 'rgba(38, 26, 8, 0.95)',
        text: '#fffbeb',
        accent: '#fef3c7'
      },
      features: ['ចលនាបើកសំបុត្រ 3D ពិសេស', 'ឡូហ្គោអក្សរកាត់គូស្នេហ៍ 3D', 'ចម្រៀងពិណពាទ្យ VIP', 'ទាញយកប័ណ្ណអញ្ជើញកម្រិត 4K']
    },
    {
      id: 'diamond-elegance',
      nameKm: 'គំរូពេជ្រចរណៃប្រណីត (Diamond Crystal Elegance)',
      nameEn: 'Diamond Crystal Elegance',
      tier: 'premium',
      priceUSD: 29,
      previewImg: 'assets/images/og-cover.png',
      descriptionKm: 'កម្រិតអភិជន: រចនាបថគ្រាប់ពេជ្រភ្លឺផ្លេកៗ បែបពិធីមង្គលការអន្តរជាតិ និងកម្រងរូបថត Pre-wedding 3D',
      descriptionEn: 'Elite Couture Edition: Diamond crystal particle effects, 3D interactive photo gallery, live guestbook',
      themeClass: 'theme-diamond-elegance',
      palette: {
        primary: '#38bdf8',
        secondary: '#0284c7',
        background: '#081a28',
        cardBg: 'rgba(10, 32, 50, 0.95)',
        text: '#f0f9ff',
        accent: '#bae6fd'
      },
      features: ['ចលនាគ្រាប់ពេជ្រចែងចាំង', 'កម្រងរូបថត Pre-wedding 3D', 'ប្រព័ន្ធ RSVP ផ្ញើសារ SMS', 'ទំព័រគូស្នេហ៍ពិសេស']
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
    const stored = localStorage.getItem(this.STORAGE_UNLOCKED_TEMPLATES);
    if (stored) {
      try {
        return new Set(JSON.parse(stored));
      } catch (e) {}
    }
    return new Set(['khmer-royal-gold', 'floral-romance', 'modern-luxury']);
  }
}
