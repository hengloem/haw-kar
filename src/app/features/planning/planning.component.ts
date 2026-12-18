import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PlanningService } from '../../core/services/planning.service';
import { TranslationService, TranslatePipe } from '../../core/services/translation.service';
import { GasApiService } from '../../core/services/gas-api.service';
import { ChecklistItem, ChecklistPhase, TableSeating, TimelineEvent, VendorContact } from '../../core/models/planning.model';
import { Guest } from '../../core/models/guest.model';
import { SearchableSelectDirective } from '../../core/directives/searchable-select.directive';

@Component({
  selector: 'app-planning',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe, SearchableSelectDirective],
  template: `
    <div class="planning-page">
      <!-- Toast Alert Notification -->
      @if (toastMessage()) {
        <div class="toast-notification animate-fade-in no-print">
          <i class="fa-solid fa-circle-check"></i>
          <span>{{ toastMessage() }}</span>
        </div>
      }

      <!-- Page Header -->
      <div class="page-header">
        <div class="header-content">
          <div class="title-box">
            <div class="badge-pill">
              <i class="fa-solid fa-calendar-check gold-icon"></i>
              <span>{{ 'plan.title' | translate }}</span>
            </div>
            <h1>{{ 'plan.title' | translate }}</h1>
            <p class="subtitle">{{ 'plan.subtitle' | translate }}</p>
          </div>
          <div class="header-actions no-print">
            <button class="btn btn-outline" (click)="copyFullSchedule()" [title]="'plan.copy_schedule' | translate">
              <i class="fa-regular fa-copy"></i>
              <span>{{ 'plan.copy_schedule' | translate }}</span>
            </button>
            <button class="btn btn-secondary" (click)="printPlanning()" [title]="'plan.print' | translate">
              <i class="fa-solid fa-print"></i>
              <span>{{ 'plan.print' | translate }}</span>
            </button>

            @if (activeTab() === 'timeline') {
              <div class="preset-dropdown-wrapper">
                <button class="btn btn-secondary" (click)="togglePresetDropdown()">
                  <i class="fa-solid fa-wand-magic-sparkles"></i>
                  <span>{{ 'plan.switch_preset' | translate }}</span>
                  <i class="fa-solid fa-chevron-down text-xs"></i>
                </button>
                @if (showPresetDropdown()) {
                  <div class="dropdown-menu">
                    <button class="dropdown-item" (click)="applyPreset('engagement')">
                      <i class="fa-solid fa-ring gold-icon"></i>
                      <span>{{ 'plan.preset_engagement' | translate }}</span>
                    </button>
                    <button class="dropdown-item" (click)="applyPreset('wedding')">
                      <i class="fa-solid fa-heart gold-icon"></i>
                      <span>{{ 'plan.preset_wedding' | translate }}</span>
                    </button>
                  </div>
                }
              </div>

              <button class="btn btn-primary" (click)="openAddTimelineModal()">
                <i class="fa-solid fa-plus"></i>
                <span>{{ 'plan.add_timeline' | translate }}</span>
              </button>
            } @else if (activeTab() === 'checklist') {
              <button class="btn btn-primary" (click)="openAddChecklistModal()">
                <i class="fa-solid fa-plus"></i>
                <span>{{ 'plan.add_checklist' | translate }}</span>
              </button>
            } @else if (activeTab() === 'vendors') {
              <button class="btn btn-primary" (click)="openAddVendorModal()">
                <i class="fa-solid fa-plus"></i>
                <span>{{ 'plan.add_vendor' | translate }}</span>
              </button>
            } @else if (activeTab() === 'seating') {
              <button class="btn btn-primary" (click)="openAddTableModal()">
                <i class="fa-solid fa-plus"></i>
                <span>{{ 'plan.add_table' | translate }}</span>
              </button>
            }
          </div>
        </div>
      </div>

      <!-- Planning Executive Summary KPI Cards Ribbon -->
      <div class="planning-kpi-ribbon no-print">
        <!-- 1. Timeline Run of Show KPI -->
        <div class="kpi-mini-card" (click)="activeTab.set('timeline')" [class.active-card]="activeTab() === 'timeline'">
          <div class="kpi-mini-icon gold">
            <i class="fa-solid fa-clock-rotate-left"></i>
          </div>
          <div class="kpi-mini-info">
            <span class="kpi-mini-label">{{ 'plan.tab_timeline' | translate }}</span>
            <div class="kpi-mini-row">
              <span class="kpi-mini-val">{{ getCompletedTimelineCount() }} / {{ planningService.timeline().length }}</span>
              <span class="kpi-mini-tag">{{ Math.round((getCompletedTimelineCount() / (planningService.timeline().length || 1)) * 100) }}%</span>
            </div>
          </div>
        </div>

        <!-- 2. Checklist Progress KPI -->
        <div class="kpi-mini-card" (click)="activeTab.set('checklist')" [class.active-card]="activeTab() === 'checklist'">
          <div class="kpi-mini-icon blue">
            <i class="fa-solid fa-list-check"></i>
          </div>
          <div class="kpi-mini-info">
            <span class="kpi-mini-label">{{ 'plan.tab_checklist' | translate }}</span>
            <div class="kpi-mini-row">
              <span class="kpi-mini-val">{{ planningService.completedTasksCount() }} / {{ planningService.totalTasksCount() }}</span>
              <span class="kpi-mini-tag green">{{ planningService.checklistProgressPercent() }}%</span>
            </div>
          </div>
        </div>

        <!-- 3. Vendors Budget KPI -->
        <div class="kpi-mini-card" (click)="activeTab.set('vendors')" [class.active-card]="activeTab() === 'vendors'">
          <div class="kpi-mini-icon purple">
            <i class="fa-solid fa-handshake"></i>
          </div>
          <div class="kpi-mini-info">
            <span class="kpi-mini-label">{{ 'plan.vendor_kpi_total' | translate }}</span>
            <div class="kpi-mini-row">
              <span class="kpi-mini-val font-money">\${{ planningService.totalVendorQuoted() | number:'1.0-2' }}</span>
              <span class="kpi-mini-tag amber">\${{ planningService.totalVendorRemaining() | number:'1.0-2' }} {{ 'budget.remaining_due' | translate }}</span>
            </div>
          </div>
        </div>

        <!-- 4. Table Seating KPI -->
        <div class="kpi-mini-card" (click)="activeTab.set('seating')" [class.active-card]="activeTab() === 'seating'">
          <div class="kpi-mini-icon emerald">
            <i class="fa-solid fa-chair"></i>
          </div>
          <div class="kpi-mini-info">
            <span class="kpi-mini-label">{{ 'plan.tab_seating' | translate }}</span>
            <div class="kpi-mini-row">
              <span class="kpi-mini-val">{{ planningService.totalAssignedGuestsCount() }} / {{ planningService.totalCapacityCount() }}</span>
              <span class="kpi-mini-tag">{{ planningService.seatingOccupancyPercent() }}%</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Navigation Tabs -->
      <div class="planning-nav-tabs no-print">
        <button class="nav-tab" [class.active]="activeTab() === 'timeline'" (click)="activeTab.set('timeline')">
          <i class="fa-solid fa-clock-rotate-left"></i>
          <span>{{ 'plan.tab_timeline' | translate }}</span>
          <span class="tab-badge">{{ getCompletedTimelineCount() }}/{{ planningService.timeline().length }}</span>
        </button>
        <button class="nav-tab" [class.active]="activeTab() === 'checklist'" (click)="activeTab.set('checklist')">
          <i class="fa-solid fa-list-check"></i>
          <span>{{ 'plan.tab_checklist' | translate }}</span>
          <span class="tab-badge">{{ planningService.completedTasksCount() }}/{{ planningService.totalTasksCount() }}</span>
        </button>
        <button class="nav-tab" [class.active]="activeTab() === 'vendors'" (click)="activeTab.set('vendors')">
          <i class="fa-solid fa-handshake"></i>
          <span>{{ 'plan.tab_vendors' | translate }}</span>
          <span class="tab-badge">{{ planningService.vendors().length }}</span>
        </button>
        <button class="nav-tab" [class.active]="activeTab() === 'seating'" (click)="activeTab.set('seating')">
          <i class="fa-solid fa-chair"></i>
          <span>{{ 'plan.tab_seating' | translate }}</span>
          <span class="tab-badge">{{ planningService.seating().length }} {{ 'plan.tables_total' | translate }}</span>
        </button>
      </div>

      <!-- ========================================== -->
      <!-- TAB 1: TIMELINE (Run of Show & Ceremonies) -->
      <!-- ========================================== -->
      @if (activeTab() === 'timeline') {
        <div class="tab-content timeline-tab">
          <!-- Timeline Toolbar -->
          <div class="tab-toolbar no-print">
            <div class="search-box">
              <i class="fa-solid fa-magnifying-glass search-icon"></i>
              <input
                type="text"
                [(ngModel)]="timelineSearchQuery"
                [placeholder]="'plan.search_timeline_ph' | translate"
              />
              @if (timelineSearchQuery()) {
                <button class="clear-search" (click)="timelineSearchQuery.set('')">
                  <i class="fa-solid fa-xmark"></i>
                </button>
              }
            </div>

            <div class="filter-group">
              <button
                class="filter-pill"
                [class.active]="timelineFilterStatus() === 'all'"
                (click)="timelineFilterStatus.set('all')"
              >
                {{ 'plan.filter_all' | translate }}
              </button>
              <button
                class="filter-pill"
                [class.active]="timelineFilterStatus() === 'pending'"
                (click)="timelineFilterStatus.set('pending')"
              >
                {{ 'plan.status_pending' | translate }}
              </button>
              <button
                class="filter-pill"
                [class.active]="timelineFilterStatus() === 'completed'"
                (click)="timelineFilterStatus.set('completed')"
              >
                {{ 'plan.status_done' | translate }}
              </button>
            </div>
          </div>

          <!-- Printable & Visual Header -->
          <div class="timeline-intro glass-card">
            <div class="intro-left">
              <span class="date-badge"><i class="fa-regular fa-calendar"></i> 01 / 03 / 2026</span>
              <h2>{{ 'nav.brand_couple' | translate }}</h2>
              <p>{{ 'plan.timeline_hint' | translate }}</p>
            </div>
            <div class="intro-stats">
              <span class="stats-number">{{ getCompletedTimelineCount() }} / {{ planningService.timeline().length }}</span>
              <span class="stats-label">{{ 'plan.timeline_completed_label' | translate }}</span>
            </div>
          </div>

          <!-- Timeline Stepper List -->
          <div class="timeline-stepper">
            @for (event of filteredTimeline(); track event.id; let idx = $index) {
              <div class="timeline-card glass-card" [class.completed]="event.completed">
                <div class="stepper-left">
                  <button
                    class="step-circle"
                    (click)="planningService.toggleTimelineEvent(event.id)"
                    [title]="event.completed ? ('plan.status_done' | translate) : ('plan.status_pending' | translate)"
                  >
                    @if (event.completed) {
                      <i class="fa-solid fa-check"></i>
                    } @else {
                      <i class="fa-solid" [ngClass]="event.icon || 'fa-clock'"></i>
                    }
                  </button>
                  <div class="step-line"></div>
                </div>

                <div class="stepper-body">
                  <div class="card-top-row">
                    <span class="event-time">
                      <i class="fa-regular fa-clock"></i> {{ event.time }}
                    </span>
                    @if (event.leadPerson) {
                      <span class="lead-badge">
                        <i class="fa-solid fa-user-tag"></i> {{ event.leadPerson }}
                      </span>
                    }
                    @if (event.completed) {
                      <span class="badge-done-pill">
                        <i class="fa-solid fa-circle-check"></i> {{ 'plan.status_done' | translate }}
                      </span>
                    }
                  </div>

                  <h3 class="event-title" [class.line-through]="event.completed">
                    {{ translationService.isEnglish() ? (event.titleEn || event.titleKm) : event.titleKm }}
                  </h3>
                  @if (translationService.isEnglish() && event.titleKm && event.titleEn) {
                    <p class="event-alt-title">{{ event.titleKm }}</p>
                  } @else if (!translationService.isEnglish() && event.titleEn) {
                    <p class="event-alt-title">{{ event.titleEn }}</p>
                  }

                  <p class="event-desc">
                    {{ translationService.isEnglish() ? (event.descEn || event.descKm) : event.descKm }}
                  </p>

                  @if (event.notes) {
                    <div class="event-note">
                      <i class="fa-regular fa-note-sticky"></i> {{ event.notes }}
                    </div>
                  }
                </div>

                <div class="stepper-actions no-print">
                  <button
                    class="btn-check"
                    [class.active]="event.completed"
                    (click)="planningService.toggleTimelineEvent(event.id)"
                  >
                    <i class="fa-solid" [ngClass]="event.completed ? 'fa-circle-check text-green' : 'fa-circle text-muted'"></i>
                    <span>{{ event.completed ? ('plan.status_done' | translate) : ('plan.status_pending' | translate) }}</span>
                  </button>

                  <button class="icon-btn edit" (click)="openEditTimelineModal(event)" [title]="'common.edit' | translate">
                    <i class="fa-solid fa-pen-to-square"></i>
                  </button>

                  <button class="icon-btn delete" (click)="planningService.deleteTimelineEvent(event.id)" [title]="'common.delete' | translate">
                    <i class="fa-solid fa-trash-can"></i>
                  </button>
                </div>
              </div>
            } @empty {
              <div class="empty-state-card glass-card">
                <i class="fa-regular fa-calendar-xmark empty-icon"></i>
                <p>{{ 'gifts.empty' | translate }}</p>
              </div>
            }
          </div>
        </div>
      }

      <!-- ========================================== -->
      <!-- TAB 2: CHECKLIST (Preparation Checklist)   -->
      <!-- ========================================== -->
      @if (activeTab() === 'checklist') {
        <div class="tab-content checklist-tab">
          <!-- Overall Progress Card -->
          <div class="checklist-progress-card glass-card no-print">
            <div class="progress-info">
              <div class="progress-title-row">
                <i class="fa-solid fa-chart-line gold-icon"></i>
                <h3>{{ 'plan.checklist_progress' | translate }}</h3>
              </div>
              <p class="progress-sub-text">
                {{ planningService.completedTasksCount() }} / {{ planningService.totalTasksCount() }} {{ 'edash.kpi_completed' | translate }}
              </p>
            </div>
            <div class="progress-bar-container">
              <div class="progress-bar-track">
                <div class="progress-bar-fill" [style.width.%]="planningService.checklistProgressPercent()"></div>
              </div>
              <span class="progress-percent">{{ planningService.checklistProgressPercent() }}%</span>
            </div>
          </div>

          <!-- Checklist Filters & Search Toolbar -->
          <div class="tab-toolbar no-print">
            <div class="search-box">
              <i class="fa-solid fa-magnifying-glass search-icon"></i>
              <input
                type="text"
                [(ngModel)]="checklistSearchQuery"
                [placeholder]="'plan.search_checklist_ph' | translate"
              />
              @if (checklistSearchQuery()) {
                <button class="clear-search" (click)="checklistSearchQuery.set('')">
                  <i class="fa-solid fa-xmark"></i>
                </button>
              }
            </div>

            <div class="filter-group">
              <select [(ngModel)]="checklistPhaseFilter" class="filter-select">
                <option value="all">{{ 'plan.phase_all' | translate }}</option>
                @for (phase of phases; track phase.key) {
                  <option [value]="phase.key">
                    {{ translationService.isEnglish() ? phase.nameEn : phase.nameKm }}
                  </option>
                }
              </select>

              <select [(ngModel)]="checklistPriorityFilter" class="filter-select">
                <option value="all">{{ 'budget.filter_all' | translate }} {{ 'plan.field_priority' | translate }}</option>
                <option value="high">{{ 'plan.filter_high' | translate }}</option>
                <option value="medium">{{ 'plan.filter_medium' | translate }}</option>
                <option value="low">{{ 'plan.filter_low' | translate }}</option>
              </select>

              <div class="filter-pills-row">
                <button
                  class="filter-pill"
                  [class.active]="checklistStatusFilter() === 'all'"
                  (click)="checklistStatusFilter.set('all')"
                >
                  {{ 'plan.filter_all' | translate }}
                </button>
                <button
                  class="filter-pill"
                  [class.active]="checklistStatusFilter() === 'pending'"
                  (click)="checklistStatusFilter.set('pending')"
                >
                  {{ 'plan.status_pending' | translate }}
                </button>
                <button
                  class="filter-pill"
                  [class.active]="checklistStatusFilter() === 'completed'"
                  (click)="checklistStatusFilter.set('completed')"
                >
                  {{ 'plan.status_done' | translate }}
                </button>
              </div>
            </div>
          </div>

          <!-- Phase Groups Accordion / Cards -->
          <div class="phase-groups">
            @for (phase of phases; track phase.key) {
              @if (isPhaseVisible(phase.key)) {
                <div class="phase-card glass-card">
                  <div class="phase-header">
                    <div class="phase-title">
                      <div class="phase-icon-circle" [style.background]="phase.bg" [style.color]="phase.color">
                        <i class="fa-solid" [ngClass]="phase.icon"></i>
                      </div>
                      <div class="phase-name-box">
                        <span class="phase-km">{{ translationService.isEnglish() ? phase.nameEn : phase.nameKm }}</span>
                        <span class="phase-en">{{ translationService.isEnglish() ? phase.nameKm : phase.nameEn }}</span>
                      </div>
                    </div>

                    <div class="phase-header-actions">
                      <span class="phase-count-badge">
                        {{ getPhaseCompletedCount(phase.key) }} / {{ getPhaseTotalCount(phase.key) }}
                      </span>
                      <button
                        class="btn-phase-action no-print"
                        (click)="togglePhaseComplete(phase.key)"
                        [title]="'plan.mark_phase_done' | translate"
                      >
                        <i class="fa-solid fa-check-double"></i>
                      </button>
                    </div>
                  </div>

                  <!-- Tasks List -->
                  <div class="tasks-list">
                    @for (task of getFilteredPhaseItems(phase.key); track task.id) {
                      <div class="task-row" [class.task-done]="task.completed">
                        <label class="task-checkbox-container">
                          <input
                            type="checkbox"
                            [checked]="task.completed"
                            (change)="planningService.toggleChecklistItem(task.id)"
                          />
                          <span class="checkmark"></span>
                        </label>

                        <div class="task-info">
                          <span class="task-text-km" [class.line-through]="task.completed">
                            {{ translationService.isEnglish() ? (task.taskEn || task.taskKm) : task.taskKm }}
                          </span>
                          @if (task.taskEn && !translationService.isEnglish()) {
                            <span class="task-text-en">{{ task.taskEn }}</span>
                          }
                          @if (task.notes) {
                            <span class="task-notes-sub"><i class="fa-regular fa-note-sticky"></i> {{ task.notes }}</span>
                          }
                        </div>

                        <div class="task-meta">
                          <span class="priority-badge" [ngClass]="task.priority">
                            {{ task.priority === 'high' ? ('plan.filter_high' | translate) : (task.priority === 'medium' ? ('plan.filter_medium' | translate) : ('plan.filter_low' | translate)) }}
                          </span>

                          @if (task.assignedTo) {
                            <span class="assigned-badge">
                              <i class="fa-solid fa-user"></i> {{ task.assignedTo }}
                            </span>
                          }

                          @if (task.dueDate) {
                            <span class="due-badge">
                              <i class="fa-regular fa-calendar"></i> {{ task.dueDate }}
                            </span>
                          }

                          <button class="icon-btn edit no-print" (click)="openEditChecklistModal(task)" [title]="'common.edit' | translate">
                            <i class="fa-solid fa-pen-to-square"></i>
                          </button>

                          <button class="icon-btn delete no-print" (click)="planningService.deleteChecklistItem(task.id)" [title]="'common.delete' | translate">
                            <i class="fa-solid fa-trash-can"></i>
                          </button>
                        </div>
                      </div>
                    } @empty {
                      <p class="text-muted text-sm py-2 text-center">{{ 'gifts.empty' | translate }}</p>
                    }
                  </div>
                </div>
              }
            }
          </div>
        </div>
      }

      <!-- ========================================== -->
      <!-- TAB 3: VENDORS DIRECTORY (Vendor Tracking) -->
      <!-- ========================================== -->
      @if (activeTab() === 'vendors') {
        <div class="tab-content vendors-tab">
          <!-- Vendor Financial KPI Banner -->
          <div class="vendor-kpi-banner glass-card no-print">
            <div class="vendor-kpi-item">
              <span class="v-kpi-label">{{ 'plan.vendor_kpi_total' | translate }}</span>
              <span class="v-kpi-val font-money font-bold gold-text">\${{ planningService.totalVendorQuoted() | number:'1.0-2' }}</span>
              <span class="v-kpi-sub">{{ planningService.vendors().length }} {{ 'plan.tab_vendors' | translate }}</span>
            </div>
            <div class="vendor-kpi-item">
              <span class="v-kpi-label">{{ 'plan.vendor_kpi_deposit' | translate }}</span>
              <span class="v-kpi-val font-money text-green">\${{ planningService.totalVendorDeposit() | number:'1.0-2' }}</span>
              <span class="v-kpi-sub">{{ 'budget.paid_sub' | translate }}</span>
            </div>
            <div class="vendor-kpi-item">
              <span class="v-kpi-label">{{ 'plan.vendor_kpi_remaining' | translate }}</span>
              <span class="v-kpi-val font-money text-red">\${{ planningService.totalVendorRemaining() | number:'1.0-2' }}</span>
              <span class="v-kpi-sub">{{ 'budget.remaining_due_sub' | translate }}</span>
            </div>
            <div class="vendor-kpi-item">
              <span class="v-kpi-label">{{ 'plan.vendor_kpi_booked' | translate }}</span>
              <span class="v-kpi-val">{{ planningService.bookedVendorsCount() }} / {{ planningService.vendors().length }}</span>
              <span class="v-kpi-sub">{{ 'plan.status_booked' | translate }}</span>
            </div>
          </div>

          <!-- Vendor Toolbar -->
          <div class="tab-toolbar no-print">
            <div class="search-box">
              <i class="fa-solid fa-magnifying-glass search-icon"></i>
              <input
                type="text"
                [(ngModel)]="vendorSearchQuery"
                [placeholder]="'plan.search_vendor_ph' | translate"
              />
              @if (vendorSearchQuery()) {
                <button class="clear-search" (click)="vendorSearchQuery.set('')">
                  <i class="fa-solid fa-xmark"></i>
                </button>
              }
            </div>

            <div class="filter-group">
              <select [(ngModel)]="vendorStatusFilter" class="filter-select">
                <option value="all">{{ 'budget.filter_all' | translate }} {{ 'plan.field_status' | translate }}</option>
                <option value="booked">{{ 'plan.status_booked' | translate }}</option>
                <option value="inquired">{{ 'plan.status_inquired' | translate }}</option>
                <option value="completed">{{ 'plan.status_completed' | translate }}</option>
              </select>
            </div>
          </div>

          <!-- Vendors Grid -->
          <div class="vendors-grid">
            @for (vendor of filteredVendors(); track vendor.id) {
              <div class="vendor-card glass-card">
                <div class="vendor-header">
                  <span class="vendor-category">
                    {{ translationService.isEnglish() ? (vendor.categoryEn || vendor.categoryKm) : vendor.categoryKm }}
                  </span>
                  <span
                    class="badge"
                    [ngClass]="{
                      'badge-success': vendor.status === 'booked',
                      'badge-primary': vendor.status === 'completed',
                      'badge-warning': vendor.status === 'inquired'
                    }"
                  >
                    {{ vendor.status === 'booked' ? ('plan.status_booked' | translate) : (vendor.status === 'completed' ? ('plan.status_completed' | translate) : ('plan.status_inquired' | translate)) }}
                  </span>
                </div>

                <h3 class="vendor-name">{{ vendor.name }}</h3>

                @if (vendor.contactPerson) {
                  <p class="vendor-person">
                    <i class="fa-solid fa-user-tie"></i> {{ vendor.contactPerson }}
                  </p>
                }

                <div class="vendor-contact-row no-print">
                  @if (vendor.phone) {
                    <a [href]="'tel:' + vendor.phone" class="contact-pill phone" [title]="vendor.phone">
                      <i class="fa-solid fa-phone"></i>
                      <span>{{ vendor.phone }}</span>
                    </a>
                  }
                  @if (vendor.telegram) {
                    <a
                      [href]="'https://t.me/' + vendor.telegram.replace('@', '')"
                      target="_blank"
                      class="contact-pill telegram"
                      [title]="vendor.telegram"
                    >
                      <i class="fa-brands fa-telegram"></i>
                      <span>{{ vendor.telegram }}</span>
                    </a>
                  }
                </div>

                <!-- Pricing Breakdown -->
                <div class="vendor-pricing">
                  <div class="price-item">
                    <span class="price-label">{{ 'budget.estimated' | translate }}</span>
                    <span class="price-val font-bold font-money">\${{ vendor.quotedPriceUSD | number:'1.0-2' }}</span>
                  </div>
                  <div class="price-item">
                    <span class="price-label">{{ 'budget.total_paid' | translate }}</span>
                    <span class="price-val text-green font-money">\${{ vendor.depositUSD | number:'1.0-2' }}</span>
                  </div>
                  <div class="price-item">
                    <span class="price-label">{{ 'budget.remaining_due' | translate }}</span>
                    <span class="price-val text-red font-money">\${{ vendor.remainingUSD | number:'1.0-2' }}</span>
                  </div>
                </div>

                @if (vendor.notes) {
                  <p class="vendor-notes">
                    <i class="fa-regular fa-note-sticky"></i> {{ vendor.notes }}
                  </p>
                }

                <div class="vendor-actions no-print">
                  <button class="btn btn-sm btn-outline" (click)="openEditVendorModal(vendor)">
                    <i class="fa-solid fa-pen-to-square"></i> {{ 'common.edit' | translate }}
                  </button>
                  <button class="btn btn-sm btn-outline text-red" (click)="planningService.deleteVendor(vendor.id)">
                    <i class="fa-solid fa-trash-can"></i> {{ 'common.delete' | translate }}
                  </button>
                </div>
              </div>
            } @empty {
              <div class="empty-state-card glass-card col-span-full">
                <i class="fa-solid fa-handshake-slash empty-icon"></i>
                <p>{{ 'gifts.empty' | translate }}</p>
              </div>
            }
          </div>
        </div>
      }

      <!-- ========================================== -->
      <!-- TAB 4: SEATING (Table & Guest Seating)     -->
      <!-- ========================================== -->
      @if (activeTab() === 'seating') {
        <div class="tab-content seating-tab">
          <!-- Seating KPI Bar -->
          <div class="seating-kpi-bar glass-card no-print">
            <div class="seating-kpi-item">
              <span class="s-label">{{ 'plan.seating_kpi_tables' | translate }}</span>
              <span class="s-val gold-text">{{ planningService.totalTablesCount() }}</span>
            </div>
            <div class="seating-kpi-item">
              <span class="s-label">{{ 'plan.seating_kpi_capacity' | translate }}</span>
              <span class="s-val">{{ planningService.totalCapacityCount() }}</span>
            </div>
            <div class="seating-kpi-item">
              <span class="s-label">{{ 'plan.seating_kpi_seated' | translate }}</span>
              <span class="s-val text-green">{{ planningService.totalAssignedGuestsCount() }}</span>
            </div>
            <div class="seating-kpi-item">
              <span class="s-label">{{ 'plan.seating_kpi_available' | translate }}</span>
              <span class="s-val" [class.text-red]="planningService.totalAvailableSeatsCount() === 0">
                {{ planningService.totalAvailableSeatsCount() }}
              </span>
            </div>
            <div class="seating-kpi-item">
              <span class="s-label">{{ 'plan.seating_kpi_occupancy' | translate }}</span>
              <span class="s-val">{{ planningService.seatingOccupancyPercent() }}%</span>
            </div>
          </div>

          <!-- Seating Toolbar -->
          <div class="tab-toolbar no-print">
            <div class="search-box">
              <i class="fa-solid fa-magnifying-glass search-icon"></i>
              <input
                type="text"
                [(ngModel)]="seatingSearchQuery"
                [placeholder]="'plan.search_seating_ph' | translate"
              />
              @if (seatingSearchQuery()) {
                <button class="clear-search" (click)="seatingSearchQuery.set('')">
                  <i class="fa-solid fa-xmark"></i>
                </button>
              }
            </div>

            <!-- Toggle Unassigned Guests Tray -->
            <button
              class="btn btn-secondary"
              (click)="showUnassignedTray.set(!showUnassignedTray())"
            >
              <i class="fa-solid fa-users"></i>
              <span>{{ 'plan.unseated_guests' | translate }}</span>
              <span class="tab-badge">{{ unassignedGuests().length }}</span>
            </button>
          </div>

          <!-- Unassigned Guests Tray -->
          @if (showUnassignedTray() && unassignedGuests().length > 0) {
            <div class="unassigned-tray glass-card animate-fade-in no-print">
              <div class="tray-header">
                <h4>
                  <i class="fa-solid fa-user-clock gold-icon"></i>
                  <span>{{ 'plan.unseated_guests' | translate }} ({{ unassignedGuests().length }})</span>
                </h4>
                <button class="close-tray-btn" (click)="showUnassignedTray.set(false)">
                  <i class="fa-solid fa-xmark"></i>
                </button>
              </div>
              <p class="tray-desc text-sm text-muted">
                {{ 'plan.assign_from_list' | translate }}:
              </p>
              <div class="unassigned-chips">
                @for (g of unassignedGuests(); track g.gid) {
                  <div class="guest-assign-chip">
                    <span>{{ g.title ? g.title + ' ' : '' }}{{ g.name }}</span>
                    <!-- Quick Dropdown to Pick Table -->
                    <select
                      class="quick-table-select"
                      (change)="assignGuestFromSelect($event, g.name || '')"
                    >
                      <option value="">+ {{ 'plan.add_table' | translate }}</option>
                      @for (t of planningService.seating(); track t.id) {
                        <option [value]="t.id" [disabled]="t.assignedGuests.length >= t.capacity">
                          {{ t.tableNumber }}. {{ t.tableNameKm }} ({{ t.assignedGuests.length }}/{{ t.capacity }})
                        </option>
                      }
                    </select>
                  </div>
                }
              </div>
            </div>
          }

          <!-- Tables Grid -->
          <div class="tables-grid">
            @for (table of filteredSeating(); track table.id) {
              <div class="table-card glass-card">
                <div class="table-card-top">
                  <div class="table-icon-circle">
                    <i class="fa-solid fa-chair"></i>
                  </div>
                  <div class="table-title-area">
                    <h3>{{ translationService.isEnglish() ? (table.tableNameEn || table.tableNameKm) : table.tableNameKm }}</h3>
                    @if (table.category) {
                      <span class="table-cat-badge">{{ getTableCategoryLabel(table.category) }}</span>
                    }
                  </div>
                  <div
                    class="capacity-pill"
                    [class.full]="table.assignedGuests.length >= table.capacity"
                    [class.near-full]="table.assignedGuests.length >= table.capacity - 2 && table.assignedGuests.length < table.capacity"
                  >
                    {{ table.assignedGuests.length }} / {{ table.capacity }}
                  </div>
                </div>

                <!-- Visual Seat Meter -->
                <div class="seat-meter">
                  <div
                    class="seat-meter-fill"
                    [style.width.%]="Math.min(100, Math.round((table.assignedGuests.length / (table.capacity || 1)) * 100))"
                    [ngClass]="{
                      'bg-green': table.assignedGuests.length < table.capacity - 2,
                      'bg-amber': table.assignedGuests.length >= table.capacity - 2 && table.assignedGuests.length < table.capacity,
                      'bg-red': table.assignedGuests.length >= table.capacity
                    }"
                  ></div>
                </div>

                @if (table.notes) {
                  <p class="table-notes-text">
                    <i class="fa-solid fa-location-dot"></i> {{ table.notes }}
                  </p>
                }

                <!-- Guests in this table -->
                <div class="assigned-guests-list">
                  <span class="section-sub">{{ 'plan.guests_assigned' | translate }} ({{ table.assignedGuests.length }})</span>
                  <div class="guest-tags">
                    @for (guestName of table.assignedGuests; track guestName) {
                      <span class="guest-tag">
                        <span>{{ guestName }}</span>
                        <button
                          class="tag-remove-btn no-print"
                          (click)="planningService.removeGuestFromTable(table.id, guestName)"
                          [title]="'common.delete' | translate"
                        >
                          <i class="fa-solid fa-xmark"></i>
                        </button>
                      </span>
                    } @empty {
                      <span class="text-muted text-sm">{{ 'dash.empty_guests' | translate }}</span>
                    }
                  </div>
                </div>

                <!-- Add Guest Row -->
                <div class="add-guest-input-row no-print">
                  <input
                    #guestInput
                    type="text"
                    [placeholder]="'plan.quick_add_guest' | translate"
                    (keyup.enter)="addGuestToTable(table.id, guestInput)"
                  />
                  <button class="btn btn-sm btn-primary" (click)="addGuestToTable(table.id, guestInput)">
                    <i class="fa-solid fa-plus"></i>
                  </button>
                </div>

                <!-- Card Bottom Actions -->
                <div class="table-card-footer no-print">
                  <button class="btn btn-xs btn-outline" (click)="openEditTableModal(table)">
                    <i class="fa-solid fa-pen-to-square"></i> {{ 'common.edit' | translate }}
                  </button>
                  <button
                    class="btn btn-xs btn-outline"
                    (click)="clearTable(table.id)"
                    [disabled]="table.assignedGuests.length === 0"
                  >
                    <i class="fa-solid fa-eraser"></i> {{ 'plan.clear_table' | translate }}
                  </button>
                  <button class="btn btn-xs btn-outline text-red" (click)="planningService.deleteTable(table.id)">
                    <i class="fa-solid fa-trash-can"></i>
                  </button>
                </div>
              </div>
            } @empty {
              <div class="empty-state-card glass-card col-span-full">
                <i class="fa-solid fa-chair empty-icon"></i>
                <p>{{ 'gifts.empty' | translate }}</p>
              </div>
            }
          </div>
        </div>
      }

      <!-- ========================================== -->
      <!-- UNIFIED MODAL FOR ADD & EDIT               -->
      <!-- ========================================== -->
      @if (modalType()) {
        <div class="modal-overlay animate-fade-in no-print" (click)="closeModal()">
          <div class="modal-card glass-card" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h3>
                <i class="fa-solid fa-pen-to-square gold-icon"></i>
                <span>{{ getModalTitle() }}</span>
              </h3>
              <button class="close-btn" (click)="closeModal()"><i class="fa-solid fa-xmark"></i></button>
            </div>

            <div class="modal-body">
              <!-- 1. TIMELINE MODAL FORM -->
              @if (modalType() === 'timeline') {
                <div class="form-row">
                  <div class="form-group">
                    <label>{{ 'common.time' | translate }} *</label>
                    <input type="text" [(ngModel)]="timelineForm.time" placeholder="០៧:០០ ព្រឹក ឬ 07:00 AM" />
                  </div>
                  <div class="form-group">
                    <label>{{ 'plan.lead_person' | translate }}</label>
                    <input type="text" [(ngModel)]="timelineForm.leadPerson" placeholder="អាចារ្យ, លោកមេបា, កូនកំលោះ..." />
                  </div>
                </div>

                <div class="form-group">
                  <label>{{ 'plan.modal_timeline_title' | translate }} (Khmer) *</label>
                  <input type="text" [(ngModel)]="timelineForm.titleKm" placeholder="ពិធីបំពាក់ចិញ្ចៀន..." />
                </div>

                <div class="form-group">
                  <label>{{ 'plan.modal_timeline_title' | translate }} (English)</label>
                  <input type="text" [(ngModel)]="timelineForm.titleEn" placeholder="Ring Exchange Ceremony..." />
                </div>

                <div class="form-group">
                  <label>{{ 'budget.field_notes' | translate }} (Khmer)</label>
                  <textarea [(ngModel)]="timelineForm.descKm" rows="2" placeholder="សេចក្តីពិពណ៌នាកម្មវិធី..."></textarea>
                </div>

                <div class="form-group">
                  <label>{{ 'budget.field_notes' | translate }} (English)</label>
                  <textarea [(ngModel)]="timelineForm.descEn" rows="2" placeholder="Brief description..."></textarea>
                </div>

                <div class="form-row">
                  <div class="form-group">
                    <label>{{ 'plan.field_icon' | translate }}</label>
                    <select [(ngModel)]="timelineForm.icon">
                      <option value="fa-hands-praying">🙏 Monk Blessing (fa-hands-praying)</option>
                      <option value="fa-users">👥 Gathering / Parade (fa-users)</option>
                      <option value="fa-apple-whole">🍎 Fruit Trays (fa-apple-whole)</option>
                      <option value="fa-ring">💍 Rings (fa-ring)</option>
                      <option value="fa-leaf">🍃 Betel Nut & Tea (fa-leaf)</option>
                      <option value="fa-ribbon">🎗️ Wrist-Tying (fa-ribbon)</option>
                      <option value="fa-utensils">🍽️ Banquet Lunch (fa-utensils)</option>
                      <option value="fa-champagne-glasses">🥂 Reception Dinner (fa-champagne-glasses)</option>
                      <option value="fa-cake-candles">🎂 Cake Cutting (fa-cake-candles)</option>
                      <option value="fa-music">🎵 Dance & Music (fa-music)</option>
                      <option value="fa-scissors">✂️ Haircut / Kat Sok (fa-scissors)</option>
                      <option value="fa-fire-flame-curved">🕯️ Sacred Candle / Bangkol (fa-fire-flame-curved)</option>
                      <option value="fa-heart">❤️ Appreciation / Closing (fa-heart)</option>
                    </select>
                  </div>
                  <div class="form-group">
                    <label>{{ 'budget.field_notes' | translate }}</label>
                    <input type="text" [(ngModel)]="timelineForm.notes" placeholder="កំណត់ចំណាំបន្ថែម..." />
                  </div>
                </div>
              }

              <!-- 2. CHECKLIST MODAL FORM -->
              @if (modalType() === 'checklist') {
                <div class="form-row">
                  <div class="form-group">
                    <label>{{ 'plan.field_phase' | translate }} *</label>
                    <select [(ngModel)]="checklistForm.phase">
                      @for (phase of phases; track phase.key) {
                        <option [value]="phase.key">
                          {{ translationService.isEnglish() ? phase.nameEn : phase.nameKm }}
                        </option>
                      }
                    </select>
                  </div>

                  <div class="form-group">
                    <label>{{ 'plan.field_priority' | translate }} *</label>
                    <select [(ngModel)]="checklistForm.priority">
                      <option value="high">{{ 'plan.filter_high' | translate }}</option>
                      <option value="medium">{{ 'plan.filter_medium' | translate }}</option>
                      <option value="low">{{ 'plan.filter_low' | translate }}</option>
                    </select>
                  </div>
                </div>

                <div class="form-group">
                  <label>{{ 'plan.modal_checklist_title' | translate }} (Khmer) *</label>
                  <input type="text" [(ngModel)]="checklistForm.taskKm" placeholder="កក់សំអាងការ, កុម្ម៉ង់ចិញ្ចៀន..." />
                </div>

                <div class="form-group">
                  <label>{{ 'plan.modal_checklist_title' | translate }} (English)</label>
                  <input type="text" [(ngModel)]="checklistForm.taskEn" placeholder="Book bridal attire, buy rings..." />
                </div>

                <div class="form-row">
                  <div class="form-group">
                    <label>{{ 'plan.field_assigned_to' | translate }}</label>
                    <input type="text" [(ngModel)]="checklistForm.assignedTo" placeholder="កូនកំលោះ, កូនក្រមុំ, ឪពុកម្តាយ..." />
                  </div>

                  <div class="form-group">
                    <label>{{ 'common.date' | translate }} (Due Date)</label>
                    <input type="date" [(ngModel)]="checklistForm.dueDate" />
                  </div>
                </div>

                <div class="form-group">
                  <label>{{ 'budget.field_notes' | translate }}</label>
                  <textarea [(ngModel)]="checklistForm.notes" rows="2" placeholder="កំណត់ចំណាំផ្សេងៗ..."></textarea>
                </div>
              }

              <!-- 3. VENDOR MODAL FORM -->
              @if (modalType() === 'vendor') {
                <div class="form-row">
                  <div class="form-group">
                    <label>{{ 'plan.field_category' | translate }} (Khmer) *</label>
                    <input type="text" [(ngModel)]="vendorForm.categoryKm" placeholder="សំអាងការ, តុអាហារ, ថតរូប..." />
                  </div>

                  <div class="form-group">
                    <label>{{ 'plan.field_category' | translate }} (English)</label>
                    <input type="text" [(ngModel)]="vendorForm.categoryEn" placeholder="Bridal Shop, Catering, Media..." />
                  </div>
                </div>

                <div class="form-row">
                  <div class="form-group">
                    <label>{{ 'plan.modal_vendor_title' | translate }} *</label>
                    <input type="text" [(ngModel)]="vendorForm.name" placeholder="ឈ្មោះហាង ឬអាជីវកម្ម..." />
                  </div>

                  <div class="form-group">
                    <label>{{ 'plan.field_contact_person' | translate }}</label>
                    <input type="text" [(ngModel)]="vendorForm.contactPerson" placeholder="ឈ្មោះអ្នកតំណាង..." />
                  </div>
                </div>

                <div class="form-row">
                  <div class="form-group">
                    <label>{{ 'dash.field_phone' | translate }} *</label>
                    <input type="text" [(ngModel)]="vendorForm.phone" placeholder="012 345 678" />
                  </div>

                  <div class="form-group">
                    <label>{{ 'plan.field_telegram' | translate }}</label>
                    <input type="text" [(ngModel)]="vendorForm.telegram" placeholder="@vendor_handle" />
                  </div>
                </div>

                <div class="form-row">
                  <div class="form-group">
                    <label>{{ 'plan.field_status' | translate }} *</label>
                    <select [(ngModel)]="vendorForm.status">
                      <option value="booked">{{ 'plan.status_booked' | translate }}</option>
                      <option value="inquired">{{ 'plan.status_inquired' | translate }}</option>
                      <option value="completed">{{ 'plan.status_completed' | translate }}</option>
                    </select>
                  </div>

                  <div class="form-group">
                    <label>{{ 'plan.field_quoted' | translate }}</label>
                    <input type="number" [(ngModel)]="vendorForm.quotedPriceUSD" min="0" />
                  </div>
                </div>

                <div class="form-group">
                  <label>{{ 'plan.field_deposit' | translate }}</label>
                  <input type="number" [(ngModel)]="vendorForm.depositUSD" min="0" />
                </div>

                <div class="form-group">
                  <label>{{ 'budget.field_notes' | translate }}</label>
                  <textarea [(ngModel)]="vendorForm.notes" rows="2" placeholder="កិច្ចសន្យា ព័ត៌មានលម្អិត..."></textarea>
                </div>
              }

              <!-- 4. TABLE MODAL FORM -->
              @if (modalType() === 'table') {
                <div class="form-row">
                  <div class="form-group">
                    <label>{{ 'plan.modal_table_title' | translate }} (Khmer) *</label>
                    <input type="text" [(ngModel)]="tableForm.tableNameKm" placeholder="តុលេខ ១៖ ចាស់ទុំ..." />
                  </div>

                  <div class="form-group">
                    <label>{{ 'plan.modal_table_title' | translate }} (English)</label>
                    <input type="text" [(ngModel)]="tableForm.tableNameEn" placeholder="Table 1: VIP Parents..." />
                  </div>
                </div>

                <div class="form-row">
                  <div class="form-group">
                    <label>{{ 'plan.capacity_label' | translate }} *</label>
                    <input type="number" [(ngModel)]="tableForm.capacity" min="1" max="9" />
                    <small class="capacity-hint-text"><i class="fa-solid fa-circle-info text-amber"></i> {{ 'plan.capacity_hint' | translate }}</small>
                  </div>

                  <div class="form-group">
                    <label>{{ 'plan.field_category' | translate }}</label>
                    <select [(ngModel)]="tableForm.category">
                      <option value="vip">{{ 'plan.table_category_vip' | translate }}</option>
                      <option value="groom_family">{{ 'plan.table_category_groom' | translate }}</option>
                      <option value="bride_family">{{ 'plan.table_category_bride' | translate }}</option>
                      <option value="friends">{{ 'plan.table_category_friends' | translate }}</option>
                      <option value="general">{{ 'plan.table_category_general' | translate }}</option>
                    </select>
                  </div>
                </div>

                <div class="form-group">
                  <label>{{ 'common.location' | translate }} / {{ 'budget.field_notes' | translate }}</label>
                  <input type="text" [(ngModel)]="tableForm.notes" placeholder="ទីតាំងតុ៖ មុខវេទិកា, ខាងឆ្វេង..." />
                </div>
              }
            </div>

            <div class="modal-footer">
              <button class="btn btn-secondary" (click)="closeModal()">{{ 'common.cancel' | translate }}</button>
              <button class="btn btn-primary" (click)="saveModalItem()">
                <i class="fa-solid fa-floppy-disk"></i> {{ 'common.save' | translate }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .planning-page {
      width: 100%;
      margin: 0;
      padding: 24px 32px 64px;
    }

    /* Toast Notification */
    .toast-notification {
      position: fixed;
      top: 24px;
      right: 24px;
      background: #10b981;
      color: #ffffff;
      padding: 12px 20px;
      border-radius: 10px;
      box-shadow: 0 8px 24px rgba(16, 185, 129, 0.35);
      display: flex;
      align-items: center;
      gap: 10px;
      font-weight: 600;
      z-index: 9999;
    }

    .badge-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 12px;
      background: rgba(245, 184, 15, 0.15);
      border: 1px solid rgba(245, 184, 15, 0.3);
      border-radius: 999px;
      font-size: var(--fs-sm);
      font-weight: 700;
      color: #b45309;
      margin-bottom: 8px;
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
      font-size: var(--fs-xl);
      color: #380710;
      line-height: 1.25;
    }

    .subtitle {
      color: #64748b;
      font-size: var(--fs-base);
      margin-top: 4px;
    }

    .gold-icon {
      color: #f5b80f;
    }

    .header-actions {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      align-items: center;
    }

    /* Preset Dropdown */
    .preset-dropdown-wrapper {
      position: relative;
    }

    .dropdown-menu {
      position: absolute;
      top: 100%;
      right: 0;
      margin-top: 6px;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
      padding: 6px;
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 220px;
      z-index: 50;
    }

    .dropdown-item {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 14px;
      border-radius: 8px;
      font-size: var(--fs-sm);
      color: #334155;
      text-align: left;
      transition: background 0.15s ease;
      background: transparent;
      border: none;
      width: 100%;
      cursor: pointer;
    }

    .dropdown-item:hover {
      background: #f1f5f9;
      color: #0f172a;
    }

    /* Planning KPI Ribbon */
    .planning-kpi-ribbon {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 16px;
      margin-bottom: 24px;
    }

    .kpi-mini-card {
      background: #ffffff;
      border: 1px solid rgba(245, 184, 15, 0.25);
      border-radius: 12px;
      padding: 14px 16px;
      display: flex;
      align-items: center;
      gap: 14px;
      cursor: pointer;
      transition: all 0.2s ease;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
    }

    .kpi-mini-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 16px rgba(0, 0, 0, 0.08);
      border-color: rgba(245, 184, 15, 0.5);
    }

    .kpi-mini-card.active-card {
      background: rgba(245, 184, 15, 0.06);
      border-color: #f5b80f;
      box-shadow: 0 4px 14px rgba(245, 184, 15, 0.2);
    }

    .kpi-mini-icon {
      width: 44px;
      height: 44px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--fs-lg);
      flex-shrink: 0;
    }

    .kpi-mini-icon.gold { background: rgba(245, 184, 15, 0.15); color: #b45309; }
    .kpi-mini-icon.blue { background: rgba(59, 130, 246, 0.15); color: #1d4ed8; }
    .kpi-mini-icon.purple { background: rgba(139, 92, 246, 0.15); color: #6d28d9; }
    .kpi-mini-icon.emerald { background: rgba(16, 185, 129, 0.15); color: #047857; }

    .kpi-mini-info {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .kpi-mini-label {
      font-size: var(--fs-sm);
      color: #64748b;
      font-weight: 600;
    }

    .kpi-mini-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 4px 8px;
    }

    .kpi-mini-val {
      font-size: var(--fs-md);
      font-weight: 700;
      color: #1e293b;
    }

    .kpi-mini-tag {
      font-size: var(--fs-xs);
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 6px;
      background: #f1f5f9;
      color: #475569;
      white-space: nowrap;
    }

    .kpi-mini-tag.green { background: #dcfce7; color: #15803d; }
    .kpi-mini-tag.amber { background: #fef3c7; color: #b45309; }

    /* Navigation Tabs */
    .planning-nav-tabs {
      display: flex;
      gap: 8px;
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
      font-size: var(--fs-base);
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
      font-size: var(--fs-xs);
    }

    .nav-tab.active .tab-badge {
      background: #f5b80f;
      color: #380710;
      font-weight: 700;
    }

    /* Common Tab Toolbar (Search + Filters) */
    .tab-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 20px;
    }

    .search-box {
      position: relative;
      flex: 1;
      min-width: 260px;
      max-width: 440px;
    }

    .search-box input {
      width: 100%;
      padding: 9px 36px 9px 36px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font-size: var(--fs-sm);
      outline: none;
      background: #ffffff;
      transition: border-color 0.2s ease;
    }

    .search-box input:focus {
      border-color: #f5b80f;
      box-shadow: 0 0 0 3px rgba(245, 184, 15, 0.15);
    }

    .search-icon {
      position: absolute;
      left: 12px;
      top: 50%;
      transform: translateY(-50%);
      color: #94a3b8;
      font-size: var(--fs-sm);
    }

    .clear-search {
      position: absolute;
      right: 12px;
      top: 50%;
      transform: translateY(-50%);
      color: #94a3b8;
      background: none;
      border: none;
      cursor: pointer;
    }

    .filter-group {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .filter-pills-row {
      display: flex;
      gap: 4px;
      background: #f1f5f9;
      padding: 3px;
      border-radius: 8px;
    }

    .filter-pill {
      padding: 6px 12px;
      font-size: var(--fs-sm);
      font-weight: 600;
      border-radius: 6px;
      color: #64748b;
      background: transparent;
      border: none;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .filter-pill.active {
      background: #ffffff;
      color: #1e293b;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
    }

    .filter-select {
      padding: 8px 12px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font-size: var(--fs-sm);
      color: #334155;
      background: #ffffff;
      outline: none;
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
      font-size: var(--fs-sm);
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
      font-size: var(--fs-2xl);
      font-weight: 700;
      color: #f5b80f;
    }

    .stats-label {
      font-size: var(--fs-sm);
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
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: var(--gold-gradient);
      color: #380710;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      box-shadow: 0 4px 10px rgba(245, 184, 15, 0.35);
      border: none;
      font-size: var(--fs-base);
      transition: transform 0.2s ease;
    }

    .step-circle:hover {
      transform: scale(1.08);
    }

    .timeline-card.completed .step-circle {
      background: #22c55e;
      color: #ffffff;
      box-shadow: none;
    }

    .step-line {
      width: 2px;
      min-height: 40px;
      background: #e2e8f0;
      flex: 1;
    }

    .stepper-body {
      flex: 1;
      min-width: 0;
    }

    /* Phones: put the action buttons on their own row under the item text */
    @media (max-width: 600px) {
      .timeline-card {
        flex-wrap: wrap;
        padding: 16px;
        gap: 12px;
      }
      .timeline-card .stepper-body {
        flex-basis: calc(100% - 56px);
      }
      .timeline-card .stepper-actions {
        flex-basis: 100%;
        flex-wrap: wrap;
        justify-content: flex-end;
        padding-top: 10px;
        border-top: 1px dashed #e2e8f0;
      }
    }

    .card-top-row {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      margin-bottom: 6px;
    }

    .event-time {
      font-size: var(--fs-sm);
      font-weight: 700;
      color: #b45309;
      background: #fef3c7;
      padding: 3px 10px;
      border-radius: 6px;
    }

    .lead-badge {
      font-size: var(--fs-sm);
      color: #475569;
      background: #f1f5f9;
      padding: 3px 10px;
      border-radius: 6px;
    }

    .badge-done-pill {
      font-size: var(--fs-xs);
      font-weight: 700;
      color: #15803d;
      background: #dcfce7;
      padding: 3px 8px;
      border-radius: 6px;
    }

    .event-title {
      font-size: var(--fs-md);
      color: #1e293b;
      margin-bottom: 2px;
    }

    .event-alt-title {
      font-size: var(--fs-sm);
      color: #64748b;
      margin-bottom: 6px;
      font-style: italic;
    }

    .event-desc {
      font-size: var(--fs-sm);
      color: #334155;
      line-height: 1.5;
    }

    .event-note {
      margin-top: 8px;
      font-size: var(--fs-sm);
      color: #0369a1;
      background: #e0f2fe;
      padding: 6px 12px;
      border-radius: 6px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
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
      font-size: var(--fs-sm);
      padding: 7px 12px;
      background: #f1f5f9;
      border-radius: 6px;
      color: #334155;
      border: 1px solid #e2e8f0;
      cursor: pointer;
    }

    .btn-check.active {
      background: #dcfce7;
      color: #15803d;
      border-color: #86efac;
    }

    .icon-btn {
      width: 34px;
      height: 34px;
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      color: #64748b;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .icon-btn:hover {
      background: #f1f5f9;
      color: #1e293b;
    }

    .icon-btn.edit:hover {
      color: #2563eb;
      border-color: #93c5fd;
      background: #eff6ff;
    }

    .icon-btn.delete:hover {
      color: #ef4444;
      border-color: #fca5a5;
      background: #fef2f2;
    }

    /* Checklist Tab */
    .checklist-progress-card {
      padding: 18px 22px;
      margin-bottom: 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 16px;
    }

    .progress-title-row {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .progress-title-row h3 {
      font-size: var(--fs-md);
      color: #1e293b;
    }

    .progress-sub-text {
      color: #64748b;
      font-size: var(--fs-sm);
      margin-top: 4px;
    }

    .progress-bar-container {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 280px;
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
      font-size: var(--fs-md);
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
      gap: 12px;
    }

    .phase-icon-circle {
      width: 40px;
      height: 40px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--fs-md);
    }

    .phase-name-box {
      display: flex;
      flex-direction: column;
    }

    .phase-km {
      font-size: var(--fs-md);
      font-weight: 700;
      color: #1e293b;
    }

    .phase-en {
      color: #64748b;
      font-size: var(--fs-sm);
    }

    .phase-header-actions {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .phase-count-badge {
      background: #f1f5f9;
      color: #334155;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: var(--fs-sm);
      font-weight: 700;
    }

    .btn-phase-action {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      color: #475569;
      padding: 6px 10px;
      border-radius: 6px;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .btn-phase-action:hover {
      background: #dcfce7;
      color: #15803d;
      border-color: #86efac;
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
      padding: 12px 14px;
      border-radius: 8px;
      background: #f8fafc;
      border: 1px solid #f1f5f9;
      transition: all 0.15s ease;
    }

    .task-row:hover {
      background: #f1f5f9;
      border-color: #e2e8f0;
    }

    .task-done {
      opacity: 0.65;
      background: #f8fafc;
    }

    .task-checkbox-container {
      position: relative;
      cursor: pointer;
      display: flex;
      align-items: center;
    }

    .task-checkbox-container input {
      position: absolute;
      opacity: 0;
      cursor: pointer;
    }

    .checkmark {
      width: 22px;
      height: 22px;
      background-color: #ffffff;
      border: 2px solid #cbd5e1;
      border-radius: 6px;
      display: inline-block;
      transition: all 0.2s ease;
    }

    .task-checkbox-container input:checked ~ .checkmark {
      background-color: #22c55e;
      border-color: #22c55e;
    }

    .task-checkbox-container input:checked ~ .checkmark:after {
      content: "";
      position: absolute;
      left: 7px;
      top: 3px;
      width: 5px;
      height: 10px;
      border: solid white;
      border-width: 0 2px 2px 0;
      transform: rotate(45deg);
    }

    .task-info {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .task-text-km {
      font-size: var(--fs-base);
      color: #1e293b;
      font-weight: 500;
    }

    .task-text-en {
      font-size: var(--fs-sm);
      color: #64748b;
    }

    .task-notes-sub {
      font-size: var(--fs-sm);
      color: #0369a1;
      margin-top: 2px;
    }

    .task-meta {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .priority-badge {
      font-size: var(--fs-xs);
      padding: 3px 8px;
      border-radius: 4px;
      font-weight: 700;
    }

    .priority-badge.high { background: #fee2e2; color: #b91c1c; }
    .priority-badge.medium { background: #fef3c7; color: #b45309; }
    .priority-badge.low { background: #e0f2fe; color: #0369a1; }

    .assigned-badge {
      font-size: var(--fs-xs);
      color: #475569;
      background: #e2e8f0;
      padding: 3px 8px;
      border-radius: 4px;
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .due-badge {
      font-size: var(--fs-xs);
      color: #64748b;
      background: #f1f5f9;
      padding: 3px 8px;
      border-radius: 4px;
    }

    /* Vendors Tab */
    .vendor-kpi-banner {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 16px;
      padding: 16px 20px;
      margin-bottom: 20px;
    }

    .vendor-kpi-item {
      display: flex;
      flex-direction: column;
      gap: 2px;
      border-right: 1px solid #f1f5f9;
      padding-right: 12px;
    }

    .vendor-kpi-item:last-child {
      border-right: none;
    }

    .v-kpi-label {
      font-size: var(--fs-sm);
      color: #64748b;
      font-weight: 600;
    }

    .v-kpi-val {
      font-size: var(--fs-xl);
      font-weight: 700;
    }

    .v-kpi-sub {
      font-size: var(--fs-xs);
      color: #94a3b8;
    }

    .vendors-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
      gap: 20px;
    }

    .vendor-card {
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .vendor-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .vendor-category {
      font-size: var(--fs-sm);
      color: #92400e;
      background: rgba(245, 184, 15, 0.15);
      padding: 4px 10px;
      border-radius: 999px;
      font-weight: 700;
    }

    .badge-success { background: #dcfce7; color: #15803d; }
    .badge-primary { background: #e0f2fe; color: #0369a1; }
    .badge-warning { background: #fef3c7; color: #b45309; }

    .badge {
      font-size: var(--fs-xs);
      font-weight: 700;
      padding: 3px 8px;
      border-radius: 999px;
    }

    .vendor-name {
      font-size: var(--fs-lg);
      color: #0f172a;
      line-height: 1.3;
    }

    .vendor-person {
      font-size: var(--fs-sm);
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
      font-size: var(--fs-sm);
      text-decoration: none;
      font-weight: 600;
      transition: opacity 0.2s ease;
    }

    .contact-pill:hover {
      opacity: 0.85;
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
      font-size: var(--fs-sm);
    }

    .price-label {
      display: block;
      color: #64748b;
      font-size: var(--fs-xs);
    }

    .vendor-notes {
      font-size: var(--fs-sm);
      color: #475569;
      background: #fafaf9;
      padding: 8px 12px;
      border-radius: 6px;
      line-height: 1.4;
    }

    .vendor-actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-top: auto;
      padding-top: 8px;
      border-top: 1px solid #f1f5f9;
    }

    /* Seating Tab */
    .seating-kpi-bar {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 14px;
      padding: 16px 20px;
      margin-bottom: 20px;
    }

    .seating-kpi-item {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .s-label {
      font-size: var(--fs-sm);
      color: #64748b;
      font-weight: 600;
    }

    .s-val {
      font-size: var(--fs-xl);
      font-weight: 700;
      color: #1e293b;
    }

    /* Unassigned Tray */
    .unassigned-tray {
      padding: 18px 20px;
      margin-bottom: 20px;
      background: #fffbeb;
      border-color: #fde68a;
    }

    .tray-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 6px;
    }

    .tray-header h4 {
      display: flex;
      align-items: center;
      gap: 8px;
      color: #92400e;
      font-size: var(--fs-base);
    }

    .close-tray-btn {
      color: #92400e;
      background: none;
      border: none;
      cursor: pointer;
      font-size: var(--fs-base);
    }

    .unassigned-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 10px;
    }

    .guest-assign-chip {
      background: #ffffff;
      border: 1px solid #fcd34d;
      padding: 4px 10px;
      border-radius: 6px;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: var(--fs-sm);
      color: #78350f;
    }

    .quick-table-select {
      font-size: var(--fs-sm);
      padding: 2px 6px;
      border-radius: 4px;
      border: 1px solid #d97706;
      background: #fffbeb;
      color: #92400e;
      cursor: pointer;
    }

    /* Tables Grid */
    .tables-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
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
      font-size: var(--fs-lg);
      flex-shrink: 0;
    }

    .table-title-area {
      flex: 1;
    }

    .table-title-area h3 {
      font-size: var(--fs-base);
      color: #1e293b;
    }

    .table-cat-badge {
      display: inline-block;
      font-size: var(--fs-xs);
      color: #b45309;
      background: rgba(245, 184, 15, 0.12);
      padding: 2px 6px;
      border-radius: 4px;
      margin-top: 2px;
    }

    .capacity-pill {
      font-size: var(--fs-sm);
      font-weight: 700;
      padding: 4px 10px;
      background: #f1f5f9;
      color: #334155;
      border-radius: 999px;
    }

    .capacity-pill.near-full {
      background: #fef3c7;
      color: #b45309;
    }

    .capacity-pill.full {
      background: #fee2e2;
      color: #dc2626;
    }

    .seat-meter {
      height: 6px;
      background: #e2e8f0;
      border-radius: 999px;
      overflow: hidden;
      margin-top: -6px;
    }

    .seat-meter-fill {
      height: 100%;
      border-radius: 999px;
      transition: width 0.3s ease;
    }

    .bg-green { background: #22c55e; }
    .bg-amber { background: #f59e0b; }
    .bg-red { background: #ef4444; }

    .table-notes-text {
      font-size: var(--fs-sm);
      color: #64748b;
    }

    .assigned-guests-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .section-sub {
      font-size: var(--fs-sm);
      font-weight: 600;
      color: #475569;
    }

    .guest-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      min-height: 32px;
    }

    .guest-tag {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: #f1f5f9;
      border: 1px solid #e2e8f0;
      padding: 4px 10px;
      border-radius: 6px;
      font-size: var(--fs-sm);
      color: #1e293b;
    }

    .tag-remove-btn {
      color: #94a3b8;
      font-size: var(--fs-xs);
      background: none;
      border: none;
      cursor: pointer;
    }

    .tag-remove-btn:hover { color: #ef4444; }

    .add-guest-input-row {
      display: flex;
      gap: 8px;
      margin-top: 4px;
    }

    .add-guest-input-row input {
      flex: 1;
      padding: 8px 12px;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      font-size: var(--fs-sm);
      outline: none;
    }

    .add-guest-input-row input:focus {
      border-color: #f5b80f;
    }

    .table-card-footer {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-top: auto;
      padding-top: 10px;
      border-top: 1px solid #f1f5f9;
    }

    .btn-xs {
      padding: 4px 10px;
      font-size: var(--fs-xs);
      border-radius: 4px;
    }

    /* Modal Styling */
    .modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.6);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      padding: 20px;
      overflow-x: hidden;
    }

    .modal-card {
      width: 100%;
      max-width: 600px;
      background: #ffffff;
      border-radius: 16px;
      max-height: 90vh;
      display: flex;
      flex-direction: column;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.2);
      overflow: hidden;
    }

    .modal-header {
      padding: 18px 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid #e2e8f0;
      flex-shrink: 0;
    }

    .modal-header h3 {
      font-size: var(--fs-lg);
      color: #1e293b;
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .close-btn {
      color: #94a3b8;
      background: none;
      border: none;
      font-size: var(--fs-lg);
      cursor: pointer;
    }

    .close-btn:hover { color: #0f172a; }

    .modal-body {
      padding: 24px;
      overflow-y: auto;
      overflow-x: hidden;
      display: flex;
      flex-direction: column;
      gap: 14px;
      min-width: 0;
      width: 100%;
      box-sizing: border-box;
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
      min-width: 0;
      width: 100%;
    }

    .form-group label {
      font-size: var(--fs-sm);
      font-weight: 600;
      color: #334155;
    }

    .capacity-hint-text {
      font-size: var(--fs-xs);
      color: #b45309;
      line-height: 1.35;
      margin-top: 2px;
    }

    .form-group input, .form-group select, .form-group textarea {
      padding: 9px 12px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font-size: var(--fs-sm);
      outline: none;
      transition: border-color 0.2s ease, box-shadow 0.2s ease;
      width: 100%;
      max-width: 100%;
      min-width: 0;
      box-sizing: border-box;
    }

    .form-group select {
      text-overflow: ellipsis;
      white-space: nowrap;
      overflow: hidden;
    }

    .form-group textarea {
      resize: vertical;
    }

    .form-group input:focus, .form-group select:focus, .form-group textarea:focus {
      border-color: #f5b80f;
      box-shadow: 0 0 0 3px rgba(245, 184, 15, 0.15);
    }

    .form-row {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
      width: 100%;
      min-width: 0;
    }

    .modal-footer {
      padding: 16px 24px;
      display: flex;
      justify-content: flex-end;
      gap: 12px;
      border-top: 1px solid #e2e8f0;
      background: #f8fafc;
      border-radius: 0 0 16px 16px;
      flex-shrink: 0;
    }

    .empty-state-card {
      padding: 48px 24px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
      color: #64748b;
    }

    .empty-icon {
      font-size: var(--fs-4xl);
      color: #cbd5e1;
    }

    .col-span-full {
      grid-column: 1 / -1;
    }

    .font-money {
      font-feature-settings: "tnum";
      font-variant-numeric: tabular-nums;
    }

    .text-green { color: #16a34a; }
    .text-red { color: #dc2626; }
    .gold-text { color: #b45309; }

    @media (max-width: 1180px) {
      .planning-kpi-ribbon {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 1024px) {
      .planning-page {
        padding: 20px 20px 60px;
      }
      .planning-kpi-ribbon {
        grid-template-columns: repeat(2, 1fr);
      }
      .header-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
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
        font-size: var(--fs-sm);
      }
      .planning-kpi-ribbon {
        grid-template-columns: 1fr 1fr;
        gap: 12px;
      }
      .planning-nav-tabs {
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        padding-bottom: 4px;
        flex-wrap: nowrap;
      }
      .tab-toolbar {
        flex-direction: column;
        align-items: stretch;
      }
      .search-box {
        max-width: 100%;
        width: 100%;
      }
      .filter-group {
        width: 100%;
      }
      .filter-pills-row {
        width: 100%;
        overflow-x: auto;
        flex-wrap: nowrap;
      }
      .timeline-intro {
        flex-direction: column;
        align-items: flex-start;
        gap: 12px;
      }
      .intro-stats {
        text-align: left;
      }
      .checklist-progress-card {
        flex-direction: column;
        align-items: stretch;
        gap: 12px;
      }
      .progress-bar-container {
        min-width: 0;
        width: 100%;
      }
      .form-row {
        grid-template-columns: 1fr;
      }
      .vendor-kpi-banner {
        grid-template-columns: 1fr 1fr;
      }
      .vendor-kpi-item {
        border-right: none;
      }
      .seating-kpi-bar {
        grid-template-columns: 1fr 1fr;
      }
    }

    @media (max-width: 600px) {
      .form-row {
        grid-template-columns: 1fr;
        gap: 12px;
      }
      .task-row {
        flex-wrap: wrap;
        gap: 10px;
      }
      .task-info {
        min-width: calc(100% - 44px);
      }
      .task-meta {
        width: 100%;
        margin-top: 4px;
      }
      .task-actions {
        width: 100%;
        display: flex;
        justify-content: flex-end;
        gap: 6px;
      }
      .phase-header {
        flex-direction: column;
        align-items: flex-start;
        gap: 10px;
      }
      .phase-header-actions {
        width: 100%;
        justify-content: space-between;
      }
    }

    @media (max-width: 480px) {
      .planning-page {
        padding: 14px 10px 50px;
      }
      .planning-kpi-ribbon {
        grid-template-columns: 1fr;
      }
      .nav-tab {
        padding: 8px 12px;
        font-size: var(--fs-sm);
      }
      .vendor-pricing {
        grid-template-columns: 1fr;
        gap: 6px;
      }
      .header-actions .btn {
        flex: 1 1 100%;
      }
      .seating-kpi-bar {
        grid-template-columns: 1fr;
      }
      .vendor-kpi-banner {
        grid-template-columns: 1fr;
      }
      .modal-card {
        max-height: 94vh;
        width: 100%;
        border-radius: 12px;
        overflow: hidden;
      }
      .modal-header {
        padding: 14px 16px;
      }
      .modal-body {
        padding: 14px;
        overflow-x: hidden;
      }
      .modal-footer {
        padding: 12px 16px;
      }
    }

    /* Print Styles */
    @media print {
      .no-print {
        display: none !important;
      }
      .planning-page {
        padding: 0 !important;
        max-width: 100% !important;
      }
      .timeline-card, .phase-card, .vendor-card, .table-card {
        box-shadow: none !important;
        border: 1px solid #cbd5e1 !important;
        break-inside: avoid;
        page-break-inside: avoid;
      }
    }
  `]
})
export class PlanningComponent implements OnInit {
  readonly planningService = inject(PlanningService);
  readonly translationService = inject(TranslationService);
  readonly gasApiService = inject(GasApiService);
  readonly Math = Math;

