import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { PlanService } from '../../core/services/plan.service';
import { BudgetService } from '../../core/services/budget.service';
import { GiftService } from '../../core/services/gift.service';
import { PlanningService } from '../../core/services/planning.service';
import { TemplateService } from '../../core/services/template.service';
import { GasApiService } from '../../core/services/gas-api.service';
import { TranslationService, TranslatePipe } from '../../core/services/translation.service';
import { Guest } from '../../core/models/guest.model';

@Component({
  selector: 'app-event-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslatePipe],
  template: `
    <div class="event-dash-page">
      <!-- 1. EVENT COUNTDOWN & WELCOME HERO BANNER -->
      <div class="dash-welcome-card glass-card">
        <div class="welcome-left">
          <div class="tag-row">
            <span class="welcome-tag"><i class="fa-solid fa-sparkles gold-icon"></i> {{ 'edash.badge' | translate }}</span>
            <span class="event-type-pill">{{ activePlan().eventType }}</span>
          </div>
          <h1 class="welcome-title">{{ activePlan().title }}</h1>
          <p class="welcome-desc">
            {{ 'edash.welcome_desc' | translate }}
          </p>
          <div class="welcome-meta-row">
            <span><i class="fa-regular fa-calendar-check gold-icon"></i> {{ activePlan().date }}</span>
            <span><i class="fa-regular fa-clock gold-icon"></i> {{ activePlan().time }}</span>
            <span><i class="fa-solid fa-location-dot gold-icon"></i> {{ activePlan().location }}</span>
          </div>
        </div>

        <div class="welcome-countdown">
          <div class="countdown-radial">
            <svg class="radial-svg" viewBox="0 0 120 120">
              <circle class="radial-bg" cx="60" cy="60" r="50" />
              <circle
                class="radial-progress"
                cx="60"
                cy="60"
                r="50"
                [style.strokeDashoffset]="countdownStrokeOffset()"
              />
            </svg>
            <div class="radial-inner">
              <span class="cd-num">{{ daysRemaining() }}</span>
              <span class="cd-label">{{ 'edash.days_left' | translate }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 2. PRIMARY EXECUTIVE KPI METRICS (4 CARDS) -->
      <div class="kpi-grid">
        <!-- KPI 1: GUESTS & RSVPS -->
        <div class="kpi-card glass-card">
          <div class="kpi-top">
            <div class="kpi-icon-box blue">
              <i class="fa-solid fa-users"></i>
            </div>
            <a [routerLink]="['/plans', planId(), 'guests']" class="kpi-link-btn" [title]="'nav.guests' | translate">
              <i class="fa-solid fa-arrow-right"></i>
            </a>
          </div>
          <span class="kpi-label">{{ 'edash.kpi_guests' | translate }}</span>
          <div class="kpi-main-val">
            <h2 class="kpi-number">{{ totalGuests() }}</h2>
            <span class="kpi-unit">{{ 'edash.kpi_guests_unit' | translate }}</span>
          </div>
          <div class="kpi-footer-stats">
            <span class="badge-mini text-green"><i class="fa-solid fa-circle-check"></i> {{ rsvpYesCount() }} {{ 'edash.rsvp_attending' | translate }}</span>
            <span class="badge-mini text-amber"><i class="fa-solid fa-clock"></i> {{ rsvpPendingCount() }} {{ 'edash.rsvp_pending' | translate }}</span>
          </div>
        </div>

        <!-- KPI 2: BUDGET & EXPENSES -->
        <div class="kpi-card glass-card">
          <div class="kpi-top">
            <div class="kpi-icon-box gold">
              <i class="fa-solid fa-wallet"></i>
            </div>
            <a [routerLink]="['/plans', planId(), 'budget']" class="kpi-link-btn" [title]="'nav.budget' | translate">
              <i class="fa-solid fa-arrow-right"></i>
            </a>
          </div>
          <span class="kpi-label">{{ 'edash.kpi_actual_spent' | translate }}</span>
          <div class="kpi-main-val">
            <h2 class="kpi-number">\${{ budgetService.totalActual() }}</h2>
            <span class="rate-badge" [ngClass]="budgetService.remainingBudget() >= 0 ? 'badge-green' : 'badge-red'">
              {{ budgetService.utilizationRate() }}%
            </span>
          </div>
          <div class="kpi-footer-stats">
            <span>{{ 'edash.kpi_budget' | translate }} \${{ budgetService.totalAllocated() }}</span>
            <span [class.text-green]="budgetService.remainingBudget() >= 0" [class.text-red]="budgetService.remainingBudget() < 0">
              {{ 'edash.kpi_remaining' | translate }} \${{ budgetService.remainingBudget() }}
            </span>
          </div>
        </div>

        <!-- KPI 3: WEDDING GIFTS LEDGER -->
        <div class="kpi-card glass-card">
          <div class="kpi-top">
            <div class="kpi-icon-box green">
              <i class="fa-solid fa-gift"></i>
            </div>
            <a [routerLink]="['/plans', planId(), 'gifts']" class="kpi-link-btn" [title]="'nav.gifts' | translate">
              <i class="fa-solid fa-arrow-right"></i>
            </a>
          </div>
          <span class="kpi-label">{{ 'edash.kpi_gifts' | translate }}</span>
          <div class="kpi-main-val">
            <h2 class="kpi-number text-green">\${{ Math.round(giftSummary().combinedTotalUSD) }}</h2>
            <span class="rate-badge badge-green">{{ giftSummary().totalGiftsCount }} {{ 'gifts.unit' | translate }}</span>
          </div>
          <div class="kpi-footer-stats">
            <span>\${{ giftSummary().totalUSD }} USD</span>
            <span>{{ (giftSummary().totalKHR).toLocaleString() }} ៛</span>
          </div>
        </div>

        <!-- KPI 4: PREPARATION READINESS -->
        <div class="kpi-card glass-card">
          <div class="kpi-top">
            <div class="kpi-icon-box purple">
              <i class="fa-solid fa-shield-heart"></i>
            </div>
            <a [routerLink]="['/plans', planId(), 'planning']" class="kpi-link-btn" [title]="'nav.planning' | translate">
              <i class="fa-solid fa-arrow-right"></i>
            </a>
          </div>
          <span class="kpi-label">{{ 'edash.readiness_title' | translate }}</span>
          <div class="kpi-main-val">
            <h2 class="kpi-number">{{ overallReadinessScore() }}%</h2>
            <span class="rate-badge badge-purple">{{ 'edash.readiness_score' | translate }}</span>
          </div>
          <div class="kpi-footer-stats">
            <span>{{ 'edash.pillar_tasks' | translate }}: {{ planningService.completedTasksCount() }}/{{ planningService.totalTasksCount() }}</span>
            <span>{{ 'plan.tab_vendors' | translate }}: {{ planningService.vendors().length }}</span>
          </div>
        </div>
      </div>

      <!-- 3. VISUAL ANALYTICS & INTERACTIVE GRAPHS SECTION -->
      <div class="analytics-header">
        <h2><i class="fa-solid fa-chart-pie gold-icon"></i> {{ 'edash.charts_title' | translate }}</h2>
      </div>

      <div class="charts-grid">
        <!-- CHART 1: RSVP DONUT GRAPH & SIDE BREAKDOWN -->
        <div class="chart-card glass-card">
          <div class="chart-header">
            <h3><i class="fa-solid fa-chart-pie blue-text"></i> {{ 'edash.rsvp_chart_title' | translate }}</h3>
            <span class="chart-badge">{{ rsvpYesPercent() }}% {{ 'edash.rsvp_attending' | translate }}</span>
          </div>

          <div class="donut-chart-container">
            <div class="donut-svg-wrapper">
              <svg class="donut-svg" viewBox="0 0 160 160">
                <!-- Background circle -->
                <circle cx="80" cy="80" r="60" fill="none" stroke="#f1f5f9" stroke-width="18" />
                <!-- Segment: Attending (Green) -->
                <circle
                  cx="80"
                  cy="80"
                  r="60"
                  fill="none"
                  stroke="#10b981"
                  stroke-width="18"
                  [attr.stroke-dasharray]="svgYesDash()"
                  stroke-dashoffset="0"
                />
                <!-- Segment: Declined (Red) -->
                <circle
                  cx="80"
                  cy="80"
                  r="60"
                  fill="none"
                  stroke="#ef4444"
                  stroke-width="18"
                  [attr.stroke-dasharray]="svgNoDash()"
                  [attr.stroke-dashoffset]="svgNoOffset()"
                />
                <!-- Segment: Pending (Amber) -->
                <circle
                  cx="80"
                  cy="80"
                  r="60"
                  fill="none"
                  stroke="#f59e0b"
                  stroke-width="18"
                  [attr.stroke-dasharray]="svgPendingDash()"
                  [attr.stroke-dashoffset]="svgPendingOffset()"
                />
              </svg>
              <div class="donut-center-info">
                <span class="donut-rate">{{ rsvpYesPercent() }}%</span>
                <span class="donut-caption">{{ 'edash.rsvp_attending' | translate }}</span>
              </div>
            </div>

            <!-- Legend & Count items -->
            <div class="chart-legend-list">
              <div class="legend-row">
                <div class="legend-indicator dot-green"></div>
                <span class="legend-name">{{ 'edash.rsvp_attending' | translate }}</span>
                <strong class="legend-val">{{ rsvpYesCount() }} ({{ rsvpYesPercent() }}%)</strong>
              </div>
              <div class="legend-row">
                <div class="legend-indicator dot-red"></div>
                <span class="legend-name">{{ 'edash.rsvp_declined' | translate }}</span>
                <strong class="legend-val">{{ rsvpNoCount() }} ({{ rsvpNoPercent() }}%)</strong>
              </div>
              <div class="legend-row">
                <div class="legend-indicator dot-amber"></div>
                <span class="legend-name">{{ 'edash.rsvp_pending' | translate }}</span>
                <strong class="legend-val">{{ rsvpPendingCount() }} ({{ rsvpPendingPercent() }}%)</strong>
              </div>
            </div>
          </div>

          <!-- Side ratio meter -->
          <div class="side-ratio-box">
            <div class="side-ratio-header">
              <span>{{ 'edash.groom_side' | translate }}: <strong>{{ groomSideCount() }}</strong></span>
              <span>{{ 'edash.bride_side' | translate }}: <strong>{{ brideSideCount() }}</strong></span>
            </div>
            <div class="side-progress-track">
              <div class="side-progress-fill fill-groom" [style.width.%]="groomSidePercent()"></div>
              <div class="side-progress-fill fill-bride" [style.width.%]="100 - groomSidePercent()"></div>
            </div>
          </div>
        </div>

        <!-- CHART 2: BUDGET ALLOCATED VS ACTUAL SPENT BY CATEGORY -->
        <div class="chart-card glass-card">
          <div class="chart-header">
            <h3><i class="fa-solid fa-chart-column gold-text"></i> {{ 'edash.budget_chart_title' | translate }}</h3>
            <span class="chart-badge">\${{ budgetService.totalActual() }} / \${{ budgetService.totalAllocated() }}</span>
          </div>

          <div class="budget-bars-list">
            @for (cat of topBudgetCategories(); track cat.id) {
              <div class="budget-bar-row">
                <div class="bar-title-row">
                  <div class="bar-cat-info">
                    <i class="fa-solid" [ngClass]="cat.icon" [style.color]="cat.color"></i>
                    <span>{{ translationService.isEnglish() ? cat.nameEn : cat.nameKm }}</span>
                  </div>
                  <div class="bar-values">
                    <span class="bar-spent">\${{ cat.actualUSD }}</span>
                    <span class="bar-sep">/</span>
                    <span class="bar-alloc">\${{ cat.allocatedUSD }}</span>
                    <span class="bar-percent" [class.over]="cat.percent > 100">{{ cat.percent }}%</span>
                  </div>
                </div>
                <div class="bar-track">
                  <div
                    class="bar-fill"
                    [style.width.%]="cat.percent"
                    [style.background-color]="cat.color"
                  ></div>
                </div>
              </div>
            }
          </div>

          <div class="chart-card-footer">
            <a [routerLink]="['/plans', planId(), 'budget']" class="text-action-link">
              <span>{{ 'plans.dashboard_btn' | translate }} &rarr;</span>
            </a>
          </div>
        </div>

        <!-- CHART 3: GIFTS KHQR VS CASH SPLIT & HIGHLIGHTS -->
        <div class="chart-card glass-card">
          <div class="chart-header">
            <h3><i class="fa-solid fa-coins green-text"></i> {{ 'edash.gifts_chart_title' | translate }}</h3>
            <span class="chart-badge">{{ giftSummary().totalGiftsCount }} {{ 'gifts.unit' | translate }}</span>
          </div>

          <div class="gifts-split-container">
            <div class="split-meter-box">
              <div class="meter-bar">
                <div class="meter-fill fill-khqr" [style.width.%]="khqrPercent()" title="KHQR"></div>
                <div class="meter-fill fill-cash" [style.width.%]="cashPercent()" title="Cash"></div>
              </div>
              <div class="meter-labels">
                <span class="label-khqr"><i class="fa-solid fa-qrcode"></i> KHQR {{ khqrPercent() }}%</span>
                <span class="label-cash"><i class="fa-solid fa-money-bill-wave"></i> {{ 'gifts.stat_cash' | translate }} {{ cashPercent() }}%</span>
              </div>
            </div>

            <div class="gifts-stat-tiles">
              <div class="stat-tile">
                <span class="tile-title"><i class="fa-solid fa-qrcode gold-icon"></i> KHQR</span>
                <strong class="tile-val">\${{ giftSummary().totalUSD }}</strong>
                <small class="tile-sub">{{ giftSummary().khqrCount }} {{ 'gifts.unit' | translate }}</small>
              </div>
              <div class="stat-tile">
                <span class="tile-title"><i class="fa-solid fa-money-bill text-green"></i> {{ 'gifts.stat_cash' | translate }}</span>
                <strong class="tile-val">{{ (giftSummary().totalKHR).toLocaleString() }} ៛</strong>
                <small class="tile-sub">{{ giftSummary().cashCount }} {{ 'gifts.unit' | translate }}</small>
              </div>
              <div class="stat-tile tile-highlight">
                <span class="tile-title"><i class="fa-solid fa-scale-balanced"></i> {{ 'common.all' | translate }}</span>
                <strong class="tile-val gold-text">\${{ Math.round(giftSummary().combinedTotalUSD) }}</strong>
                <small class="tile-sub">~ \${{ averageGiftUSD() }}/{{ 'edash.kpi_guests_unit' | translate }}</small>
              </div>
            </div>
          </div>
        </div>

        <!-- CHART 4: PREPARATION READINESS 4-PILLAR GAUGE -->
        <div class="chart-card glass-card">
          <div class="chart-header">
            <h3><i class="fa-solid fa-list-check purple-text"></i> {{ 'edash.readiness_title' | translate }}</h3>
            <span class="chart-badge badge-purple">{{ overallReadinessScore() }}%</span>
          </div>

          <div class="readiness-pillars-list">
            <!-- Pillar 1: Invitations & QR -->
            <div class="pillar-row">
              <div class="pillar-info">
                <span class="p-name"><i class="fa-solid fa-qrcode blue-text"></i> {{ 'edash.pillar_invitations' | translate }}</span>
                <span class="p-val">{{ qrPercent() }}% ({{ qrGeneratedCount() }}/{{ totalGuests() }})</span>
              </div>
              <div class="pillar-track">
                <div class="pillar-fill bg-blue" [style.width.%]="qrPercent()"></div>
              </div>
            </div>

            <!-- Pillar 2: Checklist Tasks -->
            <div class="pillar-row">
              <div class="pillar-info">
                <span class="p-name"><i class="fa-solid fa-check-double purple-text"></i> {{ 'edash.pillar_tasks' | translate }}</span>
                <span class="p-val">{{ tasksPercent() }}% ({{ planningService.completedTasksCount() }}/{{ planningService.totalTasksCount() }})</span>
              </div>
              <div class="pillar-track">
                <div class="pillar-fill bg-purple" [style.width.%]="tasksPercent()"></div>
              </div>
            </div>

            <!-- Pillar 3: Budget Paid -->
            <div class="pillar-row">
              <div class="pillar-info">
                <span class="p-name"><i class="fa-solid fa-receipt gold-text"></i> {{ 'edash.pillar_budget' | translate }}</span>
                <span class="p-val">{{ budgetPaidPercent() }}% (\${{ budgetService.totalPaid() }}/\${{ budgetService.totalActual() }})</span>
              </div>
              <div class="pillar-track">
                <div class="pillar-fill bg-gold" [style.width.%]="budgetPaidPercent()"></div>
              </div>
            </div>

            <!-- Pillar 4: Table Seating -->
            <div class="pillar-row">
              <div class="pillar-info">
                <span class="p-name"><i class="fa-solid fa-chair green-text"></i> {{ 'edash.pillar_seating' | translate }}</span>
                <span class="p-val">{{ seatingPercent() }}%</span>
              </div>
              <div class="pillar-track">
                <div class="pillar-fill bg-green" [style.width.%]="seatingPercent()"></div>
              </div>
            </div>
          </div>

          <div class="readiness-summary-footer">
            <span class="status-summary-text">
              <i class="fa-solid fa-circle-info gold-icon"></i> {{ 'edash.readiness_desc' | translate }}
            </span>
          </div>
        </div>
      </div>

      <!-- 4. "SEE MORE": RECENT ACTIVITY & CEREMONY HIGHLIGHTS -->
      <div class="bottom-feeds-grid">
        <!-- Feed 1: Recent Gifts Recorded Table -->
        <div class="feed-card glass-card">
          <div class="feed-header">
            <h3><i class="fa-solid fa-hand-holding-dollar green-text"></i> {{ 'edash.recent_gifts_feed' | translate }}</h3>
            <a [routerLink]="['/plans', planId(), 'gifts']" class="feed-view-all">
              {{ 'edash.recent_gifts_view_all' | translate }} &rarr;
            </a>
          </div>

          <div class="mini-gifts-table">
            @for (gift of recentGifts(); track gift.id) {
              <div class="mini-gift-row">
                <div class="mini-avatar">
                  <i class="fa-solid fa-gift"></i>
                </div>
                <div class="mini-gift-info">
                  <strong class="gift-guest-name">{{ gift.guestName }}</strong>
                  <span class="gift-note">{{ gift.notes || '—' }}</span>
                </div>
                <div class="mini-gift-amount">
                  <span class="amount-val text-green font-bold">
                    {{ gift.amountUSD > 0 ? ('$' + gift.amountUSD) : ((gift.amountKHR).toLocaleString() + ' ៛') }}
                  </span>
                  <span class="badge-method" [ngClass]="gift.paymentMethod.startsWith('KHQR') ? 'badge-khqr' : 'badge-cash'">
                    {{ gift.paymentMethod }}
                  </span>
                </div>
              </div>
            } @empty {
              <div class="empty-feed">
                <p>{{ 'edash.no_recent_gifts' | translate }}</p>
              </div>
            }
          </div>
        </div>

        <!-- Feed 2: Ceremony Schedule Highlights -->
        <div class="feed-card glass-card">
          <div class="feed-header">
            <h3><i class="fa-solid fa-clock-rotate-left purple-text"></i> {{ 'edash.upcoming_ceremonies' | translate }}</h3>
            <a [routerLink]="['/plans', planId(), 'planning']" class="feed-view-all">
              {{ 'edash.timeline_view_all' | translate }} &rarr;
            </a>
          </div>

          <div class="mini-timeline-list">
            @for (event of upcomingTimeline(); track event.id; let idx = $index) {
              <div class="mini-timeline-item" [class.done]="event.completed">
                <div class="mini-time-pill">
                  <i class="fa-regular fa-clock"></i> {{ event.time }}
                </div>
                <div class="mini-event-info">
                  <strong class="event-title">
                    {{ translationService.isEnglish() ? (event.titleEn || event.titleKm) : event.titleKm }}
                  </strong>
                  <span class="event-lead">
                    <i class="fa-solid fa-user-tag"></i> {{ event.leadPerson || '—' }}
                  </span>
                </div>
                <div class="mini-status-badge">
                  <i class="fa-solid" [ngClass]="event.completed ? 'fa-circle-check text-green' : 'fa-circle text-muted'"></i>
                </div>
              </div>
            }
          </div>
        </div>

        <!-- Feed 3: Active Template & Live Share -->
        <div class="feed-card glass-card template-feature-card">
          <div class="feed-header">
            <h3><i class="fa-solid fa-palette gold-icon"></i> {{ 'plans.template_label' | translate }}</h3>
            <span class="badge badge-gold">
              {{ currentTemplate()?.tier === 'premium' ? ('common.premium' | translate) : ('common.free' | translate) }}
            </span>
          </div>

          <div class="tmpl-preview-row">
            <img [src]="currentTemplate()?.previewImg" alt="Template Preview" class="mini-tmpl-cover" />
            <div class="tmpl-details-box">
              <h4>{{ translationService.isEnglish() ? (currentTemplate()?.nameEn || currentTemplate()?.nameKm) : currentTemplate()?.nameKm }}</h4>
              <p>{{ translationService.isEnglish() ? (currentTemplate()?.descriptionEn || currentTemplate()?.descriptionKm) : currentTemplate()?.descriptionKm }}</p>
              <div class="tmpl-action-buttons">
                <a [routerLink]="['/plans', planId(), 'invitation']" target="_blank" class="btn btn-sm btn-primary">
                  <i class="fa-solid fa-arrow-up-right-from-square"></i> {{ 'nav.invitation' | translate }}
                </a>
                <button type="button" class="btn btn-sm btn-outline" (click)="copyShareLink()">
                  <i class="fa-solid fa-share-nodes"></i> {{ 'common.preview' | translate }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 5. QUICK NAVIGATION ACTIONS -->
      <div class="quick-nav-panel glass-card">
        <h3><i class="fa-solid fa-compass gold-icon"></i> {{ 'edash.quick_actions' | translate }}</h3>
        <div class="quick-links-grid">
          <a [routerLink]="['/plans', planId(), 'planning']" class="quick-link-item">
            <div class="q-icon purple"><i class="fa-solid fa-calendar-check"></i></div>
            <div class="q-text">
              <strong>{{ 'nav.planning' | translate }}</strong>
              <small>{{ 'plan.subtitle' | translate }}</small>
            </div>
          </a>

          <a [routerLink]="['/plans', planId(), 'budget']" class="quick-link-item">
            <div class="q-icon gold"><i class="fa-solid fa-wallet"></i></div>
            <div class="q-text">
              <strong>{{ 'nav.budget' | translate }}</strong>
              <small>{{ 'budget.subtitle' | translate }}</small>
            </div>
          </a>

          <a [routerLink]="['/plans', planId(), 'template']" class="quick-link-item">
            <div class="q-icon blue"><i class="fa-solid fa-palette"></i></div>
            <div class="q-text">
              <strong>{{ 'nav.template' | translate }}</strong>
              <small>{{ 'edash.live_invitation_desc' | translate }}</small>
            </div>
          </a>

          <a [routerLink]="['/plans', planId(), 'guests']" class="quick-link-item">
            <div class="q-icon blue"><i class="fa-solid fa-users"></i></div>
            <div class="q-text">
              <strong>{{ 'nav.guests' | translate }}</strong>
              <small>{{ 'dash.subtitle' | translate }}</small>
            </div>
          </a>

          <a [routerLink]="['/plans', planId(), 'wishes']" class="quick-link-item">
            <div class="q-icon red"><i class="fa-solid fa-heart"></i></div>
            <div class="q-text">
              <strong>{{ 'nav.wishes' | translate }}</strong>
              <small>{{ 'wish.subtitle' | translate }}</small>
            </div>
          </a>

          <a [routerLink]="['/plans', planId(), 'gifts']" class="quick-link-item">
            <div class="q-icon green"><i class="fa-solid fa-gift"></i></div>
            <div class="q-text">
              <strong>{{ 'nav.gifts' | translate }}</strong>
              <small>{{ 'gifts.title' | translate }}</small>
            </div>
          </a>

          <a [routerLink]="['/plans', planId(), 'invitation']" target="_blank" class="quick-link-item highlight">
            <div class="q-icon gold"><i class="fa-solid fa-arrow-up-right-from-square"></i></div>
            <div class="q-text">
              <strong>{{ 'nav.invitation' | translate }}</strong>
              <small>{{ 'common.preview' | translate }}</small>
            </div>
          </a>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .event-dash-page {
      width: 100%;
      max-width: 1560px;
      margin: 0;
      padding: 24px 32px 64px;
    }

    /* 1. Welcome Card */
    .dash-welcome-card {
      padding: 28px 32px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 24px;
      margin-bottom: 24px;
      border-radius: 18px;
    }

    .tag-row {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 10px;
    }

    .welcome-tag {
      font-size: 0.8rem;
      font-weight: 700;
      color: #b45309;
      background: rgba(245, 184, 15, 0.16);
      padding: 4px 12px;
      border-radius: 999px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .event-type-pill {
      font-size: 0.78rem;
      font-weight: 600;
      color: #380710;
      background: #f1f5f9;
      padding: 3px 10px;
      border-radius: 999px;
    }

    .welcome-title {
      font-size: 1.65rem;
      font-weight: 700;
      color: #0f172a;
      margin: 0 0 8px;
      letter-spacing: -0.01em;
    }

    .welcome-desc {
      font-size: 0.92rem;
      color: #64748b;
      max-width: 700px;
      margin: 0 0 16px;
      line-height: 1.5;
    }

    .welcome-meta-row {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 20px;
      font-size: 0.86rem;
      font-weight: 600;
      color: #334155;
    }

    .welcome-meta-row span {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    /* Radial Countdown */
    .welcome-countdown {
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .countdown-radial {
      position: relative;
      width: 110px;
      height: 110px;
    }

    .radial-svg {
      width: 100%;
      height: 100%;
      transform: rotate(-90deg);
    }

    .radial-bg {
      fill: none;
      stroke: #f1f5f9;
      stroke-width: 8;
    }

    .radial-progress {
      fill: none;
      stroke: #f5b80f;
      stroke-width: 8;
      stroke-linecap: round;
      stroke-dasharray: 314.15;
      transition: stroke-dashoffset 0.5s ease;
    }

    .radial-inner {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
    }

    .cd-num {
      font-size: 1.7rem;
      font-weight: 800;
      color: #380710;
      line-height: 1;
    }

    .cd-label {
      font-size: 0.7rem;
      font-weight: 700;
      color: #64748b;
      margin-top: 2px;
      text-transform: uppercase;
    }

    /* 2. Primary KPI Grid */
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 16px;
      margin-bottom: 28px;
    }

    .kpi-card {
      padding: 18px 20px;
      border-radius: 14px;
      display: flex;
      flex-direction: column;
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }

    .kpi-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 10px 24px rgba(0, 0, 0, 0.06);
    }

    .kpi-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 10px;
    }

    .kpi-icon-box {
      width: 40px;
      height: 40px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.15rem;
    }
    .kpi-icon-box.blue { background: #e0f2fe; color: #0284c7; }
    .kpi-icon-box.gold { background: rgba(245, 184, 15, 0.18); color: #b45309; }
    .kpi-icon-box.green { background: #dcfce7; color: #16a34a; }
    .kpi-icon-box.purple { background: #ede9fe; color: #7c3aed; }

    .kpi-link-btn {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background: #f1f5f9;
      color: #64748b;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.8rem;
      text-decoration: none;
      transition: all 0.2s ease;
    }
    .kpi-link-btn:hover { background: #e2e8f0; color: #0f172a; }

    .kpi-label {
      font-size: 0.82rem;
      font-weight: 600;
      color: #64748b;
      margin-bottom: 4px;
    }

    .kpi-main-val {
      display: flex;
      align-items: baseline;
      gap: 8px;
      margin-bottom: 12px;
    }

    .kpi-number {
      font-size: 1.65rem;
      font-weight: 800;
      color: #0f172a;
      margin: 0;
      line-height: 1;
    }

    .kpi-unit {
      font-size: 0.85rem;
      font-weight: 600;
      color: #64748b;
    }

    .rate-badge {
      font-size: 0.74rem;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 999px;
    }
    .badge-green { background: #dcfce7; color: #15803d; }
    .badge-red { background: #fee2e2; color: #b91c1c; }
    .badge-purple { background: #ede9fe; color: #6d28d9; }

    .kpi-footer-stats {
      margin-top: auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 0.78rem;
      color: #64748b;
      padding-top: 10px;
      border-top: 1px dashed #e2e8f0;
    }

    .badge-mini {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-weight: 600;
    }

    /* 3. Analytics & Graphs Section */
    .analytics-header {
      margin: 8px 0 16px;
    }

    .analytics-header h2 {
      font-size: 1.25rem;
      font-weight: 700;
      color: #0f172a;
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0;
    }

    .charts-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 18px;
      margin-bottom: 28px;
    }

    .chart-card {
      padding: 22px 24px;
      border-radius: 16px;
      display: flex;
      flex-direction: column;
    }

    .chart-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 18px;
    }

    .chart-header h3 {
      font-size: 1rem;
      font-weight: 700;
      color: #1e293b;
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0;
    }

    .chart-badge {
      font-size: 0.75rem;
      font-weight: 700;
      color: #475569;
      background: #f1f5f9;
      padding: 3px 10px;
      border-radius: 999px;
    }

    /* Donut Graph Component */
    .donut-chart-container {
      display: flex;
      align-items: center;
      gap: 28px;
      margin-bottom: 16px;
    }

    .donut-svg-wrapper {
      position: relative;
      width: 140px;
      height: 140px;
      flex-shrink: 0;
    }

    .donut-svg {
      width: 100%;
      height: 100%;
      transform: rotate(-90deg);
    }

    .donut-center-info {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
    }

    .donut-rate {
      font-size: 1.55rem;
      font-weight: 800;
      color: #0f172a;
      line-height: 1;
    }

    .donut-caption {
      font-size: 0.72rem;
      font-weight: 600;
      color: #64748b;
      margin-top: 2px;
    }

    .chart-legend-list {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .legend-row {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 0.84rem;
    }

    .legend-indicator {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      flex-shrink: 0;
    }
    .dot-green { background: #10b981; }
    .dot-red { background: #ef4444; }
    .dot-amber { background: #f59e0b; }

    .legend-name {
      color: #64748b;
      flex: 1;
    }

    .legend-val {
      color: #1e293b;
      font-weight: 700;
    }

    .side-ratio-box {
      margin-top: auto;
      padding-top: 14px;
      border-top: 1px dashed #e2e8f0;
    }

    .side-ratio-header {
      display: flex;
      justify-content: space-between;
      font-size: 0.78rem;
      color: #64748b;
      margin-bottom: 6px;
    }

    .side-progress-track {
      height: 8px;
      background: #f1f5f9;
      border-radius: 999px;
      overflow: hidden;
      display: flex;
    }

    .side-progress-fill.fill-groom {
      background: #0284c7;
    }

    .side-progress-fill.fill-bride {
      background: #ec4899;
    }

    /* Budget Horizontal Bars */
    .budget-bars-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .budget-bar-row {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .bar-title-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 0.84rem;
    }

    .bar-cat-info {
      display: flex;
      align-items: center;
      gap: 6px;
      font-weight: 600;
      color: #334155;
    }

    .bar-values {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 0.82rem;
    }

    .bar-spent { font-weight: 700; color: #0f172a; }
    .bar-sep { color: #94a3b8; }
    .bar-alloc { color: #64748b; }
    .bar-percent {
      font-weight: 700;
      color: #15803d;
      margin-left: 6px;
    }
    .bar-percent.over { color: #b91c1c; }

    .bar-track {
      height: 8px;
      background: #f1f5f9;
      border-radius: 999px;
      overflow: hidden;
    }

    .bar-fill {
      height: 100%;
      border-radius: 999px;
      transition: width 0.4s ease;
    }

    .chart-card-footer {
      margin-top: auto;
      padding-top: 14px;
      text-align: right;
    }

    .text-action-link {
      font-size: 0.82rem;
      font-weight: 600;
      color: #b45309;
      text-decoration: none;
    }
    .text-action-link:hover { text-decoration: underline; }

    /* Gifts Split Meter & Tiles */
    .gifts-split-container {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .split-meter-box {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .meter-bar {
      height: 12px;
      border-radius: 999px;
      overflow: hidden;
      display: flex;
      background: #f1f5f9;
    }

    .meter-fill.fill-khqr { background: #f5b80f; }
    .meter-fill.fill-cash { background: #10b981; }

    .meter-labels {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 0.8rem;
      font-weight: 600;
    }
    .label-khqr { color: #b45309; }
    .label-cash { color: #15803d; }

    .gifts-stat-tiles {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
      margin-top: 6px;
    }

    .stat-tile {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 12px 10px;
      display: flex;
      flex-direction: column;
      text-align: center;
    }

    .tile-title {
      font-size: 0.74rem;
      font-weight: 600;
      color: #64748b;
      margin-bottom: 4px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
    }

    .tile-val {
      font-size: 1.1rem;
      font-weight: 800;
      color: #0f172a;
    }

    .tile-sub {
      font-size: 0.72rem;
      color: #94a3b8;
      margin-top: 2px;
    }

    .tile-highlight {
      background: rgba(245, 184, 15, 0.08);
      border-color: rgba(245, 184, 15, 0.3);
    }

    /* Readiness 4-Pillars */
    .readiness-pillars-list {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .pillar-row {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .pillar-info {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 0.84rem;
    }

    .p-name {
      font-weight: 600;
      color: #334155;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .p-val {
      font-size: 0.8rem;
      font-weight: 700;
      color: #475569;
    }

    .pillar-track {
      height: 8px;
      background: #f1f5f9;
      border-radius: 999px;
      overflow: hidden;
    }

    .pillar-fill {
      height: 100%;
      border-radius: 999px;
      transition: width 0.4s ease;
    }
    .bg-blue { background: #0284c7; }
    .bg-purple { background: #7c3aed; }
    .bg-gold { background: #f5b80f; }
    .bg-green { background: #10b981; }

    .readiness-summary-footer {
      margin-top: auto;
      padding-top: 14px;
      border-top: 1px dashed #e2e8f0;
      font-size: 0.78rem;
      color: #64748b;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    /* 4. Bottom Feeds Grid (3 columns) */
    .bottom-feeds-grid {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 18px;
      margin-bottom: 28px;
    }

    .feed-card {
      padding: 20px 22px;
      border-radius: 16px;
      display: flex;
      flex-direction: column;
    }

    .feed-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 14px;
    }

    .feed-header h3 {
      font-size: 0.96rem;
      font-weight: 700;
      color: #1e293b;
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0;
    }

    .feed-view-all {
      font-size: 0.78rem;
      font-weight: 600;
      color: #b45309;
      text-decoration: none;
    }
    .feed-view-all:hover { text-decoration: underline; }

    /* Mini Gifts Feed */
    .mini-gifts-table {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .mini-gift-row {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 10px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
    }

    .mini-avatar {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: #dcfce7;
      color: #16a34a;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.85rem;
      flex-shrink: 0;
    }

    .mini-gift-info {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .gift-guest-name {
      font-size: 0.84rem;
      font-weight: 700;
      color: #1e293b;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .gift-note {
      font-size: 0.74rem;
      color: #64748b;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .mini-gift-amount {
      text-align: right;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      flex-shrink: 0;
    }

    .amount-val { font-size: 0.88rem; }

    .badge-method {
      font-size: 0.68rem;
      font-weight: 600;
      padding: 1px 6px;
      border-radius: 4px;
      margin-top: 2px;
    }
    .badge-khqr { background: #fef3c7; color: #92400e; }
    .badge-cash { background: #f1f5f9; color: #475569; }

    /* Mini Timeline */
    .mini-timeline-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .mini-timeline-item {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 10px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
    }

    .mini-timeline-item.done {
      background: #f0fdf4;
      border-color: #bbf7d0;
    }

    .mini-time-pill {
      font-size: 0.76rem;
      font-weight: 700;
      color: #475569;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      padding: 3px 8px;
      border-radius: 6px;
      white-space: nowrap;
    }

    .mini-event-info {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .event-title {
      font-size: 0.84rem;
      font-weight: 700;
      color: #1e293b;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .event-lead {
      font-size: 0.74rem;
      color: #64748b;
    }

    .mini-status-badge {
      font-size: 0.95rem;
      flex-shrink: 0;
    }

    /* Template Feature Card */
    .template-feature-card {
      display: flex;
      flex-direction: column;
    }

    .tmpl-preview-row {
      display: flex;
      gap: 14px;
      margin-top: 4px;
    }

    .mini-tmpl-cover {
      width: 90px;
      height: 120px;
      object-fit: cover;
      border-radius: 10px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
      flex-shrink: 0;
    }

    .tmpl-details-box {
      flex: 1;
      display: flex;
      flex-direction: column;
    }

    .tmpl-details-box h4 {
      font-size: 0.94rem;
      font-weight: 700;
      color: #0f172a;
      margin: 0 0 4px;
    }

    .tmpl-details-box p {
      font-size: 0.78rem;
      color: #64748b;
      margin: 0 0 12px;
      line-height: 1.4;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .tmpl-action-buttons {
      display: flex;
      gap: 8px;
      margin-top: auto;
    }

    .empty-feed {
      text-align: center;
      padding: 20px;
      color: #94a3b8;
      font-size: 0.85rem;
    }

    /* 5. Quick Actions Panel */
    .quick-nav-panel {
      padding: 22px 24px;
      border-radius: 16px;
    }

    .quick-nav-panel h3 {
      font-size: 1.05rem;
      font-weight: 700;
      color: #1e293b;
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0 0 16px;
    }

    .quick-links-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
      gap: 12px;
    }

    .quick-link-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 8px;
      padding: 14px 10px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      text-decoration: none;
      transition: all 0.2s ease;
    }

    .quick-link-item:hover {
      background: #ffffff;
      border-color: #f5b80f;
      transform: translateY(-2px);
      box-shadow: 0 6px 16px rgba(0, 0, 0, 0.06);
    }

    .quick-link-item.highlight {
      background: rgba(245, 184, 15, 0.08);
      border-color: rgba(245, 184, 15, 0.35);
    }

    .q-icon {
      width: 40px;
      height: 40px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.1rem;
      flex-shrink: 0;
    }
    .q-icon.blue { background: #e0f2fe; color: #0284c7; }
    .q-icon.gold { background: rgba(245, 184, 15, 0.18); color: #b45309; }
    .q-icon.green { background: #dcfce7; color: #16a34a; }
    .q-icon.purple { background: #ede9fe; color: #7c3aed; }
    .q-icon.red { background: #fee2e2; color: #dc2626; }

    .q-text strong {
      font-size: 0.84rem;
      color: #1e293b;
      display: block;
    }

    .q-text small {
      font-size: 0.72rem;
      color: #64748b;
      display: block;
      margin-top: 2px;
      line-height: 1.2;
    }

    /* Colors */
    .blue-text { color: #0284c7; }
    .green-text { color: #16a34a; }
    .purple-text { color: #7c3aed; }
    .gold-text { color: #b45309; }

    /* Responsive Queries */
    @media (max-width: 1200px) {
      .kpi-grid { grid-template-columns: repeat(2, 1fr); }
      .charts-grid { grid-template-columns: 1fr; }
      .bottom-feeds-grid { grid-template-columns: 1fr; }
      .quick-links-grid { grid-template-columns: repeat(3, 1fr); }
    }

    @media (max-width: 768px) {
      .event-dash-page {
        padding: 16px 14px 48px;
      }
      .dash-welcome-card {
        padding: 20px 16px;
      }
      .welcome-title {
        font-size: 1.35rem;
      }
      .kpi-grid { grid-template-columns: 1fr; }
      .donut-chart-container {
        flex-direction: column;
        align-items: center;
      }
      .quick-links-grid { grid-template-columns: repeat(2, 1fr); }
    }
  `]
})
export class EventDashboardComponent implements OnInit {
  readonly translationService = inject(TranslationService);
  private readonly planService = inject(PlanService);
  readonly budgetService = inject(BudgetService);
  readonly giftService = inject(GiftService);
  readonly planningService = inject(PlanningService);
  readonly templateService = inject(TemplateService);
  private readonly gasApi = inject(GasApiService);

