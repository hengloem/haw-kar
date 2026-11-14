import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { PlanService } from '../../core/services/plan.service';
import { TranslationService, TranslatePipe } from '../../core/services/translation.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule, RouterLink, RouterLinkActive, TranslatePipe],
  template: `
    <header class="navbar-wrapper no-print">
      <nav class="navbar-container">
        <!-- Brand & Active Plan Switcher -->
        <div class="brand-zone">
          <a routerLink="/plans" class="navbar-brand">
            <div class="brand-rings">
              <i class="fa-solid fa-ring"></i>
            </div>
            <div class="brand-text">
              <span class="brand-couple">{{ activePlan().groomName }} &amp; {{ activePlan().brideName }}</span>
              <span class="brand-sub">{{ activePlan().date }} &bull; {{ activePlan().eventType }}</span>
            </div>
          </a>

          <!-- Active Plan Switcher Pill -->
          @if (planService.plans().length > 1) {
            <div class="plan-switcher-pill" (click)="togglePlanDropdown($event)">
              <i class="fa-solid fa-layer-group gold-icon"></i>
              <span class="pill-text">{{ activePlan().title }}</span>
              <i class="fa-solid fa-chevron-down pill-arrow"></i>

              @if (isPlanDropdownOpen()) {
                <div class="plans-dropdown-menu glass-dropdown" (click)="$event.stopPropagation()">
                  <div class="dropdown-header">
                    <span>{{ 'nav.switch_event' | translate }}</span>
                    <a routerLink="/plans" (click)="isPlanDropdownOpen.set(false)" class="view-all-link">{{ 'common.all' | translate }}</a>
                  </div>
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
                  <div class="dropdown-footer">
                    <a routerLink="/plans" (click)="isPlanDropdownOpen.set(false)" class="btn-new-plan">
                      <i class="fa-solid fa-plus"></i> {{ 'nav.create_event' | translate }}
                    </a>
                  </div>
                </div>
              }
            </div>
          }
        </div>

        <!-- Desktop Navigation Links -->
        <div class="navbar-links">
          <a [routerLink]="['/plans', planId()]" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" class="nav-link">
            <i class="fa-solid fa-gauge-high"></i>
            <span>{{ 'nav.overview' | translate }}</span>
          </a>
          <a [routerLink]="['/plans', planId(), 'guests']" routerLinkActive="active" class="nav-link">
            <i class="fa-solid fa-qrcode"></i>
            <span>{{ 'nav.guests' | translate }}</span>
          </a>
          <a [routerLink]="['/plans', planId(), 'budget']" routerLinkActive="active" class="nav-link">
            <i class="fa-solid fa-wallet"></i>
            <span>{{ 'nav.budget' | translate }}</span>
          </a>
          <a [routerLink]="['/plans', planId(), 'gifts']" routerLinkActive="active" class="nav-link">
            <i class="fa-solid fa-gift"></i>
            <span>{{ 'nav.gifts' | translate }}</span>
          </a>
          <a [routerLink]="['/plans', planId(), 'planning']" routerLinkActive="active" class="nav-link">
            <i class="fa-solid fa-calendar-check"></i>
            <span>{{ 'nav.planning' | translate }}</span>
          </a>
          <a [routerLink]="['/plans', planId(), 'template']" routerLinkActive="active" class="nav-link">
            <i class="fa-solid fa-palette"></i>
            <span>{{ 'nav.template' | translate }}</span>
          </a>
          <a [routerLink]="['/plans', planId(), 'invitation']" target="_blank" class="nav-link live-link">
            <i class="fa-solid fa-envelope-open-text"></i>
            <span>{{ 'nav.invitation' | translate }}</span>
          </a>
        </div>

        <!-- Right User Profile & Language Switcher Actions -->
        <div class="navbar-actions">
          <!-- 🇰🇭 / 🇬🇧 Language Switcher Pill -->
          <div class="lang-switcher-box">
            <button
              type="button"
              class="lang-pill-btn"
              (click)="translationService.toggleLanguage()"
              [title]="translationService.isKhmer() ? 'Switch to English' : 'ប្តូរទៅភាសាខ្មែរ'"
            >
              <span class="lang-flag">{{ translationService.isKhmer() ? '🇰🇭' : '🇬🇧' }}</span>
              <span class="lang-code">{{ translationService.isKhmer() ? 'ខ្មែរ' : 'EN' }}</span>
              <i class="fa-solid fa-repeat lang-switch-icon"></i>
            </button>
          </div>

          <!-- User Profile Dropdown Trigger -->
          <div class="profile-dropdown-wrapper">
            <button class="user-profile-btn" (click)="toggleProfileMenu($event)">
              @if (currentUser()?.avatarUrl) {
                <img [src]="currentUser()!.avatarUrl" alt="Avatar" class="btn-avatar-img" />
              } @else {
                <div class="btn-avatar-initials">
                  {{ getUserInitials() }}
                </div>
              }
              <div class="btn-user-text">
                <span class="btn-name">{{ currentUser()?.name || 'គណនី' }}</span>
                <span class="btn-tier" [ngClass]="currentUser()?.tier === 'premium' ? 'tier-premium' : 'tier-free'">
                  {{ currentUser()?.tier === 'premium' ? 'VIP Premium' : 'Free (3 Events)' }}
                </span>
              </div>
              <i class="fa-solid fa-chevron-down chevron-icon"></i>
            </button>

            <!-- Profile Dropdown Menu -->
            @if (isProfileMenuOpen()) {
              <div class="user-dropdown-menu glass-dropdown" (click)="$event.stopPropagation()">
                <!-- Overview Card in Dropdown -->
                <div class="dropdown-user-header">
                  <div class="header-avatar-circle">
                    @if (currentUser()?.avatarUrl) {
                      <img [src]="currentUser()!.avatarUrl" alt="Avatar" />
                    } @else {
                      <span>{{ getUserInitials() }}</span>
                    }
                  </div>
                  <div class="header-user-info">
                    <strong class="h-name">{{ currentUser()?.name }}</strong>
                    <span class="h-phone"><i class="fa-solid fa-phone"></i> {{ currentUser()?.phone || 'គ្មានលេខ' }}</span>
                    <span class="h-joined"><i class="fa-regular fa-calendar"></i> {{ 'profile.joined_date' | translate }}៖ {{ currentUser()?.joinedDate }}</span>
                  </div>
                </div>

                <!-- Event Quota Bar -->
                <div class="dropdown-quota-box">
                  <div class="quota-labels">
                    <span>{{ 'nav.quota_label' | translate }}</span>
                    <strong>{{ planService.eventCount() }} / {{ currentUser()?.maxEvents || 3 }}</strong>
                  </div>
                  <div class="quota-track">
                    <div
                      class="quota-fill"
                      [style.width.%]="(planService.eventCount() / (currentUser()?.maxEvents || 3)) * 100"
                    ></div>
                  </div>
                  @if (currentUser()?.tier !== 'premium') {
                    <button class="upgrade-link-btn" (click)="upgradeToPremium()">
                      <i class="fa-solid fa-crown"></i> {{ 'nav.upgrade_action' | translate }}
                    </button>
                  }
                </div>

                <div class="dropdown-divider"></div>

                <!-- Menu Items -->
                <div class="dropdown-menu-links">
                  <a routerLink="/profile" (click)="closeAllMenus()" class="dropdown-item">
                    <i class="fa-solid fa-user-pen"></i>
                    <span>{{ 'nav.profile' | translate }}</span>
                  </a>
                  <a routerLink="/plans" (click)="closeAllMenus()" class="dropdown-item">
                    <i class="fa-solid fa-layer-group"></i>
                    <span>{{ 'nav.my_events' | translate }}</span>
                  </a>
                  <a [routerLink]="['/plans', planId(), 'invitation']" target="_blank" (click)="closeAllMenus()" class="dropdown-item">
                    <i class="fa-solid fa-arrow-up-right-from-square"></i>
                    <span>{{ 'nav.invitation' | translate }}</span>
                  </a>
                  <a routerLink="/auth" (click)="closeAllMenus()" class="dropdown-item logout-item">
                    <i class="fa-solid fa-right-from-bracket"></i>
                    <span>{{ 'nav.login_switch' | translate }}</span>
                  </a>
                </div>
              </div>
            }
          </div>

          <!-- Mobile Hamburger Toggle -->
          <button class="mobile-toggle" (click)="toggleMobileMenu()" aria-label="Toggle navigation">
            <i class="fa-solid" [ngClass]="isMobileOpen() ? 'fa-xmark' : 'fa-bars'"></i>
          </button>
        </div>
      </nav>

      <!-- Mobile Dropdown Menu -->
      @if (isMobileOpen()) {
        <div class="mobile-menu" (click)="closeMobileMenu()">
          <!-- Mobile Profile Overview -->
          <div class="mobile-user-card">
            <div class="m-avatar">
              @if (currentUser()?.avatarUrl) {
                <img [src]="currentUser()!.avatarUrl" alt="Avatar" />
              } @else {
                <span>{{ getUserInitials() }}</span>
              }
            </div>
            <div class="m-meta">
              <strong>{{ currentUser()?.name }}</strong>
              <small>{{ currentUser()?.email }} &bull; {{ currentUser()?.phone || 'គ្មានលេខ' }}</small>
              <div class="m-badge-row">
                <span class="badge" [ngClass]="currentUser()?.tier === 'premium' ? 'badge-gold' : 'badge-free'">
                  {{ currentUser()?.tier === 'premium' ? 'Premium (Unlimited)' : 'Free (3 Events)' }}
                </span>
                <span class="badge badge-quota">{{ 'plans.quota_badge' | translate }} {{ planService.eventCount() }}/{{ currentUser()?.maxEvents || 3 }}</span>
              </div>
            </div>
          </div>

          <!-- Mobile Language Switcher -->
          <div class="mobile-lang-row" (click)="$event.stopPropagation()">
            <span class="m-lang-label">
              <i class="fa-solid fa-globe gold-icon"></i> ភាសា / Language:
            </span>
            <div class="m-lang-buttons">
              <button
                type="button"
                class="m-lang-btn"
                [class.active]="translationService.isKhmer()"
                (click)="translationService.setLanguage('km')"
              >
                🇰🇭 ភាសាខ្មែរ
              </button>
              <button
                type="button"
                class="m-lang-btn"
                [class.active]="translationService.isEnglish()"
                (click)="translationService.setLanguage('en')"
              >
                🇬🇧 English
              </button>
            </div>
          </div>

          <div class="mobile-links-group">
            <a routerLink="/plans" routerLinkActive="active" class="mobile-link">
              <i class="fa-solid fa-layer-group"></i>
              <span>{{ 'nav.my_events' | translate }}</span>
            </a>
            <a [routerLink]="['/plans', planId()]" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" class="mobile-link">
              <i class="fa-solid fa-gauge-high"></i>
              <span>{{ 'nav.overview' | translate }}</span>
            </a>
            <a [routerLink]="['/plans', planId(), 'guests']" routerLinkActive="active" class="mobile-link">
              <i class="fa-solid fa-qrcode"></i>
              <span>{{ 'nav.guests' | translate }}</span>
            </a>
            <a [routerLink]="['/plans', planId(), 'budget']" routerLinkActive="active" class="mobile-link">
              <i class="fa-solid fa-wallet"></i>
              <span>{{ 'nav.budget' | translate }}</span>
            </a>
            <a [routerLink]="['/plans', planId(), 'gifts']" routerLinkActive="active" class="mobile-link">
              <i class="fa-solid fa-gift"></i>
              <span>{{ 'nav.gifts' | translate }}</span>
            </a>
            <a [routerLink]="['/plans', planId(), 'planning']" routerLinkActive="active" class="mobile-link">
              <i class="fa-solid fa-calendar-check"></i>
              <span>{{ 'nav.planning' | translate }}</span>
            </a>
            <a [routerLink]="['/plans', planId(), 'template']" routerLinkActive="active" class="mobile-link">
              <i class="fa-solid fa-palette"></i>
              <span>{{ 'nav.template' | translate }}</span>
            </a>
            <a [routerLink]="['/plans', planId(), 'invitation']" target="_blank" class="mobile-link">
              <i class="fa-solid fa-arrow-up-right-from-square"></i>
              <span>{{ 'nav.invitation' | translate }}</span>
            </a>
            <a routerLink="/profile" routerLinkActive="active" class="mobile-link">
              <i class="fa-solid fa-user-pen"></i>
              <span>{{ 'nav.profile' | translate }}</span>
            </a>
            <a routerLink="/auth" class="mobile-link">
              <i class="fa-solid fa-right-from-bracket"></i>
              <span>{{ 'nav.login_switch' | translate }}</span>
            </a>
          </div>
        </div>
      }
    </header>
  `,
  styles: [`
    .navbar-wrapper {
      position: sticky;
      top: 0;
      z-index: 1000;
      background: rgba(30, 10, 16, 0.96);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      border-bottom: 1.5px solid rgba(245, 184, 15, 0.35);
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
    }

    .navbar-container {
      max-width: 1400px;
      margin: 0 auto;
      padding: 8px 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }

    /* Brand Zone */
    .brand-zone {
      display: flex;
      align-items: center;
      gap: 14px;
    }

    .navbar-brand {
      display: flex;
      align-items: center;
      gap: 12px;
      text-decoration: none;
    }

    .brand-rings {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: linear-gradient(135deg, #f5b80f 0%, #b45309 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      color: #380710;
      font-size: 1.1rem;
      box-shadow: 0 0 12px rgba(245, 184, 15, 0.5);
      flex-shrink: 0;
    }

    .brand-text {
      display: flex;
      flex-direction: column;
    }

    .brand-couple {
      font-family: var(--font-muol);
      font-size: 1.05rem;
      color: #f5b80f;
      letter-spacing: 0.5px;
      line-height: 1.2;
      white-space: nowrap;
    }

    .brand-sub {
      font-size: 0.72rem;
      color: #cbd5e1;
      text-transform: capitalize;
    }

    /* Plan Switcher Pill */
    .plan-switcher-pill {
      position: relative;
      background: rgba(245, 184, 15, 0.12);
      border: 1px solid rgba(245, 184, 15, 0.35);
      padding: 6px 12px;
      border-radius: 999px;
      display: flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
      color: #f5b80f;
      font-size: 0.82rem;
      transition: all 0.2s ease;
    }
    .plan-switcher-pill:hover {
      background: rgba(245, 184, 15, 0.22);
    }

    .pill-text {
      max-width: 140px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: #f8fafc;
    }

    .pill-arrow {
      font-size: 0.7rem;
    }

    /* Plans Dropdown */
    .plans-dropdown-menu {
      position: absolute;
      top: calc(100% + 8px);
      left: 0;
      width: min(300px, calc(100vw - 24px));
      max-width: calc(100vw - 24px);
      background: rgba(26, 8, 13, 0.98);
      border: 1px solid rgba(245, 184, 15, 0.3);
      border-radius: 12px;
      padding: 8px;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.5);
      z-index: 1100;
    }

    .dropdown-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 8px 12px;
      font-size: 0.8rem;
      color: #94a3b8;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    }

    .view-all-link {
      color: #f5b80f;
      text-decoration: none;
    }

    .plan-dropdown-item {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 12px;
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
    }

    .item-title {
      font-size: 0.85rem;
      color: #f8fafc;
    }

    .item-sub {
      font-size: 0.72rem;
      color: #94a3b8;
    }

    .dropdown-footer {
      padding-top: 8px;
      margin-top: 6px;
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
      font-size: 0.8rem;
      font-weight: 600;
      text-decoration: none;
    }

    /* Desktop Navigation Links */
    .navbar-links {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .nav-link {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 8px 12px;
      border-radius: 8px;
      color: #cbd5e1;
      font-size: 0.86rem;
      font-weight: 500;
      transition: all 0.2s ease;
      text-decoration: none;
    }

    .nav-link i {
      font-size: 0.85rem;
      color: #f5b80f;
    }

    .nav-link:hover {
      background: rgba(245, 184, 15, 0.15);
      color: #ffffff;
    }

    .nav-link.active {
      background: rgba(245, 184, 15, 0.25);
      color: #f5b80f;
      font-weight: 600;
      border-bottom: 2px solid #f5b80f;
    }

    .nav-link.live-link {
      color: #38bdf8;
    }
    .nav-link.live-link i {
      color: #38bdf8;
    }

    /* Right Actions */
    .navbar-actions {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    /* Language Switcher Pill */
    .lang-switcher-box {
      display: flex;
      align-items: center;
    }

    .lang-pill-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: rgba(255, 255, 255, 0.08);
      border: 1.5px solid rgba(245, 184, 15, 0.4);
      padding: 5px 10px;
      border-radius: 999px;
      cursor: pointer;
      color: #f8fafc;
      font-size: 0.8rem;
      font-weight: 700;
      transition: all 0.2s ease;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
    }

    .lang-pill-btn:hover {
      background: rgba(245, 184, 15, 0.2);
      border-color: #f5b80f;
      transform: translateY(-1px);
    }

    .lang-flag {
      font-size: 1rem;
      line-height: 1;
    }

    .lang-code {
      font-family: inherit;
      color: #f5b80f;
      letter-spacing: 0.5px;
    }

    .lang-switch-icon {
      font-size: 0.68rem;
      color: #cbd5e1;
    }

    /* Mobile Language Switcher Row */
    .mobile-lang-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(245, 184, 15, 0.2);
      border-radius: 8px;
      padding: 8px 12px;
      margin: 4px 0 8px;
    }

    .m-lang-label {
      font-size: 0.82rem;
      color: #cbd5e1;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .m-lang-buttons {
      display: flex;
      gap: 6px;
    }

    .m-lang-btn {
      padding: 5px 12px;
      border-radius: 6px;
      font-size: 0.8rem;
      font-weight: 600;
      border: 1px solid rgba(255, 255, 255, 0.15);
      background: rgba(0, 0, 0, 0.3);
      color: #cbd5e1;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .m-lang-btn.active {
      background: #f5b80f;
      color: #380710;
      font-weight: 700;
      border-color: #f5b80f;
    }

    /* User Profile Dropdown Button */
    .profile-dropdown-wrapper {
      position: relative;
    }

    .user-profile-btn {
      display: flex;
      align-items: center;
      gap: 10px;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(245, 184, 15, 0.3);
      padding: 4px 12px 4px 6px;
      border-radius: 999px;
      cursor: pointer;
      color: #ffffff;
      transition: all 0.2s ease;
    }
    .user-profile-btn:hover {
      background: rgba(255, 255, 255, 0.14);
    }

    .btn-avatar-img {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      object-fit: cover;
      border: 1.5px solid #f5b80f;
    }

    .btn-avatar-initials {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: #f5b80f;
      color: #380710;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.85rem;
    }

    .btn-user-text {
      display: flex;
      flex-direction: column;
      text-align: left;
    }

    .btn-name {
      font-size: 0.82rem;
      font-weight: 600;
      color: #f8fafc;
      max-width: 110px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .btn-tier {
      font-size: 0.68rem;
      font-weight: 700;
      text-transform: uppercase;
    }
    .tier-free { color: #94a3b8; }
    .tier-premium { color: #f5b80f; }

    .chevron-icon {
      font-size: 0.7rem;
      color: #94a3b8;
    }

    /* Profile Dropdown Menu */
    .user-dropdown-menu {
      position: absolute;
      top: calc(100% + 10px);
      right: 0;
      width: min(320px, calc(100vw - 24px));
      max-width: calc(100vw - 24px);
      background: rgba(28, 9, 15, 0.98);
      border: 1px solid rgba(245, 184, 15, 0.35);
      border-radius: 14px;
      padding: 16px;
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.6);
      z-index: 1100;
      display: flex;
      flex-direction: column;
      gap: 12px;
      animation: fadeIn 0.2s ease;
    }

    .dropdown-user-header {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .header-avatar-circle {
      width: 46px;
      height: 46px;
      border-radius: 50%;
      background: #f5b80f;
      color: #380710;
      font-weight: 700;
      font-size: 1.1rem;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 2px solid #f5b80f;
      overflow: hidden;
      flex-shrink: 0;
    }
    .header-avatar-circle img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .header-user-info {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .h-name {
      color: #ffffff;
      font-size: 0.95rem;
    }

    .h-phone, .h-joined {
      color: #cbd5e1;
      font-size: 0.75rem;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    /* Quota Box */
    .dropdown-quota-box {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      padding: 10px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .quota-labels {
      display: flex;
      justify-content: space-between;
      font-size: 0.78rem;
      color: #cbd5e1;
    }

    .quota-track {
      width: 100%;
      height: 6px;
      background: rgba(255, 255, 255, 0.1);
      border-radius: 999px;
      overflow: hidden;
    }

    .quota-fill {
      height: 100%;
      background: linear-gradient(90deg, #10b981, #f5b80f);
    }

    .upgrade-link-btn {
      background: none;
      border: none;
      color: #f5b80f;
      font-size: 0.75rem;
      font-weight: 700;
      cursor: pointer;
      text-align: left;
      padding: 2px 0;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .dropdown-divider {
      height: 1px;
      background: rgba(255, 255, 255, 0.1);
    }

    .dropdown-menu-links {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .dropdown-item {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 12px;
      border-radius: 8px;
      color: #e2e8f0;
      font-size: 0.86rem;
      text-decoration: none;
      transition: background 0.2s ease;
    }
    .dropdown-item:hover {
      background: rgba(245, 184, 15, 0.15);
      color: #ffffff;
    }
    .dropdown-item i {
      color: #f5b80f;
      width: 18px;
      text-align: center;
    }

    .logout-item {
      color: #f87171;
    }
    .logout-item i {
      color: #f87171;
    }
    .logout-item:hover {
      background: rgba(239, 68, 68, 0.15);
      color: #fca5a5;
    }

    /* Mobile Menu */
    .mobile-toggle {
      display: none;
      width: 38px;
      height: 38px;
      align-items: center;
      justify-content: center;
      color: #f5b80f;
      font-size: 1.25rem;
      background: none;
      border: none;
      cursor: pointer;
    }

    .mobile-menu {
      display: flex;
      flex-direction: column;
      background: rgba(28, 9, 15, 0.99);
      border-top: 1px solid rgba(245, 184, 15, 0.2);
      padding: 16px;
      gap: 12px;
      animation: fadeIn 0.2s ease;
    }

    .mobile-user-card {
      display: flex;
      align-items: center;
      gap: 12px;
      padding-bottom: 12px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    }

    .m-avatar {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: #f5b80f;
      color: #380710;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      flex-shrink: 0;
    }
    .m-avatar img { width: 100%; height: 100%; object-fit: cover; }

    .m-meta {
      display: flex;
      flex-direction: column;
      gap: 3px;
      color: #ffffff;
    }

    .m-badge-row {
      display: flex;
      gap: 6px;
      margin-top: 2px;
    }

    .badge-quota {
      background: rgba(255, 255, 255, 0.1);
      color: #cbd5e1;
    }

    .badge-gold {
      background: #f5b80f;
      color: #380710;
      font-weight: 700;
    }
    .badge-free {
      background: rgba(255, 255, 255, 0.1);
      color: #cbd5e1;
    }

    .mobile-links-group {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .mobile-link {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 14px;
      border-radius: 8px;
      color: #f1f5f9;
      font-size: 0.9rem;
      text-decoration: none;
    }
    .mobile-link i {
      color: #f5b80f;
      width: 20px;
      text-align: center;
    }
    .mobile-link.active {
      background: rgba(245, 184, 15, 0.2);
      color: #f5b80f;
      font-weight: 700;
    }

    @media (max-width: 1100px) {
      .navbar-links {
        display: none;
      }
      .mobile-toggle {
        display: flex;
      }
      .btn-user-text {
        display: none;
      }
    }

    @media (max-width: 640px) {
      .navbar-container {
        padding: 8px 12px;
        gap: 10px;
      }
      .brand-zone {
        gap: 8px;
      }
      .brand-sub {
        display: none;
      }
      .brand-couple {
        font-size: 0.95rem;
      }
      .pill-text {
        max-width: 90px;
      }
      .navbar-actions {
        gap: 6px;
      }
    }

    @media (max-width: 420px) {
      .navbar-container {
        padding: 6px 10px;
      }
      .brand-rings {
        width: 34px;
        height: 34px;
        font-size: 0.95rem;
      }
      .brand-couple {
        font-size: 0.88rem;
      }
      .plan-switcher-pill {
        padding: 5px 8px;
        font-size: 0.76rem;
        gap: 5px;
      }
      .pill-text {
        max-width: 60px;
      }
      .lang-pill-btn {
        padding: 4px 8px;
        font-size: 0.74rem;
        gap: 4px;
      }
      .user-profile-btn {
        padding: 3px 6px;
      }
    }
  `]
})
export class NavbarComponent {
  readonly authService = inject(AuthService);
  readonly planService = inject(PlanService);
  readonly translationService = inject(TranslationService);
  private readonly router = inject(Router);

