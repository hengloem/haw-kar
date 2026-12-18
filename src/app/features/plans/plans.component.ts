import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import QRCode from 'qrcode';
import { PlanService } from '../../core/services/plan.service';
import { AuthService } from '../../core/services/auth.service';
import { TemplateService } from '../../core/services/template.service';
import { EventPlan, EventType } from '../../core/models/plan.model';
import { TranslationService, TranslatePipe } from '../../core/services/translation.service';
import { SearchableSelectDirective } from '../../core/directives/searchable-select.directive';

@Component({
  selector: 'app-plans',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TranslatePipe, SearchableSelectDirective],
  template: `
    <div class="plans-page">
      <!-- 1. PAGE HEADER -->
      <div class="page-header">
        <div class="header-left">
          <div class="title-with-badge">
            <h1><i class="fa-solid fa-layer-group gold-icon"></i> {{ 'plans.title' | translate }}</h1>
            <span class="events-count-pill">{{ planService.eventCount() }} {{ 'nav.events_count_unit' | translate }}</span>
          </div>
          <p class="subtitle">{{ 'plans.subtitle' | translate }}</p>
        </div>

        <div class="header-right">
          <!-- Quota Badge -->
          <div class="quota-pill" [class.quota-full]="!planService.canCreatePlan()">
            <i class="fa-solid fa-chart-pie gold-icon"></i>
            <span>{{ 'plans.quota_badge' | translate }} <strong>{{ planService.eventCount() }} / {{ authService.currentUser()?.maxEvents || 3 }}</strong></span>
            @if (planService.canCreatePlan()) {
              <small class="quota-sub text-green">({{ planService.remainingFreeEvents() }} {{ 'plans.available' | translate }})</small>
            } @else {
              <small class="quota-sub text-red">({{ 'plans.quota_full' | translate }})</small>
            }
          </div>

          <button class="btn btn-primary create-btn" (click)="openCreateModal()">
            <i class="fa-solid fa-circle-plus"></i> {{ 'plans.create_new' | translate }}
          </button>
        </div>
      </div>

      <!-- 2. EXECUTIVE KPI SUMMARY METRICS -->
      <div class="plans-kpi-grid">
        <!-- KPI 1: Event Quota & Usage -->
        <div class="kpi-metric-card glass-card">
          <div class="kpi-icon-wrap gold-icon-wrap">
            <i class="fa-solid fa-layer-group"></i>
          </div>
          <div class="kpi-info">
            <span class="kpi-label">{{ 'plans.quota_progress' | translate }}</span>
            <div class="kpi-val-row">
              <strong class="kpi-number">{{ planService.eventCount() }} / {{ authService.currentUser()?.maxEvents || 3 }}</strong>
              @if (authService.currentUser()?.tier === 'premium') {
                <span class="badge badge-vip"><i class="fa-solid fa-crown"></i> VIP</span>
              } @else {
                <span class="badge badge-free">{{ 'common.free' | translate }}</span>
              }
            </div>
            <!-- Quota Progress Bar -->
            <div class="quota-bar-track">
              <div
                class="quota-bar-fill"
                [style.width.%]="quotaPercent()"
                [class.bar-full]="!planService.canCreatePlan()"
              ></div>
            </div>
          </div>
        </div>

        <!-- KPI 2: Active Celebration Plan -->
        <div class="kpi-metric-card glass-card kpi-active-plan-card">
          <div class="kpi-icon-wrap star-icon-wrap">
            <i class="fa-solid fa-star"></i>
          </div>
          <div class="kpi-info min-w-0">
            <span class="kpi-label">{{ 'plans.kpi_active' | translate }}</span>
            <strong class="kpi-plan-name" [title]="planService.activePlan().title">
              {{ planService.activePlan().title }}
            </strong>
            <div class="kpi-active-couple">
              <i class="fa-solid fa-heart text-gold"></i>
              <span>{{ planService.activePlan().groomName }} &amp; {{ planService.activePlan().brideName }}</span>
            </div>
          </div>
          <a
            [routerLink]="['/plans', planService.activePlan().id]"
            class="kpi-jump-btn"
            [title]="'plans.dashboard_btn' | translate"
          >
            <i class="fa-solid fa-arrow-up-right-from-square"></i>
          </a>
        </div>

        <!-- KPI 3: Upcoming Celebrations -->
        <div class="kpi-metric-card glass-card">
          <div class="kpi-icon-wrap blue-icon-wrap">
            <i class="fa-solid fa-calendar-check"></i>
          </div>
          <div class="kpi-info">
            <span class="kpi-label">{{ 'plans.kpi_upcoming' | translate }}</span>
            <div class="kpi-val-row">
              <strong class="kpi-number">{{ upcomingEventsCount() }}</strong>
              <span class="kpi-sub-text">{{ 'nav.events_count_unit' | translate }}</span>
            </div>
            <div class="kpi-mini-note">
              <span>{{ planService.eventCount() - upcomingEventsCount() }} {{ 'plans.filter_past' | translate }}</span>
            </div>
          </div>
        </div>

        <!-- KPI 4: Total Target Budget -->
        <div class="kpi-metric-card glass-card">
          <div class="kpi-icon-wrap emerald-icon-wrap">
            <i class="fa-solid fa-wallet"></i>
          </div>
          <div class="kpi-info">
            <span class="kpi-label">{{ 'plans.kpi_total_budget' | translate }}</span>
            <div class="kpi-val-row">
              <strong class="kpi-number">\${{ totalBudget() | number }}</strong>
              <span class="kpi-sub-text">USD</span>
            </div>
            <div class="kpi-mini-note text-green">
              <i class="fa-solid fa-calculator"></i> {{ 'plans.kpi_total' | translate }}
            </div>
          </div>
        </div>
      </div>

      <!-- 3. SEARCH, FILTER & VIEW CONTROLS TOOLBAR -->
      <div class="controls-toolbar glass-card">
        <!-- Search Field -->
        <div class="search-box">
          <i class="fa-solid fa-magnifying-glass search-icon"></i>
          <input
            type="text"
            [placeholder]="'plans.search_placeholder' | translate"
            [ngModel]="searchQuery()"
            (ngModelChange)="searchQuery.set($event)"
          />
          @if (searchQuery()) {
            <button type="button" class="clear-search-btn" (click)="searchQuery.set('')">
              <i class="fa-solid fa-xmark"></i>
            </button>
          }
        </div>

        <!-- Filter Chips: Event Type -->
        <div class="type-filter-chips">
          <button
            type="button"
            class="chip-btn"
            [class.active]="selectedTypeFilter() === 'all'"
            (click)="selectedTypeFilter.set('all')"
          >
            <span>{{ 'plans.filter_all' | translate }}</span>
            <span class="chip-count">{{ getTypeCount('all') }}</span>
          </button>

          <button
            type="button"
            class="chip-btn"
            [class.active]="selectedTypeFilter() === 'engagement'"
            (click)="selectedTypeFilter.set('engagement')"
          >
            <i class="fa-solid fa-ring"></i>
            <span>{{ 'plans.type_engagement' | translate }}</span>
            <span class="chip-count">{{ getTypeCount('engagement') }}</span>
          </button>

          <button
            type="button"
            class="chip-btn"
            [class.active]="selectedTypeFilter() === 'wedding'"
            (click)="selectedTypeFilter.set('wedding')"
          >
            <i class="fa-solid fa-champagne-glasses"></i>
            <span>{{ 'plans.type_wedding' | translate }}</span>
            <span class="chip-count">{{ getTypeCount('wedding') }}</span>
          </button>

          <button
            type="button"
            class="chip-btn"
            [class.active]="selectedTypeFilter() === 'anniversary'"
            (click)="selectedTypeFilter.set('anniversary')"
          >
            <i class="fa-solid fa-heart"></i>
            <span>{{ 'plans.type_anniversary' | translate }}</span>
            <span class="chip-count">{{ getTypeCount('anniversary') }}</span>
          </button>

          <button
            type="button"
            class="chip-btn"
            [class.active]="selectedTypeFilter() === 'ceremony'"
            (click)="selectedTypeFilter.set('ceremony')"
          >
            <i class="fa-solid fa-hands-praying"></i>
            <span>{{ 'plans.type_ceremony' | translate }}</span>
            <span class="chip-count">{{ getTypeCount('ceremony') }}</span>
          </button>
        </div>

        <!-- Right Side: Timeline Filter, Sort, View Toggle -->
        <div class="toolbar-actions-right">
          <!-- Timeline Segment -->
          <div class="timeline-segmented-control">
            <button
              type="button"
              class="segment-btn"
              [class.active]="selectedTimelineFilter() === 'all'"
              (click)="selectedTimelineFilter.set('all')"
            >
              {{ 'plans.filter_all' | translate }}
            </button>
            <button
              type="button"
              class="segment-btn"
              [class.active]="selectedTimelineFilter() === 'upcoming'"
              (click)="selectedTimelineFilter.set('upcoming')"
            >
              {{ 'plans.filter_upcoming' | translate }}
            </button>
            <button
              type="button"
              class="segment-btn"
              [class.active]="selectedTimelineFilter() === 'past'"
              (click)="selectedTimelineFilter.set('past')"
            >
              {{ 'plans.filter_past' | translate }}
            </button>
          </div>

          <!-- Sort Dropdown -->
          <div class="sort-select-wrap">
            <label class="sort-label"><i class="fa-solid fa-arrow-down-wide-short"></i></label>
            <select
              [ngModel]="sortBy()"
              (ngModelChange)="sortBy.set($event)"
              class="sort-select"
            >
              <option value="date_asc">{{ 'plans.sort_date_asc' | translate }}</option>
              <option value="date_desc">{{ 'plans.sort_date_desc' | translate }}</option>
              <option value="title">{{ 'plans.sort_title' | translate }}</option>
              <option value="created">{{ 'plans.sort_created' | translate }}</option>
            </select>
          </div>

          <!-- Grid / List View Switcher -->
          <div class="view-switch-box">
            <button
              type="button"
              class="view-btn"
              [class.active]="viewMode() === 'grid'"
              (click)="viewMode.set('grid')"
              [title]="'plans.view_grid' | translate"
            >
              <i class="fa-solid fa-grip"></i>
            </button>
            <button
              type="button"
              class="view-btn"
              [class.active]="viewMode() === 'list'"
              (click)="viewMode.set('list')"
              [title]="'plans.view_list' | translate"
            >
              <i class="fa-solid fa-list-ul"></i>
            </button>
          </div>
        </div>
      </div>

      <!-- 4. EVENTS CONTAINER -->
      @if (filteredPlans().length > 0) {
        @if (viewMode() === 'grid') {
          <!-- GRID VIEW -->
          <div class="events-grid">
            @for (plan of filteredPlans(); track plan.id) {
              <div
                class="event-card glass-card"
                [class.active-plan]="planService.activePlanId() === plan.id"
                [class.type-engagement]="plan.eventType === 'engagement'"
                [class.type-wedding]="plan.eventType === 'wedding'"
                [class.type-anniversary]="plan.eventType === 'anniversary'"
                [class.type-ceremony]="plan.eventType === 'ceremony'"
              >
                <!-- Top Status Header -->
                <div class="card-top-status">
                  <div class="status-left-pills">
                    <span class="event-type-badge" [ngClass]="plan.eventType">
                      <i class="fa-solid" [ngClass]="getEventTypeIcon(plan.eventType)"></i>
                      {{ getEventTypeText(plan.eventType) }}
                    </span>

                    <!-- Countdown Pill -->
                    @let cd = getCountdownLabel(plan.date);
                    <span
                      class="countdown-status-pill"
                      [ngClass]="'cd-' + cd.status"
                      [title]="plan.date"
                    >
                      <i class="fa-regular fa-clock"></i>
                      {{ cd.text }}
                    </span>
                  </div>

                  <!-- Active Switch / Badge -->
                  <div class="status-right-badge">
                    @if (planService.activePlanId() === plan.id) {
                      <span class="badge badge-active" [title]="'plans.active_plan' | translate">
                        <i class="fa-solid fa-star"></i> {{ 'plans.active_plan' | translate }}
                      </span>
                    } @else {
                      <button
                        type="button"
                        class="btn-make-active"
                        (click)="setAsActive(plan.id)"
                        [title]="'plans.set_active' | translate"
                      >
                        <i class="fa-regular fa-star"></i> {{ 'plans.set_active' | translate }}
                      </button>
                    }
                  </div>
                </div>

                <!-- Title & Couple -->
                <div class="card-body-info">
                  <h2 class="plan-title" [title]="plan.title">{{ plan.title }}</h2>

                  <div class="couple-names">
                    <i class="fa-solid fa-heart gold-icon"></i>
                    <span>{{ plan.groomName }} &amp; {{ plan.brideName }}</span>
                  </div>

                  <div class="meta-row event-date">
                    <i class="fa-regular fa-calendar-check gold-icon"></i>
                    <span>{{ plan.date }} ({{ 'plans.time_label' | translate }} {{ plan.time }})</span>
                  </div>

                  @if (plan.lunarDate) {
                    <div class="meta-row event-lunar" [title]="plan.lunarDate">
                      <i class="fa-solid fa-moon gold-icon"></i>
                      <span>{{ plan.lunarDate }}</span>
                    </div>
                  }

                  <div class="meta-row event-loc">
                    <i class="fa-solid fa-location-dot gold-icon"></i>
                    <span class="loc-text" [title]="plan.location">{{ plan.location }}</span>
                    @if (plan.googleMapsUrl) {
                      <a
                        [href]="plan.googleMapsUrl"
                        target="_blank"
                        rel="noopener"
                        class="map-link-pin"
                        [title]="'plans.open_map' | translate"
                      >
                        <i class="fa-solid fa-arrow-up-right-from-square"></i>
                      </a>
                    }
                  </div>
                </div>

                <!-- Template & Budget Highlights -->
                <div class="card-features-row">
                  <div class="feature-chip" [title]="'plans.template_label' | translate">
                    <i class="fa-solid fa-palette text-gold"></i>
                    <span class="chip-text">{{ getTemplateName(plan.templateId) }}</span>
                  </div>

                  <div class="feature-chip budget-chip" [title]="'plans.budget_target' | translate">
                    <i class="fa-solid fa-wallet text-green"></i>
                    <span class="chip-text">\${{ plan.targetBudgetUSD || 0 | number }}</span>
                  </div>
                </div>

                <!-- Action Buttons Footer -->
                <div class="card-actions-footer">
                  <a [routerLink]="['/plans', plan.id]" class="btn btn-sm btn-primary action-btn">
                    <i class="fa-solid fa-gauge-high"></i> {{ 'plans.dashboard_btn' | translate }}
                  </a>

                  <a [routerLink]="['/plans', plan.id, 'invitation']" class="btn btn-sm btn-secondary action-btn" target="_blank">
                    <i class="fa-solid fa-arrow-up-right-from-square"></i> {{ 'plans.view_invitation' | translate }}
                  </a>

                  <!-- Action Icons Group -->
                  <div class="action-icons-suite">
                    <button
                      type="button"
                      class="btn-icon-action"
                      (click)="openQrModal(plan)"
                      [title]="'plans.qr_event' | translate"
                    >
                      <i class="fa-solid fa-qrcode"></i>
                    </button>

                    <button
                      type="button"
                      class="btn-icon-action"
                      (click)="copyInvitationLink(plan)"
                      [title]="'plans.copy_link' | translate"
                    >
                      <i class="fa-solid fa-share-nodes"></i>
                    </button>

                    <button
                      type="button"
                      class="btn-icon-action"
                      (click)="openEditModal(plan)"
                      [title]="'plans.edit_event' | translate"
                    >
                      <i class="fa-solid fa-pen-to-square"></i>
                    </button>

                    <button
                      type="button"
                      class="btn-icon-action"
                      (click)="duplicatePlan(plan)"
                      [title]="'plans.duplicate_event' | translate"
                    >
                      <i class="fa-solid fa-copy"></i>
                    </button>

                    @if (planService.plans().length > 1) {
                      <button
                        type="button"
                        class="btn-icon-action delete-action"
                        (click)="requestDeletePlan(plan)"
                        [title]="'common.delete' | translate"
                      >
                        <i class="fa-solid fa-trash-can"></i>
                      </button>
                    }
                  </div>
                </div>
              </div>
            }
          </div>
        } @else {
          <!-- LIST VIEW -->
          <div class="events-list-container glass-card">
            <div class="list-table-responsive">
              <table class="events-list-table">
                <thead>
                  <tr>
                    <th>{{ 'plans.event_type' | translate }}</th>
                    <th>{{ 'plans.field_title' | translate }}</th>
                    <th>{{ 'common.date' | translate }}</th>
                    <th>{{ 'plans.venue_label' | translate }}</th>
                    <th>{{ 'plans.template_label' | translate }}</th>
                    <th>{{ 'plans.budget_target' | translate }}</th>
                    <th class="text-right">{{ 'common.actions' | translate }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (plan of filteredPlans(); track plan.id) {
                    <tr [class.row-active]="planService.activePlanId() === plan.id">
                      <!-- Event Type -->
                      <td>
                        <span class="event-type-badge" [ngClass]="plan.eventType">
                          <i class="fa-solid" [ngClass]="getEventTypeIcon(plan.eventType)"></i>
                          {{ getEventTypeText(plan.eventType) }}
                        </span>
                      </td>

                      <!-- Title & Couple -->
                      <td>
                        <div class="list-title-cell">
                          <strong class="list-plan-title">{{ plan.title }}</strong>
                          <div class="list-couple-sub">
                            <i class="fa-solid fa-heart text-gold"></i>
                            <span>{{ plan.groomName }} &amp; {{ plan.brideName }}</span>
                            @if (planService.activePlanId() === plan.id) {
                              <span class="badge badge-active-pill"><i class="fa-solid fa-star"></i> {{ 'plans.active_plan' | translate }}</span>
                            }
                          </div>
                        </div>
                      </td>

                      <!-- Date & Countdown -->
                      <td>
                        <div class="list-date-cell">
                          <span>{{ plan.date }}</span>
                          @let cd = getCountdownLabel(plan.date);
                          <small class="list-cd-tag" [ngClass]="'cd-' + cd.status">{{ cd.text }}</small>
                        </div>
                      </td>

                      <!-- Location -->
                      <td>
                        <div class="list-loc-cell" [title]="plan.location">
                          <span class="loc-text">{{ plan.location }}</span>
                          @if (plan.googleMapsUrl) {
                            <a [href]="plan.googleMapsUrl" target="_blank" class="map-link-pin">
                              <i class="fa-solid fa-arrow-up-right-from-square"></i>
                            </a>
                          }
                        </div>
                      </td>

                      <!-- Template -->
                      <td>
                        <span class="list-template-name">{{ getTemplateName(plan.templateId) }}</span>
                      </td>

                      <!-- Target Budget -->
                      <td>
                        <strong class="list-budget-val">\${{ plan.targetBudgetUSD || 0 | number }}</strong>
                      </td>

                      <!-- Actions -->
                      <td>
                        <div class="list-actions-cell">
                          <a [routerLink]="['/plans', plan.id]" class="btn btn-sm btn-primary action-btn" [title]="'plans.dashboard_btn' | translate">
                            <i class="fa-solid fa-gauge-high"></i>
                          </a>

                          <a [routerLink]="['/plans', plan.id, 'invitation']" class="btn btn-sm btn-secondary action-btn" target="_blank" [title]="'plans.view_invitation' | translate">
                            <i class="fa-solid fa-arrow-up-right-from-square"></i>
                          </a>

                          <button type="button" class="btn-icon-action" (click)="openQrModal(plan)" [title]="'plans.qr_event' | translate">
                            <i class="fa-solid fa-qrcode"></i>
                          </button>

                          <button type="button" class="btn-icon-action" (click)="copyInvitationLink(plan)" [title]="'plans.copy_link' | translate">
                            <i class="fa-solid fa-share-nodes"></i>
                          </button>

                          <button type="button" class="btn-icon-action" (click)="openEditModal(plan)" [title]="'plans.edit_event' | translate">
                            <i class="fa-solid fa-pen-to-square"></i>
                          </button>

                          <button type="button" class="btn-icon-action" (click)="duplicatePlan(plan)" [title]="'plans.duplicate_event' | translate">
                            <i class="fa-solid fa-copy"></i>
                          </button>

                          @if (planService.activePlanId() !== plan.id) {
                            <button type="button" class="btn-icon-action star-action" (click)="setAsActive(plan.id)" [title]="'plans.set_active' | translate">
                              <i class="fa-regular fa-star"></i>
                            </button>
                          }

                          @if (planService.plans().length > 1) {
                            <button type="button" class="btn-icon-action delete-action" (click)="requestDeletePlan(plan)" [title]="'common.delete' | translate">
                              <i class="fa-solid fa-trash-can"></i>
                            </button>
                          }
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        }
      } @else {
        <!-- EMPTY / NO RESULTS STATE -->
        <div class="empty-results-card glass-card">
          <div class="empty-icon-wrap">
            <i class="fa-solid fa-magnifying-glass"></i>
          </div>
          <h3>{{ 'plans.no_results' | translate }}</h3>
          <p class="empty-desc">
            {{ searchQuery() ? ('plans.search_placeholder' | translate) : ('plans.subtitle' | translate) }}
          </p>
          <div class="empty-actions">
            @if (searchQuery() || selectedTypeFilter() !== 'all' || selectedTimelineFilter() !== 'all') {
              <button type="button" class="btn btn-secondary" (click)="resetFilters()">
                <i class="fa-solid fa-rotate-left"></i> {{ 'plans.reset_filters' | translate }}
              </button>
            }
            <button type="button" class="btn btn-primary" (click)="openCreateModal()">
              <i class="fa-solid fa-circle-plus"></i> {{ 'plans.create_new' | translate }}
            </button>
          </div>
        </div>
      }
    </div>

    <!-- ================= MODALS ================= -->

    <!-- 1. CREATE PLAN WIZARD MODAL -->
    @if (isCreateModalOpen()) {
      <div class="modal-overlay" (click)="closeCreateModal()">
        <div class="modal-card wizard-modal" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3><i class="fa-solid fa-wand-magic-sparkles gold-icon"></i> {{ 'plans.wizard_title' | translate }}</h3>
            <button class="close-btn" (click)="closeCreateModal()" aria-label="Close"><i class="fa-solid fa-xmark"></i></button>
          </div>

          <div class="modal-body">
            <form (submit)="onCreatePlanSubmit($event)" class="wizard-form">
              <!-- Event Type Picker -->
              <div class="form-group">
                <label>{{ 'plans.event_type' | translate }}</label>
                <div class="type-picker-grid">
                  <button type="button" class="type-card" [class.selected]="wizardType === 'wedding'" (click)="wizardType = 'wedding'">
                    <i class="fa-solid fa-champagne-glasses"></i>
                    <span>{{ 'plans.type_wedding' | translate }}</span>
                  </button>
                  <button type="button" class="type-card" [class.selected]="wizardType === 'engagement'" (click)="wizardType = 'engagement'">
                    <i class="fa-solid fa-ring"></i>
                    <span>{{ 'plans.type_engagement' | translate }}</span>
                  </button>
                  <button type="button" class="type-card" [class.selected]="wizardType === 'anniversary'" (click)="wizardType = 'anniversary'">
                    <i class="fa-solid fa-heart"></i>
                    <span>{{ 'plans.type_anniversary' | translate }}</span>
                  </button>
                  <button type="button" class="type-card" [class.selected]="wizardType === 'ceremony'" (click)="wizardType = 'ceremony'">
                    <i class="fa-solid fa-hands-praying"></i>
                    <span>{{ 'plans.type_ceremony' | translate }}</span>
                  </button>
                </div>
              </div>

              <!-- Title -->
              <div class="form-group">
                <label>{{ 'plans.field_title' | translate }}</label>
                <input
                  type="text"
                  [(ngModel)]="wizardTitle"
                  name="title"
                  required
                  placeholder="ឧ. សិរីមង្គលពិធីមង្គលការ លឹម ហេង & រី គឹមលី"
                />
              </div>

              <!-- Couple Names -->
              <div class="form-row">
                <div class="form-group">
                  <label>{{ 'plans.field_groom' | translate }}</label>
                  <input type="text" [(ngModel)]="wizardGroom" name="groom" required placeholder="លឹម ហេង" />
                </div>
                <div class="form-group">
                  <label>{{ 'plans.field_bride' | translate }}</label>
                  <input type="text" [(ngModel)]="wizardBride" name="bride" required placeholder="រី គឹមលី" />
                </div>
              </div>

              <!-- Date & Time -->
              <div class="form-row">
                <div class="form-group">
                  <label>{{ 'plans.field_date' | translate }}</label>
                  <input type="date" [(ngModel)]="wizardDate" name="date" required />
                </div>
                <div class="form-group">
                  <label>{{ 'plans.field_time' | translate }}</label>
                  <input type="time" [(ngModel)]="wizardTime" name="time" />
                </div>
              </div>

              <!-- Lunar Date -->
              <div class="form-group">
                <label>{{ 'plans.field_lunar' | translate }}</label>
                <input
                  type="text"
                  [(ngModel)]="wizardLunarDate"
                  name="lunarDate"
                  placeholder="ឧ. ត្រូវនឹងថ្ងៃ ១៣កើត ខែផល្គុន ឆ្នាំម្សាញ់ សប្តស័ក ពុទ្ធសករាជ ២៥៦៩"
                />
              </div>

              <!-- Location & Maps -->
              <div class="form-group">
                <label>{{ 'plans.field_location' | translate }}</label>
                <input
                  type="text"
                  [(ngModel)]="wizardLocation"
                  name="location"
                  required
                  placeholder="ឧ. គេហដ្ឋានខាងស្រី ភូមិអន្លង់ពីរ ខេត្តសៀមរាប"
                />
              </div>

              <div class="form-group">
                <label>{{ 'plans.field_maps' | translate }}</label>
                <input
                  type="url"
                  [(ngModel)]="wizardGoogleMaps"
                  name="googleMaps"
                  placeholder="https://maps.app.goo.gl/..."
                />
              </div>

              <!-- Budget & Template -->
              <div class="form-row">
                <div class="form-group">
                  <label>{{ 'plans.field_budget' | translate }}</label>
                  <input
                    type="number"
                    [(ngModel)]="wizardBudget"
                    name="budget"
                    min="0"
                    step="100"
                    placeholder="8500"
                  />
                </div>
                <div class="form-group">
                  <label>{{ 'plans.field_template' | translate }}</label>
                  <select [(ngModel)]="wizardTemplateId" name="template">
                    @for (tmpl of templateService.templates; track tmpl.id) {
                      <option [value]="tmpl.id">
                        {{ tmpl.nameKm }} {{ tmpl.tier === 'premium' ? '(VIP)' : '(Free)' }}
                      </option>
                    }
                  </select>
                </div>
              </div>

              <div class="modal-footer">
                <button type="button" class="btn btn-secondary" (click)="closeCreateModal()">{{ 'common.cancel' | translate }}</button>
                <button type="submit" class="btn btn-primary">
                  <i class="fa-solid fa-check"></i> {{ 'plans.submit_wizard' | translate }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    }

    <!-- 2. EDIT PLAN DETAILS MODAL -->
    @if (isEditModalOpen() && editingPlan()) {
      <div class="modal-overlay" (click)="closeEditModal()">
        <div class="modal-card wizard-modal" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3><i class="fa-solid fa-pen-to-square gold-icon"></i> {{ 'plans.modal_edit_title' | translate }}</h3>
            <button class="close-btn" (click)="closeEditModal()" aria-label="Close"><i class="fa-solid fa-xmark"></i></button>
          </div>

          <div class="modal-body">
            <form (submit)="onSaveEditSubmit($event)" class="wizard-form">
              <!-- Event Type Picker -->
              <div class="form-group">
                <label>{{ 'plans.event_type' | translate }}</label>
                <div class="type-picker-grid">
                  <button type="button" class="type-card" [class.selected]="editType === 'wedding'" (click)="editType = 'wedding'">
                    <i class="fa-solid fa-champagne-glasses"></i>
                    <span>{{ 'plans.type_wedding' | translate }}</span>
                  </button>
                  <button type="button" class="type-card" [class.selected]="editType === 'engagement'" (click)="editType = 'engagement'">
                    <i class="fa-solid fa-ring"></i>
                    <span>{{ 'plans.type_engagement' | translate }}</span>
                  </button>
                  <button type="button" class="type-card" [class.selected]="editType === 'anniversary'" (click)="editType = 'anniversary'">
                    <i class="fa-solid fa-heart"></i>
                    <span>{{ 'plans.type_anniversary' | translate }}</span>
                  </button>
                  <button type="button" class="type-card" [class.selected]="editType === 'ceremony'" (click)="editType = 'ceremony'">
                    <i class="fa-solid fa-hands-praying"></i>
                    <span>{{ 'plans.type_ceremony' | translate }}</span>
                  </button>
                </div>
              </div>

              <!-- Title -->
              <div class="form-group">
                <label>{{ 'plans.field_title' | translate }}</label>
                <input type="text" [(ngModel)]="editTitle" name="editTitle" required />
              </div>

              <!-- Couple Names -->
              <div class="form-row">
                <div class="form-group">
                  <label>{{ 'plans.field_groom' | translate }}</label>
                  <input type="text" [(ngModel)]="editGroom" name="editGroom" required />
                </div>
                <div class="form-group">
                  <label>{{ 'plans.field_bride' | translate }}</label>
                  <input type="text" [(ngModel)]="editBride" name="editBride" required />
                </div>
              </div>

              <!-- Date & Time -->
              <div class="form-row">
                <div class="form-group">
                  <label>{{ 'plans.field_date' | translate }}</label>
                  <input type="date" [(ngModel)]="editDate" name="editDate" required />
                </div>
                <div class="form-group">
                  <label>{{ 'plans.field_time' | translate }}</label>
                  <input type="time" [(ngModel)]="editTime" name="editTime" />
                </div>
              </div>

              <!-- Lunar Date -->
              <div class="form-group">
                <label>{{ 'plans.field_lunar' | translate }}</label>
                <input type="text" [(ngModel)]="editLunarDate" name="editLunarDate" />
              </div>

              <!-- Location & Maps -->
              <div class="form-group">
                <label>{{ 'plans.field_location' | translate }}</label>
                <input type="text" [(ngModel)]="editLocation" name="editLocation" required />
              </div>

              <div class="form-group">
                <label>{{ 'plans.field_maps' | translate }}</label>
                <input type="url" [(ngModel)]="editGoogleMaps" name="editGoogleMaps" />
              </div>

              <!-- Budget & Template -->
              <div class="form-row">
                <div class="form-group">
                  <label>{{ 'plans.field_budget' | translate }}</label>
                  <input type="number" [(ngModel)]="editBudget" name="editBudget" min="0" step="100" />
                </div>
                <div class="form-group">
                  <label>{{ 'plans.field_template' | translate }}</label>
                  <select [(ngModel)]="editTemplateId" name="editTemplate">
                    @for (tmpl of templateService.templates; track tmpl.id) {
                      <option [value]="tmpl.id">
                        {{ tmpl.nameKm }} {{ tmpl.tier === 'premium' ? '(VIP)' : '(Free)' }}
                      </option>
                    }
                  </select>
                </div>
              </div>

              <div class="modal-footer">
                <button type="button" class="btn btn-secondary" (click)="closeEditModal()">{{ 'common.cancel' | translate }}</button>
                <button type="submit" class="btn btn-primary">
                  <i class="fa-solid fa-floppy-disk"></i> {{ 'plans.save_changes' | translate }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    }

    <!-- 3. QR CODE MODAL -->
    @if (isQrModalOpen() && selectedQrPlan()) {
      <div class="modal-overlay" (click)="closeQrModal()">
        <div class="modal-card qr-display-modal" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3><i class="fa-solid fa-qrcode gold-icon"></i> {{ 'plans.modal_qr_title' | translate }}</h3>
            <button class="close-btn" (click)="closeQrModal()" aria-label="Close"><i class="fa-solid fa-xmark"></i></button>
          </div>

          <div class="modal-body text-center">
            <h4 class="qr-plan-title">{{ selectedQrPlan()?.title }}</h4>
            <div class="qr-couple-sub">
              <i class="fa-solid fa-heart text-gold"></i>
              <span>{{ selectedQrPlan()?.groomName }} &amp; {{ selectedQrPlan()?.brideName }}</span>
            </div>

            <div class="qr-frame-box">
              @if (qrCodeDataUrl()) {
                <img [src]="qrCodeDataUrl()" alt="Invitation QR Code" class="generated-qr-img" />
              } @else {
                <div class="qr-loading">
                  <i class="fa-solid fa-spinner fa-spin"></i>
                </div>
              }
            </div>

            <p class="qr-scan-instruction">
              <i class="fa-solid fa-camera"></i> {{ 'plans.scan_to_view' | translate }}
            </p>

            <div class="qr-url-pill">
              <span class="url-text">{{ getInvitationUrl(selectedQrPlan()!.id) }}</span>
            </div>

            <div class="qr-modal-actions">
              <button type="button" class="btn btn-secondary" (click)="copyInvitationLink(selectedQrPlan()!)">
                <i class="fa-solid fa-copy"></i> {{ 'plans.copy_link' | translate }}
              </button>

              @if (qrCodeDataUrl()) {
                <a [href]="qrCodeDataUrl()" [download]="'QR_' + selectedQrPlan()!.groomName + '_' + selectedQrPlan()!.brideName + '.png'" class="btn btn-primary">
                  <i class="fa-solid fa-download"></i> {{ 'plans.download_qr' | translate }}
                </a>
              }
            </div>
          </div>
        </div>
      </div>
    }

    <!-- 4. DELETE CONFIRMATION MODAL -->
    @if (isDeleteConfirmModal() && planToDelete()) {
      <div class="modal-overlay" (click)="isDeleteConfirmModal.set(false)">
        <div class="modal-card delete-confirm-modal" (click)="$event.stopPropagation()">
          <div class="delete-modal-body">
            <div class="delete-icon-circle">
              <i class="fa-solid fa-triangle-exclamation"></i>
            </div>
            <h3>{{ 'plans.delete_confirm_title' | translate }}</h3>
            <p class="delete-plan-name">« {{ planToDelete()?.title }} »</p>
            <p class="delete-warning-desc">{{ 'plans.delete_confirm_desc' | translate }}</p>

            <div class="delete-actions-row">
              <button type="button" class="btn btn-secondary" (click)="isDeleteConfirmModal.set(false)">
                {{ 'common.cancel' | translate }}
              </button>
              <button type="button" class="btn btn-danger" (click)="confirmDeletePlan()">
                <i class="fa-solid fa-trash-can"></i> {{ 'common.delete' | translate }}
              </button>
            </div>
          </div>
        </div>
      </div>
    }

    <!-- 5. QUOTA EXCEEDED / UPGRADE MODAL -->
    @if (isQuotaExceededModal()) {
      <div class="modal-overlay" (click)="isQuotaExceededModal.set(false)">
        <div class="modal-card quota-modal" (click)="$event.stopPropagation()">
          <div class="quota-modal-body">
            <div class="quota-icon-circle">
              <i class="fa-solid fa-crown"></i>
            </div>
            <h2>{{ 'plans.quota_full' | translate }}</h2>
            <p>{{ 'auth.quota_note' | translate }}</p>
            <div class="quota-actions">
              <button class="btn btn-secondary" (click)="isQuotaExceededModal.set(false)">{{ 'common.cancel' | translate }}</button>
              <button class="btn btn-primary" (click)="upgradeToPremium()">
                <i class="fa-solid fa-gem"></i> {{ 'common.upgrade' | translate }}
              </button>
            </div>
          </div>
        </div>
      </div>
    }

    <!-- 6. FLOATING TOAST NOTIFICATION -->
    @if (toastMessage()) {
      <div class="toast-notification glass-card" (click)="toastMessage.set('')">
        <i class="fa-solid fa-circle-check text-green"></i>
        <span>{{ toastMessage() }}</span>
      </div>
    }
  `,
  styles: [`
    .plans-page {
      width: 100%;
      margin: 0;
      padding: 24px 32px 64px;
    }

    /* Page Header */
    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 16px;
      margin-bottom: 24px;
      padding-bottom: 18px;
      border-bottom: 1.5px solid rgba(245, 184, 15, 0.2);
    }

    .title-with-badge {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }

    .header-left h1 {
      font-size: var(--fs-xl);
      color: #380710;
      display: flex;
      align-items: center;
      gap: 12px;
      line-height: 1.25;
      margin: 0;
    }

    .events-count-pill {
      background: rgba(245, 184, 15, 0.2);
      color: #92400e;
      border: 1px solid rgba(245, 184, 15, 0.4);
      padding: 3px 10px;
      border-radius: 999px;
      font-size: var(--fs-sm);
      font-weight: 700;
    }

    .subtitle {
      color: #64748b;
      font-size: var(--fs-base);
      margin-top: 4px;
    }

    .header-right {
      display: flex;
      align-items: center;
      gap: 14px;
      flex-wrap: wrap;
    }

    .quota-pill {
      background: #ffffff;
      border: 1.5px solid #e2e8f0;
      padding: 8px 16px;
      border-radius: var(--radius-full);
      font-size: var(--fs-sm);
      color: #334155;
      display: flex;
      align-items: center;
      gap: 8px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
    }

    .quota-pill.quota-full {
      border-color: #fca5a5;
      background: #fef2f2;
    }

    .quota-sub {
      font-weight: 600;
    }

    .create-btn {
      padding: 9px 20px;
    }

    /* KPI Summary Cards */
    .plans-kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 18px;
      margin-bottom: 24px;
    }

    .kpi-metric-card {
      padding: 18px 20px;
      display: flex;
      align-items: center;
      gap: 16px;
      border-radius: var(--radius-md);
      position: relative;
    }

    .kpi-icon-wrap {
      width: 48px;
      height: 48px;
      border-radius: 14px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--fs-lg);
      flex-shrink: 0;
    }

    .gold-icon-wrap { background: rgba(245, 184, 15, 0.18); color: #b45309; }
    .star-icon-wrap { background: #fef3c7; color: #d97706; }
    .blue-icon-wrap { background: #e0f2fe; color: #0284c7; }
    .emerald-icon-wrap { background: #dcfce7; color: #16a34a; }

    .kpi-info {
      display: flex;
      flex-direction: column;
      flex: 1;
      gap: 3px;
    }

    .kpi-label {
      font-size: var(--fs-sm);
      color: #64748b;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .kpi-val-row {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .kpi-number {
      font-size: var(--fs-xl);
      color: #0f172a;
      line-height: 1.2;
    }

    .kpi-sub-text {
      font-size: var(--fs-sm);
      color: #64748b;
      font-weight: 500;
    }

    .quota-bar-track {
      width: 100%;
      height: 6px;
      background: #e2e8f0;
      border-radius: 999px;
      margin-top: 6px;
      overflow: hidden;
    }

    .quota-bar-fill {
      height: 100%;
      background: linear-gradient(90deg, #f5b80f 0%, #16a34a 100%);
      border-radius: 999px;
      transition: width 0.3s ease;
    }

    .quota-bar-fill.bar-full {
      background: linear-gradient(90deg, #f59e0b 0%, #ef4444 100%);
    }

    .badge-vip {
      background: #f5b80f;
      color: #380710;
      font-weight: 800;
      font-size: var(--fs-xs);
      padding: 2px 7px;
    }

    .badge-free {
      background: #e2e8f0;
      color: #475569;
      font-weight: 600;
      font-size: var(--fs-xs);
      padding: 2px 7px;
    }

    .kpi-plan-name {
      font-size: var(--fs-base);
      color: #0f172a;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 180px;
    }

    .kpi-active-couple {
      font-size: var(--fs-sm);
      color: #b45309;
      display: flex;
      align-items: center;
      gap: 6px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .kpi-jump-btn {
      width: 34px;
      height: 34px;
      border-radius: 8px;
      background: rgba(245, 184, 15, 0.15);
      color: #b45309;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--fs-sm);
      transition: all 0.2s ease;
      flex-shrink: 0;
    }
    .kpi-jump-btn:hover {
      background: #f5b80f;
      color: #380710;
    }

    .kpi-mini-note {
      font-size: var(--fs-xs);
      color: #64748b;
      margin-top: 2px;
    }

    /* Controls Toolbar */
    .controls-toolbar {
      padding: 14px 18px;
      margin-bottom: 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 14px;
    }

    .search-box {
      position: relative;
      min-width: 260px;
      flex: 1 1 260px;
    }

    .search-box input {
      width: 100%;
      padding: 9px 36px 9px 36px;
      border: 1.5px solid #cbd5e1;
      border-radius: var(--radius-sm);
      font-size: var(--fs-sm);
      background: #ffffff;
      outline: none;
      transition: all 0.2s ease;
    }

    .search-box input:focus {
      border-color: #f5b80f;
      box-shadow: 0 0 0 3px rgba(245, 184, 15, 0.2);
    }

    .search-icon {
      position: absolute;
      left: 12px;
      top: 50%;
      transform: translateY(-50%);
      color: #94a3b8;
      font-size: var(--fs-sm);
    }

    .clear-search-btn {
      position: absolute;
      right: 10px;
      top: 50%;
      transform: translateY(-50%);
      color: #94a3b8;
      font-size: var(--fs-sm);
      padding: 4px;
    }

    .clear-search-btn:hover { color: #ef4444; }

    .type-filter-chips {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .chip-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 7px 12px;
      background: #f1f5f9;
      border: 1px solid #e2e8f0;
      border-radius: 999px;
      font-size: var(--fs-sm);
      font-weight: 600;
      color: #475569;
      transition: all 0.2s ease;
    }

    .chip-btn:hover {
      background: #e2e8f0;
      color: #1e293b;
    }

    .chip-btn.active {
      background: rgba(245, 184, 15, 0.2);
      border-color: #f5b80f;
      color: #b45309;
    }

    .chip-count {
      font-size: var(--fs-xs);
      background: rgba(0, 0, 0, 0.08);
      padding: 1px 6px;
      border-radius: 999px;
    }

    .toolbar-actions-right {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }

    .timeline-segmented-control {
      display: inline-flex;
      background: #f1f5f9;
      padding: 3px;
      border-radius: 8px;
      border: 1px solid #e2e8f0;
    }

    .segment-btn {
      padding: 5px 10px;
      font-size: var(--fs-sm);
      font-weight: 600;
      color: #64748b;
      border-radius: 6px;
      transition: all 0.2s ease;
    }

    .segment-btn.active {
      background: #ffffff;
      color: #0f172a;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    }

    .sort-select-wrap {
      display: flex;
      align-items: center;
      gap: 6px;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      padding: 4px 10px;
      border-radius: 8px;
    }

    .sort-label {
      color: #64748b;
      font-size: var(--fs-sm);
    }

    .sort-select {
      border: none;
      background: transparent;
      font-size: var(--fs-sm);
      font-weight: 600;
      color: #334155;
      outline: none;
      cursor: pointer;
    }

    .view-switch-box {
      display: inline-flex;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      overflow: hidden;
    }

    .view-btn {
      padding: 7px 11px;
      background: #ffffff;
      color: #64748b;
      font-size: var(--fs-sm);
      transition: all 0.2s ease;
    }

    .view-btn.active {
      background: #f5b80f;
      color: #380710;
    }

    /* Grid View Cards */
    .events-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr));
      gap: 22px;
    }

    .event-card {
      min-width: 0;
      padding: 22px;
      display: flex;
      flex-direction: column;
      gap: 16px;
      transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
      position: relative;
      border-radius: var(--radius-md);
    }

    .event-card:hover {
      transform: translateY(-4px);
      box-shadow: 0 14px 32px rgba(0, 0, 0, 0.09);
    }

    .event-card.active-plan {
      border: 2px solid #f5b80f;
      box-shadow: 0 0 24px rgba(245, 184, 15, 0.28);
    }

    /* Accent border indicator by type */
    .event-card::before {
      content: '';
      position: absolute;
      top: 0;
      left: 18px;
      right: 18px;
      height: 3px;
      border-radius: 0 0 3px 3px;
    }
    .event-card.type-wedding::before { background: #db2777; }
    .event-card.type-engagement::before { background: #d97706; }
    .event-card.type-anniversary::before { background: #dc2626; }
    .event-card.type-ceremony::before { background: #16a34a; }

    .card-top-status {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .status-left-pills {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }

    .event-type-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: var(--fs-sm);
      font-weight: 700;
    }
    .event-type-badge.engagement { background: #fef3c7; color: #b45309; }
    .event-type-badge.wedding { background: #fce7f3; color: #be185d; }
    .event-type-badge.anniversary { background: #fee2e2; color: #b91c1c; }
    .event-type-badge.ceremony { background: #dcfce7; color: #15803d; }

    .countdown-status-pill {
      font-size: var(--fs-xs);
      padding: 3px 9px;
      border-radius: 999px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }

    .countdown-status-pill.cd-today {
      background: #dcfce7;
      color: #15803d;
      border: 1px solid #86efac;
      animation: pulseGreen 2s infinite;
    }

    .countdown-status-pill.cd-upcoming {
      background: #eff6ff;
      color: #1d4ed8;
      border: 1px solid #bfdbfe;
    }

    .countdown-status-pill.cd-passed {
      background: #f1f5f9;
      color: #64748b;
      border: 1px solid #e2e8f0;
    }

    @keyframes pulseGreen {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.7; }
    }

    .badge-active {
      background: var(--gold-gradient);
      color: #380710;
      font-weight: 800;
      font-size: var(--fs-xs);
      box-shadow: 0 2px 8px rgba(245, 184, 15, 0.4);
    }

    .btn-make-active {
      font-size: var(--fs-xs);
      font-weight: 600;
      color: #64748b;
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      padding: 4px 10px;
      border-radius: 6px;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      transition: all 0.2s ease;
    }
    .btn-make-active:hover {
      background: #fef3c7;
      color: #b45309;
      border-color: #f5b80f;
    }

    .plan-title {
      font-size: var(--fs-md);
      color: #0f172a;
      line-height: 1.35;
      margin-bottom: 8px;
    }

    .couple-names {
      display: flex;
      align-items: center;
      gap: 8px;
      font-family: var(--font-muol);
      font-size: var(--fs-base);
      color: #b45309;
      margin-bottom: 10px;
    }

    .meta-row {
      font-size: var(--fs-sm);
      color: #64748b;
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 5px;
    }

    .meta-row.event-lunar {
      color: #78716c;
      font-size: var(--fs-sm);
    }

    .loc-text {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      flex: 1;
    }

    .map-link-pin {
      color: #0284c7;
      font-size: var(--fs-sm);
      margin-left: 4px;
      transition: color 0.2s ease;
    }
    .map-link-pin:hover { color: #0369a1; }

    .card-features-row {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      padding-top: 4px;
    }

    .feature-chip {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      padding: 4px 10px;
      border-radius: 6px;
      font-size: var(--fs-sm);
      display: flex;
      align-items: center;
      gap: 6px;
      color: #334155;
      font-weight: 600;
    }

    .feature-chip.budget-chip {
      background: #f0fdf4;
      border-color: #bbf7d0;
      color: #166534;
    }

    .card-actions-footer {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-top: auto;
      padding-top: 14px;
      border-top: 1px solid #f1f5f9;
      flex-wrap: wrap;
    }

    .action-btn {
      flex: 1 1 110px;
    }

    .action-icons-suite {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .btn-icon-action {
      width: 32px;
      height: 32px;
      border-radius: 6px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      color: #64748b;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--fs-sm);
      transition: all 0.2s ease;
    }

    .btn-icon-action:hover {
      background: rgba(245, 184, 15, 0.2);
      border-color: #f5b80f;
      color: #b45309;
    }

    .btn-icon-action.delete-action:hover {
      background: #fee2e2;
      border-color: #fecaca;
      color: #ef4444;
    }

    .btn-icon-action.star-action:hover {
      background: #fef3c7;
      color: #d97706;
      border-color: #f5b80f;
    }

    /* List View Table */
    .events-list-container {
      padding: 0;
      overflow: hidden;
    }

    .list-table-responsive {
      width: 100%;
      overflow-x: auto;
    }

    .events-list-table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
      font-size: var(--fs-sm);
    }

    .events-list-table th {
      background: #f8fafc;
      padding: 12px 16px;
      font-weight: 700;
      color: #475569;
      font-size: var(--fs-sm);
      text-transform: uppercase;
      letter-spacing: 0.5px;
      border-bottom: 1.5px solid #e2e8f0;
    }

    .events-list-table td {
      padding: 14px 16px;
      border-bottom: 1px solid #f1f5f9;
      vertical-align: middle;
    }

    .events-list-table tr:hover td {
      background: rgba(245, 184, 15, 0.04);
    }

    .events-list-table tr.row-active td {
      background: rgba(245, 184, 15, 0.08);
    }

    .list-title-cell {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .list-plan-title {
      color: #0f172a;
      font-size: var(--fs-sm);
    }

    .list-couple-sub {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: var(--fs-sm);
      color: #b45309;
    }

    .badge-active-pill {
      background: #f5b80f;
      color: #380710;
      font-size: var(--fs-xs);
      font-weight: 800;
      padding: 1px 6px;
      border-radius: 4px;
    }

    .list-date-cell {
      display: flex;
      flex-direction: column;
      gap: 2px;
      white-space: nowrap;
    }

    .list-cd-tag {
      font-size: var(--fs-xs);
      font-weight: 600;
    }
    .list-cd-tag.cd-today { color: #16a34a; }
    .list-cd-tag.cd-upcoming { color: #2563eb; }
    .list-cd-tag.cd-passed { color: #94a3b8; }

    .list-loc-cell {
      max-width: 200px;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .list-template-name {
      font-size: var(--fs-sm);
      color: #475569;
    }

    .list-budget-val {
      color: #166534;
      font-size: var(--fs-sm);
    }

    .list-actions-cell {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 6px;
    }

    .text-right { text-align: right; }

    /* Empty Results State */
    .empty-results-card {
      padding: 48px 24px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
    }

    .empty-icon-wrap {
      width: 64px;
      height: 64px;
      border-radius: 50%;
      background: #f1f5f9;
      color: #94a3b8;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--fs-2xl);
    }

    .empty-results-card h3 {
      font-size: var(--fs-lg);
      color: #1e293b;
      margin: 0;
    }

    .empty-desc {
      color: #64748b;
      max-width: 440px;
      font-size: var(--fs-sm);
    }

    .empty-actions {
      display: flex;
      gap: 10px;
      margin-top: 12px;
      flex-wrap: wrap;
      justify-content: center;
    }

    /* Modals */
    .wizard-modal {
      max-width: 620px;
    }

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 16px 20px;
      border-bottom: 1.5px solid rgba(245, 184, 15, 0.25);
    }

    .modal-header h3 {
      font-size: var(--fs-lg);
      color: #380710;
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0;
    }

    .close-btn {
      color: #94a3b8;
      font-size: var(--fs-lg);
      padding: 4px;
      transition: color 0.2s ease;
    }
    .close-btn:hover { color: #ef4444; }

    .modal-body {
      padding: 20px;
    }

    .wizard-form {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .type-picker-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 10px;
      margin-top: 4px;
    }

    .type-card {
      padding: 12px;
      border: 1.5px solid #cbd5e1;
      border-radius: 8px;
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: var(--fs-sm);
      font-weight: 600;
      color: #334155;
      background: #ffffff;
      transition: all 0.2s ease;
    }

    .type-card.selected {
      border-color: #f5b80f;
      background: rgba(245, 184, 15, 0.14);
      color: #b45309;
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .form-group label {
      font-size: var(--fs-sm);
      font-weight: 700;
      color: #334155;
    }

    .form-group input, .form-group select {
      padding: 9px 12px;
      border: 1.5px solid #cbd5e1;
      border-radius: 8px;
      font-size: var(--fs-sm);
      outline: none;
      transition: all 0.2s ease;
    }

    .form-group input:focus, .form-group select:focus {
      border-color: #f5b80f;
      box-shadow: 0 0 0 3px rgba(245, 184, 15, 0.2);
    }

    .form-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }

    .modal-footer {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      margin-top: 10px;
      padding-top: 14px;
      border-top: 1px solid #f1f5f9;
    }

    /* QR Display Modal */
    .qr-display-modal {
      max-width: 440px;
    }

    .qr-plan-title {
      font-size: var(--fs-base);
      color: #0f172a;
      margin-bottom: 4px;
    }

    .qr-couple-sub {
      color: #b45309;
      font-size: var(--fs-sm);
      margin-bottom: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
    }

    .qr-frame-box {
      width: 240px;
      height: 240px;
      margin: 0 auto 14px;
      border: 3px solid #f5b80f;
      border-radius: 16px;
      padding: 10px;
      background: #ffffff;
      box-shadow: 0 8px 24px rgba(245, 184, 15, 0.2);
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .generated-qr-img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }

    .qr-loading {
      font-size: var(--fs-2xl);
      color: #f5b80f;
    }

    .qr-scan-instruction {
      font-size: var(--fs-sm);
      color: #64748b;
      margin-bottom: 10px;
    }

    .qr-url-pill {
      background: #f1f5f9;
      border: 1px solid #e2e8f0;
      padding: 6px 12px;
      border-radius: 6px;
      font-size: var(--fs-sm);
      color: #475569;
      margin-bottom: 18px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .qr-modal-actions {
      display: flex;
      justify-content: center;
      gap: 10px;
    }

    /* Delete Confirmation Modal */
    .delete-confirm-modal {
      max-width: 440px;
      text-align: center;
      padding: 24px;
    }

    .delete-icon-circle {
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background: #fee2e2;
      color: #ef4444;
      font-size: var(--fs-2xl);
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 16px;
    }

    .delete-confirm-modal h3 {
      font-size: var(--fs-lg);
      color: #0f172a;
      margin-bottom: 6px;
    }

    .delete-plan-name {
      font-size: var(--fs-base);
      font-weight: 700;
      color: #b91c1c;
      margin-bottom: 8px;
    }

    .delete-warning-desc {
      font-size: var(--fs-sm);
      color: #64748b;
      line-height: 1.45;
      margin-bottom: 20px;
    }

    .delete-actions-row {
      display: flex;
      justify-content: center;
      gap: 10px;
    }

    /* Quota Exceeded Modal */
    .quota-modal {
      max-width: 440px;
      text-align: center;
      padding: 24px;
    }

    .quota-icon-circle {
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background: rgba(245, 184, 15, 0.2);
      color: #b45309;
      font-size: var(--fs-2xl);
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 16px;
    }

    .quota-actions {
      display: flex;
      justify-content: center;
      gap: 10px;
      margin-top: 20px;
    }

    /* Floating Toast */
    .toast-notification {
      position: fixed;
      bottom: 28px;
      right: 28px;
      background: #1e070e;
      color: #ffffff;
      border: 1.5px solid #f5b80f;
      padding: 12px 20px;
      border-radius: 12px;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.5);
      z-index: 2000;
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: var(--fs-sm);
      font-weight: 600;
      cursor: pointer;
      animation: slideInUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    }

    @keyframes slideInUp {
      from { transform: translateY(30px); opacity: 0; }
      to { transform: translateY(0); opacity: 1; }
    }

    /* Responsive */
    @media (max-width: 1180px) {
      .plans-kpi-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 1024px) {
      .plans-page {
        padding: 20px 20px 54px;
      }
      .plans-kpi-grid {
        grid-template-columns: repeat(2, 1fr);
      }
    }

    @media (max-width: 900px) {
      .plans-page {
        padding: 20px 18px 48px;
      }
      .controls-toolbar {
        flex-direction: column;
        align-items: stretch;
      }
      .toolbar-actions-right {
        justify-content: space-between;
      }
    }

    @media (max-width: 640px) {
      .page-header {
        flex-direction: column;
        align-items: stretch;
      }
      .header-right {
        flex-direction: column;
        align-items: stretch;
      }
      .quota-pill {
        justify-content: center;
      }
      .create-btn {
        width: 100%;
        justify-content: center;
      }
      .plans-kpi-grid {
        grid-template-columns: 1fr;
      }
      .type-filter-chips {
        width: 100%;
        overflow-x: auto;
        flex-wrap: nowrap;
        -webkit-overflow-scrolling: touch;
        padding-bottom: 4px;
      }
      .chip-btn {
        flex-shrink: 0;
      }
      .form-row {
        grid-template-columns: 1fr;
      }
      .type-picker-grid {
        grid-template-columns: 1fr;
      }
      .events-grid {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 480px) {
      .plans-page {
        padding: 14px 10px 48px;
      }
      .page-title {
        font-size: var(--fs-lg);
      }
      .kpi-metric-card {
        padding: 14px 16px;
      }
      .action-btn {
        flex: 1 1 100%;
      }
      .action-icons-suite {
        width: 100%;
        justify-content: space-around;
        margin-top: 6px;
      }
      .btn-icon-action {
        flex: 1;
        height: 36px;
      }
      .toolbar-actions-right {
        flex-direction: column;
        align-items: stretch;
        gap: 8px;
      }
      .timeline-segmented-control {
        width: 100%;
        display: flex;
      }
      .segment-btn {
        flex: 1;
        text-align: center;
      }
      .sort-select-wrap {
        width: 100%;
        justify-content: space-between;
      }
      .modal-card {
        width: 100%;
        max-height: 94vh;
        border-radius: 12px;
      }
      .modal-header {
        padding: 14px 16px;
      }
      .modal-body {
        padding: 14px;
      }
      .modal-footer {
        padding: 12px 16px;
      }
    }
  `]
})
export class PlansComponent implements OnInit {
  readonly planService = inject(PlanService);
  readonly authService = inject(AuthService);
  readonly templateService = inject(TemplateService);
  readonly translationService = inject(TranslationService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  // Search & Filter Signals
  readonly searchQuery = signal<string>('');
  readonly selectedTypeFilter = signal<string>('all');
  readonly selectedTimelineFilter = signal<'all' | 'upcoming' | 'past'>('all');
  readonly sortBy = signal<'date_asc' | 'date_desc' | 'title' | 'created'>('date_asc');
  readonly viewMode = signal<'grid' | 'list'>('grid');

  // Modals signals
  readonly isCreateModalOpen = signal<boolean>(false);
  readonly isEditModalOpen = signal<boolean>(false);
  readonly isQrModalOpen = signal<boolean>(false);
  readonly isDeleteConfirmModal = signal<boolean>(false);
  readonly isQuotaExceededModal = signal<boolean>(false);

  // Temporary state for modals
  readonly editingPlan = signal<EventPlan | null>(null);
  readonly selectedQrPlan = signal<EventPlan | null>(null);
  readonly qrCodeDataUrl = signal<string>('');
  readonly planToDelete = signal<EventPlan | null>(null);
  readonly toastMessage = signal<string>('');
  private toastTimeout: any;

  // Wizard fields for Create
  wizardType: EventType = 'wedding';
  wizardTitle = '';
  wizardGroom = '';
  wizardBride = '';
  wizardDate = '2026-03-01';
  wizardTime = '08:00';
  wizardLunarDate = '';
  wizardLocation = '';
  wizardGoogleMaps = '';
  wizardBudget = 8500;
  wizardTemplateId = 'khmer-royal-gold';

  // Fields for Edit
  editType: EventType = 'wedding';
  editTitle = '';
  editGroom = '';
  editBride = '';
  editDate = '';
  editTime = '';
  editLunarDate = '';
  editLocation = '';
  editGoogleMaps = '';
  editBudget = 0;
  editTemplateId = 'khmer-royal-gold';

  ngOnInit(): void {
    const gid = this.route.snapshot.queryParams['gid'];
    if (gid) {
      this.router.navigate(['/invitation'], { queryParamsHandling: 'preserve' });
    }
  }

  // Quota percentage
  readonly quotaPercent = computed(() => {
    const max = this.authService.currentUser()?.maxEvents || 3;
    const count = this.planService.eventCount();
    return Math.min(100, Math.round((count / max) * 100));
  });

  // Total target budget across all plans
  readonly totalBudget = computed(() => {
    return this.planService.plans().reduce((acc, p) => acc + (p.targetBudgetUSD || 0), 0);
  });

  // Upcoming events count
  readonly upcomingEventsCount = computed(() => {
    return this.planService.plans().filter(p => this.getDaysRemaining(p.date) >= 0).length;
  });

  // Filtered and Sorted Plans Computed Signal
  readonly filteredPlans = computed(() => {
    let list = [...this.planService.plans()];
    const query = this.searchQuery().trim().toLowerCase();
    const typeFilter = this.selectedTypeFilter();
    const timeFilter = this.selectedTimelineFilter();
    const sort = this.sortBy();

    // 1. Search Query Filter
    if (query) {
      list = list.filter(p =>
        p.title.toLowerCase().includes(query) ||
        p.groomName.toLowerCase().includes(query) ||
        p.brideName.toLowerCase().includes(query) ||
        p.location.toLowerCase().includes(query)
      );
    }

    // 2. Event Type Filter
    if (typeFilter !== 'all') {
      list = list.filter(p => p.eventType === typeFilter);
    }

    // 3. Timeline Filter
    if (timeFilter === 'upcoming') {
      list = list.filter(p => this.getDaysRemaining(p.date) >= 0);
    } else if (timeFilter === 'past') {
      list = list.filter(p => this.getDaysRemaining(p.date) < 0);
    }

    // 4. Sorting
    list.sort((a, b) => {
      switch (sort) {
        case 'date_asc':
          return (a.date || '').localeCompare(b.date || '');
        case 'date_desc':
          return (b.date || '').localeCompare(a.date || '');
        case 'title':
          return (a.title || '').localeCompare(b.title || '');
        case 'created':
          return (b.createdAt || '').localeCompare(a.createdAt || '');
        default:
          return 0;
      }
    });

    return list;
  });

  getTypeCount(type: string): number {
    if (type === 'all') return this.planService.plans().length;
    return this.planService.plans().filter(p => p.eventType === type).length;
  }

  getDaysRemaining(dateStr: string): number {
    if (!dateStr) return 0;
    const parts = dateStr.split('-');
    if (parts.length !== 3) return 0;
    const target = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    const now = new Date();
    target.setHours(0, 0, 0, 0);
    now.setHours(0, 0, 0, 0);
    const diffTime = target.getTime() - now.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  getCountdownLabel(dateStr: string): { text: string; status: 'today' | 'upcoming' | 'passed'; days: number } {
    const days = this.getDaysRemaining(dateStr);
    if (days === 0) {
      return { text: this.translationService.t('plans.today'), status: 'today', days: 0 };
    } else if (days > 0) {
      return { text: `${this.translationService.t('plans.days_left')} ${days}`, status: 'upcoming', days };
    } else {
      return { text: this.translationService.t('plans.passed'), status: 'passed', days: Math.abs(days) };
    }
  }

  getEventTypeIcon(type: EventType): string {
    switch (type) {
      case 'engagement': return 'fa-ring';
      case 'wedding': return 'fa-champagne-glasses';
      case 'anniversary': return 'fa-heart';
      case 'ceremony': return 'fa-hands-praying';
    }
  }

  getEventTypeText(type: EventType): string {
    switch (type) {
      case 'engagement': return this.translationService.t('plans.type_engagement');
      case 'wedding': return this.translationService.t('plans.type_wedding');
      case 'anniversary': return this.translationService.t('plans.type_anniversary');
      case 'ceremony': return this.translationService.t('plans.type_ceremony');
    }
  }

  getTemplateName(tmplId: string): string {
    const tmpl = this.templateService.getTemplateById(tmplId);
    if (!tmpl) return tmplId;
    return this.translationService.isEnglish() ? tmpl.nameEn : tmpl.nameKm;
  }

  getInvitationUrl(planId: string): string {
    if (typeof window !== 'undefined') {
      return `${window.location.origin}/plans/${planId}/invitation`;
    }
    return `/plans/${planId}/invitation`;
  }

  setAsActive(planId: string): void {
    this.planService.setActivePlan(planId);
    this.showToast(this.translationService.t('plans.active_plan') + ': ' + this.planService.activePlan().title);
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.selectedTypeFilter.set('all');
    this.selectedTimelineFilter.set('all');
  }

  // CREATE PLAN
  openCreateModal(): void {
    if (!this.planService.canCreatePlan()) {
      this.isQuotaExceededModal.set(true);
      return;
    }
    this.wizardTitle = '';
    this.wizardGroom = '';
    this.wizardBride = '';
    this.wizardDate = '2026-03-01';
    this.wizardTime = '08:00';
    this.wizardLunarDate = '';
    this.wizardLocation = '';
    this.wizardGoogleMaps = '';
    this.wizardBudget = 8500;
    this.isCreateModalOpen.set(true);
  }

  closeCreateModal(): void {
    this.isCreateModalOpen.set(false);
  }

  onCreatePlanSubmit(e: Event): void {
    e.preventDefault();
    const res = this.planService.createPlan({
      title: this.wizardTitle,
      eventType: this.wizardType,
      brideName: this.wizardBride,
      groomName: this.wizardGroom,
      date: this.wizardDate,
      time: this.wizardTime,
      lunarDate: this.wizardLunarDate,
      location: this.wizardLocation,
      googleMapsUrl: this.wizardGoogleMaps,
      targetBudgetUSD: this.wizardBudget,
      templateId: this.wizardTemplateId
    });

    if (res.success && res.plan) {
      this.closeCreateModal();
      this.showToast('បានបង្កើតព្រឹត្តិការណ៍ថ្មីដោយជោគជ័យ!');
      this.router.navigate(['/plans', res.plan.id]);
    } else {
      alert(res.message || 'មិនអាចបង្កើតព្រឹត្តិការណ៍បានទេ');
    }
  }

  // EDIT PLAN
  openEditModal(plan: EventPlan): void {
    this.editingPlan.set(plan);
    this.editType = plan.eventType;
    this.editTitle = plan.title;
    this.editGroom = plan.groomName;
    this.editBride = plan.brideName;
    this.editDate = plan.date;
    this.editTime = plan.time || '08:00';
    this.editLunarDate = plan.lunarDate || '';
    this.editLocation = plan.location;
    this.editGoogleMaps = plan.googleMapsUrl || '';
    this.editBudget = plan.targetBudgetUSD || 0;
    this.editTemplateId = plan.templateId;
    this.isEditModalOpen.set(true);
  }

  closeEditModal(): void {
    this.isEditModalOpen.set(false);
    this.editingPlan.set(null);
  }

  onSaveEditSubmit(e: Event): void {
    e.preventDefault();
    const current = this.editingPlan();
    if (!current) return;

    const updated: EventPlan = {
      ...current,
      title: this.editTitle.trim(),
      eventType: this.editType,
      groomName: this.editGroom.trim(),
      brideName: this.editBride.trim(),
      date: this.editDate,
      time: this.editTime,
      lunarDate: this.editLunarDate.trim(),
      location: this.editLocation.trim(),
      googleMapsUrl: this.editGoogleMaps.trim(),
      targetBudgetUSD: this.editBudget,
      templateId: this.editTemplateId
    };

    this.planService.updatePlan(updated);
    this.closeEditModal();
    this.showToast(this.translationService.t('plans.save_changes') + ' ✓');
  }

  // DUPLICATE PLAN
  duplicatePlan(plan: EventPlan): void {
    if (!this.planService.canCreatePlan()) {
      this.isQuotaExceededModal.set(true);
      return;
    }
    const res = this.planService.duplicatePlan(plan.id);
    if (res.success) {
      this.showToast(this.translationService.t('plans.duplicate_success'));
    } else {
      alert(res.message || 'មិនអាចចម្លងព្រឹត្តិការណ៍បានទេ');
    }
  }

  // QR CODE MODAL
  async openQrModal(plan: EventPlan): Promise<void> {
    this.selectedQrPlan.set(plan);
    this.qrCodeDataUrl.set('');
    this.isQrModalOpen.set(true);

    try {
      const url = this.getInvitationUrl(plan.id);
      const dataUrl = await QRCode.toDataURL(url, {
        width: 320,
        margin: 2,
        color: {
          dark: '#1e070e',
          light: '#ffffff'
        }
      });
      this.qrCodeDataUrl.set(dataUrl);
    } catch (err) {
      console.error('Failed to generate QR code', err);
    }
  }

  closeQrModal(): void {
    this.isQrModalOpen.set(false);
    this.selectedQrPlan.set(null);
    this.qrCodeDataUrl.set('');
  }

  // COPY INVITATION LINK
  async copyInvitationLink(plan: EventPlan): Promise<void> {
    const url = this.getInvitationUrl(plan.id);
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
      } else {
        const input = document.createElement('input');
        input.value = url;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      this.showToast(this.translationService.t('plans.copied_toast'));
    } catch (e) {
      prompt('Copy invitation link:', url);
    }
  }

  // DELETE PLAN
  requestDeletePlan(plan: EventPlan): void {
    if (this.planService.plans().length <= 1) {
      alert('មិនអាចលុបព្រឹត្តិការណ៍ចុងក្រោយបានទេ');
      return;
    }
    this.planToDelete.set(plan);
    this.isDeleteConfirmModal.set(true);
  }

  confirmDeletePlan(): void {
    const plan = this.planToDelete();
    if (plan) {
      this.planService.deletePlan(plan.id);
      this.isDeleteConfirmModal.set(false);
      this.planToDelete.set(null);
      this.showToast('បានលុបព្រឹត្តិការណ៍ជោគជ័យ');
    }
  }

  // UPGRADE
  upgradeToPremium(): void {
    this.authService.upgradeToPremium();
    this.isQuotaExceededModal.set(false);
    this.showToast('🎉 បានដំឡើងទៅកញ្ចប់ VIP ជោគជ័យ! បង្កើតព្រឹត្តិការណ៍គ្មានដែនកំណត់');
  }

  // TOAST
  private showToast(msg: string): void {
    this.toastMessage.set(msg);
    if (this.toastTimeout) {
      clearTimeout(this.toastTimeout);
    }
    this.toastTimeout = setTimeout(() => {
      this.toastMessage.set('');
    }, 3500);
  }
}