  readonly activePlan = this.planService.activePlan;
  readonly planId = computed(() => this.activePlan()?.id || '');
  readonly guests = signal<Guest[]>([]);
  readonly Math = Math;

  readonly giftSummary = computed(() => this.giftService.getSummary(this.planId()));

  readonly currentTemplate = computed(() => {
    const id = this.activePlan()?.templateId || 'khmer-royal-gold';
    return this.templateService.getTemplateById(id);
  });

  // Guest RSVP Counts
  readonly totalGuests = computed(() => this.guests().length);
  readonly rsvpYesCount = computed(() =>
    this.guests().filter(g => g.rsvp === 'yes' || g.rsvp === 'YES').length
  );
  readonly rsvpNoCount = computed(() =>
    this.guests().filter(g => g.rsvp === 'no' || g.rsvp === 'NO').length
  );
  readonly rsvpPendingCount = computed(() =>
    Math.max(0, this.totalGuests() - this.rsvpYesCount() - this.rsvpNoCount())
  );

  readonly rsvpYesPercent = computed(() =>
    this.totalGuests() > 0 ? Math.round((this.rsvpYesCount() / this.totalGuests()) * 100) : 0
  );
  readonly rsvpNoPercent = computed(() =>
    this.totalGuests() > 0 ? Math.round((this.rsvpNoCount() / this.totalGuests()) * 100) : 0
  );
  readonly rsvpPendingPercent = computed(() =>
    Math.max(0, 100 - this.rsvpYesPercent() - this.rsvpNoPercent())
  );

