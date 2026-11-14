import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute } from '@angular/router';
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
      <!-- 1. EVENT COUNTDOWN & QUICK STATUS BANNER -->
      <div class="dash-welcome-card glass-card">
        <div class="welcome-left">
          <span class="welcome-tag"><i class="fa-solid fa-sparkles gold-icon"></i> {{ 'edash.badge' | translate }}</span>
          <h2 class="welcome-title">{{ activePlan().title }}</h2>
          <p class="welcome-desc">
            {{ 'edash.welcome_desc' | translate }}
          </p>
        </div>

        <div class="welcome-countdown">
          <div class="countdown-circle">
            <span class="cd-num">{{ daysRemaining() }}</span>
            <span class="cd-label">{{ 'edash.days_left' | translate }}</span>
          </div>
          <span class="event-date-pill">
            <i class="fa-regular fa-calendar-check"></i> {{ activePlan().date }}
          </span>
        </div>
      </div>

      <!-- 2. MAIN KPI CARDS GRID -->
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
          <h3 class="kpi-value">{{ guests().length }} <small>{{ 'edash.kpi_guests_unit' | translate }}</small></h3>
          <div class="kpi-footer-stats">
            <span><i class="fa-solid fa-circle-check text-green"></i> {{ 'edash.kpi_answered' | translate }} {{ rsvpYesCount() }}</span>
            <span><i class="fa-solid fa-qrcode text-gold"></i> {{ 'edash.kpi_qr_done' | translate }} {{ qrGeneratedCount() }}</span>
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
          <h3 class="kpi-value">\${{ budgetService.totalActual() }}</h3>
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
          <h3 class="kpi-value text-green">\${{ Math.round(giftSummary().combinedTotalUSD) }}</h3>
          <div class="kpi-footer-stats">
            <span>\${{ giftSummary().totalUSD }}</span>
            <span>{{ (giftSummary().totalKHR).toLocaleString() }} ៛</span>
          </div>
        </div>

        <!-- KPI 4: CHECKLIST & PLANNING -->
        <div class="kpi-card glass-card">
          <div class="kpi-top">
            <div class="kpi-icon-box purple">
              <i class="fa-solid fa-list-check"></i>
            </div>
            <a [routerLink]="['/plans', planId(), 'planning']" class="kpi-link-btn" [title]="'nav.planning' | translate">
              <i class="fa-solid fa-arrow-right"></i>
            </a>
          </div>
          <span class="kpi-label">{{ 'edash.kpi_tasks' | translate }}</span>
          <h3 class="kpi-value">{{ planningService.checklistProgressPercent() }}%</h3>
          <div class="kpi-footer-stats">
            <span>{{ 'edash.kpi_completed' | translate }} {{ planningService.completedTasksCount() }}/{{ planningService.totalTasksCount() }}</span>
            <span>{{ 'edash.kpi_vendors' | translate }} {{ planningService.vendors().length }}</span>
          </div>
        </div>
      </div>

      <!-- 3. TEMPLATE PREVIEW & QUICK ACTIONS -->
      <div class="dash-bottom-split">
        <!-- Template Card -->
        <div class="active-template-card glass-card">
          <div class="tmpl-card-header">
            <h3><i class="fa-solid fa-palette gold-icon"></i> {{ 'plans.template_label' | translate }}</h3>
            <span class="badge badge-gold">
              {{ currentTemplate()?.tier === 'premium' ? ('common.premium' | translate) : ('common.free' | translate) }}
            </span>
          </div>

          <div class="tmpl-preview-box">
            <img [src]="currentTemplate()?.previewImg" alt="Template Preview" class="tmpl-img" />
            <div class="tmpl-overlay-details">
              <h4>{{ translationService.isEnglish() ? (currentTemplate()?.nameEn || currentTemplate()?.nameKm) : currentTemplate()?.nameKm }}</h4>
              <p>{{ translationService.isEnglish() ? (currentTemplate()?.descriptionEn || currentTemplate()?.descriptionKm) : currentTemplate()?.descriptionKm }}</p>
            </div>
          </div>

          <div class="tmpl-actions-row">
            <a [routerLink]="['/plans', planId(), 'template']" class="btn btn-primary">
              <i class="fa-solid fa-pen-to-square"></i> {{ 'edash.qa_edit_template' | translate }}
            </a>
            <button class="btn btn-outline" (click)="copyShareLink()">
              <i class="fa-solid fa-share-nodes"></i> {{ 'nav.invitation' | translate }}
            </button>
          </div>
        </div>

        <!-- Quick Navigation Cards Grid -->
        <div class="quick-nav-panel glass-card">
          <h3><i class="fa-solid fa-compass gold-icon"></i> {{ 'edash.quick_actions' | translate }}</h3>
          <div class="quick-links-grid">
            <a [routerLink]="['/plans', planId(), 'guests']" class="quick-link-item">
              <div class="q-icon blue"><i class="fa-solid fa-qrcode"></i></div>
              <div class="q-text">
                <strong>{{ 'nav.guests' | translate }}</strong>
                <small>{{ 'dash.subtitle' | translate }}</small>
              </div>
            </a>

            <a [routerLink]="['/plans', planId(), 'budget']" class="quick-link-item">
              <div class="q-icon gold"><i class="fa-solid fa-wallet"></i></div>
              <div class="q-text">
                <strong>{{ 'nav.budget' | translate }}</strong>
                <small>{{ 'budget.subtitle' | translate }}</small>
              </div>
            </a>

            <a [routerLink]="['/plans', planId(), 'gifts']" class="quick-link-item">
              <div class="q-icon green"><i class="fa-solid fa-gift"></i></div>
              <div class="q-text">
                <strong>{{ 'nav.gifts' | translate }}</strong>
                <small>{{ 'gifts.title' | translate }}</small>
              </div>
            </a>

            <a [routerLink]="['/plans', planId(), 'planning']" class="quick-link-item">
              <div class="q-icon purple"><i class="fa-solid fa-calendar-check"></i></div>
              <div class="q-text">
                <strong>{{ 'nav.planning' | translate }}</strong>
                <small>{{ 'plan.subtitle' | translate }}</small>
              </div>
            </a>

            <a [routerLink]="['/plans', planId(), 'wishes']" class="quick-link-item">
              <div class="q-icon red"><i class="fa-solid fa-heart"></i></div>
              <div class="q-text">
                <strong>{{ 'wish.title' | translate }}</strong>
                <small>{{ 'wish.subtitle' | translate }}</small>
              </div>
            </a>

            <a [routerLink]="['/plans', planId(), 'invitation']" target="_blank" class="quick-link-item highlight">
              <div class="q-icon gold"><i class="fa-solid fa-envelope-open-text"></i></div>
              <div class="q-text">
                <strong>{{ 'nav.invitation' | translate }}</strong>
                <small>{{ 'common.preview' | translate }}</small>
              </div>
            </a>
          </div>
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

    /* Welcome Card */
    .dash-welcome-card {
      padding: 24px 28px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 20px;
      margin-bottom: 24px;
    }

    .welcome-tag {
      font-size: 0.82rem;
      font-weight: 700;
      color: #b45309;
      background: rgba(245, 184, 15, 0.15);
      padding: 4px 12px;
      border-radius: 999px;
      display: inline-block;
      margin-bottom: 8px;
    }

    .welcome-title {
      font-size: 1.6rem;
      color: #1e293b;
      margin-bottom: 6px;
    }

    .welcome-desc {
      font-size: 0.9rem;
      color: #64748b;
      max-width: 650px;
    }

    .welcome-countdown {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }

    .countdown-circle {
      width: 90px;
      height: 90px;
      border-radius: 50%;
      background: var(--gold-gradient);
      color: #380710;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 16px rgba(245, 184, 15, 0.4);
    }

    .cd-num {
      font-family: var(--font-muol);
      font-size: 1.8rem;
      line-height: 1;
    }

    .cd-label {
      font-size: 0.72rem;
      font-weight: 600;
    }

    .event-date-pill {
      font-size: 0.78rem;
      color: #64748b;
      background: #f1f5f9;
      padding: 3px 10px;
      border-radius: 999px;
    }

    /* KPI Grid */
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
      gap: 18px;
      margin-bottom: 28px;
    }

    .kpi-card {
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .kpi-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 6px;
    }

    .kpi-icon-box {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.2rem;
    }
    .kpi-icon-box.blue { background: #e0f2fe; color: #0284c7; }
    .kpi-icon-box.gold { background: rgba(245, 184, 15, 0.15); color: #b45309; }
    .kpi-icon-box.green { background: #dcfce7; color: #16a34a; }
    .kpi-icon-box.purple { background: #ede9fe; color: #7c3aed; }

    .kpi-link-btn {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: #f1f5f9;
      color: #64748b;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.85rem;
      transition: all 0.2s ease;
    }
    .kpi-link-btn:hover { background: #e2e8f0; color: #0f172a; }

    .kpi-label {
      font-size: 0.82rem;
      color: #64748b;
      font-weight: 500;
    }

    .kpi-value {
      font-size: 1.6rem;
      color: #0f172a;
      line-height: 1.1;
      margin: 2px 0 6px;
    }
    .kpi-value small { font-size: 0.9rem; font-weight: 400; color: #64748b; }

    .kpi-footer-stats {
      display: flex;
      justify-content: space-between;
      font-size: 0.78rem;
      color: #64748b;
      padding-top: 8px;
      border-top: 1px solid #f1f5f9;
    }

    .text-gold { color: #d97706; }

    /* Bottom Split */
    .dash-bottom-split {
      display: grid;
      grid-template-columns: 440px 1fr;
      gap: 22px;
    }

    /* Template Card */
    .active-template-card {
      padding: 22px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .tmpl-card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .tmpl-card-header h3 {
      font-size: 1.1rem;
      color: #1e293b;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .tmpl-preview-box {
      position: relative;
      border-radius: 12px;
      overflow: hidden;
      aspect-ratio: 16 / 9;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.15);
    }

    .tmpl-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .tmpl-overlay-details {
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      padding: 12px 14px;
      background: linear-gradient(transparent, rgba(0, 0, 0, 0.85));
      color: #ffffff;
    }

    .tmpl-overlay-details h4 {
      font-size: 1rem;
      color: #f5b80f;
    }

    .tmpl-overlay-details p {
      font-size: 0.78rem;
      color: #e2e8f0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .tmpl-actions-row {
      display: flex;
      gap: 10px;
    }
    .tmpl-actions-row .btn { flex: 1; }

    /* Quick Nav Panel */
    .quick-nav-panel {
      padding: 22px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .quick-nav-panel h3 {
      font-size: 1.1rem;
      color: #1e293b;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .quick-links-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 12px;
    }

    .quick-link-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 14px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      text-decoration: none;
      transition: all 0.2s ease;
    }

    .quick-link-item:hover {
      background: #f1f5f9;
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
    }

    .quick-link-item.highlight {
      background: rgba(245, 184, 15, 0.1);
      border-color: rgba(245, 184, 15, 0.35);
    }

    .q-icon {
      width: 38px;
      height: 38px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1rem;
      flex-shrink: 0;
    }
    .q-icon.blue { background: #e0f2fe; color: #0284c7; }
    .q-icon.gold { background: rgba(245, 184, 15, 0.2); color: #b45309; }
    .q-icon.green { background: #dcfce7; color: #16a34a; }
    .q-icon.purple { background: #ede9fe; color: #7c3aed; }
    .q-icon.red { background: #fee2e2; color: #dc2626; }

    .q-text {
      display: flex;
      flex-direction: column;
    }

    .q-text strong {
      font-size: 0.88rem;
      color: #1e293b;
    }

    .q-text small {
      font-size: 0.74rem;
      color: #64748b;
    }

    @media (max-width: 992px) {
      .dash-bottom-split {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 768px) {
      .event-dash-page {
        padding: 16px 14px 60px;
      }
      .dash-welcome-card {
        flex-direction: column;
        align-items: stretch;
        text-align: center;
        padding: 20px 16px;
      }
      .welcome-left {
        display: flex;
        flex-direction: column;
        align-items: center;
      }
      .welcome-title {
        font-size: 1.35rem;
      }
      .welcome-countdown {
        align-items: center;
        margin-top: 6px;
      }
      .kpi-grid {
        grid-template-columns: 1fr 1fr;
        gap: 12px;
      }
      .kpi-card {
        padding: 14px 12px;
      }
      .tmpl-actions-row {
        flex-direction: column;
      }
    }

    @media (max-width: 480px) {
      .kpi-grid {
        grid-template-columns: 1fr;
      }
      .quick-links-grid {
        grid-template-columns: 1fr;
      }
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

  readonly rsvpYesCount = computed(() =>
    this.guests().filter(g => g.rsvp === 'yes' || g.rsvp === 'YES').length
  );

  readonly qrGeneratedCount = computed(() =>
    this.guests().filter(g => g.qr_generated === 'yes' || g.generated).length
  );

  readonly daysRemaining = computed(() => {
    const p = this.activePlan();
    if (!p || !p.date) return 0;
    const diff = new Date(p.date).getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  });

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
