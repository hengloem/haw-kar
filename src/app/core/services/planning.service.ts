import { Injectable, computed, signal } from '@angular/core';
import { ChecklistItem, ChecklistPhase, TableSeating, TimelineEvent, VendorContact } from '../models/planning.model';

@Injectable({
  providedIn: 'root'
})
export class PlanningService {
  private readonly STORAGE_TIMELINE = 'hl_engagement_timeline';
  private readonly STORAGE_CHECKLIST = 'hl_engagement_checklist';
  private readonly STORAGE_VENDORS = 'hl_engagement_vendors';
  private readonly STORAGE_SEATING = 'hl_engagement_seating';

  readonly defaultTimeline: TimelineEvent[] = [
    {
      id: 't1',
      time: '០៧:០០ ព្រឹក',
      titleKm: 'ពិធីសូត្រមន្ត ចំរើនព្រះបរិត្ត',
      titleEn: 'Monk Blessing & Chanting',
      descKm: 'និមន្តព្រះសង្ឃ ៥ អង្គ ចំរើនព្រះបរិត្ត ប្រោះព្រំទឹកមន្តសិរីសួស្តី ជ័យមង្គល',
      descEn: '5 Buddhist monks chant blessings and holy water ceremony for prosperity',
      icon: 'fa-hands-praying',
      leadPerson: 'អាចារ្យ និងព្រះសង្ឃ',
      completed: true
    },
    {
      id: 't2',
      time: '០៨:០០ ព្រឹក',
      titleKm: 'ជួបជុំភ្ញៀវកិត្តិយស & រៀបចំក្បួនហែរជំនូន',
      titleEn: 'Guest Gathering & Parade Lineup',
      descKm: 'ជួបជុំញាតិមិត្តខាងប្រុស រៀបចំថាសផ្លែឈើជំនូន និងត្រៀមក្បួនហែរ',
      descEn: 'Groom family gathers, organizes fruit trays, and lines up for the procession',
      icon: 'fa-users',
      leadPerson: 'លោកមេបា & ក្រុមអ្នកហែរ',
      completed: false
    },
    {
      id: 't3',
      time: '០៨:៣០ ព្រឹក',
      titleKm: 'ក្បួនហែរជំនូនចូលដល់គេហដ្ឋានខាងស្រី',
      titleEn: 'Arrival at Bride’s Residence',
      descKm: 'ក្បួនជំនូនមកដល់ ពិធីលាងជើងកូនកំលោះ និងទទួលស្វាគមន៍ដោយមេត្រីភាព',
      descEn: 'Procession arrives, traditional foot-washing and welcoming greetings',
      icon: 'fa-apple-whole',
      leadPerson: 'អ្នកផ្លូវខាងស្រី & កូនក្រមុំ',
      completed: false
    },
    {
      id: 't4',
      time: '០៩:០០ ព្រឹក',
      titleKm: 'ពិធីភ្ជាប់ពាក្យ & បំពាក់ចិញ្ចៀន',
      titleEn: 'Ring Exchange & Formal Engagement',
      descKm: 'ការប្រកាសពាក្យសច្ចាសិរីមង្គល និងពិធីបំពាក់ចិញ្ចៀនកូនប្រុសកូនស្រី',
      descEn: 'Formal declaration of engagement and exchange of engagement rings',
      icon: 'fa-ring',
      leadPerson: 'គូដណ្តឹង លឹម ហេង & រី គឹមលី',
      completed: false
    },
    {
      id: 't5',
      time: '០៩:៤៥ ព្រឹក',
      titleKm: 'ពិធីពិសាស្លាកំណត់ & ជូនផ្លែឈើចាស់ទុំ',
      titleEn: 'Betel Nut & Tea Serving to Elders',
      descKm: 'កូនប្រុសស្រីជូនស្លា និងផ្លែឈើដល់មាតាបិតាចាស់ទុំទាំងសងខាង',
      descEn: 'Couple presents betel, fruits, and tea to honor parents and elders',
      icon: 'fa-leaf',
      leadPerson: 'មាតាបិតាទាំងសងខាង',
      completed: false
    },
    {
      id: 't6',
      time: '១០:១៥ ព្រឹក',
      titleKm: 'ពិធីសំពះផ្ទឹម & សែនចងដៃសិរីសួស្តី',
      titleEn: 'Wrist-Tying & Knot-Tying Blessing',
      descKm: 'ញាតិមិត្តភ្ញៀវកិត្តិយសអញ្ជើញចងអំបោះក្រហម និងប្រសិទ្ធិពរជ័យសិរីសួស្តី',
      descEn: 'Guests and relatives tie red threads around couple’s wrists with blessings',
      icon: 'fa-ribbon',
      leadPerson: 'អាចារ្យ និងភ្ញៀវកិត្តិយសទាំងអស់',
      completed: false
    },
    {
      id: 't7',
      time: '១១:០០ ថ្ងៃត្រង់',
      titleKm: 'ទទួលភ្ញៀវកិត្តិយសពិសាភោជនាហារ',
      titleEn: 'Reception Banquet & Feast',
      descKm: 'អញ្ជើញភ្ញៀវពិសាអាហារថ្ងៃត្រង់ និងចែករំលែកសេចក្តីរីករាយ',
      descEn: 'Lunch banquet for all beloved guests with music and entertainment',
      icon: 'fa-utensils',
      leadPerson: 'ក្រុមចុងភៅ & ពិធីករ',
      completed: false
    },
    {
      id: 't8',
      time: '១៣:៣០ រសៀល',
      titleKm: 'ថ្លែងអំណរគុណ និងបញ្ចប់កម្មវិធី',
      titleEn: 'Closing & Appreciation',
      descKm: 'កូនកំលោះកូនក្រមុំ និងមាតាបិតាថ្លែងអំណរគុណដល់ភ្ញៀវទាំងអស់',
      descEn: 'Couple and parents deliver heartfelt thanks to guests and wrap up',
      icon: 'fa-heart',
      leadPerson: 'លឹម ហេង & រី គឹមលី',
      completed: false
    }
  ];