  // SVG Donut Math (Radius: 60, Circumference: 2 * Math.PI * 60 = ~376.99)
  private readonly donutCircumference = 2 * Math.PI * 60; // 376.9911

  readonly svgYesDash = computed(() => {
    const len = (this.rsvpYesPercent() / 100) * this.donutCircumference;
    return `${len} ${this.donutCircumference}`;
  });

  readonly svgNoDash = computed(() => {
    const len = (this.rsvpNoPercent() / 100) * this.donutCircumference;
    return `${len} ${this.donutCircumference}`;
  });

  readonly svgNoOffset = computed(() => {
    return -((this.rsvpYesPercent() / 100) * this.donutCircumference);
  });

  readonly svgPendingDash = computed(() => {
    const len = (this.rsvpPendingPercent() / 100) * this.donutCircumference;
    return `${len} ${this.donutCircumference}`;
  });

  readonly svgPendingOffset = computed(() => {
    const used = ((this.rsvpYesPercent() + this.rsvpNoPercent()) / 100) * this.donutCircumference;
    return -used;
  });

  // Groom vs Bride Sides
  readonly groomSideCount = computed(() =>
    this.guests().filter(g => !g.side || g.side === 'groom' || g.side === 'Groom').length
  );
  readonly brideSideCount = computed(() =>
    this.guests().filter(g => g.side === 'bride' || g.side === 'Bride').length
  );
  readonly groomSidePercent = computed(() =>
    this.totalGuests() > 0 ? Math.round((this.groomSideCount() / this.totalGuests()) * 100) : 50
  );