  // Active Tab
  readonly activeTab = signal<'timeline' | 'checklist' | 'vendors' | 'seating'>('timeline');

  // Search and Filter Signals
  readonly timelineSearchQuery = signal<string>('');
  readonly timelineFilterStatus = signal<'all' | 'pending' | 'completed'>('all');
  readonly showPresetDropdown = signal<boolean>(false);

  readonly checklistSearchQuery = signal<string>('');
  readonly checklistPhaseFilter = signal<string>('all');
  readonly checklistPriorityFilter = signal<string>('all');
  readonly checklistStatusFilter = signal<'all' | 'pending' | 'completed'>('all');

  readonly vendorSearchQuery = signal<string>('');
  readonly vendorStatusFilter = signal<string>('all');

  readonly seatingSearchQuery = signal<string>('');
  readonly showUnassignedTray = signal<boolean>(false);

  // Guests from Database
  readonly allGuests = signal<Guest[]>([]);

  // Toast message
  readonly toastMessage = signal<string | null>(null);

  // Modal State
  readonly modalType = signal<'timeline' | 'checklist' | 'vendor' | 'table' | null>(null);
  readonly isEditing = signal<boolean>(false);
  readonly editingId = signal<string | null>(null);

  readonly phases: { key: ChecklistPhase; nameKm: string; nameEn: string; icon: string; color: string; bg: string }[] = [
    { key: '3_months', nameKm: '៣ ខែមុន', nameEn: '3 Months Before', icon: 'fa-calendar-days', color: '#2563eb', bg: '#eff6ff' },
    { key: '1_month', nameKm: '១ ខែមុន', nameEn: '1 Month Before', icon: 'fa-calendar-check', color: '#7c3aed', bg: '#f5f3ff' },
    { key: '1_week', nameKm: '១ សប្តាហ៍មុន', nameEn: '1 Week Before', icon: 'fa-clock', color: '#d97706', bg: '#fffbeb' },
    { key: 'day_before', nameKm: '១ ថ្ងៃមុន', nameEn: 'Day Before', icon: 'fa-bell', color: '#dc2626', bg: '#fef2f2' },
    { key: 'event_day', nameKm: 'ថ្ងៃកម្មវិធី', nameEn: 'Event Day', icon: 'fa-ring', color: '#059669', bg: '#ecfdf5' },
    { key: 'post_event', nameKm: 'ក្រោយកម្មវិធី', nameEn: 'Post Event', icon: 'fa-heart', color: '#db2777', bg: '#fdf2f8' }
  ];