  readonly defaultChecklist: ChecklistItem[] = [
    // 3 Months Before
    { id: 'c1', phase: '3_months', taskKm: 'ពិនិត្យមើលថ្ងៃខែល្អជាមួយអាចារ្យ ឬព្រះសង្ឃ', taskEn: 'Consult astrologer/monk for auspicious date', priority: 'high', completed: true, dueDate: '2025-12-01' },
    { id: 'c2', phase: '3_months', taskKm: 'កំណត់ថវិកា និងចំនួនភ្ញៀវរួម', taskEn: 'Finalize overall budget & estimated guest count', priority: 'high', completed: true, dueDate: '2025-12-15' },
    { id: 'c3', phase: '3_months', taskKm: 'ជ្រើសរើស និងកុម្ម៉ង់ចិញ្ចៀនភ្ជាប់ពាក្យ', taskEn: 'Choose & purchase engagement ring pair', priority: 'high', completed: true, dueDate: '2025-12-25' },

    // 1 Month Before
    { id: 'c4', phase: '1_month', taskKm: 'កក់សំអាងការ សម្លៀកបំពាក់ និងការតុបតែងមុខ', taskEn: 'Book bridal shop, traditional attire & makeup artist', priority: 'high', completed: true, dueDate: '2026-02-01' },
    { id: 'c5', phase: '1_month', taskKm: 'កក់ក្រុមចុងភៅ និងកំណត់បញ្ជីមុខម្ហូប', taskEn: 'Book wedding banquet catering & confirm menu', priority: 'high', completed: true, dueDate: '2026-02-05' },
    { id: 'c6', phase: '1_month', taskKm: 'កក់ក្រុមថតរូប និងវីដេអូពេញកម្មវិធី', taskEn: 'Book photographers & videographers', priority: 'medium', completed: true, dueDate: '2026-02-08' },
    { id: 'c7', phase: '1_month', taskKm: 'កក់រោងមង្គល ខ្លោងទ្វារ និងផ្កាតុបតែង', taskEn: 'Book wedding tent, floral arches & backdrop', priority: 'medium', completed: true, dueDate: '2026-02-10' },

    // 1 Week Before
    { id: 'c8', phase: '1_week', taskKm: 'ផ្ញើធៀបការឌីជីថល និង QR Code ទៅភ្ញៀវទាំងអស់', taskEn: 'Send digital invitations & QR codes via Telegram/FB', priority: 'high', completed: true, dueDate: '2026-02-20' },
    { id: 'c9', phase: '1_week', taskKm: 'កុម្ម៉ង់ផ្លែឈើ ២៤ ថាស និងជ្រូកខ្វៃជំនូន', taskEn: 'Order 24 fruit trays and roast pigs for procession', priority: 'high', completed: false, dueDate: '2026-02-22' },
    { id: 'c10', phase: '1_week', taskKm: 'និមន្តព្រះសង្ឃ ៥ អង្គ និងរៀបចំចង្ហាន់ស្លាដក់', taskEn: 'Confirm 5 monks invitation and ceremony items', priority: 'high', completed: false, dueDate: '2026-02-24' },
    { id: 'c11', phase: '1_week', taskKm: 'ប្តូរបច្ច័យថ្មីៗសម្រាប់ប្រគេនព្រះសង្ឃ និងចងដៃ', taskEn: 'Prepare crisp new banknotes for monk offerings & tips', priority: 'medium', completed: false, dueDate: '2026-02-26' },

    // Day Before
    { id: 'c12', phase: 'day_before', taskKm: 'រៀបចំតុ កៅអី និងតុបតែងរោងមង្គលរួចរាល់', taskEn: 'Set up tables, chairs, and finish stage floral decor', priority: 'high', completed: false, dueDate: '2026-02-28' },
    { id: 'c13', phase: 'day_before', taskKm: 'ទទួលសម្លៀកបំពាក់ពីសំអាងការ និងសាកល្បង', taskEn: 'Pick up attire from bridal shop and final check', priority: 'high', completed: false, dueDate: '2026-02-28' },
    { id: 'c14', phase: 'day_before', taskKm: 'រៀបចំផ្លែឈើជំនូនចូលថាស និងចងបូ', taskEn: 'Decorate fruit trays with ribbons for the parade', priority: 'medium', completed: false, dueDate: '2026-02-28' },

    // Event Day
    { id: 'c15', phase: 'event_day', taskKm: 'កូនក្រមុំកូនកំលោះតុបតែងខ្លួនចាប់ពីម៉ោង ០៥:០០ ព្រឹក', taskEn: 'Bride & groom makeup & dressing starting 05:00 AM', priority: 'high', completed: false, dueDate: '2026-03-01' },
    { id: 'c16', phase: 'event_day', taskKm: 'ទទួលស្វាគមន៍ព្រះសង្ឃ និងរៀបចំចង្ហាន់ពេលព្រឹក', taskEn: 'Welcome monks and prepare morning offering', priority: 'high', completed: false, dueDate: '2026-03-01' },
    { id: 'c17', phase: 'event_day', taskKm: 'ត្រួតពិនិត្យចិញ្ចៀនភ្ជាប់ពាក្យ និងគ្រឿងអលង្ការ', taskEn: 'Keep engagement rings safely with best man/maid of honor', priority: 'high', completed: false, dueDate: '2026-03-01' },

    // Post Event
    { id: 'c18', phase: 'post_event', taskKm: 'ផ្ញើសារថ្លែងអំណរគុណដល់ភ្ញៀវទាំងអស់', taskEn: 'Send thank-you messages and wishes to guests', priority: 'medium', completed: false, dueDate: '2026-03-02' },
    { id: 'c19', phase: 'post_event', taskKm: 'ទូទាត់ប្រាក់នៅសល់ដល់ក្រុមចុងភៅ និងសំអាងការ', taskEn: 'Settle remaining balances with catering & vendors', priority: 'high', completed: false, dueDate: '2026-03-03' },
    { id: 'c20', phase: 'post_event', taskKm: 'ទទួលរូបថត និងវីដេអូពីក្រុមថត', taskEn: 'Receive full photo and video album from studio', priority: 'medium', completed: false, dueDate: '2026-03-15' }
  ];

