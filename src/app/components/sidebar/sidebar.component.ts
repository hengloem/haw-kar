import { Component, computed, inject, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { PlanService } from '../../core/services/plan.service';
import { TranslationService, TranslatePipe } from '../../core/services/translation.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule, RouterLink, RouterLinkActive, TranslatePipe],
  template: `
    <div class="sidebar-wrapper" [class.is-collapsed]="collapsed()">
      <!-- Brand & Event Identity -->
      <div class="sidebar-header">
        <a routerLink="/plans" class="brand-link" (click)="onNavClick()">
          <div class="brand-rings">
            <i class="fa-solid fa-ring"></i>
          </div>
          @if (!collapsed()) {
            <div class="brand-info">
              <span class="brand-couple">{{ activePlan().groomName }} &amp; {{ activePlan().brideName }}</span>
              <span class="brand-date">{{ activePlan().date }} &bull; {{ ('plans.type_' + activePlan().eventType) | translate }}</span>
            </div>
          }
        </a>

        <!-- Desktop Collapse Toggle -->
        <button
          type="button"
          class="collapse-toggle-btn desktop-only"
          (click)="toggleCollapse.emit()"
          [title]="collapsed() ? ('nav.expand_menu' | translate) : ('nav.collapse_menu' | translate)"
          aria-label="Toggle Sidebar Collapse"
        >
          <i class="fa-solid" [ngClass]="collapsed() ? 'fa-chevron-right' : 'fa-chevron-left'"></i>
        </button>

        <!-- Mobile Close Button -->
        <button
          type="button"
          class="mobile-close-btn"
          (click)="onNavClick()"
          aria-label="Close Sidebar"
        >
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <!-- Event Switcher Widget (Expanded only) -->
      @if (!collapsed() && planService.plans().length > 1) {
        <div class="event-switcher-section">
          <div class="event-switcher-pill" (click)="togglePlanDropdown($event)">
            <i class="fa-solid fa-layer-group gold-icon"></i>
            <span class="switcher-text">{{ activePlan().title }}</span>
            <i class="fa-solid fa-chevron-down switcher-arrow"></i>

            @if (isPlanDropdownOpen()) {
              <div class="plans-dropdown-menu glass-dropdown" (click)="$event.stopPropagation()">
                <div class="dropdown-header">
                  <span>{{ 'nav.switch_event' | translate }}</span>
                  <a routerLink="/plans" (click)="isPlanDropdownOpen.set(false); onNavClick()" class="view-all-link">
                    {{ 'common.all' | translate }}
                  </a>
                </div>
                <div class="dropdown-items-list">
                  @for (plan of planService.plans(); track plan.id) {
                    <button
                      type="button"
                      class="plan-dropdown-item"
                      [class.active]="plan.id === activePlan().id"
                      (click)="selectPlan(plan.id)"
                    >
                      <div class="item-icon">
                        <i class="fa-solid" [ngClass]="plan.id === activePlan().id ? 'fa-circle-check text-gold' : 'fa-circle'"></i>
                      </div>
                      <div class="item-details">
                        <strong class="item-title">{{ plan.title }}</strong>
                        <small class="item-sub">{{ plan.date }} &bull; {{ plan.groomName }} &amp; {{ plan.brideName }}</small>
                      </div>
                    </button>
                  }
                </div>
                <div class="dropdown-footer">
                  <a routerLink="/plans" (click)="isPlanDropdownOpen.set(false); onNavClick()" class="btn-new-plan">
                    <i class="fa-solid fa-plus"></i> {{ 'nav.create_event' | translate }}
                  </a>
                </div>
              </div>
            }
          </div>
        </div>
      }

      <!-- Navigation Menu List -->
      <nav class="sidebar-nav-container">
        <!-- Section 1: Overview & Foundation -->
        <div class="nav-group">
          @if (!collapsed()) {
            <span class="group-label">{{ 'nav.group_plan_budget' | translate }}</span>
          }

          <a
            [routerLink]="['/plans', planId()]"
            routerLinkActive="active"
            [routerLinkActiveOptions]="{ exact: true }"
            class="sidebar-nav-link"
            (click)="onNavClick()"
            [title]="collapsed() ? ('nav.overview' | translate) : ''"
          >
            <div class="nav-icon"><i class="fa-solid fa-gauge-high"></i></div>
            @if (!collapsed()) {
              <span class="nav-label">{{ 'nav.overview' | translate }}</span>
            }
          </a>

          <a
            [routerLink]="['/plans', planId(), 'planning']"
            routerLinkActive="active"
            class="sidebar-nav-link"
            (click)="onNavClick()"
            [title]="collapsed() ? ('nav.planning' | translate) : ''"
          >
            <div class="nav-icon"><i class="fa-solid fa-calendar-check"></i></div>
            @if (!collapsed()) {
              <span class="nav-label">{{ 'nav.planning' | translate }}</span>
            }
          </a>

          <a
            [routerLink]="['/plans', planId(), 'budget']"
            routerLinkActive="active"
            class="sidebar-nav-link"
            (click)="onNavClick()"
            [title]="collapsed() ? ('nav.budget' | translate) : ''"
          >
            <div class="nav-icon"><i class="fa-solid fa-wallet"></i></div>
            @if (!collapsed()) {
              <span class="nav-label">{{ 'nav.budget' | translate }}</span>
            }
          </a>
        </div>

        <div class="nav-divider"></div>

        <!-- Section 2: Digital Invitation & Design -->
        <div class="nav-group">
          @if (!collapsed()) {
            <span class="group-label">{{ 'nav.group_invitation' | translate }}</span>
          }

          <a
            [routerLink]="['/plans', planId(), 'template']"
            routerLinkActive="active"
            class="sidebar-nav-link"
            (click)="onNavClick()"
            [title]="collapsed() ? ('nav.template' | translate) : ''"
          >
            <div class="nav-icon"><i class="fa-solid fa-palette"></i></div>
            @if (!collapsed()) {
              <span class="nav-label">{{ 'nav.template' | translate }}</span>
            }
          </a>

          <a
            [routerLink]="['/plans', planId(), 'invitation']"
            target="_blank"
            class="sidebar-nav-link live-invitation-link"
            [title]="collapsed() ? ('nav.invitation' | translate) : ''"
          >
            <div class="nav-icon"><i class="fa-solid fa-arrow-up-right-from-square"></i></div>
            @if (!collapsed()) {
              <span class="nav-label">{{ 'nav.invitation' | translate }}</span>
              <span class="live-pill">{{ 'nav.live_badge' | translate }}</span>
            }
          </a>
        </div>

        <div class="nav-divider"></div>

        <!-- Section 3: Guests, Reception & Event Day -->
        <div class="nav-group">
          @if (!collapsed()) {
            <span class="group-label">{{ 'nav.group_guests' | translate }}</span>
          }

          <a
            [routerLink]="['/plans', planId(), 'guests']"
            routerLinkActive="active"
            class="sidebar-nav-link"
            (click)="onNavClick()"
            [title]="collapsed() ? ('nav.guests' | translate) : ''"
          >
            <div class="nav-icon"><i class="fa-solid fa-users"></i></div>
            @if (!collapsed()) {
              <span class="nav-label">{{ 'nav.guests' | translate }}</span>
            }
          </a>

          <a
            [routerLink]="['/plans', planId(), 'wishes']"
            routerLinkActive="active"
            class="sidebar-nav-link"
            (click)="onNavClick()"
            [title]="collapsed() ? ('nav.wishes' | translate) : ''"
          >
            <div class="nav-icon"><i class="fa-solid fa-heart"></i></div>
            @if (!collapsed()) {
              <span class="nav-label">{{ 'nav.wishes' | translate }}</span>
            }
          </a>

          <a
            [routerLink]="['/plans', planId(), 'gifts']"
            routerLinkActive="active"
            class="sidebar-nav-link"
            (click)="onNavClick()"
            [title]="collapsed() ? ('nav.gifts' | translate) : ''"
          >
            <div class="nav-icon"><i class="fa-solid fa-gift"></i></div>
            @if (!collapsed()) {
              <span class="nav-label">{{ 'nav.gifts' | translate }}</span>
            }
          </a>
        </div>

        <div class="nav-divider"></div>

        <!-- Section: General & Account -->
        <div class="nav-group">
          @if (!collapsed()) {
            <span class="group-label">{{ 'nav.group_system' | translate }}</span>
          }

          <a
            routerLink="/plans"
            routerLinkActive="active"
            [routerLinkActiveOptions]="{ exact: true }"
            class="sidebar-nav-link"
            (click)="onNavClick()"
            [title]="collapsed() ? ('nav.my_events' | translate) : ''"
          >
            <div class="nav-icon"><i class="fa-solid fa-layer-group"></i></div>
            @if (!collapsed()) {
              <span class="nav-label">{{ 'nav.my_events' | translate }}</span>
            }
          </a>

          <a
            routerLink="/profile"
            routerLinkActive="active"
            class="sidebar-nav-link"
            (click)="onNavClick()"
            [title]="collapsed() ? ('nav.profile' | translate) : ''"
          >
            <div class="nav-icon"><i class="fa-solid fa-user-pen"></i></div>
            @if (!collapsed()) {
              <span class="nav-label">{{ 'nav.profile' | translate }}</span>
            }
          </a>

          <a
            routerLink="/auth"
            routerLinkActive="active"
            class="sidebar-nav-link logout-link"
            (click)="onNavClick()"
            [title]="collapsed() ? ('nav.login_switch' | translate) : ''"
          >
            <div class="nav-icon"><i class="fa-solid fa-right-from-bracket"></i></div>
            @if (!collapsed()) {
              <span class="nav-label">{{ 'nav.login_switch' | translate }}</span>
            }
          </a>
        </div>
      </nav>

      <!-- Sidebar Footer (Language & User Profile) -->
      <div class="sidebar-footer">
        <!-- Language Switcher -->
        <div class="lang-switch-box">
          <button
            type="button"
            class="lang-pill-btn"
            (click)="translationService.toggleLanguage()"
            [title]="translationService.isKhmer() ? 'Switch to English' : 'ប្តូរទៅភាសាខ្មែរ'"
          >
            <span class="lang-flag">{{ translationService.isKhmer() ? '🇰🇭' : '🇬🇧' }}</span>
            @if (!collapsed()) {
              <span class="lang-text">{{ translationService.isKhmer() ? 'ភាសាខ្មែរ' : 'English' }}</span>
              <i class="fa-solid fa-repeat lang-switch-icon"></i>
            }
          </button>
        </div>

        <!-- User Profile Card -->
        <div class="user-card-footer">
          <div class="user-avatar-circle">
            @if (currentUser()?.avatarUrl) {
              <img [src]="currentUser()!.avatarUrl" alt="Avatar" />
            } @else {
              <span>{{ getUserInitials() }}</span>
            }
          </div>

          @if (!collapsed()) {
            <div class="user-card-details">
              <strong class="user-name">{{ currentUser()?.name || 'គណនី' }}</strong>
              <div class="user-tier-row">
                <span class="tier-badge" [ngClass]="currentUser()?.tier === 'premium' ? 'tier-premium' : 'tier-free'">
                  {{ currentUser()?.tier === 'premium' ? ('nav.vip_tier' | translate) : ('nav.free_tier' | translate) }}
                </span>
                <span class="quota-text">{{ planService.eventCount() }}/{{ currentUser()?.maxEvents || 3 }} {{ 'nav.events_count_unit' | translate }}</span>
              </div>
            </div>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      height: 100%;
    }

    .sidebar-wrapper {
      display: flex;
      flex-direction: column;
      height: 100%;
      background: linear-gradient(180deg, #1f070e 0%, #150308 100%);
      border-right: 1.5px solid rgba(245, 184, 15, 0.28);
      box-shadow: 4px 0 24px rgba(0, 0, 0, 0.45);
      user-select: none;
      transition: width 0.25s ease;
      position: relative;
    }

    /* Header */
    .sidebar-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 14px;
      border-bottom: 1px solid rgba(245, 184, 15, 0.2);
      gap: 8px;
    }

    .brand-link {
      display: flex;
      align-items: center;
      gap: 12px;
      text-decoration: none;
      min-width: 0;
      flex: 1;
    }

    .brand-rings {
      width: 38px;
      height: 38px;
      border-radius: 50%;
      background: linear-gradient(135deg, #f5b80f 0%, #b45309 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      color: #380710;
      font-size: var(--fs-md);
      box-shadow: 0 0 12px rgba(245, 184, 15, 0.4);
      flex-shrink: 0;
    }

    .brand-info {
      display: flex;
      flex-direction: column;
      min-width: 0;
      overflow: hidden;
    }

    .brand-couple {
      font-family: var(--font-muol, sans-serif);
      font-size: var(--fs-base);
      color: #f5b80f;
      letter-spacing: 0.5px;
      line-height: 1.2;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .brand-date {
      font-size: var(--fs-xs);
      color: #cbd5e1;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      text-transform: capitalize;
    }

    /* Round tab sitting on the sidebar's right border, level with the logo */
    .collapse-toggle-btn {
      position: absolute;
      top: 23px;
      right: -13px;
      z-index: 5;
      width: 26px;
      height: 26px;
      border-radius: 50%;
      background: #1f070e;
      border: 1.5px solid rgba(245, 184, 15, 0.55);
      color: #f5b80f;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font-size: var(--fs-xs);
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
      transition: background 0.2s ease, color 0.2s ease, transform 0.2s ease;
    }
    .collapse-toggle-btn:hover {
      background: #f5b80f;
      color: #380710;
      transform: scale(1.08);
    }

    .mobile-close-btn {
      display: none;
      width: 36px;
      height: 36px;
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.1);
      border: 1px solid rgba(245, 184, 15, 0.2);
      color: #f5b80f;
      font-size: var(--fs-md);
      cursor: pointer;
      align-items: center;
      justify-content: center;
      transition: background 0.2s ease;
    }
    .mobile-close-btn:hover {
      background: rgba(245, 184, 15, 0.2);
    }

    /* Event Switcher Section */
    .event-switcher-section {
      padding: 10px 14px 4px;
    }

    .event-switcher-pill {
      position: relative;
      background: rgba(245, 184, 15, 0.12);
      border: 1px solid rgba(245, 184, 15, 0.35);
      padding: 8px 12px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      gap: 10px;
      cursor: pointer;
      color: #f5b80f;
      font-size: var(--fs-sm);
      transition: all 0.2s ease;
    }
    .event-switcher-pill:hover {
      background: rgba(245, 184, 15, 0.2);
    }

    .switcher-text {
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: #f8fafc;
      font-weight: 600;
    }

    .switcher-arrow {
      font-size: var(--fs-xs);
    }

    .plans-dropdown-menu {
      position: absolute;
      top: calc(100% + 6px);
      left: 0;
      width: 250px;
      background: rgba(28, 7, 13, 0.98);
      border: 1px solid rgba(245, 184, 15, 0.35);
      border-radius: 12px;
      padding: 8px;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.6);
      z-index: 300;
    }

    .dropdown-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 6px 10px;
      font-size: var(--fs-sm);
      color: #94a3b8;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    }

    .view-all-link {
      color: #f5b80f;
      text-decoration: none;
      font-weight: 600;
    }

    .dropdown-items-list {
      max-height: 200px;
      overflow-y: auto;
      padding: 4px 0;
    }

    .plan-dropdown-item {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 10px;
      border-radius: 8px;
      background: transparent;
      border: none;
      text-align: left;
      color: #ffffff;
      cursor: pointer;
      transition: background 0.2s ease;
    }
    .plan-dropdown-item:hover {
      background: rgba(245, 184, 15, 0.15);
    }
    .plan-dropdown-item.active {
      background: rgba(245, 184, 15, 0.25);
    }

    .item-details {
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .item-title {
      font-size: var(--fs-sm);
      color: #f8fafc;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .item-sub {
      font-size: var(--fs-xs);
      color: #94a3b8;
    }

    .dropdown-footer {
      padding-top: 6px;
      margin-top: 4px;
      border-top: 1px solid rgba(255, 255, 255, 0.1);
    }

    .btn-new-plan {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 8px;
      border-radius: 6px;
      background: rgba(245, 184, 15, 0.2);
      color: #f5b80f;
      font-size: var(--fs-sm);
      font-weight: 600;
      text-decoration: none;
    }

    /* Nav List */
    .sidebar-nav-container {
      flex: 1;
      overflow-y: auto;
      padding: 12px 10px;
      display: flex;
      flex-direction: column;
      gap: 4px;
      scrollbar-width: thin;
      scrollbar-color: rgba(245, 184, 15, 0.35) transparent;

      &::-webkit-scrollbar {
        width: 5px;
      }

      &::-webkit-scrollbar-track {
        background: transparent;
      }

      &::-webkit-scrollbar-thumb {
        background: rgba(245, 184, 15, 0.35);
        border-radius: 9999px;
        transition: background 0.2s ease;

        &:hover {
          background: #f5b80f;
          box-shadow: 0 0 6px rgba(245, 184, 15, 0.5);
        }
      }
    }

    .nav-group {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .group-label {
      font-size: var(--fs-xs);
      font-weight: 700;
      text-transform: uppercase;
      color: #94a3b8;
      padding: 8px 12px 4px;
      letter-spacing: 0.5px;
    }

    .sidebar-nav-link {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 9px 12px;
      border-radius: 10px;
      color: #cbd5e1;
      font-size: var(--fs-sm);
      font-weight: 500;
      text-decoration: none;
      transition: all 0.2s ease;
      position: relative;
    }

    .nav-icon {
      width: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--fs-base);
      color: #f5b80f;
      flex-shrink: 0;
    }

    .nav-label {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      flex: 1;
    }

    .sidebar-nav-link:hover {
      background: rgba(245, 184, 15, 0.14);
      color: #ffffff;
      transform: translateX(2px);
    }

    .sidebar-nav-link.active {
      background: rgba(245, 184, 15, 0.24);
      color: #f5b80f;
      font-weight: 700;
      box-shadow: inset 3px 0 0 #f5b80f;
    }

    .live-invitation-link {
      color: #38bdf8;
    }
    .live-invitation-link .nav-icon {
      color: #38bdf8;
    }
    .live-invitation-link:hover {
      background: rgba(56, 189, 248, 0.15);
      color: #7dd3fc;
    }

    .live-pill {
      font-size: var(--fs-xs);
      font-weight: 800;
      background: rgba(56, 189, 248, 0.25);
      color: #38bdf8;
      border: 1px solid rgba(56, 189, 248, 0.4);
      padding: 2px 6px;
      border-radius: 4px;
      letter-spacing: 0.5px;
    }

    .logout-link {
      color: #f87171;
    }
    .logout-link .nav-icon {
      color: #f87171;
    }
    .logout-link:hover {
      background: rgba(239, 68, 68, 0.15);
      color: #fca5a5;
    }

    .nav-divider {
      height: 1px;
      background: rgba(255, 255, 255, 0.08);
      margin: 8px 6px;
    }

    /* Footer */
    .sidebar-footer {
      padding: 12px 14px;
      border-top: 1px solid rgba(245, 184, 15, 0.2);
      display: flex;
      flex-direction: column;
      gap: 10px;
      background: rgba(15, 2, 6, 0.5);
    }

    .lang-switch-box {
      display: flex;
    }

    .lang-pill-btn {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 8px;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(245, 184, 15, 0.35);
      padding: 7px 12px;
      border-radius: 8px;
      color: #f8fafc;
      font-size: var(--fs-sm);
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .lang-pill-btn:hover {
      background: rgba(245, 184, 15, 0.2);
      border-color: #f5b80f;
    }

    .lang-flag {
      font-size: var(--fs-md);
      line-height: 1;
    }

    .lang-text {
      flex: 1;
      text-align: left;
      color: #f5b80f;
    }

    .lang-switch-icon {
      font-size: var(--fs-xs);
      color: #cbd5e1;
    }

    .user-card-footer {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .user-avatar-circle {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      background: #f5b80f;
      color: #380710;
      font-weight: 700;
      font-size: var(--fs-sm);
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      flex-shrink: 0;
      border: 1.5px solid #f5b80f;
    }
    .user-avatar-circle img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .user-card-details {
      display: flex;
      flex-direction: column;
      min-width: 0;
      overflow: hidden;
    }

    .user-name {
      font-size: var(--fs-sm);
      color: #f8fafc;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .user-tier-row {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-top: 2px;
    }

    .tier-badge {
      font-size: var(--fs-xs);
      font-weight: 800;
      padding: 1px 5px;
      border-radius: 4px;
      text-transform: uppercase;
    }
    .tier-free {
      background: rgba(255, 255, 255, 0.15);
      color: #cbd5e1;
    }
    .tier-premium {
      background: #f5b80f;
      color: #380710;
    }

    .quota-text {
      font-size: var(--fs-xs);
      color: #94a3b8;
    }

    /* Collapsed State Adjustments */
    .sidebar-wrapper.is-collapsed {
      .sidebar-header {
        justify-content: center;
        padding: 16px 8px;
      }
      .brand-link {
        justify-content: center;
      }
      .brand-rings {
        margin: 0 auto;
      }
      .sidebar-nav-container {
        padding: 10px 6px;
        align-items: center;
      }
      .sidebar-nav-link {
        padding: 10px;
        justify-content: center;
      }
      .sidebar-footer {
        padding: 10px 8px;
        align-items: center;
      }
      .lang-pill-btn {
        justify-content: center;
        padding: 7px;
      }
      .user-avatar-circle {
        margin: 0 auto;
      }
    }

    @media (max-width: 1024px) {
      .desktop-only {
        display: none !important;
      }
      .mobile-close-btn {
        display: flex;
      }
    }
  `]
})
export class SidebarComponent {
  readonly collapsed = input<boolean>(false);
  readonly toggleCollapse = output<void>();
  readonly navigateAction = output<void>();

  readonly authService = inject(AuthService);
  readonly planService = inject(PlanService);
  readonly translationService = inject(TranslationService);
  private readonly router = inject(Router);

  readonly currentUser = this.authService.currentUser;
  readonly activePlan = this.planService.activePlan;
  readonly planId = computed(() => this.activePlan()?.id || 'plan_hl_engagement_2026');

  readonly isPlanDropdownOpen = signal<boolean>(false);

  getUserInitials(): string {
    const name = this.currentUser()?.name || '';
    return name.slice(0, 2).toUpperCase() || 'HL';
  }

  togglePlanDropdown(e: Event): void {
    e.stopPropagation();
    this.isPlanDropdownOpen.update(v => !v);
  }

  selectPlan(planId: string): void {
    this.planService.setActivePlan(planId);
    this.isPlanDropdownOpen.set(false);
    this.router.navigate(['/plans', planId]);
    this.navigateAction.emit();
  }

  onNavClick(): void {
    this.isPlanDropdownOpen.set(false);
    this.navigateAction.emit();
  }
}