  // Forms
  timelineForm = {
    time: '',
    titleKm: '',
    titleEn: '',
    descKm: '',
    descEn: '',
    icon: 'fa-hands-praying',
    leadPerson: '',
    notes: ''
  };

  checklistForm = {
    phase: '1_week' as ChecklistPhase,
    taskKm: '',
    taskEn: '',
    priority: 'high' as 'high' | 'medium' | 'low',
    dueDate: '',
    assignedTo: '',
    notes: ''
  };

  vendorForm = {
    categoryKm: '',
    categoryEn: '',
    name: '',
    contactPerson: '',
    phone: '',
    telegram: '',
    status: 'booked' as 'inquired' | 'booked' | 'completed',
    quotedPriceUSD: 0,
    depositUSD: 0,
    remainingUSD: 0,
    notes: ''
  };

  tableForm = {
    tableNumber: 1,
    tableNameKm: '',
    tableNameEn: '',
    capacity: 9,
    category: 'general',
    notes: ''
  };

  async ngOnInit(): Promise<void> {
    try {
      const guests = await this.gasApiService.getAllGuests();
      this.allGuests.set(guests || []);
    } catch (e) {
      console.warn('Could not load guests for seating', e);
    }
  }

  // Filtered Timeline
  readonly filteredTimeline = computed(() => {
    let list = this.planningService.timeline();
    const query = this.timelineSearchQuery().trim().toLowerCase();
    const status = this.timelineFilterStatus();

    if (status === 'completed') {
      list = list.filter(e => e.completed);
    } else if (status === 'pending') {
      list = list.filter(e => !e.completed);
    }

    if (query) {
      list = list.filter(e =>
        (e.titleKm && e.titleKm.toLowerCase().includes(query)) ||
        (e.titleEn && e.titleEn.toLowerCase().includes(query)) ||
        (e.descKm && e.descKm.toLowerCase().includes(query)) ||
        (e.descEn && e.descEn.toLowerCase().includes(query)) ||
        (e.leadPerson && e.leadPerson.toLowerCase().includes(query)) ||
        (e.time && e.time.toLowerCase().includes(query))
      );
    }
    return list;
  });