  readonly defaultVendors: VendorContact[] = [
    {
      id: 'v1',
      categoryKm: 'សំអាងការ & សម្លៀកបំពាក់',
      categoryEn: 'Bridal Shop & Attire',
      name: 'សំអាងការ សិរីមង្គល សៀមរាប',
      contactPerson: 'អ្នកស្រី គឹមសួរ',
      phone: '012 345 678',
      telegram: '@sereymongkul_sr',
      status: 'booked',
      quotedPriceUSD: 600,
      depositUSD: 300,
      remainingUSD: 300,
      notes: 'ឈុតកូនកំលោះកូនក្រមុំ ៣ ឈុត និងសម្លៀកបំពាក់មេបា'
    },
    {
      id: 'v2',
      categoryKm: 'តុអាហារ & ចុងភៅ',
      categoryEn: 'Banquet Catering',
      name: 'ចុងភៅ មង្គលបាគង',
      contactPerson: 'លោកពូ រិទ្ធ',
      phone: '097 888 9999',
      telegram: '@mongkul_bakong',
      status: 'booked',
      quotedPriceUSD: 2100,
      depositUSD: 1000,
      remainingUSD: 1100,
      notes: 'អាហារ ១៥ តុ មុខម្ហូប ៦ មុខ និងបង្អែម'
    },
    {
      id: 'v3',
      categoryKm: 'ថតរូប & វីដេអូ',
      categoryEn: 'Photography & Cinema',
      name: 'Angkor Lens Wedding Media',
      contactPerson: 'ដារ៉ា (Photographer)',
      phone: '089 777 666',
      telegram: '@angkor_lens',
      status: 'booked',
      quotedPriceUSD: 700,
      depositUSD: 300,
      remainingUSD: 400,
      notes: 'ថតរូប 2 Cameras + 1 Video Cam + Drone Shot'
    },
    {
      id: 'v4',
      categoryKm: 'រោងផ្កា & តុបតែង',
      categoryEn: 'Floral & Venue Decor',
      name: 'Siem Reap Wedding Decor',
      contactPerson: 'កញ្ញា ម៉ាលី',
      phone: '010 222 333',
      telegram: '@sr_wedding_decor',
      status: 'booked',
      quotedPriceUSD: 900,
      depositUSD: 400,
      remainingUSD: 500,
      notes: 'រោងមង្គលពណ៌មាស ខ្លោងទ្វារផ្កាស្រស់ និងកន្លែងសំពះផ្ទឹម'
    },
    {
      id: 'v5',
      categoryKm: 'តុបតែងមុខ & ធ្វើសក់',
      categoryEn: 'Makeup & Hair Styling',
      name: 'Makeup Artist Lin',
      contactPerson: 'អ្នកនាង លីន',
      phone: '096 111 2222',
      telegram: '@lin_makeup_sr',
      status: 'booked',
      quotedPriceUSD: 250,
      depositUSD: 100,
      remainingUSD: 150,
      notes: 'មកតុបតែងផ្ទាល់នៅគេហដ្ឋានខាងស្រី ម៉ោង ០៥:០០ ព្រឹក'
    }
  ];

