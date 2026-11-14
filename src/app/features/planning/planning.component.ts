import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PlanningService } from '../../core/services/planning.service';
import { ChecklistItem, ChecklistPhase, TableSeating, TimelineEvent, VendorContact } from '../../core/models/planning.model';

@Component({
  selector: 'app-planning',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="planning-page">
      <!-- Page Header -->
      <div class="page-header">
        <div class="header-content">
          <div class="title-box">
            <h1><i class="fa-solid fa-calendar-check gold-icon"></i> កាលវិភាគ &amp; ផែនការរៀបចំពិធី</h1>
            <p class="subtitle">រៀបចំកាលវិភាគពិធី បញ្ជីការងារ អ្នកផ្គត់ផ្គង់ និងតុភ្ញៀវ</p>
          </div>
          <div class="header-actions no-print">
            <button class="btn btn-secondary" (click)="printPlanning()">
              <i class="fa-solid fa-print"></i>
              <span>បោះពុម្ពកាលវិភាគ</span>
            </button>
            @if (activeTab() === 'timeline') {
              <button class="btn btn-primary" (click)="openAddTimelineModal()">
                <i class="fa-solid fa-plus"></i> បន្ថែមកាលវិភាគ
              </button>
            } @else if (activeTab() === 'checklist') {
              <button class="btn btn-primary" (click)="openAddChecklistModal()">
                <i class="fa-solid fa-plus"></i> បន្ថែមការងារ
              </button>
            } @else if (activeTab() === 'vendors') {
              <button class="btn btn-primary" (click)="openAddVendorModal()">
                <i class="fa-solid fa-plus"></i> បន្ថែមអ្នកផ្គត់ផ្គង់
              </button>
            } @else if (activeTab() === 'seating') {
              <button class="btn btn-primary" (click)="openAddTableModal()">
                <i class="fa-solid fa-plus"></i> បន្ថែមតុថ្មី
              </button>
            }
          </div>
        </div>
      </div>

      <!-- Navigation Tabs -->
      <div class="planning-nav-tabs no-print">
        <button class="nav-tab" [class.active]="activeTab() === 'timeline'" (click)="activeTab.set('timeline')">
          <i class="fa-solid fa-clock-rotate-left"></i>
          <span>របៀបវារៈប្រចាំថ្ងៃ</span>
        </button>
        <button class="nav-tab" [class.active]="activeTab() === 'checklist'" (click)="activeTab.set('checklist')">
          <i class="fa-solid fa-list-check"></i>
          <span>បញ្ជីការងារត្រូវធ្វើ</span>
          <span class="tab-badge">{{ planningService.completedTasksCount() }}/{{ planningService.totalTasksCount() }}</span>
        </button>
        <button class="nav-tab" [class.active]="activeTab() === 'vendors'" (click)="activeTab.set('vendors')">
          <i class="fa-solid fa-handshake"></i>
          <span>អ្នកផ្គត់ផ្គង់</span>
          <span class="tab-badge">{{ planningService.vendors().length }}</span>
        </button>
        <button class="nav-tab" [class.active]="activeTab() === 'seating'" (click)="activeTab.set('seating')">
          <i class="fa-solid fa-chair"></i>
          <span>រៀបចំតុទទួលភ្ញៀវ</span>
        </button>
      </div>

      <!-- TAB 1: TIMELINE (Run of Show) -->
      @if (activeTab() === 'timeline') {
        <div class="tab-content timeline-tab">
          <div class="timeline-intro glass-card">
            <div class="intro-left">
              <span class="date-badge"><i class="fa-regular fa-calendar"></i> ថ្ងៃអាទិត្យ ទី០១ ខែមីនា ឆ្នាំ២០២៦</span>
              <h2>របៀបវារៈសិរីមង្គលពិធីភ្ជាប់ពាក្យ លឹម ហេង &amp; រី គឹមលី</h2>
              <p>សូមចុចលើប្រអប់ធីក នៅពេលដំណាក់កាលនីមួយៗត្រូវបានបញ្ចប់ដោយជោគជ័យ</p>
            </div>
            <div class="intro-stats">
              <span class="stats-number">{{ getCompletedTimelineCount() }} / {{ planningService.timeline().length }}</span>
              <span class="stats-label">ដំណាក់កាលបានបញ្ចប់</span>
            </div>
          </div>

          <div class="timeline-stepper">
            @for (event of planningService.timeline(); track event.id; let idx = $index) {
              <div class="timeline-card glass-card" [class.completed]="event.completed">
                <div class="stepper-left">
                  <div class="step-circle" (click)="planningService.toggleTimelineEvent(event.id)">
                    @if (event.completed) {
                      <i class="fa-solid fa-check"></i>
                    } @else {
                      <span>{{ idx + 1 }}</span>
                    }
                  </div>
                  <div class="step-line"></div>
                </div>
                <div class="stepper-body">
                  <div class="card-top-row">
                    <div class="event-time">
                      <i class="fa-regular fa-clock"></i> {{ event.time }}
                    </div>
                    @if (event.leadPerson) {
                      <div class="lead-badge">
                        <i class="fa-solid fa-user-tag"></i> ទទួលបន្ទុក៖ {{ event.leadPerson }}
                      </div>
                    }
                  </div>
                  <h3 class="event-title" [class.line-through]="event.completed">{{ event.titleKm }}</h3>
                  <h4 class="event-title-en">{{ event.titleEn }}</h4>
                  <p class="event-desc">{{ event.descKm }}</p>
                  @if (event.notes) {
                    <div class="event-note">
                      <i class="fa-regular fa-note-sticky"></i> {{ event.notes }}
                    </div>
                  }
                </div>
                <div class="stepper-actions no-print">
                  <button class="btn-check" [class.active]="event.completed" (click)="planningService.toggleTimelineEvent(event.id)">
                    <i class="fa-solid" [ngClass]="event.completed ? 'fa-circle-check text-green' : 'fa-circle text-muted'"></i>
                    <span>{{ event.completed ? 'រួចរាល់' : 'កំណត់ថារួច' }}</span>
                  </button>
                  <button class="icon-btn delete" (click)="planningService.deleteTimelineEvent(event.id)">
                    <i class="fa-solid fa-trash-can"></i>
                  </button>
                </div>
              </div>
            }
          </div>
        </div>
      }

      <!-- TAB 2: CHECKLIST -->
      @if (activeTab() === 'checklist') {
        <div class="tab-content checklist-tab">
          <!-- Progress Card -->
          <div class="checklist-progress-card glass-card">
            <div class="progress-info">
              <h3>ដំណើរការរៀបចំការងារសរុប (Checklist Progress)</h3>
              <p>បានសម្រេច {{ planningService.completedTasksCount() }} នៃ {{ planningService.totalTasksCount() }} ការងារ</p>
            </div>
            <div class="progress-bar-container">
              <div class="progress-bar-track">
                <div class="progress-bar-fill" [style.width.%]="planningService.checklistProgressPercent()"></div>
              </div>
              <span class="progress-percent">{{ planningService.checklistProgressPercent() }}%</span>
            </div>
          </div>

          <!-- Phase Groups -->
          <div class="phase-groups">
            @for (phase of phases; track phase.key) {
              @if (getPhaseItems(phase.key).length > 0) {
                <div class="phase-card glass-card">
                  <div class="phase-header">
                    <div class="phase-title">
                      <i class="fa-solid" [ngClass]="phase.icon" [style.color]="phase.color"></i>
                      <span>{{ phase.nameKm }}</span>
                      <small class="phase-en">({{ phase.nameEn }})</small>
                    </div>
                    <span class="phase-count">
                      {{ getPhaseCompletedCount(phase.key) }} / {{ getPhaseItems(phase.key).length }}
                    </span>
                  </div>

                  <div class="tasks-list">
                    @for (task of getPhaseItems(phase.key); track task.id) {
                      <div class="task-row" [class.task-done]="task.completed">
                        <label class="task-checkbox-container">
                          <input type="checkbox" [checked]="task.completed" (change)="planningService.toggleChecklistItem(task.id)" />
                          <span class="checkmark"></span>
                        </label>
                        <div class="task-info">
                          <span class="task-text-km">{{ task.taskKm }}</span>
                          <span class="task-text-en">{{ task.taskEn }}</span>
                        </div>
                        <div class="task-meta">
                          <span class="priority-badge" [ngClass]="task.priority">
                            {{ task.priority === 'high' ? 'សំខាន់' : task.priority === 'medium' ? 'មធ្យម' : 'ទូទៅ' }}
                          </span>
                          @if (task.dueDate) {
                            <span class="due-badge"><i class="fa-regular fa-calendar"></i> {{ task.dueDate }}</span>
                          }
                          <button class="icon-btn delete no-print" (click)="planningService.deleteChecklistItem(task.id)">
                            <i class="fa-solid fa-trash-can"></i>
                          </button>
                        </div>
                      </div>
                    }
                  </div>
                </div>
              }
            }
          </div>
        </div>
      }

      <!-- TAB 3: VENDORS DIRECTORY -->
      @if (activeTab() === 'vendors') {
        <div class="tab-content vendors-tab">
          <div class="vendors-grid">
            @for (vendor of planningService.vendors(); track vendor.id) {
              <div class="vendor-card glass-card">
                <div class="vendor-header">
                  <span class="vendor-category">{{ vendor.categoryKm }}</span>
                  <span class="badge" [ngClass]="vendor.status === 'booked' ? 'badge-success' : 'badge-warning'">
                    {{ vendor.status === 'booked' ? 'បានកក់រួចរាល់' : 'កំពុងចរចា' }}
                  </span>
                </div>
                <h3 class="vendor-name">{{ vendor.name }}</h3>
                <p class="vendor-person"><i class="fa-solid fa-user"></i> {{ vendor.contactPerson }}</p>

                <div class="vendor-contact-row">
                  <a [href]="'tel:' + vendor.phone" class="contact-pill phone">
                    <i class="fa-solid fa-phone"></i> {{ vendor.phone }}
                  </a>
                  @if (vendor.telegram) {
                    <a [href]="'https://t.me/' + vendor.telegram.replace('@', '')" target="_blank" class="contact-pill telegram">
                      <i class="fa-brands fa-telegram"></i> {{ vendor.telegram }}
                    </a>
                  }
                </div>

                <div class="vendor-pricing">
                  <div class="price-item">
                    <span class="price-label">តម្លៃសរុប៖</span>
                    <span class="price-val font-bold">\${{ vendor.quotedPriceUSD }}</span>
                  </div>
                  <div class="price-item">
                    <span class="price-label">បានកក់៖</span>
                    <span class="price-val text-green">\${{ vendor.depositUSD }}</span>
                  </div>
                  <div class="price-item">
                    <span class="price-label">នៅសល់៖</span>
                    <span class="price-val text-red">\${{ vendor.remainingUSD }}</span>
                  </div>
                </div>

                @if (vendor.notes) {
                  <p class="vendor-notes"><i class="fa-regular fa-note-sticky"></i> {{ vendor.notes }}</p>
                }

                <div class="vendor-actions no-print">
                  <button class="btn btn-sm btn-outline" (click)="planningService.deleteVendor(vendor.id)">
                    <i class="fa-solid fa-trash-can"></i> លុប
                  </button>
                </div>
              </div>
            }
          </div>
        </div>
      }

      <!-- TAB 4: SEATING ARRANGEMENT -->
      @if (activeTab() === 'seating') {
        <div class="tab-content seating-tab">
          <div class="tables-grid">
            @for (table of planningService.seating(); track table.id) {
              <div class="table-card glass-card">
                <div class="table-card-top">
                  <div class="table-icon-circle">
                    <i class="fa-solid fa-chair"></i>
                  </div>
                  <div class="table-title-area">
                    <h3>{{ table.tableNameKm }}</h3>
                    <small>{{ table.tableNameEn }}</small>
                  </div>
                  <div class="capacity-pill" [class.full]="table.assignedGuests.length >= table.capacity">
                    {{ table.assignedGuests.length }} / {{ table.capacity }} កៅអី
                  </div>
                </div>

                @if (table.notes) {
                  <p class="table-notes-text"><i class="fa-solid fa-location-dot"></i> {{ table.notes }}</p>
                }

                <!-- Guests in this table -->
                <div class="assigned-guests-list">
                  <span class="section-sub">ភ្ញៀវដែលបានចាត់ចែង៖</span>
                  <div class="guest-tags">
                    @for (guestName of table.assignedGuests; track guestName) {
                      <span class="guest-tag">
                        {{ guestName }}
                        <button class="tag-remove-btn no-print" (click)="planningService.removeGuestFromTable(table.id, guestName)">
                          <i class="fa-solid fa-xmark"></i>
                        </button>
                      </span>
                    } @empty {
                      <span class="text-muted text-sm">មិនទាន់មានភ្ញៀវក្នុងតុនេះទេ</span>
                    }
                  </div>
                </div>

                <!-- Add Guest to Table input -->
                <div class="add-guest-input-row no-print">
                  <input #guestInput type="text" placeholder="បញ្ចូលឈ្មោះភ្ញៀវ..." (keyup.enter)="addGuestToTable(table.id, guestInput)" />
                  <button class="btn btn-sm btn-primary" (click)="addGuestToTable(table.id, guestInput)">
                    <i class="fa-solid fa-plus"></i> បន្ថែម
                  </button>
                </div>
              </div>
            }
          </div>
        </div>
      }
    </div>

    <!-- Modals for adding items -->
    @if (modalType()) {
      <div class="modal-overlay" (click)="closeModal()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>{{ getModalTitle() }}</h3>
            <button class="close-btn" (click)="closeModal()"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <div class="modal-body">
            <!-- Timeline Modal Form -->
            @if (modalType() === 'timeline') {
              <div class="form-group">
                <label>ម៉ោង (Time) *</label>
                <input type="text" [(ngModel)]="timelineForm.time" placeholder="ឧ. ០៩:០០ ព្រឹក" />
              </div>
              <div class="form-group">
                <label>កម្មវិធីជាភាសាខ្មែរ (Title Khmer) *</label>
                <input type="text" [(ngModel)]="timelineForm.titleKm" placeholder="ឧ. ពិធីភ្ជាប់ពាក្យ និងបំពាក់ចិញ្ចៀន" />
              </div>
              <div class="form-group">
                <label>Title English</label>
                <input type="text" [(ngModel)]="timelineForm.titleEn" placeholder="e.g. Ring Exchange Ceremony" />
              </div>
              <div class="form-group">
                <label>ការពិពណ៌នា (Description)</label>
                <textarea [(ngModel)]="timelineForm.descKm" rows="2" placeholder="ព័ត៌មានលម្អិត..."></textarea>
              </div>
              <div class="form-group">
                <label>អ្នកទទួលបន្ទុក (Lead Person)</label>
                <input type="text" [(ngModel)]="timelineForm.leadPerson" placeholder="ឧ. អាចារ្យ / លោកមេបា" />
              </div>
            }

            <!-- Checklist Modal Form -->
            @if (modalType() === 'checklist') {
              <div class="form-group">
                <label>ដំណាក់កាល (Phase) *</label>
                <select [(ngModel)]="checklistForm.phase">
                  <option value="3_months">៣ ខែមុន (3 Months Before)</option>
                  <option value="1_month">១ ខែមុន (1 Month Before)</option>
                  <option value="1_week">១ សប្តាហ៍មុន (1 Week Before)</option>
                  <option value="day_before">១ ថ្ងៃមុន (Day Before)</option>
                  <option value="event_day">ថ្ងៃកម្មវិធី (Event Day)</option>
                  <option value="post_event">ក្រោយកម្មវិធី (Post Event)</option>
                </select>
              </div>
              <div class="form-group">
                <label>កិច្ចការត្រូវធ្វើជាភាសាខ្មែរ *</label>
                <input type="text" [(ngModel)]="checklistForm.taskKm" placeholder="ឧ. និមន្តព្រះសង្ឃ ៥ អង្គ" />
              </div>
              <div class="form-group">
                <label>Task in English</label>
                <input type="text" [(ngModel)]="checklistForm.taskEn" placeholder="e.g. Invite 5 Monks" />
              </div>
              <div class="form-group">
                <label>កម្រិតសំខាន់ (Priority)</label>
                <select [(ngModel)]="checklistForm.priority">
                  <option value="high">សំខាន់បំផុត (High)</option>
                  <option value="medium">មធ្យម (Medium)</option>
                  <option value="low">ទូទៅ (Low)</option>
                </select>
              </div>
              <div class="form-group">
                <label>កាលបរិច្ឆេទកំណត់ (Due Date)</label>
                <input type="date" [(ngModel)]="checklistForm.dueDate" />
              </div>
            }

            <!-- Vendor Modal Form -->
            @if (modalType() === 'vendor') {
              <div class="form-group">
                <label>ប្រភេទសេវាកម្ម (Category) *</label>
                <input type="text" [(ngModel)]="vendorForm.categoryKm" placeholder="ឧ. សំអាងការ / តុអាហារ / ថតរូប" />
              </div>
              <div class="form-group">
                <label>ឈ្មោះអាជីវកម្ម / ហាង (Business Name) *</label>
                <input type="text" [(ngModel)]="vendorForm.name" placeholder="ឧ. សំអាងការ សិរីមង្គល" />
              </div>
              <div class="form-group">
                <label>អ្នកទំនាក់ទំនង (Contact Person)</label>
                <input type="text" [(ngModel)]="vendorForm.contactPerson" placeholder="ឈ្មោះមេការ" />
              </div>
              <div class="form-group">
                <label>លេខទូរស័ព្ទ (Phone Number) *</label>
                <input type="text" [(ngModel)]="vendorForm.phone" placeholder="012 345 678" />
              </div>
              <div class="form-group">
                <label>Telegram Handle</label>
                <input type="text" [(ngModel)]="vendorForm.telegram" placeholder="@username" />
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>តម្លៃសរុប (USD)</label>
                  <input type="number" [(ngModel)]="vendorForm.quotedPriceUSD" />
                </div>
                <div class="form-group">
                  <label>បានកក់ (USD)</label>
                  <input type="number" [(ngModel)]="vendorForm.depositUSD" />
                </div>
              </div>
            }

            <!-- Table Modal Form -->
            @if (modalType() === 'table') {
              <div class="form-group">
                <label>លេខរៀងតុ (Table Number) *</label>
                <input type="number" [(ngModel)]="tableForm.tableNumber" min="1" />
              </div>
              <div class="form-group">
                <label>ឈ្មោះតុ (ភាសាខ្មែរ) *</label>
                <input type="text" [(ngModel)]="tableForm.tableNameKm" placeholder="ឧ. តុលេខ ៦៖ ញាតិមិត្តខាងប្រុស" />
              </div>
              <div class="form-group">
                <label>ឈ្មោះតុ (English)</label>
                <input type="text" [(ngModel)]="tableForm.tableNameEn" placeholder="e.g. Table 6: Relatives" />
              </div>
              <div class="form-group">
                <label>ចំនួនកៅអី (Capacity)</label>
                <input type="number" [(ngModel)]="tableForm.capacity" min="1" />
              </div>
              <div class="form-group">
                <label>កំណត់ចំណាំទីតាំង (Notes)</label>
                <input type="text" [(ngModel)]="tableForm.notes" placeholder="ឧ. តុខាងមុខ ជិតវេទិកា" />
              </div>
            }
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="closeModal()">បោះបង់</button>
            <button class="btn btn-primary" (click)="saveModalItem()">
              <i class="fa-solid fa-floppy-disk"></i> រក្សាទុក
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .planning-page {
      width: 100%;
      max-width: 1560px;
      margin: 0;
      padding: 24px 32px 64px;
    }

    .page-header {
      margin-bottom: 24px;
      padding-bottom: 16px;
      border-bottom: 1px solid rgba(0, 0, 0, 0.06);
    }

    .header-content {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 16px;
    }

    .title-box h1 {
      font-size: 1.65rem;
      color: #380710;
      display: flex;
      align-items: center;
      gap: 12px;
      line-height: 1.25;
    }

    .subtitle {
      color: #64748b;
      font-size: 0.95rem;
      margin-top: 4px;
    }

    .gold-icon {
      color: #f5b80f;
    }

    .header-actions {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
    }

    /* Tabs */
    .planning-nav-tabs {
      display: flex;
      gap: 10px;
      border-bottom: 2px solid #e2e8f0;
      margin-bottom: 24px;
      overflow-x: auto;
      padding-bottom: 4px;
    }

    .nav-tab {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 10px 18px;
      font-size: 0.95rem;
      font-weight: 600;
      color: #475569;
      border-radius: 8px 8px 0 0;
      transition: all 0.2s ease;
      white-space: nowrap;
    }

    .nav-tab:hover {
      background: #f1f5f9;
      color: #0f172a;
    }

    .nav-tab.active {
      color: #92400e;
      border-bottom: 3px solid #f5b80f;
      background: rgba(245, 184, 15, 0.08);
      font-weight: 700;
    }

    .tab-badge {
      background: #e2e8f0;
      color: #334155;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 0.75rem;
    }

    .nav-tab.active .tab-badge {
      background: #f5b80f;
      color: #380710;
      font-weight: 700;
    }

    /* Timeline Stepper */
    .timeline-intro {
      padding: 20px;
      margin-bottom: 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 16px;
    }

    .date-badge {
      display: inline-block;
      background: rgba(245, 184, 15, 0.2);
      color: #b45309;
      font-size: 0.85rem;
      font-weight: 700;
      padding: 4px 12px;
      border-radius: 999px;
      margin-bottom: 8px;
    }

    .intro-stats {
      text-align: right;
    }

    .stats-number {
      display: block;
      font-size: 1.8rem;
      font-weight: 700;
      color: #f5b80f;
    }

    .stats-label {
      font-size: 0.85rem;
      color: #64748b;
    }

    .timeline-stepper {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .timeline-card {
      padding: 18px 20px;
      display: flex;
      gap: 16px;
      align-items: flex-start;
      transition: all 0.2s ease;
    }

    .timeline-card.completed {
      background: #f8fafc;
      border-color: #cbd5e1;
      opacity: 0.85;
    }

    .stepper-left {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
    }

    .step-circle {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      background: var(--gold-gradient);
      color: #380710;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      box-shadow: 0 4px 10px rgba(245, 184, 15, 0.4);
    }

    .timeline-card.completed .step-circle {
      background: #22c55e;
      color: #ffffff;
      box-shadow: none;
    }

    .stepper-body {
      flex: 1;
    }

    .card-top-row {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
      margin-bottom: 6px;
    }

    .event-time {
      font-size: 0.85rem;
      font-weight: 700;
      color: #b45309;
      background: #fef3c7;
      padding: 3px 10px;
      border-radius: 6px;
    }

    .lead-badge {
      font-size: 0.8rem;
      color: #475569;
      background: #f1f5f9;
      padding: 3px 10px;
      border-radius: 6px;
    }

    .event-title {
      font-size: 1.15rem;
      color: #1e293b;
      margin-bottom: 2px;
    }

    .event-title-en {
      font-size: 0.85rem;
      color: #64748b;
      margin-bottom: 8px;
    }

    .event-desc {
      font-size: 0.9rem;
      color: #334155;
    }

    .event-note {
      margin-top: 8px;
      font-size: 0.85rem;
      color: #0369a1;
      background: #e0f2fe;
      padding: 6px 12px;
      border-radius: 6px;
    }

    .line-through {
      text-decoration: line-through;
      color: #94a3b8;
    }

    .stepper-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .btn-check {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 0.85rem;
      padding: 6px 12px;
      background: #f1f5f9;
      border-radius: 6px;
      color: #334155;
    }

    /* Checklist Tab */
    .checklist-progress-card {
      padding: 16px 20px;
      margin-bottom: 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 16px;
    }

    .progress-bar-container {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 250px;
    }

    .progress-bar-track {
      flex: 1;
      height: 12px;
      background: #e2e8f0;
      border-radius: 999px;
      overflow: hidden;
    }

    .progress-bar-fill {
      height: 100%;
      background: linear-gradient(90deg, #f5b80f, #22c55e);
      border-radius: 999px;
      transition: width 0.3s ease;
    }

    .progress-percent {
      font-size: 1rem;
      font-weight: 700;
      color: #1e293b;
    }

    .phase-groups {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .phase-card {
      padding: 20px;
    }

    .phase-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid #f1f5f9;
      padding-bottom: 12px;
      margin-bottom: 14px;
    }

    .phase-title {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 1.1rem;
      font-weight: 700;
      color: #1e293b;
    }

    .phase-en {
      color: #64748b;
      font-weight: 400;
      font-size: 0.85rem;
    }

    .tasks-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .task-row {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 10px 12px;
      border-radius: 8px;
      background: #f8fafc;
      transition: all 0.15s ease;
    }

    .task-row:hover {
      background: #f1f5f9;
    }

    .task-done {
      opacity: 0.6;
    }

    .task-done .task-text-km {
      text-decoration: line-through;
    }

    .task-info {
      flex: 1;
      display: flex;
      flex-direction: column;
    }

    .task-text-km {
      font-size: 0.95rem;
      color: #1e293b;
      font-weight: 500;
    }

    .task-text-en {
      font-size: 0.8rem;
      color: #64748b;
    }

    .task-meta {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .priority-badge {
      font-size: 0.75rem;
      padding: 2px 8px;
      border-radius: 4px;
      font-weight: 600;
    }

    .priority-badge.high { background: #fee2e2; color: #b91c1c; }
    .priority-badge.medium { background: #fef3c7; color: #b45309; }
    .priority-badge.low { background: #e0f2fe; color: #0369a1; }

    .due-badge {
      font-size: 0.75rem;
      color: #64748b;
    }

    /* Vendors Tab */
    .vendors-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
      gap: 20px;
    }

    .vendor-card {
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .vendor-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .vendor-category {
      font-size: 0.8rem;
      color: #92400e;
      background: rgba(245, 184, 15, 0.15);
      padding: 4px 10px;
      border-radius: 999px;
      font-weight: 600;
    }

    .vendor-name {
      font-size: 1.2rem;
      color: #0f172a;
    }

    .vendor-person {
      font-size: 0.85rem;
      color: #64748b;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .vendor-contact-row {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }

    .contact-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      border-radius: 6px;
      font-size: 0.85rem;
      text-decoration: none;
    }

    .contact-pill.phone {
      background: #dcfce7;
      color: #15803d;
    }

    .contact-pill.telegram {
      background: #e0f2fe;
      color: #0369a1;
    }

    .vendor-pricing {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      background: #f8fafc;
      padding: 10px 12px;
      border-radius: 8px;
      text-align: center;
      font-size: 0.85rem;
    }

    .price-label {
      display: block;
      color: #64748b;
      font-size: 0.75rem;
    }

    .vendor-notes {
      font-size: 0.85rem;
      color: #475569;
      background: #fafaf9;
      padding: 8px 12px;
      border-radius: 6px;
    }

    /* Seating Tab */
    .tables-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
      gap: 20px;
    }

    .table-card {
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .table-card-top {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .table-icon-circle {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: rgba(245, 184, 15, 0.2);
      color: #b45309;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.2rem;
      flex-shrink: 0;
    }

    .table-title-area {
      flex: 1;
    }

    .table-title-area h3 {
      font-size: 1.05rem;
      color: #1e293b;
    }

    .table-title-area small {
      color: #64748b;
      font-size: 0.8rem;
    }

    .capacity-pill {
      font-size: 0.8rem;
      font-weight: 700;
      padding: 4px 10px;
      background: #f1f5f9;
      color: #334155;
      border-radius: 999px;
    }

    .capacity-pill.full {
      background: #fee2e2;
      color: #dc2626;
    }

    .table-notes-text {
      font-size: 0.85rem;
      color: #64748b;
    }

    .assigned-guests-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .section-sub {
      font-size: 0.8rem;
      font-weight: 600;
      color: #475569;
    }

    .guest-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .guest-tag {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: #f1f5f9;
      border: 1px solid #e2e8f0;
      padding: 4px 10px;
      border-radius: 6px;
      font-size: 0.85rem;
      color: #1e293b;
    }

    .tag-remove-btn {
      color: #94a3b8;
      font-size: 0.75rem;
    }
    .tag-remove-btn:hover { color: #ef4444; }

    .add-guest-input-row {
      display: flex;
      gap: 8px;
      margin-top: 6px;
    }

    .add-guest-input-row input {
      flex: 1;
      padding: 8px 12px;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      font-size: 0.85rem;
      outline: none;
    }

    /* Modal Styling */
    .form-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin-bottom: 12px;
    }
    .form-group label {
      font-size: 0.85rem;
      font-weight: 600;
      color: #334155;
    }
    .form-group input, .form-group select, .form-group textarea {
      padding: 8px 12px;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      font-size: 0.9rem;
      outline: none;
    }
    .form-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .modal-header {
      padding: 16px 20px;
      display: flex;
      justify-content: space-between;
      border-bottom: 1px solid #e2e8f0;
    }
    .modal-body {
      padding: 20px;
    }
    .modal-footer {
      padding: 14px 20px;
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      border-top: 1px solid #e2e8f0;
    }

    @media (max-width: 768px) {
      .planning-page {
        padding: 20px 14px 60px;
      }
      .header-content {
        flex-direction: column;
        align-items: stretch;
        gap: 14px;
      }
      .header-actions {
        width: 100%;
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .header-actions .btn {
        flex: 1 1 calc(50% - 8px);
        justify-content: center;
        font-size: 0.85rem;
      }
      .timeline-intro {
        flex-direction: column;
        align-items: stretch;
        gap: 14px;
        padding: 18px 16px;
      }
      .intro-stats {
        align-items: flex-start;
      }
      .timeline-card {
        padding: 16px 14px;
      }
      .stepper-actions {
        flex-direction: column;
        align-items: stretch;
      }
      .task-row {
        flex-wrap: wrap;
        gap: 8px;
      }
      .task-meta {
        width: 100%;
        justify-content: flex-end;
      }
      .form-row {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 480px) {
      .nav-tab {
        padding: 8px 12px;
        font-size: 0.84rem;
      }
      .vendor-pricing {
        grid-template-columns: 1fr;
        gap: 6px;
      }
      .header-actions .btn {
        flex: 1 1 100%;
      }
    }
  `]
})
export class PlanningComponent {
  readonly planningService = inject(PlanningService);

  readonly activeTab = signal<'timeline' | 'checklist' | 'vendors' | 'seating'>('timeline');
  readonly modalType = signal<'timeline' | 'checklist' | 'vendor' | 'table' | null>(null);

  readonly phases: { key: ChecklistPhase; nameKm: string; nameEn: string; icon: string; color: string }[] = [
    { key: '3_months', nameKm: '៣ ខែមុន', nameEn: '3 Months Before', icon: 'fa-calendar-days', color: '#3b82f6' },
    { key: '1_month', nameKm: '១ ខែមុន', nameEn: '1 Month Before', icon: 'fa-calendar-check', color: '#8b5cf6' },
    { key: '1_week', nameKm: '១ សប្តាហ៍មុន', nameEn: '1 Week Before', icon: 'fa-clock', color: '#f59e0b' },
    { key: 'day_before', nameKm: '១ ថ្ងៃមុន', nameEn: 'Day Before', icon: 'fa-bell', color: '#ef4444' },
    { key: 'event_day', nameKm: 'ថ្ងៃកម្មវិធី', nameEn: 'Event Day', icon: 'fa-ring', color: '#10b981' },
    { key: 'post_event', nameKm: 'ក្រោយកម្មវិធី', nameEn: 'Post Event', icon: 'fa-heart', color: '#ec4899' }
  ];

  // Forms data
  timelineForm = { time: '', titleKm: '', titleEn: '', descKm: '', descEn: '', icon: 'fa-clock', leadPerson: '', notes: '' };
  checklistForm = { phase: '1_week' as ChecklistPhase, taskKm: '', taskEn: '', priority: 'high' as 'high' | 'medium' | 'low', dueDate: '' };
  vendorForm = { categoryKm: '', categoryEn: '', name: '', contactPerson: '', phone: '', telegram: '', status: 'booked' as const, quotedPriceUSD: 0, depositUSD: 0, remainingUSD: 0, notes: '' };
  tableForm = { tableNumber: 1, tableNameKm: '', tableNameEn: '', capacity: 10, notes: '' };

  getCompletedTimelineCount(): number {
    return this.planningService.timeline().filter(e => e.completed).length;
  }

  getPhaseItems(phase: ChecklistPhase): ChecklistItem[] {
    return this.planningService.checklist().filter(item => item.phase === phase);
  }

  getPhaseCompletedCount(phase: ChecklistPhase): number {
    return this.getPhaseItems(phase).filter(i => i.completed).length;
  }

  addGuestToTable(tableId: string, inputEl: HTMLInputElement): void {
    const val = inputEl.value.trim();
    if (val) {
      this.planningService.assignGuestToTable(tableId, val);
      inputEl.value = '';
    }
  }

  printPlanning(): void {
    window.print();
  }

  // Modals
  openAddTimelineModal(): void {
    this.timelineForm = { time: '', titleKm: '', titleEn: '', descKm: '', descEn: '', icon: 'fa-clock', leadPerson: '', notes: '' };
    this.modalType.set('timeline');
  }

  openAddChecklistModal(): void {
    this.checklistForm = { phase: '1_week', taskKm: '', taskEn: '', priority: 'high', dueDate: '' };
    this.modalType.set('checklist');
  }

  openAddVendorModal(): void {
    this.vendorForm = { categoryKm: '', categoryEn: '', name: '', contactPerson: '', phone: '', telegram: '', status: 'booked', quotedPriceUSD: 0, depositUSD: 0, remainingUSD: 0, notes: '' };
    this.modalType.set('vendor');
  }

  openAddTableModal(): void {
    const count = this.planningService.seating().length + 1;
    this.tableForm = { tableNumber: count, tableNameKm: `តុលេខ ${count}៖ `, tableNameEn: `Table ${count}: `, capacity: 10, notes: '' };
    this.modalType.set('table');
  }

  closeModal(): void {
    this.modalType.set(null);
  }

  getModalTitle(): string {
    switch (this.modalType()) {
      case 'timeline': return 'បន្ថែមកាលវិភាគថ្មី';
      case 'checklist': return 'បន្ថែមការងារត្រូវធ្វើថ្មី';
      case 'vendor': return 'បន្ថែមអ្នកផ្គត់ផ្គង់ថ្មី';
      case 'table': return 'បន្ថែមតុទទួលភ្ញៀវថ្មី';
      default: return '';
    }
  }

  saveModalItem(): void {
    switch (this.modalType()) {
      case 'timeline':
        if (!this.timelineForm.titleKm.trim()) return alert('សូមបញ្ចូលឈ្មោះកម្មវិធី');
        this.planningService.addTimelineEvent({
          ...this.timelineForm,
          completed: false
        });
        break;
      case 'checklist':
        if (!this.checklistForm.taskKm.trim()) return alert('សូមបញ្ចូលឈ្មោះកិច្ចការ');
        this.planningService.addChecklistItem({
          ...this.checklistForm,
          completed: false
        });
        break;
      case 'vendor':
        if (!this.vendorForm.name.trim()) return alert('សូមបញ្ចូលឈ្មោះអាជីវកម្ម');
        this.planningService.addVendor({
          ...this.vendorForm,
          remainingUSD: Math.max(0, this.vendorForm.quotedPriceUSD - this.vendorForm.depositUSD)
        });
        break;
      case 'table':
        if (!this.tableForm.tableNameKm.trim()) return alert('សូមបញ្ចូលឈ្មោះតុ');
        this.planningService.addTable({
          ...this.tableForm,
          assignedGuests: []
        });
        break;
    }
    this.closeModal();
  }
}