  // Filtered Vendors
  readonly filteredVendors = computed(() => {
    let list = this.planningService.vendors();
    const query = this.vendorSearchQuery().trim().toLowerCase();
    const status = this.vendorStatusFilter();

    if (status !== 'all') {
      list = list.filter(v => v.status === status);
    }

    if (query) {
      list = list.filter(v =>
        (v.name && v.name.toLowerCase().includes(query)) ||
        (v.contactPerson && v.contactPerson.toLowerCase().includes(query)) ||
        (v.phone && v.phone.includes(query)) ||
        (v.telegram && v.telegram.toLowerCase().includes(query)) ||
        (v.categoryKm && v.categoryKm.toLowerCase().includes(query)) ||
        (v.categoryEn && v.categoryEn.toLowerCase().includes(query))
      );
    }
    return list;
  });

  // Filtered Seating
  readonly filteredSeating = computed(() => {
    let list = this.planningService.seating();
    const query = this.seatingSearchQuery().trim().toLowerCase();

    if (query) {
      list = list.filter(t =>
        (t.tableNameKm && t.tableNameKm.toLowerCase().includes(query)) ||
        (t.tableNameEn && t.tableNameEn.toLowerCase().includes(query)) ||
        (t.notes && t.notes.toLowerCase().includes(query)) ||
        (t.assignedGuests && t.assignedGuests.some(g => g.toLowerCase().includes(query)))
      );
    }
    return list;
  });

