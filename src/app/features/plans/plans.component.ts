import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { PlanService } from '../../core/services/plan.service';
import { AuthService } from '../../core/services/auth.service';
import { TemplateService } from '../../core/services/template.service';
import { EventPlan, EventType } from '../../core/models/plan.model';
import { TranslationService, TranslatePipe } from '../../core/services/translation.service';

@Component({
  selector: 'app-plans',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TranslatePipe],
  template: `
    <div class="plans-page">
      <!-- Page Header -->
      <div class="page-header">
        <div class="header-left">
          <h1><i class="fa-solid fa-layer-group gold-icon"></i> {{ 'plans.title' | translate }}</h1>
          <p class="subtitle">{{ 'plans.subtitle' | translate }}</p>
        </div>

        <div class="header-right">
          <!-- Quota Badge -->
          <div class="quota-pill" [class.quota-full]="!planService.canCreatePlan()">
            <i class="fa-solid fa-chart-pie"></i>
            <span>{{ 'plans.quota_badge' | translate }} <strong>{{ planService.eventCount() }} / {{ authService.currentUser()?.maxEvents || 3 }}</strong></span>
            @if (planService.canCreatePlan()) {
              <small class="quota-sub">({{ planService.remainingFreeEvents() }} {{ 'plans.available' | translate }})</small>
            } @else {
              <small class="quota-sub text-red">({{ 'plans.quota_full' | translate }})</small>
            }
          </div>

          <button class="btn btn-primary" (click)="openCreateModal()">
            <i class="fa-solid fa-circle-plus"></i> {{ 'plans.create_new' | translate }}
          </button>
        </div>
      </div>

      <!-- Events Cards Grid -->
      <div class="events-grid">
        @for (plan of planService.plans(); track plan.id) {
          <div class="event-card glass-card" [class.active-plan]="planService.activePlanId() === plan.id">
            <!-- Top Status Row -->
            <div class="card-top-status">
              <span class="event-type-badge" [ngClass]="plan.eventType">
                <i class="fa-solid" [ngClass]="getEventTypeIcon(plan.eventType)"></i>
                {{ getEventTypeText(plan.eventType) }}
              </span>

              @if (planService.activePlanId() === plan.id) {
                <span class="badge badge-active">
                  <i class="fa-solid fa-star"></i> {{ 'plans.active_plan' | translate }}
                </span>
              } @else {
                <button class="btn-make-active" (click)="setAsActive(plan.id)">
                  {{ 'plans.set_active' | translate }}
                </button>
              }
            </div>

            <!-- Title & Couple -->
            <div class="card-body-info">
              <h2 class="plan-title">{{ plan.title }}</h2>
              <div class="couple-names">
                <i class="fa-solid fa-heart gold-icon"></i>
                <span>{{ plan.groomName }} &amp; {{ plan.brideName }}</span>
              </div>
              <p class="event-date">
                <i class="fa-regular fa-calendar-check"></i> {{ plan.date }} ({{ 'common.time' | translate }} {{ plan.time }})
              </p>
              <p class="event-loc">
                <i class="fa-solid fa-location-dot"></i> {{ plan.location }}
              </p>
            </div>

            <!-- Template Info -->
            <div class="template-indicator">
              <span class="tmpl-label">{{ 'plans.template_label' | translate }}</span>
              <strong class="tmpl-name">{{ getTemplateName(plan.templateId) }}</strong>
            </div>

            <!-- Action Buttons Footer -->
            <div class="card-actions-footer">
              <a [routerLink]="['/plans', plan.id]" class="btn btn-sm btn-primary action-btn">
                <i class="fa-solid fa-gauge-high"></i> {{ 'plans.dashboard_btn' | translate }}
              </a>
              <a [routerLink]="['/plans', plan.id, 'invitation']" class="btn btn-sm btn-secondary action-btn" target="_blank">
                <i class="fa-solid fa-arrow-up-right-from-square"></i> {{ 'plans.view_invitation' | translate }}
              </a>
              @if (planService.plans().length > 1) {
                <button class="btn btn-sm btn-outline delete-btn" (click)="deletePlan(plan.id)" [title]="'common.delete' | translate">
                  <i class="fa-solid fa-trash-can"></i>
                </button>
              }
            </div>
          </div>
        }
      </div>
    </div>

    <!-- Create Plan Wizard Modal -->
    @if (isCreateModalOpen()) {
      <div class="modal-overlay" (click)="closeCreateModal()">
        <div class="modal-card wizard-modal" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3><i class="fa-solid fa-wand-magic-sparkles gold-icon"></i> {{ 'plans.wizard_title' | translate }}</h3>
            <button class="close-btn" (click)="closeCreateModal()"><i class="fa-solid fa-xmark"></i></button>
          </div>

          <div class="modal-body">
            <form (submit)="onCreatePlanSubmit($event)" class="wizard-form">
              <div class="form-group">
                <label>{{ 'plans.event_type' | translate }}</label>
                <div class="type-picker-grid">
                  <button type="button" class="type-card" [class.selected]="wizardType === 'engagement'" (click)="wizardType = 'engagement'">
                    <i class="fa-solid fa-ring"></i>
                    <span>{{ 'plans.type_engagement' | translate }}</span>
                  </button>
                  <button type="button" class="type-card" [class.selected]="wizardType === 'wedding'" (click)="wizardType = 'wedding'">
                    <i class="fa-solid fa-champagne-glasses"></i>
                    <span>{{ 'plans.type_wedding' | translate }}</span>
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

              <div class="form-group">
                <label>{{ 'plans.field_title' | translate }}</label>
                <input type="text" [(ngModel)]="wizardTitle" name="title" required placeholder="ឧ. សិរីមង្គលពិធីមង្គលការ លឹម ហេង & រី គឹមលី" />
              </div>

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

              <div class="form-group">
                <label>{{ 'plans.field_location' | translate }}</label>
                <input type="text" [(ngModel)]="wizardLocation" name="location" required placeholder="ឧ. គេហដ្ឋានខាងស្រី ភូមិអន្លង់ពីរ ខេត្តសៀមរាប" />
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

    <!-- Quota Exceeded Modal -->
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
  `,
  styles: [`
    .plans-page {
      width: 100%;
      max-width: 1560px;
      margin: 0;
      padding: 24px 32px 64px;
    }

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 16px;
      margin-bottom: 24px;
      padding-bottom: 16px;
      border-bottom: 1px solid rgba(0, 0, 0, 0.06);
    }

    .header-left h1 {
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

    .header-right {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }

    .quota-pill {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      padding: 8px 14px;
      border-radius: var(--radius-full);
      font-size: 0.85rem;
      color: #334155;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .quota-pill.quota-full {
      border-color: #fca5a5;
      background: #fef2f2;
    }

    .quota-sub {
      color: #16a34a;
    }

    /* Grid */
    .events-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
      gap: 22px;
    }

    .event-card {
      padding: 24px;
      display: flex;
      flex-direction: column;
      gap: 16px;
      transition: transform 0.2s ease, box-shadow 0.2s ease;
      position: relative;
    }

    .event-card:hover {
      transform: translateY(-3px);
      box-shadow: 0 12px 28px rgba(0, 0, 0, 0.08);
    }

    .event-card.active-plan {
      border: 2px solid #f5b80f;
      box-shadow: 0 0 20px rgba(245, 184, 15, 0.25);
    }

    .card-top-status {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .event-type-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 0.8rem;
      font-weight: 600;
    }
    .event-type-badge.engagement { background: #fef3c7; color: #b45309; }
    .event-type-badge.wedding { background: #fce7f3; color: #be185d; }
    .event-type-badge.anniversary { background: #fee2e2; color: #b91c1c; }
    .event-type-badge.ceremony { background: #dcfce7; color: #15803d; }

    .badge-active {
      background: #f5b80f;
      color: #380710;
      font-weight: 700;
    }

    .btn-make-active {
      font-size: 0.78rem;
      color: #0284c7;
      background: #e0f2fe;
      padding: 4px 10px;
      border-radius: 6px;
    }
    .btn-make-active:hover { background: #bae6fd; }

    .plan-title {
      font-size: 1.2rem;
      color: #0f172a;
      line-height: 1.3;
      margin-bottom: 8px;
    }

    .couple-names {
      display: flex;
      align-items: center;
      gap: 8px;
      font-family: var(--font-muol);
      font-size: 1rem;
      color: #b45309;
      margin-bottom: 8px;
    }

    .event-date, .event-loc {
      font-size: 0.85rem;
      color: #64748b;
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 4px;
    }

    .template-indicator {
      background: #f8fafc;
      padding: 8px 12px;
      border-radius: 6px;
      font-size: 0.82rem;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .tmpl-label { color: #64748b; }
    .tmpl-name { color: #1e293b; }

    .card-actions-footer {
      display: flex;
      gap: 8px;
      margin-top: auto;
      padding-top: 12px;
      border-top: 1px solid #f1f5f9;
    }

    .action-btn {
      flex: 1;
    }

    .delete-btn {
      color: #ef4444;
      border-color: #fecaca;
    }
    .delete-btn:hover { background: #fee2e2; }

    /* Wizard Modal */
    .wizard-modal {
      max-width: 580px;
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
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 0.9rem;
      font-weight: 600;
      color: #334155;
      background: #ffffff;
      transition: all 0.2s ease;
    }

    .type-card.selected {
      border-color: #f5b80f;
      background: rgba(245, 184, 15, 0.12);
      color: #b45309;
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .form-group label {
      font-size: 0.85rem;
      font-weight: 600;
      color: #334155;
    }

    .form-group input, .form-group select {
      padding: 9px 12px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font-size: 0.9rem;
      outline: none;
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
      font-size: 1.8rem;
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

    @media (max-width: 640px) {
      .plans-page {
        padding: 20px 14px 60px;
      }
      .page-header {
        flex-direction: column;
        align-items: stretch;
        gap: 16px;
      }
      .header-left h1 {
        font-size: 1.45rem;
      }
      .header-right {
        flex-direction: column;
        align-items: stretch;
      }
      .quota-pill {
        justify-content: center;
      }
      .header-right .btn {
        width: 100%;
        justify-content: center;
      }
      .form-row {
        grid-template-columns: 1fr;
      }
      .event-card {
        padding: 18px 16px;
      }
      .card-actions-footer {
        flex-wrap: wrap;
      }
    }

    @media (max-width: 440px) {
      .type-picker-grid {
        grid-template-columns: 1fr;
      }
      .card-actions-footer .action-btn {
        flex: 1 1 100%;
      }
      .quota-actions {
        flex-direction: column;
      }
      .quota-actions .btn {
        width: 100%;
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

  ngOnInit(): void {
    const gid = this.route.snapshot.queryParams['gid'];
    if (gid) {
      this.router.navigate(['/invitation'], { queryParamsHandling: 'preserve' });
    }
  }

  readonly isCreateModalOpen = signal<boolean>(false);
  readonly isQuotaExceededModal = signal<boolean>(false);

  // Wizard fields
  wizardType: EventType = 'wedding';
  wizardTitle = '';
  wizardGroom = '';
  wizardBride = '';
  wizardDate = '2026-03-01';
  wizardTime = '08:00';
  wizardLocation = '';
  wizardTemplateId = 'khmer-royal-gold';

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

  setAsActive(planId: string): void {
    this.planService.setActivePlan(planId);
  }

  deletePlan(planId: string): void {
    if (confirm('តើអ្នកប្រាកដជាចង់លុបព្រឹត្តិការណ៍នេះមែនទេ?')) {
      this.planService.deletePlan(planId);
    }
  }

  openCreateModal(): void {
    if (!this.planService.canCreatePlan()) {
      this.isQuotaExceededModal.set(true);
      return;
    }
    this.wizardTitle = '';
    this.wizardGroom = '';
    this.wizardBride = '';
    this.wizardLocation = '';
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
      location: this.wizardLocation,
      templateId: this.wizardTemplateId
    });

    if (res.success && res.plan) {
      this.closeCreateModal();
      this.router.navigate(['/plans', res.plan.id]);
    } else {
      alert(res.message || 'មិនអាចបង្កើតព្រឹត្តិការណ៍បានទេ');
    }
  }

  upgradeToPremium(): void {
    this.authService.upgradeToPremium();
    this.isQuotaExceededModal.set(false);
    alert('គណនីរបស់អ្នកត្រូវបានដំឡើងទៅកម្រិត Premium ដោយជោគជ័យ! អ្នកអាចបង្កើតព្រឹត្តិការណ៍ដោយគ្មានដែនកំណត់។');
  }
}