  readonly defaultSeating: TableSeating[] = [
    {
      id: 's1',
      tableNumber: 1,
      tableNameKm: 'តុលេខ ១៖ ចាស់ទុំ & មាតាបិតា',
      tableNameEn: 'Table 1: VIP Parents & Elders',
      capacity: 10,
      assignedGuests: ['លោក អ៊ុំ លឹម', 'អ្នកស្រី ប៊ុត សំ', 'លោក ស៊ូ រិទ្ធ', 'អ្នកស្រី ឆោម ហ៊ាក់', 'លោកតា ម៉ែន', 'លោកយាយ ស៊ឹម', 'អាចារ្យ សេង'],
      notes: 'តុមុខគេ ជិតវេទិកាភ្ជាប់ពាក្យ'
    },
    {
      id: 's2',
      tableNumber: 2,
      tableNameKm: 'តុលេខ ២៖ សាច់ញាតិខាងកូនប្រុស',
      tableNameEn: 'Table 2: Groom’s Relatives',
      capacity: 10,
      assignedGuests: ['បងប្រុស លឹម ហួរ', 'បងស្រី លឹម សុខា', 'លោកពូ លឹម ហួត', 'អ្នកមីង ចិន្តា', 'បងប្អូនជីដូនមួយ'],
      notes: 'តុខាងឆ្វេង'
    },
    {
      id: 's3',
      tableNumber: 3,
      tableNameKm: 'តុលេខ ៣៖ សាច់ញាតិខាងកូនស្រី',
      tableNameEn: 'Table 3: Bride’s Relatives',
      capacity: 10,
      assignedGuests: ['បងស្រី រី សុភា', 'បងប្រុស រី វុទ្ធី', 'លោកអ៊ុំ សុវណ្ណ', 'អ្នកមីង ផល្លា', 'សាច់ញាតិបាគង'],
      notes: 'តុខាងស្តាំ'
    },
    {
      id: 's4',
      tableNumber: 4,
      tableNameKm: 'តុលេខ ៤៖ ភ្ញៀវកិត្តិយស & ថ្នាក់ដឹកនាំ',
      tableNameEn: 'Table 4: Distinguished VIP Guests',
      capacity: 10,
      assignedGuests: ['ឯកឧត្តម ជា សុផារ៉ា', 'លោកជំទាវ ម៉ែន សំអាន', 'លោក ចាន់ សុផល', 'លោកគ្រូ ប៉ែន សំបូរ'],
      notes: 'តុពិសេស ទឹកសុទ្ធ និងភេសជ្ជៈពិសេស'
    },
    {
      id: 's5',
      tableNumber: 5,
      tableNameKm: 'តុលេខ ៥៖ មិត្តភក្តិ & មិត្តរួមការងារ',
      tableNameEn: 'Table 5: Friends & Colleagues',
      capacity: 10,
      assignedGuests: ['ប៊ុន រ៉ុង', 'សុខ គីមហុង', 'រ៉េត វ៉ាន់ដា', 'ធីតា', 'មិត្តរួមការងារ Dev Team'],
      notes: 'ក្បែរឧបករណ៍បំពងសំឡេង'
    }
  ];