  // Unassigned Guests
  readonly unassignedGuests = computed(() => {
    const allAssigned = new Set<string>();
    for (const table of this.planningService.seating()) {
      for (const g of table.assignedGuests) {
        allAssigned.add(g.trim().toLowerCase());
      }
    }

    return this.allGuests().filter(g => {
      const name = g.name?.trim().toLowerCase();
      if (!name) return false;
      return !allAssigned.has(name);
    });
  });

  getCompletedTimelineCount(): number {
    return this.planningService.timeline().filter(e => e.completed).length;
  }

  getPhaseItems(phase: ChecklistPhase): ChecklistItem[] {
    return this.planningService.checklist().filter(item => item.phase === phase);
  }

  getFilteredPhaseItems(phase: ChecklistPhase): ChecklistItem[] {
    let items = this.getPhaseItems(phase);
    const query = this.checklistSearchQuery().trim().toLowerCase();
    const priority = this.checklistPriorityFilter();
    const status = this.checklistStatusFilter();

    if (priority !== 'all') {
      items = items.filter(i => i.priority === priority);
    }
    if (status === 'completed') {
      items = items.filter(i => i.completed);
    } else if (status === 'pending') {
      items = items.filter(i => !i.completed);
    }
    if (query) {
      items = items.filter(i =>
        (i.taskKm && i.taskKm.toLowerCase().includes(query)) ||
        (i.taskEn && i.taskEn.toLowerCase().includes(query)) ||
        (i.assignedTo && i.assignedTo.toLowerCase().includes(query)) ||
        (i.notes && i.notes.toLowerCase().includes(query))
      );
    }
    return items;
  }