  // QR generated count
  readonly qrGeneratedCount = computed(() =>
    this.guests().filter(g => g.qr_generated === 'yes' || g.generated).length
  );

  // Countdown
  readonly daysRemaining = computed(() => {
    const p = this.activePlan();
    if (!p || !p.date) return 0;
    const diff = new Date(p.date).getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  });

  readonly countdownStrokeOffset = computed(() => {
    // 314.15 is circle circumference with r=50
    const days = Math.min(100, this.daysRemaining());
    return 314.15 * (1 - days / 100);
  });

  // Gifts split (KHQR vs Cash)
  readonly khqrPercent = computed(() => {
    const summary = this.giftSummary();
    const count = summary.totalGiftsCount;
    if (count === 0) return 60;
    return Math.round((summary.khqrCount / count) * 100);
  });
  readonly cashPercent = computed(() => Math.max(0, 100 - this.khqrPercent()));

  readonly averageGiftUSD = computed(() => {
    const summary = this.giftSummary();
    if (summary.totalGiftsCount === 0) return 0;
    return Math.round(summary.combinedTotalUSD / summary.totalGiftsCount);
  });

  // Readiness Score across 4 Pillars
  readonly qrPercent = computed(() =>
    this.totalGuests() > 0 ? Math.round((this.qrGeneratedCount() / this.totalGuests()) * 100) : 0
  );
  readonly tasksPercent = computed(() => this.planningService.checklistProgressPercent());
  readonly budgetPaidPercent = computed(() => {
    const actual = this.budgetService.totalActual();
    if (actual === 0) return 0;
    return Math.min(100, Math.round((this.budgetService.totalPaid() / actual) * 100));
  });
  readonly seatingPercent = computed(() => {
    const tables = this.planningService.seating();
    const seated = tables.reduce((acc, t) => acc + t.assignedGuests.length, 0);
    if (this.totalGuests() === 0) return 0;
    return Math.min(100, Math.round((seated / this.totalGuests()) * 100));
  });