  // State Signals
  readonly timeline = signal<TimelineEvent[]>(this.loadTimeline());
  readonly checklist = signal<ChecklistItem[]>(this.loadChecklist());
  readonly vendors = signal<VendorContact[]>(this.loadVendors());
  readonly seating = signal<TableSeating[]>(this.loadSeating());

  // Computed Checklist Stats
  readonly completedTasksCount = computed(() => {
    return this.checklist().filter(item => item.completed).length;
  });

  readonly totalTasksCount = computed(() => this.checklist().length);

  readonly checklistProgressPercent = computed(() => {
    const total = this.totalTasksCount();
    if (total === 0) return 0;
    return Math.round((this.completedTasksCount() / total) * 100);
  });

  // Timeline operations
  toggleTimelineEvent(id: string): void {
    this.timeline.update(events => {
      const updated = events.map(e => e.id === id ? { ...e, completed: !e.completed } : e);
      this.saveTimeline(updated);
      return updated;
    });
  }

  addTimelineEvent(event: Omit<TimelineEvent, 'id'>): void {
    const newEvent: TimelineEvent = {
      ...event,
      id: 't_' + Date.now()
    };
    this.timeline.update(events => {
      const updated = [...events, newEvent];
      this.saveTimeline(updated);
      return updated;
    });
  }

  deleteTimelineEvent(id: string): void {
    this.timeline.update(events => {
      const updated = events.filter(e => e.id !== id);
      this.saveTimeline(updated);
      return updated;
    });
  }

  // Checklist operations
  toggleChecklistItem(id: string): void {
    this.checklist.update(items => {
      const updated = items.map(item => item.id === id ? { ...item, completed: !item.completed } : item);
      this.saveChecklist(updated);
      return updated;
    });
  }