  getPhaseCompletedCount(phase: ChecklistPhase): number {
    return this.getPhaseItems(phase).filter(i => i.completed).length;
  }

  getPhaseTotalCount(phase: ChecklistPhase): number {
    return this.getPhaseItems(phase).length;
  }

  isPhaseVisible(phase: ChecklistPhase): boolean {
    const phaseFilter = this.checklistPhaseFilter();
    if (phaseFilter !== 'all' && phaseFilter !== phase) {
      return false;
    }
    return this.getPhaseTotalCount(phase) > 0;
  }

  togglePhaseComplete(phase: ChecklistPhase): void {
    const items = this.getPhaseItems(phase);
    const allDone = items.every(i => i.completed);
    this.planningService.markPhaseAll(phase, !allDone);
    this.showToast(allDone ? this.translationService.t('plan.reset_phase') : this.translationService.t('plan.mark_phase_done'));
  }

  getTableCategoryLabel(cat?: string): string {
    switch (cat) {
      case 'vip': return this.translationService.t('plan.table_category_vip');
      case 'groom_family': return this.translationService.t('plan.table_category_groom');
      case 'bride_family': return this.translationService.t('plan.table_category_bride');
      case 'friends': return this.translationService.t('plan.table_category_friends');
      default: return this.translationService.t('plan.table_category_general');
    }
  }