  readonly overallReadinessScore = computed(() => {
    return Math.round((this.qrPercent() + this.tasksPercent() + this.budgetPaidPercent() + this.seatingPercent()) / 4);
  });

  // Top Budget Categories
  readonly topBudgetCategories = computed(() => {
    const cats = this.budgetService.categories();
    const items = this.budgetService.items();
    return cats.slice(0, 5).map(cat => {
      const catItems = items.filter(i => i.categoryId === cat.id);
      const actual = catItems.reduce((acc, i) => acc + (i.actualUSD || 0), 0);
      const allocated = cat.allocatedUSD || 1;
      const percent = Math.min(100, Math.round((actual / allocated) * 100));
      return {
        ...cat,
        actualUSD: actual,
        percent
      };
    });
  });

  // Feeds
  readonly recentGifts = computed(() =>
    this.giftService.getGiftsByPlan(this.planId()).slice(0, 4)
  );
  readonly upcomingTimeline = computed(() =>
    this.planningService.timeline().slice(0, 3)
  );

  async ngOnInit(): Promise<void> {
    const list = await this.gasApi.getAllGuests();
    this.guests.set(list);
  }

  copyShareLink(): void {
    const url = `${window.location.origin}/plans/${this.planId()}/invitation`;
    navigator.clipboard.writeText(url).then(() => {
      alert('បានចម្លងតំណភ្ជាប់អញ្ជើញ៖\n' + url);
    });
  }
}
