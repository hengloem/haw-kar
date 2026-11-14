import { Component, OnInit, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule, RouterLink, RouterLinkActive } from '@angular/router';
import { PlanService } from '../../core/services/plan.service';
import { TranslatePipe } from '../../core/services/translation.service';

@Component({
  selector: 'app-event-shell',
  standalone: true,
  imports: [CommonModule, RouterModule, RouterLink, RouterLinkActive, TranslatePipe],
  template: `
    <div class="event-shell-container">
      <!-- Event Header Banner -->
      <div class="event-top-banner">
        <div class="banner-inner">
          <div class="banner-left">
            <div class="event-icon-circle">
              <i class="fa-solid fa-ring"></i>
            </div>
            <div class="banner-title-box">
              <div class="badge-row">
                <span class="event-badge">{{ activePlan().eventType }}</span>
                <span class="date-tag"><i class="fa-regular fa-calendar"></i> {{ activePlan().date }}</span>
              </div>
              <h1 class="banner-title">{{ activePlan().title }}</h1>
              <p class="banner-subtitle">
                <i class="fa-solid fa-heart gold-icon"></i> {{ activePlan().groomName }} &amp; {{ activePlan().brideName }} &nbsp;|&nbsp;
                <i class="fa-solid fa-location-dot"></i> {{ activePlan().location }}
              </p>
            </div>
          </div>

          <div class="banner-actions no-print">
            <a [routerLink]="['/plans', planId(), 'invitation']" target="_blank" class="btn btn-sm btn-primary">
              <i class="fa-solid fa-arrow-up-right-from-square"></i> {{ 'common.preview' | translate }}
            </a>
            <a routerLink="/plans" class="btn btn-sm btn-secondary">
              <i class="fa-solid fa-arrow-left"></i> {{ 'nav.my_events' | translate }}
            </a>
          </div>
        </div>

        <!-- Event Sub-Navigation Tabs -->
        <div class="sub-nav-tabs-wrapper no-print">
          <div class="sub-nav-tabs">
            <a [routerLink]="['/plans', planId()]" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" class="sub-tab">
              <i class="fa-solid fa-gauge-high"></i>
              <span>{{ 'nav.overview' | translate }}</span>
            </a>
            <a [routerLink]="['/plans', planId(), 'guests']" routerLinkActive="active" class="sub-tab">
              <i class="fa-solid fa-qrcode"></i>
              <span>{{ 'nav.guests' | translate }}</span>
            </a>
            <a [routerLink]="['/plans', planId(), 'budget']" routerLinkActive="active" class="sub-tab">
              <i class="fa-solid fa-wallet"></i>
              <span>{{ 'nav.budget' | translate }}</span>
            </a>
            <a [routerLink]="['/plans', planId(), 'gifts']" routerLinkActive="active" class="sub-tab">
              <i class="fa-solid fa-gift"></i>
              <span>{{ 'nav.gifts' | translate }}</span>
            </a>
            <a [routerLink]="['/plans', planId(), 'planning']" routerLinkActive="active" class="sub-tab">
              <i class="fa-solid fa-calendar-check"></i>
              <span>{{ 'nav.planning' | translate }}</span>
            </a>
            <a [routerLink]="['/plans', planId(), 'template']" routerLinkActive="active" class="sub-tab">
              <i class="fa-solid fa-palette"></i>
              <span>{{ 'nav.template' | translate }}</span>
            </a>
            <a [routerLink]="['/plans', planId(), 'wishes']" routerLinkActive="active" class="sub-tab">
              <i class="fa-solid fa-heart"></i>
              <span>{{ 'inv.rsvp_heading' | translate }}</span>
            </a>
          </div>
        </div>
      </div>

      <!-- Nested Sub-Page Content -->
      <div class="event-body-content">
        <router-outlet></router-outlet>
      </div>
    </div>
  `,
  styles: [`
    .event-shell-container {
      display: flex;
      flex-direction: column;
      min-height: calc(100vh - 65px);
    }

    .event-top-banner {
      background: linear-gradient(135deg, #2a0812 0%, #3e0b1b 100%);
      border-bottom: 1.5px solid rgba(245, 184, 15, 0.3);
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.25);
    }

    .banner-inner {
      max-width: 1320px;
      margin: 0 auto;
      padding: 20px 20px 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 16px;
    }

    .banner-left {
      display: flex;
      align-items: center;
      gap: 16px;
    }

    .event-icon-circle {
      width: 48px;
      height: 48px;
      border-radius: 50%;
      background: var(--gold-gradient);
      color: #380710;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.3rem;
      box-shadow: 0 0 16px rgba(245, 184, 15, 0.4);
      flex-shrink: 0;
    }

    .badge-row {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 4px;
    }

    .event-badge {
      background: rgba(245, 184, 15, 0.2);
      color: #f5b80f;
      font-size: 0.72rem;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 4px;
      text-transform: uppercase;
    }

    .date-tag {
      font-size: 0.78rem;
      color: #cbd5e1;
    }

    .banner-title {
      font-size: 1.3rem;
      color: #ffffff;
      line-height: 1.2;
    }

    .banner-subtitle {
      font-size: 0.85rem;
      color: #e2e8f0;
      margin-top: 4px;
    }

    .gold-icon { color: #f5b80f; }

    .banner-actions {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    /* Sub-Nav Tabs */
    .sub-nav-tabs-wrapper {
      max-width: 1320px;
      margin: 0 auto;
      padding: 0 20px;
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: none;
    }
    .sub-nav-tabs-wrapper::-webkit-scrollbar {
      display: none;
    }

    .sub-nav-tabs {
      display: flex;
      gap: 4px;
      white-space: nowrap;
    }

    .sub-tab {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 10px 16px;
      font-size: 0.88rem;
      font-weight: 600;
      color: #cbd5e1;
      border-bottom: 3px solid transparent;
      text-decoration: none;
      transition: all 0.2s ease;
    }

    .sub-tab i {
      font-size: 0.95rem;
      color: #f5b80f;
    }

    .sub-tab:hover {
      background: rgba(245, 184, 15, 0.1);
      color: #ffffff;
    }

    .sub-tab.active {
      color: #f5b80f;
      border-bottom-color: #f5b80f;
      background: rgba(245, 184, 15, 0.15);
    }

    .event-body-content {
      flex: 1;
    }

    @media (max-width: 768px) {
      .banner-inner {
        flex-direction: column;
        align-items: stretch;
        gap: 14px;
        padding: 16px 16px 10px;
      }
      .banner-left {
        gap: 12px;
      }
      .banner-title {
        font-size: 1.15rem;
      }
      .banner-subtitle {
        font-size: 0.8rem;
        line-height: 1.4;
      }
      .banner-actions {
        width: 100%;
        display: flex;
        gap: 8px;
      }
      .banner-actions .btn {
        flex: 1;
        justify-content: center;
        font-size: 0.8rem;
        padding: 8px 10px;
      }
      .sub-nav-tabs-wrapper {
        padding: 0 10px;
      }
      .sub-tab {
        padding: 8px 12px;
        font-size: 0.82rem;
        gap: 6px;
      }
    }

    @media (max-width: 440px) {
      .event-icon-circle {
        width: 40px;
        height: 40px;
        font-size: 1.1rem;
      }
      .banner-title {
        font-size: 1.05rem;
      }
      .banner-actions {
        flex-direction: column;
      }
    }
  `]
})
export class EventShellComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly planService = inject(PlanService);

  readonly activePlan = this.planService.activePlan;
  readonly planId = computed(() => this.activePlan()?.id || '');

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.planService.setActivePlan(id);
      }
    });
  }
}