  addGuestToTable(tableId: string, inputEl: HTMLInputElement): void {
    const val = inputEl.value.trim();
    if (val) {
      const table = this.planningService.seating().find(t => t.id === tableId);
      const cap = Math.min(9, table?.capacity || 9);
      if (table && table.assignedGuests.length >= cap) {
        alert(this.translationService.t('plan.table_full_error'));
        return;
      }
      this.planningService.assignGuestToTable(tableId, val);
      inputEl.value = '';
    }
  }

  assignGuestFromSelect(event: Event, guestName: string): void {
    const select = event.target as HTMLSelectElement;
    const tableId = select.value;
    if (tableId && guestName) {
      const table = this.planningService.seating().find(t => t.id === tableId);
      const cap = Math.min(9, table?.capacity || 9);
      if (table && table.assignedGuests.length >= cap) {
        alert(this.translationService.t('plan.table_full_error'));
        select.value = '';
        return;
      }
      this.planningService.assignGuestToTable(tableId, guestName);
      select.value = '';
    }
  }

  clearTable(tableId: string): void {
    if (confirm(this.translationService.t('plan.confirm_clear_table'))) {
      this.planningService.clearTableGuests(tableId);
    }
  }

  copyFullSchedule(): void {
    const isEn = this.translationService.isEnglish();
    const timeline = this.planningService.timeline();
    const couple = this.translationService.t('nav.brand_couple');
    const date = '01 / 03 / 2026';

    let text = `📅 ${couple} - ${this.translationService.t('plan.title')}\n📆 ${date}\n${'='.repeat(40)}\n\n`;

    timeline.forEach((event, idx) => {
      const title = isEn ? (event.titleEn || event.titleKm) : event.titleKm;
      const desc = isEn ? (event.descEn || event.descKm) : event.descKm;
      const status = event.completed ? '✅' : '⏳';
      text += `${idx + 1}. [${event.time}] ${status} ${title}\n`;
      if (event.leadPerson) text += `   👤 PIC: ${event.leadPerson}\n`;
      if (desc) text += `   📝 ${desc}\n`;
      text += `\n`;
    });

    navigator.clipboard?.writeText(text).then(() => {
      this.showToast(this.translationService.t('plan.schedule_copied'));
    }).catch(() => {
      alert(this.translationService.t('plan.schedule_copied'));
    });
  }