  readonly currentUser = this.authService.currentUser;
  readonly activePlan = this.planService.activePlan;
  readonly planId = computed(() => this.activePlan().id || 'plan_hl_engagement_2026');

  readonly isMobileOpen = signal<boolean>(false);
  readonly isProfileMenuOpen = signal<boolean>(false);
  readonly isPlanDropdownOpen = signal<boolean>(false);

  getUserInitials(): string {
    const name = this.currentUser()?.name || '';
    return name.slice(0, 2).toUpperCase() || 'HL';
  }

  toggleMobileMenu(): void {
    this.isMobileOpen.update(v => !v);
    this.isProfileMenuOpen.set(false);
    this.isPlanDropdownOpen.set(false);
  }

  closeMobileMenu(): void {
    this.isMobileOpen.set(false);
  }

  toggleProfileMenu(e: Event): void {
    e.stopPropagation();
    this.isProfileMenuOpen.update(v => !v);
    this.isPlanDropdownOpen.set(false);
  }

  togglePlanDropdown(e: Event): void {
    e.stopPropagation();
    this.isPlanDropdownOpen.update(v => !v);
    this.isProfileMenuOpen.set(false);
  }

  closeAllMenus(): void {
    this.isProfileMenuOpen.set(false);
    this.isPlanDropdownOpen.set(false);
    this.isMobileOpen.set(false);
  }

  selectPlan(planId: string): void {
    this.planService.setActivePlan(planId);
    this.isPlanDropdownOpen.set(false);
    this.router.navigate(['/plans', planId]);
  }

  upgradeToPremium(): void {
    this.authService.upgradeToPremium();
    this.closeAllMenus();
    alert('គណនីរបស់អ្នកត្រូវបានដំឡើងទៅកម្រិត Premium ដោយជោគជ័យ!');
  }
}