  addChecklistItem(item: Omit<ChecklistItem, 'id'>): void {
    const newItem: ChecklistItem = {
      ...item,
      id: 'c_' + Date.now()
    };
    this.checklist.update(items => {
      const updated = [...items, newItem];
      this.saveChecklist(updated);
      return updated;
    });
  }

  deleteChecklistItem(id: string): void {
    this.checklist.update(items => {
      const updated = items.filter(item => item.id !== id);
      this.saveChecklist(updated);
      return updated;
    });
  }

  // Vendor operations
  addVendor(vendor: Omit<VendorContact, 'id'>): void {
    const newVendor: VendorContact = {
      ...vendor,
      id: 'v_' + Date.now()
    };
    this.vendors.update(list => {
      const updated = [...list, newVendor];
      this.saveVendors(updated);
      return updated;
    });
  }

  updateVendor(vendor: VendorContact): void {
    this.vendors.update(list => {
      const updated = list.map(v => v.id === vendor.id ? vendor : v);
      this.saveVendors(updated);
      return updated;
    });
  }

  deleteVendor(id: string): void {
    this.vendors.update(list => {
      const updated = list.filter(v => v.id !== id);
      this.saveVendors(updated);
      return updated;
    });
  }

  // Seating operations
  addTable(table: Omit<TableSeating, 'id'>): void {
    const newTable: TableSeating = {
      ...table,
      id: 's_' + Date.now()
    };
    this.seating.update(list => {
      const updated = [...list, newTable];
      this.saveSeating(updated);
      return updated;
    });
  }

  assignGuestToTable(tableId: string, guestName: string): void {
    if (!guestName.trim()) return;
    this.seating.update(list => {
      const updated = list.map(table => {
        if (table.id === tableId && !table.assignedGuests.includes(guestName.trim())) {
          return { ...table, assignedGuests: [...table.assignedGuests, guestName.trim()] };
        }
        return table;
      });
      this.saveSeating(updated);
      return updated;
    });
  }

  removeGuestFromTable(tableId: string, guestName: string): void {
    this.seating.update(list => {
      const updated = list.map(table => {
        if (table.id === tableId) {
          return { ...table, assignedGuests: table.assignedGuests.filter(g => g !== guestName) };
        }
        return table;
      });
      this.saveSeating(updated);
      return updated;
    });
  }

  deleteTable(id: string): void {
    this.seating.update(list => {
      const updated = list.filter(t => t.id !== id);
      this.saveSeating(updated);
      return updated;
    });
  }

  // Persistence helpers
  private loadTimeline(): TimelineEvent[] {
    const data = localStorage.getItem(this.STORAGE_TIMELINE);
    if (data) {
      try { return JSON.parse(data); } catch (e) {}
    }
    return this.defaultTimeline;
  }
  private saveTimeline(items: TimelineEvent[]): void {
    localStorage.setItem(this.STORAGE_TIMELINE, JSON.stringify(items));
  }

  private loadChecklist(): ChecklistItem[] {
    const data = localStorage.getItem(this.STORAGE_CHECKLIST);
    if (data) {
      try { return JSON.parse(data); } catch (e) {}
    }
    return this.defaultChecklist;
  }
  private saveChecklist(items: ChecklistItem[]): void {
    localStorage.setItem(this.STORAGE_CHECKLIST, JSON.stringify(items));
  }

  private loadVendors(): VendorContact[] {
    const data = localStorage.getItem(this.STORAGE_VENDORS);
    if (data) {
      try { return JSON.parse(data); } catch (e) {}
    }
    return this.defaultVendors;
  }
  private saveVendors(items: VendorContact[]): void {
    localStorage.setItem(this.STORAGE_VENDORS, JSON.stringify(items));
  }

  private loadSeating(): TableSeating[] {
    const data = localStorage.getItem(this.STORAGE_SEATING);
    if (data) {
      try { return JSON.parse(data); } catch (e) {}
    }
    return this.defaultSeating;
  }
  private saveSeating(items: TableSeating[]): void {
    localStorage.setItem(this.STORAGE_SEATING, JSON.stringify(items));
  }
}