  printPlanning(): void {
    window.print();
  }

  togglePresetDropdown(): void {
    this.showPresetDropdown.update(v => !v);
  }

  applyPreset(type: 'engagement' | 'wedding'): void {
    this.showPresetDropdown.set(false);
    if (confirm(this.translationService.t('plan.confirm_reset_timeline'))) {
      this.planningService.loadPresetTimeline(type);
      this.showToast(this.translationService.t('plan.switch_preset'));
    }
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      if (this.toastMessage() === msg) {
        this.toastMessage.set(null);
      }
    }, 3000);
  }

  // Modals Open
  openAddTimelineModal(): void {
    this.isEditing.set(false);
    this.editingId.set(null);
    this.timelineForm = {
      time: '',
      titleKm: '',
      titleEn: '',
      descKm: '',
      descEn: '',
      icon: 'fa-hands-praying',
      leadPerson: '',
      notes: ''
    };
    this.modalType.set('timeline');
  }

  openEditTimelineModal(event: TimelineEvent): void {
    this.isEditing.set(true);
    this.editingId.set(event.id);
    this.timelineForm = {
      time: event.time || '',
      titleKm: event.titleKm || '',
      titleEn: event.titleEn || '',
      descKm: event.descKm || '',
      descEn: event.descEn || '',
      icon: event.icon || 'fa-clock',
      leadPerson: event.leadPerson || '',
      notes: event.notes || ''
    };
    this.modalType.set('timeline');
  }

  openAddChecklistModal(): void {
    this.isEditing.set(false);
    this.editingId.set(null);
    this.checklistForm = {
      phase: '1_week',
      taskKm: '',
      taskEn: '',
      priority: 'high',
      dueDate: '',
      assignedTo: '',
      notes: ''
    };
    this.modalType.set('checklist');
  }

  openEditChecklistModal(task: ChecklistItem): void {
    this.isEditing.set(true);
    this.editingId.set(task.id);
    this.checklistForm = {
      phase: task.phase,
      taskKm: task.taskKm || '',
      taskEn: task.taskEn || '',
      priority: task.priority || 'medium',
      dueDate: task.dueDate || '',
      assignedTo: task.assignedTo || '',
      notes: task.notes || ''
    };
    this.modalType.set('checklist');
  }

  openAddVendorModal(): void {
    this.isEditing.set(false);
    this.editingId.set(null);
    this.vendorForm = {
      categoryKm: '',
      categoryEn: '',
      name: '',
      contactPerson: '',
      phone: '',
      telegram: '',
      status: 'booked',
      quotedPriceUSD: 0,
      depositUSD: 0,
      remainingUSD: 0,
      notes: ''
    };
    this.modalType.set('vendor');
  }

  openEditVendorModal(vendor: VendorContact): void {
    this.isEditing.set(true);
    this.editingId.set(vendor.id);
    this.vendorForm = {
      categoryKm: vendor.categoryKm || '',
      categoryEn: vendor.categoryEn || '',
      name: vendor.name || '',
      contactPerson: vendor.contactPerson || '',
      phone: vendor.phone || '',
      telegram: vendor.telegram || '',
      status: vendor.status || 'booked',
      quotedPriceUSD: vendor.quotedPriceUSD || 0,
      depositUSD: vendor.depositUSD || 0,
      remainingUSD: vendor.remainingUSD || 0,
      notes: vendor.notes || ''
    };
    this.modalType.set('vendor');
  }

  openAddTableModal(): void {
    this.isEditing.set(false);
    this.editingId.set(null);
    const count = this.planningService.seating().length + 1;
    this.tableForm = {
      tableNumber: count,
      tableNameKm: `តុលេខ ${count}៖ `,
      tableNameEn: `Table ${count}: `,
      capacity: 9,
      category: 'general',
      notes: ''
    };
    this.modalType.set('table');
  }

  openEditTableModal(table: TableSeating): void {
    this.isEditing.set(true);
    this.editingId.set(table.id);
    this.tableForm = {
      tableNumber: table.tableNumber,
      tableNameKm: table.tableNameKm || '',
      tableNameEn: table.tableNameEn || '',
      capacity: Math.min(9, Math.max(1, table.capacity || 9)),
      category: table.category || 'general',
      notes: table.notes || ''
    };
    this.modalType.set('table');
  }

  closeModal(): void {
    this.modalType.set(null);
    this.isEditing.set(false);
    this.editingId.set(null);
  }

  getModalTitle(): string {
    const isEdit = this.isEditing();
    switch (this.modalType()) {
      case 'timeline':
        return isEdit ? this.translationService.t('plan.modal_timeline_edit') : this.translationService.t('plan.modal_timeline_title');
      case 'checklist':
        return isEdit ? this.translationService.t('plan.modal_checklist_edit') : this.translationService.t('plan.modal_checklist_title');
      case 'vendor':
        return isEdit ? this.translationService.t('plan.modal_vendor_edit') : this.translationService.t('plan.modal_vendor_title');
      case 'table':
        return isEdit ? this.translationService.t('plan.modal_table_edit') : this.translationService.t('plan.modal_table_title');
      default:
        return '';
    }
  }

  saveModalItem(): void {
    const isEdit = this.isEditing();
    const id = this.editingId();

    switch (this.modalType()) {
      case 'timeline': {
        if (!this.timelineForm.titleKm.trim()) {
          alert('សូមបញ្ចូលឈ្មោះកម្មវិធី (Please enter ceremony title)');
          return;
        }
        if (isEdit && id) {
          const current = this.planningService.timeline().find(e => e.id === id);
          this.planningService.updateTimelineEvent({
            ...this.timelineForm,
            id,
            completed: current ? current.completed : false
          });
        } else {
          this.planningService.addTimelineEvent({
            ...this.timelineForm,
            completed: false
          });
        }
        break;
      }

      case 'checklist': {
        if (!this.checklistForm.taskKm.trim()) {
          alert('សូមបញ្ចូលឈ្មោះកិច្ចការ (Please enter task name)');
          return;
        }
        if (isEdit && id) {
          const current = this.planningService.checklist().find(i => i.id === id);
          this.planningService.updateChecklistItem({
            ...this.checklistForm,
            id,
            completed: current ? current.completed : false
          });
        } else {
          this.planningService.addChecklistItem({
            ...this.checklistForm,
            completed: false
          });
        }
        break;
      }

      case 'vendor': {
        if (!this.vendorForm.name.trim()) {
          alert('សូមបញ្ចូលឈ្មោះអាជីវកម្ម (Please enter vendor name)');
          return;
        }
        const remainingUSD = Math.max(0, (Number(this.vendorForm.quotedPriceUSD) || 0) - (Number(this.vendorForm.depositUSD) || 0));
        if (isEdit && id) {
          this.planningService.updateVendor({
            ...this.vendorForm,
            id,
            remainingUSD
          });
        } else {
          this.planningService.addVendor({
            ...this.vendorForm,
            remainingUSD
          });
        }
        break;
      }

      case 'table': {
        if (!this.tableForm.tableNameKm.trim()) {
          alert('សូមបញ្ចូលឈ្មោះតុ (Please enter table name)');
          return;
        }
        const clampedCapacity = Math.min(9, Math.max(1, Number(this.tableForm.capacity) || 9));
        if (isEdit && id) {
          const current = this.planningService.seating().find(t => t.id === id);
          this.planningService.updateTable({
            ...this.tableForm,
            capacity: clampedCapacity,
            id,
            assignedGuests: current ? current.assignedGuests : []
          });
        } else {
          this.planningService.addTable({
            ...this.tableForm,
            capacity: clampedCapacity,
            assignedGuests: []
          });
        }
        break;
      }
    }

    this.closeModal();
    this.showToast(this.translationService.t('common.save'));
  }
}
