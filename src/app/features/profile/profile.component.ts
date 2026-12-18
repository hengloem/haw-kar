import { Component, computed, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { PlanService } from '../../core/services/plan.service';
import { TranslationService, TranslatePipe } from '../../core/services/translation.service';
import { UserRole } from '../../core/models/user.model';
import { SearchableSelectDirective } from '../../core/directives/searchable-select.directive';

interface PresetAvatar {
  id: string;
  labelKm: string;
  labelEn: string;
  icon: string;
  bgGradient: string;
  color: string;
}

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TranslatePipe, SearchableSelectDirective],
  template: `
    <div class="profile-page">
      <div class="profile-container">

        <!-- 1. ROYAL KHMER HERO BANNER & PROFILE HEADER -->
        <div class="profile-hero-card glass-card">
          <!-- Decorative Top Banner Pattern -->
          <div class="hero-banner">
            <div class="banner-overlay"></div>
            <div class="banner-badge-group">
              <span class="banner-chip">
                <i class="fa-solid fa-wand-magic-sparkles text-gold"></i>
                {{ 'profile.title' | translate }}
              </span>
              <span class="user-id-chip" (click)="copyUserId()" title="ចុចដើម្បីចម្លង ID">
                <i class="fa-solid fa-fingerprint"></i>
                ID: {{ currentUser()?.id }}
                <i class="fa-regular fa-copy"></i>
              </span>
            </div>
          </div>

          <!-- Profile Header Main Content -->
          <div class="hero-main-content">
            <div class="hero-identity-row">
              <!-- Avatar Box with Upload Badge & Preset Picker -->
              <div class="avatar-box">
                <div class="avatar-circle">
                  @if (isPresetAvatar(currentUser()?.avatarUrl)) {
                    <div class="avatar-preset" [style.background]="getPresetAvatar(currentUser()?.avatarUrl)?.bgGradient">
                      <i class="fa-solid" [ngClass]="getPresetAvatar(currentUser()?.avatarUrl)?.icon || 'fa-user'"></i>
                    </div>
                  } @else if (currentUser()?.avatarUrl) {
                    <img [src]="currentUser()!.avatarUrl" alt="User Avatar" class="avatar-img" />
                  } @else {
                    <div class="avatar-initials">
                      {{ getUserInitials() }}
                    </div>
                  }

                  <!-- Upload Camera Button -->
                  <label class="upload-badge" title="{{ 'profile.avatar_upload' | translate }}">
                    <i class="fa-solid fa-camera"></i>
                    <input type="file" accept="image/*" (change)="onAvatarSelected($event)" class="visually-hidden" />
                  </label>
                </div>

                <!-- Avatar Quick Control Pills -->
                <div class="avatar-controls">
                  <button type="button" class="btn-avatar-control" (click)="togglePresetPicker()" title="{{ 'profile.avatar_presets' | translate }}">
                    <i class="fa-solid fa-palette"></i>
                  </button>
                  @if (currentUser()?.avatarUrl) {
                    <button type="button" class="btn-avatar-control danger" (click)="removeAvatar()" title="{{ 'profile.avatar_remove' | translate }}">
                      <i class="fa-solid fa-trash-can"></i>
                    </button>
                  }
                </div>
              </div>

              <!-- User Meta Details -->
              <div class="user-meta-box">
                <div class="name-tier-row">
                  <h1 class="user-display-name">
                    {{ currentUser()?.name || 'User' }}
                    <i class="fa-solid fa-circle-check verified-icon" title="គណនីបានផ្ទៀងផ្ទាត់រួច"></i>
                  </h1>

                  <!-- Role Badge -->
                  <span class="role-badge">
                    <i class="fa-solid" [ngClass]="getRoleIcon(currentUser()?.role)"></i>
                    {{ getRoleLabel(currentUser()?.role) }}
                  </span>

                  <!-- Plan Tier Badge -->
                  <span class="tier-badge" [ngClass]="currentUser()?.tier === 'premium' ? 'badge-gold' : 'badge-free'">
                    <i class="fa-solid" [ngClass]="currentUser()?.tier === 'premium' ? 'fa-crown' : 'fa-certificate'"></i>
                    {{ currentUser()?.tier === 'premium' ? ('profile.plan_premium' | translate) : ('profile.plan_free' | translate) }}
                  </span>
                </div>

                <!-- Bio or Tagline -->
                <p class="user-bio">
                  <i class="fa-solid fa-quote-left quote-icon"></i>
                  {{ currentUser()?.bio || ('រីករាយស្វាគមន៍មកកាន់ប្រព័ន្ធរៀបចំពិធីមង្គលការ និងភ្ជាប់ពាក្យ e-Invitation') }}
                </p>

                <!-- Contact & Meta Chips -->
                <div class="meta-chips-row">
                  <span class="meta-chip">
                    <i class="fa-solid fa-envelope"></i>
                    {{ currentUser()?.email }}
                  </span>

                  @if (currentUser()?.phone) {
                    <span class="meta-chip">
                      <i class="fa-solid fa-phone"></i>
                      {{ currentUser()?.phone }}
                    </span>
                  }

                  @if (currentUser()?.telegramUsername) {
                    <a [href]="'https://t.me/' + currentUser()?.telegramUsername" target="_blank" class="meta-chip tg-chip" title="បើក Telegram">
                      <i class="fa-brands fa-telegram"></i>
                      &#64;{{ currentUser()?.telegramUsername }}
                    </a>
                  }

                  @if (currentUser()?.location) {
                    <span class="meta-chip">
                      <i class="fa-solid fa-location-dot"></i>
                      {{ currentUser()?.location }}
                    </span>
                  }
                </div>
              </div>

              <!-- Quick Action Buttons -->
              <div class="hero-actions-box">
                @if (currentUser()?.tier !== 'premium') {
                  <button type="button" class="btn btn-gold upgrade-action-btn" (click)="upgradeToVip()">
                    <i class="fa-solid fa-crown"></i>
                    {{ 'common.upgrade' | translate }}
                  </button>
                } @else {
                  <button type="button" class="btn btn-outline-gold vip-active-btn" (click)="downgradeToFree()">
                    <i class="fa-solid fa-shield-halved"></i>
                    VIP Active
                  </button>
                }

                <div class="hero-sub-actions">
                  <button type="button" class="btn btn-sm btn-light" (click)="copyProfileSummary()" title="ចម្លងព័ត៌មានសង្ខេប">
                    <i class="fa-solid fa-share-nodes"></i>
                  </button>
                  <button type="button" class="btn btn-sm btn-danger-outline" (click)="onLogout()" title="{{ 'profile.logout' | translate }}">
                    <i class="fa-solid fa-arrow-right-from-bracket"></i>
                  </button>
                </div>
              </div>
            </div>

            <!-- PRESET AVATAR SELECTOR POPUP/COLLAPSE -->
            @if (showPresetPicker()) {
              <div class="preset-picker-card">
                <div class="preset-picker-header">
                  <span><i class="fa-solid fa-palette text-gold"></i> {{ 'profile.avatar_presets' | translate }}</span>
                  <button type="button" class="btn-close-sm" (click)="showPresetPicker.set(false)">&times;</button>
                </div>
                <div class="preset-items-grid">
                  @for (preset of presetAvatars; track preset.id) {
                    <button
                      type="button"
                      class="preset-item-btn"
                      [class.selected]="currentUser()?.avatarUrl === ('preset:' + preset.id)"
                      (click)="selectPresetAvatar(preset.id)"
                      [style.background]="preset.bgGradient"
                      [style.color]="preset.color"
                    >
                      <i class="fa-solid" [ngClass]="preset.icon"></i>
                      <span class="preset-label">{{ translationService.isKhmer() ? preset.labelKm : preset.labelEn }}</span>
                    </button>
                  }
                </div>
              </div>
            }

            <!-- METRICS HIGHLIGHTS ROW -->
            <div class="profile-metrics-grid">
              <!-- Joined Date -->
              <div class="metric-item">
                <div class="metric-icon blue">
                  <i class="fa-solid fa-calendar-check"></i>
                </div>
                <div class="metric-text">
                  <span class="m-label">{{ 'profile.joined_date' | translate }}</span>
                  <strong class="m-value">{{ formatJoinedDate(currentUser()?.joinedDate) }}</strong>
                </div>
              </div>

              <!-- Events Quota & Usage -->
              <div class="metric-item">
                <div class="metric-icon green">
                  <i class="fa-solid fa-layer-group"></i>
                </div>
                <div class="metric-text">
                  <span class="m-label">{{ 'profile.events_created' | translate }}</span>
                  <strong class="m-value">
                    {{ planService.eventCount() }} / {{ currentUser()?.tier === 'premium' ? '∞' : (currentUser()?.maxEvents || 3) }}
                  </strong>
                  <div class="progress-bar-wrap">
                    <div class="progress-fill" [style.width]="getQuotaPercentage() + '%'"></div>
                  </div>
                </div>
              </div>

              <!-- Active Event Countdown -->
              <div class="metric-item">
                <div class="metric-icon burgundy">
                  <i class="fa-solid fa-heart"></i>
                </div>
                <div class="metric-text">
                  <span class="m-label">{{ activePlanTitle() }}</span>
                  @if (activeEventCountdown().isToday) {
                    <strong class="m-value text-gold">🎉 {{ 'plans.today' | translate }}</strong>
                  } @else if (activeEventCountdown().isPast) {
                    <strong class="m-value text-muted">{{ 'plans.passed' | translate }}</strong>
                  } @else {
                    <strong class="m-value countdown-glow">
                      {{ 'plans.days_left' | translate }} {{ activeEventCountdown().days }} ថ្ងៃ!
                    </strong>
                  }
                </div>
              </div>

              <!-- Security Status -->
              <div class="metric-item">
                <div class="metric-icon gold">
                  <i class="fa-solid fa-shield-halved"></i>
                </div>
                <div class="metric-text">
                  <span class="m-label">{{ 'profile.tab_security' | translate }}</span>
                  <strong class="m-value text-success">
                    <i class="fa-solid fa-lock"></i> {{ 'profile.fully_secure' | translate }}
                  </strong>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 2. COMPREHENSIVE TABBED WORKSPACE -->
        <div class="profile-tabs-card glass-card">
          <!-- TAB NAVIGATION BAR -->
          <div class="tab-nav-row">
            <button
              type="button"
              class="p-tab"
              [class.active]="activeTab() === 'info'"
              (click)="activeTab.set('info')"
            >
              <i class="fa-solid fa-user-pen"></i>
              <span>{{ 'profile.tab_info' | translate }}</span>
            </button>

            <button
              type="button"
              class="p-tab"
              [class.active]="activeTab() === 'subscription'"
              (click)="activeTab.set('subscription')"
            >
              <i class="fa-solid fa-gem"></i>
              <span>{{ 'profile.tab_subscription' | translate }}</span>
            </button>

            <button
              type="button"
              class="p-tab"
              [class.active]="activeTab() === 'security'"
              (click)="activeTab.set('security')"
            >
              <i class="fa-solid fa-shield-halved"></i>
              <span>{{ 'profile.tab_security' | translate }}</span>
            </button>

            <button
              type="button"
              class="p-tab"
              [class.active]="activeTab() === 'preferences'"
              (click)="activeTab.set('preferences')"
            >
              <i class="fa-solid fa-sliders"></i>
              <span>{{ 'profile.tab_preferences' | translate }}</span>
            </button>

            <button
              type="button"
              class="p-tab"
              [class.active]="activeTab() === 'activity'"
              (click)="activeTab.set('activity')"
            >
              <i class="fa-solid fa-clock-rotate-left"></i>
              <span>{{ 'profile.tab_activity' | translate }}</span>
            </button>
          </div>

          <!-- SUCCESS / ERROR FEEDBACK ALERT -->
          @if (feedbackMessage()) {
            <div class="feedback-alert" [ngClass]="feedbackType() === 'error' ? 'alert-error' : 'alert-success'">
              <i class="fa-solid" [ngClass]="feedbackType() === 'error' ? 'fa-circle-exclamation' : 'fa-circle-check'"></i>
              <span>{{ feedbackMessage() }}</span>
            </div>
          }

          <!-- TAB BODIES -->
          <div class="tab-body">

            <!-- ============================================ -->
            <!-- TAB 1: PERSONAL INFORMATION & WEDDING ROLE -->
            <!-- ============================================ -->
            @if (activeTab() === 'info') {
              <div class="tab-info-layout">
                <form (submit)="onSaveProfile($event)" class="profile-form">
                  <div class="form-row-2">
                    <div class="form-group">
                      <label><i class="fa-solid fa-user"></i> {{ 'profile.full_name' | translate }}</label>
                      <input type="text" [(ngModel)]="editName" name="name" required placeholder="លឹម ហេង" />
                    </div>

                    <div class="form-group">
                      <label><i class="fa-solid fa-ring"></i> {{ 'profile.role' | translate }}</label>
                      <select [(ngModel)]="editRole" name="role" class="form-select">
                        <option value="groom">{{ 'profile.role_groom' | translate }}</option>
                        <option value="bride">{{ 'profile.role_bride' | translate }}</option>
                        <option value="host">{{ 'profile.role_host' | translate }}</option>
                        <option value="planner">{{ 'profile.role_planner' | translate }}</option>
                        <option value="other">{{ 'profile.role_other' | translate }}</option>
                      </select>
                    </div>
                  </div>

                  <div class="form-row-2">
                    <div class="form-group">
                      <label><i class="fa-solid fa-heart"></i> {{ 'profile.partner_name' | translate }}</label>
                      <input type="text" [(ngModel)]="editPartnerName" name="partnerName" placeholder="រី គឹមលី" />
                    </div>

                    <div class="form-group">
                      <label><i class="fa-solid fa-phone"></i> {{ 'profile.phone' | translate }}</label>
                      <input type="tel" [(ngModel)]="editPhone" name="phone" placeholder="012 888 999" />
                    </div>
                  </div>

                  <div class="form-row-2">
                    <div class="form-group">
                      <label><i class="fa-brands fa-telegram"></i> {{ 'profile.telegram_user' | translate }}</label>
                      <div class="input-with-prefix">
                        <span class="input-prefix">&#64;</span>
                        <input type="text" [(ngModel)]="editTelegram" name="telegram" placeholder="heng_loem" />
                      </div>
                    </div>

                    <div class="form-group">
                      <label><i class="fa-solid fa-location-dot"></i> {{ 'profile.location' | translate }}</label>
                      <input type="text" [(ngModel)]="editLocation" name="location" placeholder="រាជធានីភ្នំពេញ" />
                    </div>
                  </div>

                  <div class="form-group">
                    <label><i class="fa-solid fa-envelope"></i> {{ 'profile.email' | translate }}</label>
                    <div class="disabled-input-wrap">
                      <input type="email" [value]="currentUser()?.email" disabled class="disabled-input" />
                      <span class="locked-badge"><i class="fa-solid fa-lock"></i> Verified</span>
                    </div>
                    <small class="hint">{{ 'profile.email_hint' | translate }}</small>
                  </div>

                  <div class="form-group">
                    <label><i class="fa-solid fa-pen-fancy"></i> {{ 'profile.bio' | translate }}</label>
                    <textarea [(ngModel)]="editBio" name="bio" rows="3" placeholder="សូមស្វាគមន៍មកកាន់ទំព័រមង្គលការ..."></textarea>
                  </div>

                  <div class="form-actions">
                    <button type="submit" class="btn btn-primary">
                      <i class="fa-solid fa-floppy-disk"></i> {{ 'profile.save_info' | translate }}
                    </button>
                  </div>
                </form>

                <!-- LIVE PROFILE CARD PREVIEW -->
                <div class="profile-card-preview">
                  <h4 class="preview-title">
                    <i class="fa-solid fa-id-card text-gold"></i>
                    កាតប្រវត្តិរូបសង្ខេប (Live Card Preview)
                  </h4>
                  <div class="host-identity-card">
                    <div class="host-avatar-ring">
                      @if (isPresetAvatar(currentUser()?.avatarUrl)) {
                        <div class="avatar-preset-sm" [style.background]="getPresetAvatar(currentUser()?.avatarUrl)?.bgGradient">
                          <i class="fa-solid" [ngClass]="getPresetAvatar(currentUser()?.avatarUrl)?.icon || 'fa-user'"></i>
                        </div>
                      } @else if (currentUser()?.avatarUrl) {
                        <img [src]="currentUser()!.avatarUrl" alt="Avatar" class="avatar-img-sm" />
                      } @else {
                        <div class="avatar-initials-sm">{{ getUserInitials() }}</div>
                      }
                    </div>
                    <div class="host-details">
                      <div class="host-name-row">
                        <strong class="host-name">{{ editName || currentUser()?.name }}</strong>
                        <span class="host-role-pill">{{ getRoleLabel(editRole) }}</span>
                      </div>
                      @if (editPartnerName) {
                        <p class="host-partner">
                          <i class="fa-solid fa-heart text-danger"></i> &amp; {{ editPartnerName }}
                        </p>
                      }
                      <p class="host-location">
                        <i class="fa-solid fa-map-pin"></i> {{ editLocation || 'កម្ពុជា' }}
                      </p>
                      <p class="host-bio-preview">
                        "{{ editBio || 'រីករាយស្វាគមន៍ភ្ញៀវកិត្តិយសទាំងអស់!' }}"
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            }

            <!-- ============================================ -->
            <!-- TAB 2: SUBSCRIPTION & EVENT HUB -->
            <!-- ============================================ -->
            @if (activeTab() === 'subscription') {
              <div class="tab-subscription-layout">
                <!-- PLAN OVERVIEW & UPGRADE BANNER -->
                <div class="plan-hero-banner" [ngClass]="currentUser()?.tier === 'premium' ? 'plan-vip' : 'plan-free-banner'">
                  <div class="plan-hero-text">
                    <div class="plan-badge-lead">
                      <i class="fa-solid" [ngClass]="currentUser()?.tier === 'premium' ? 'fa-crown text-gold' : 'fa-certificate'"></i>
                      <span>{{ currentUser()?.tier === 'premium' ? 'VIP Unlimited Plan' : 'Free Starter Plan' }}</span>
                    </div>
                    <h3 class="plan-headline">
                      {{ currentUser()?.tier === 'premium' ? 'អ្នកកំពុងប្រើប្រាស់គម្រោង VIP គ្មានដែនកំណត់' : 'បង្កើតកម្មវិធីមង្គលការ ឬភ្ជាប់ពាក្យរហូតដល់ ៣ កម្មវិធី' }}
                    </h3>
                    <p class="plan-subline">
                      {{ currentUser()?.tier === 'premium' ? 'រីករាយជាមួយគ្រប់មុខងារប្រណិតៗ គំរូធៀបការប្រពៃណីខ្មែរ និងការស្រង់ចំណងដៃស្វ័យប្រវត្តិ!' : 'ដំឡើងគម្រោង VIP ដើម្បីបង្កើតកម្មវិធីមិនកំណត់ និងប្រើប្រាស់មុខងារពេញលេញ!' }}
                    </p>
                  </div>

                  <div class="plan-hero-cta">
                    @if (currentUser()?.tier !== 'premium') {
                      <button type="button" class="btn btn-gold btn-lg" (click)="upgradeToVip()">
                        <i class="fa-solid fa-crown"></i>
                        {{ 'profile.upgrade_vip_btn' | translate }}
                      </button>
                    } @else {
                      <div class="vip-status-box">
                        <span class="vip-active-chip"><i class="fa-solid fa-circle-check"></i> VIP ពេញមួយជីវិត</span>
                        <button type="button" class="btn btn-sm btn-outline-secondary" (click)="downgradeToFree()">
                          {{ 'profile.downgrade_free_btn' | translate }}
                        </button>
                      </div>
                    }
                  </div>
                </div>

                <!-- FEATURES COMPARISON LIST -->
                <div class="features-checklist-card">
                  <h4 class="features-title">
                    <i class="fa-solid fa-circle-check text-gold"></i>
                    {{ 'profile.plan_features_included' | translate }}
                  </h4>
                  <div class="features-grid">
                    <div class="feature-item active">
                      <i class="fa-solid fa-check"></i>
                      <span>{{ currentUser()?.tier === 'premium' ? ('profile.feature_events_vip' | translate) : ('profile.feature_events_free' | translate) }}</span>
                    </div>
                    <div class="feature-item active">
                      <i class="fa-solid fa-check"></i>
                      <span>{{ 'profile.feature_templates' | translate }}</span>
                    </div>
                    <div class="feature-item active">
                      <i class="fa-solid fa-check"></i>
                      <span>{{ 'profile.feature_music' | translate }}</span>
                    </div>
                    <div class="feature-item active">
                      <i class="fa-solid fa-check"></i>
                      <span>{{ 'profile.feature_khqr' | translate }}</span>
                    </div>
                    <div class="feature-item" [class.active]="currentUser()?.tier === 'premium'">
                      <i class="fa-solid" [ngClass]="currentUser()?.tier === 'premium' ? 'fa-check' : 'fa-lock'"></i>
                      <span>{{ 'profile.feature_support' | translate }}</span>
                    </div>
                  </div>
                </div>

                <!-- MY EVENTS LIST -->
                <div class="my-events-section">
                  <div class="section-title-row">
                    <h4>
                      <i class="fa-solid fa-calendar-days text-gold"></i>
                      {{ 'profile.my_events_title' | translate }} ({{ planService.plans().length }})
                    </h4>
                    <a routerLink="/plans" class="btn btn-sm btn-primary">
                      <i class="fa-solid fa-plus"></i>
                      {{ 'profile.create_new_event' | translate }}
                    </a>
                  </div>

                  <div class="events-cards-grid">
                    @for (plan of planService.plans(); track plan.id) {
                      <div class="event-mini-card" [class.active-plan-card]="plan.id === planService.activePlanId()">
                        <div class="event-mini-header">
                          <span class="event-type-pill">
                            <i class="fa-solid fa-ring"></i>
                            {{ plan.eventType === 'engagement' ? 'ពិធីភ្ជាប់ពាក្យ' : 'ពិធីអាពាហ៍ពិពាហ៍' }}
                          </span>
                          @if (plan.id === planService.activePlanId()) {
                            <span class="active-badge"><i class="fa-solid fa-circle-dot"></i> សកម្ម</span>
                          }
                        </div>

                        <h5 class="event-mini-title">{{ plan.title }}</h5>

                        <div class="event-mini-meta">
                          <p><i class="fa-solid fa-calendar"></i> {{ plan.date }} ({{ plan.time || '08:00' }})</p>
                          <p class="truncate-line"><i class="fa-solid fa-location-dot"></i> {{ plan.location }}</p>
                          @if (plan.targetBudgetUSD) {
                            <p><i class="fa-solid fa-dollar-sign text-gold"></i> ថវិកា៖ \${{ plan.targetBudgetUSD | number }}</p>
                          }
                        </div>

                        <div class="event-mini-actions">
                          <a [routerLink]="['/plans', plan.id]" class="btn btn-sm btn-outline-primary">
                            <i class="fa-solid fa-sliders"></i> {{ 'profile.manage_event' | translate }}
                          </a>
                          <a [routerLink]="['/plans', plan.id, 'invitation']" target="_blank" class="btn btn-sm btn-light">
                            <i class="fa-solid fa-eye"></i> {{ 'profile.view_invitation' | translate }}
                          </a>
                        </div>
                      </div>
                    }
                  </div>
                </div>
              </div>
            }

            <!-- ============================================ -->
            <!-- TAB 3: SECURITY, PASSWORDS & SOCIAL LOGINS  -->
            <!-- ============================================ -->
            @if (activeTab() === 'security') {
              <div class="tab-security-layout">
                <!-- Change Password Form -->
                <div class="security-card">
                  <h4 class="card-inner-title">
                    <i class="fa-solid fa-key text-gold"></i>
                    {{ 'profile.tab_password' | translate }}
                  </h4>

                  <form (submit)="onChangePassword($event)" class="profile-form">
                    <div class="form-group">
                      <label><i class="fa-solid fa-lock"></i> {{ 'profile.current_pass' | translate }}</label>
                      <div class="password-input-wrap">
                        <input
                          [type]="showCurrentPass() ? 'text' : 'password'"
                          [(ngModel)]="currentPass"
                          name="currentPass"
                          required
                          placeholder="••••••••"
                        />
                        <button type="button" class="btn-toggle-eye" (click)="showCurrentPass.set(!showCurrentPass())">
                          <i class="fa-solid" [ngClass]="showCurrentPass() ? 'fa-eye-slash' : 'fa-eye'"></i>
                        </button>
                      </div>
                    </div>

                    <div class="form-group">
                      <label><i class="fa-solid fa-key"></i> {{ 'profile.new_pass' | translate }}</label>
                      <div class="password-input-wrap">
                        <input
                          [type]="showNewPass() ? 'text' : 'password'"
                          [(ngModel)]="newPass"
                          name="newPass"
                          required
                          placeholder="យ៉ាងហោចណាស់ ៦ តួអក្សរ"
                          (input)="updatePasswordStrength()"
                        />
                        <button type="button" class="btn-toggle-eye" (click)="showNewPass.set(!showNewPass())">
                          <i class="fa-solid" [ngClass]="showNewPass() ? 'fa-eye-slash' : 'fa-eye'"></i>
                        </button>
                      </div>

                      <!-- Password Strength Meter -->
                      @if (newPass) {
                        <div class="strength-meter">
                          <div class="strength-bar-track">
                            <div class="strength-bar-fill" [style.width]="passwordStrength().score + '%'" [style.background]="passwordStrength().color"></div>
                          </div>
                          <span class="strength-label" [style.color]="passwordStrength().color">
                            {{ translationService.isKhmer() ? passwordStrength().labelKm : passwordStrength().labelEn }}
                          </span>
                        </div>
                      }
                    </div>

                    <div class="form-group">
                      <label><i class="fa-solid fa-check-double"></i> {{ 'profile.confirm_pass' | translate }}</label>
                      <div class="password-input-wrap">
                        <input
                          [type]="showConfirmPass() ? 'text' : 'password'"
                          [(ngModel)]="confirmPass"
                          name="confirmPass"
                          required
                          placeholder="••••••••"
                        />
                        <button type="button" class="btn-toggle-eye" (click)="showConfirmPass.set(!showConfirmPass())">
                          <i class="fa-solid" [ngClass]="showConfirmPass() ? 'fa-eye-slash' : 'fa-eye'"></i>
                        </button>
                      </div>
                      @if (confirmPass && newPass !== confirmPass) {
                        <small class="text-danger"><i class="fa-solid fa-triangle-exclamation"></i> ពាក្យសម្ងាត់ផ្ទៀងផ្ទាត់មិនត្រូវគ្នាទេ</small>
                      }
                    </div>

                    <div class="form-actions">
                      <button type="submit" class="btn btn-primary" [disabled]="!currentPass || !newPass || newPass !== confirmPass">
                        <i class="fa-solid fa-shield-halved"></i> {{ 'profile.save_pass' | translate }}
                      </button>
                    </div>
                  </form>
                </div>

                <!-- Connected Accounts & Active Sessions -->
                <div class="security-side-column">
                  <!-- Connected Accounts -->
                  <div class="security-card">
                    <h4 class="card-inner-title">
                      <i class="fa-solid fa-link text-gold"></i>
                      {{ 'profile.connected_accounts' | translate }}
                    </h4>

                    <div class="connected-accounts-list">
                      <!-- Email/Password -->
                      <div class="account-item">
                        <div class="acc-icon-box email-icon"><i class="fa-solid fa-envelope"></i></div>
                        <div class="acc-info">
                          <strong>{{ 'profile.account_email' | translate }}</strong>
                          <small>{{ currentUser()?.email }}</small>
                        </div>
                        <span class="badge-connected"><i class="fa-solid fa-check"></i> {{ 'profile.connected' | translate }}</span>
                      </div>

                      <!-- Google Account -->
                      <div class="account-item">
                        <div class="acc-icon-box google-icon"><i class="fa-brands fa-google"></i></div>
                        <div class="acc-info">
                          <strong>{{ 'profile.account_google' | translate }}</strong>
                          <small>{{ currentUser()?.provider === 'google' ? currentUser()?.email : 'heng.google@gmail.com' }}</small>
                        </div>
                        @if (currentUser()?.provider === 'google') {
                          <span class="badge-connected"><i class="fa-solid fa-check"></i> {{ 'profile.connected' | translate }}</span>
                        } @else {
                          <button type="button" class="btn btn-xs btn-outline-primary" (click)="connectGoogle()">
                            {{ 'profile.connect_action' | translate }}
                          </button>
                        }
                      </div>

                      <!-- Telegram Account -->
                      <div class="account-item">
                        <div class="acc-icon-box telegram-icon"><i class="fa-brands fa-telegram"></i></div>
                        <div class="acc-info">
                          <strong>{{ 'profile.account_telegram' | translate }}</strong>
                          <small>{{ currentUser()?.telegramUsername ? ('@' + currentUser()?.telegramUsername) : 'មិនទាន់ភ្ជាប់' }}</small>
                        </div>
                        @if (currentUser()?.telegramUsername) {
                          <span class="badge-connected"><i class="fa-solid fa-check"></i> {{ 'profile.connected' | translate }}</span>
                        } @else {
                          <button type="button" class="btn btn-xs btn-outline-primary" (click)="connectTelegram()">
                            {{ 'profile.connect_action' | translate }}
                          </button>
                        }
                      </div>
                    </div>
                  </div>

                  <!-- Active Sessions -->
                  <div class="security-card">
                    <h4 class="card-inner-title">
                      <i class="fa-solid fa-laptop text-gold"></i>
                      {{ 'profile.sessions_title' | translate }}
                    </h4>
                    <div class="session-item active">
                      <div class="session-icon"><i class="fa-solid fa-display"></i></div>
                      <div class="session-info">
                        <strong>{{ 'profile.current_device' | translate }}</strong>
                        <small>IP: 103.20.xxx.xxx • រាជធានីភ្នំពេញ, កម្ពុជា</small>
                      </div>
                      <span class="session-active-pill"><i class="fa-solid fa-circle"></i> {{ 'profile.active_now' | translate }}</span>
                    </div>
                  </div>
                </div>
              </div>
            }

            <!-- ============================================ -->
            <!-- TAB 4: PREFERENCES & APP SETTINGS           -->
            <!-- ============================================ -->
            @if (activeTab() === 'preferences') {
              <div class="tab-preferences-layout">
                <form (submit)="onSavePreferences($event)" class="preferences-form">
                  <!-- Language Selection -->
                  <div class="pref-card">
                    <div class="pref-info">
                      <label><i class="fa-solid fa-language text-gold"></i> {{ 'profile.pref_language' | translate }}</label>
                      <small>ជ្រើសរើសភាសាសម្រាប់ប្រើប្រាស់ក្នុងផ្ទាំងគ្រប់គ្រង</small>
                    </div>
                    <div class="lang-switch-group">
                      <button
                        type="button"
                        class="lang-choice-btn"
                        [class.active]="translationService.currentLang() === 'km'"
                        (click)="selectLanguage('km')"
                      >
                        <span class="flag-icon">🇰🇭</span> ភាសាខ្មែរ (Khmer)
                      </button>
                      <button
                        type="button"
                        class="lang-choice-btn"
                        [class.active]="translationService.currentLang() === 'en'"
                        (click)="selectLanguage('en')"
                      >
                        <span class="flag-icon">🇬🇧</span> English
                      </button>
                    </div>
                  </div>

                  <!-- Currency Preference -->
                  <div class="pref-card">
                    <div class="pref-info">
                      <label><i class="fa-solid fa-money-bill-wave text-gold"></i> {{ 'profile.pref_currency' | translate }}</label>
                      <small>រូបិយប័ណ្ណបង្ហាញលើតារាងថវិកា និងសៀវភៅចំណងដៃ</small>
                    </div>
                    <div class="currency-switch-group">
                      <button
                        type="button"
                        class="curr-btn"
                        [class.active]="prefCurrency === 'USD'"
                        (click)="prefCurrency = 'USD'"
                      >
                        <i class="fa-solid fa-dollar-sign"></i> USD (\$)
                      </button>
                      <button
                        type="button"
                        class="curr-btn"
                        [class.active]="prefCurrency === 'KHR'"
                        (click)="prefCurrency = 'KHR'"
                      >
                        <span class="riel-symbol">៛</span> KHR (រៀល)
                      </button>
                    </div>
                  </div>

                  <!-- Notifications Switches -->
                  <div class="pref-card">
                    <div class="pref-info">
                      <label><i class="fa-brands fa-telegram text-gold"></i> {{ 'profile.pref_telegram_notif' | translate }}</label>
                      <small>ទទួលសាររំលឹកពេលមានភ្ញៀវចុះឈ្មោះចូលរួម ឬផ្ញើចំណងដៃ KHQR ភ្លាមៗ</small>
                    </div>
                    <label class="switch-toggle">
                      <input type="checkbox" [(ngModel)]="prefTelegramNotif" name="prefTelegramNotif" />
                      <span class="slider"></span>
                    </label>
                  </div>

                  <div class="pref-card">
                    <div class="pref-info">
                      <label><i class="fa-solid fa-comment-sms text-gold"></i> {{ 'profile.pref_sms_notif' | translate }}</label>
                      <small>ទទួលសារ SMS សំខាន់ៗពីប្រព័ន្ធ</small>
                    </div>
                    <label class="switch-toggle">
                      <input type="checkbox" [(ngModel)]="prefSmsNotif" name="prefSmsNotif" />
                      <span class="slider"></span>
                    </label>
                  </div>

                  <div class="pref-card">
                    <div class="pref-info">
                      <label><i class="fa-solid fa-volume-high text-gold"></i> {{ 'profile.pref_sound' | translate }}</label>
                      <small>បន្លឺសំឡេងនៅពេលចុចប៊ូតុង ឬរក្សាទុកទិន្នន័យ</small>
                    </div>
                    <label class="switch-toggle">
                      <input type="checkbox" [(ngModel)]="prefSoundEffects" name="prefSoundEffects" />
                      <span class="slider"></span>
                    </label>
                  </div>

                  <div class="pref-card">
                    <div class="pref-info">
                      <label><i class="fa-solid fa-music text-gold"></i> {{ 'profile.pref_music' | translate }}</label>
                      <small>ចាក់ភ្លេងពិធីការស្វ័យប្រវត្តិកាលណាភ្ញៀវបើកធៀបការ</small>
                    </div>
                    <label class="switch-toggle">
                      <input type="checkbox" [(ngModel)]="prefAutoPlayMusic" name="prefAutoPlayMusic" />
                      <span class="slider"></span>
                    </label>
                  </div>

                  <div class="form-actions">
                    <button type="submit" class="btn btn-primary">
                      <i class="fa-solid fa-floppy-disk"></i> {{ 'profile.save_preferences' | translate }}
                    </button>
                  </div>
                </form>
              </div>
            }

            <!-- ============================================ -->
            <!-- TAB 5: ACTIVITY TIMELINE & DATA BACKUP       -->
            <!-- ============================================ -->
            @if (activeTab() === 'activity') {
              <div class="tab-activity-layout">
                <!-- Activity Timeline -->
                <div class="activity-timeline-card">
                  <h4 class="card-inner-title">
                    <i class="fa-solid fa-clock-rotate-left text-gold"></i>
                    {{ 'profile.activity_title' | translate }}
                  </h4>

                  <div class="timeline-container">
                    @for (act of activityLog; track act.id) {
                      <div class="timeline-item">
                        <div class="timeline-marker" [ngClass]="act.type">
                          <i class="fa-solid" [ngClass]="act.icon"></i>
                        </div>
                        <div class="timeline-content">
                          <div class="timeline-header">
                            <strong class="timeline-title">{{ act.title }}</strong>
                            <small class="timeline-time">{{ act.time }}</small>
                          </div>
                          <p class="timeline-desc">{{ act.desc }}</p>
                        </div>
                      </div>
                    }
                  </div>
                </div>

                <!-- Data Export & Danger Zone -->
                <div class="data-management-column">
                  <!-- Export JSON Backup -->
                  <div class="backup-card">
                    <div class="backup-icon-box">
                      <i class="fa-solid fa-file-arrow-down"></i>
                    </div>
                    <div class="backup-text">
                      <h4>{{ 'profile.export_data' | translate }}</h4>
                      <p>{{ 'profile.export_hint' | translate }}</p>
                    </div>
                    <button type="button" class="btn btn-primary" (click)="exportDataBackup()">
                      <i class="fa-solid fa-download"></i> ទាញយក JSON
                    </button>
                  </div>

                  <!-- Danger Zone -->
                  <div class="danger-zone-card">
                    <h4 class="danger-title">
                      <i class="fa-solid fa-triangle-exclamation"></i>
                      {{ 'profile.danger_zone' | translate }}
                    </h4>

                    <div class="danger-action-row">
                      <div class="danger-text">
                        <strong>{{ 'profile.reset_demo' | translate }}</strong>
                        <small>{{ 'profile.reset_hint' | translate }}</small>
                      </div>
                      <button type="button" class="btn btn-sm btn-outline-danger" (click)="onResetDemoData()">
                        <i class="fa-solid fa-rotate-left"></i> កំណត់ឡើងវិញ
                      </button>
                    </div>

                    <div class="danger-action-row">
                      <div class="danger-text">
                        <strong>{{ 'profile.logout' | translate }}</strong>
                        <small>ចាកចេញពីគណនីបច្ចុប្បន្នលើឧបករណ៍នេះ</small>
                      </div>
                      <button type="button" class="btn btn-sm btn-danger" (click)="onLogout()">
                        <i class="fa-solid fa-arrow-right-from-bracket"></i> {{ 'profile.logout' | translate }}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            }

          </div>
        </div>

      </div>
    </div>
  `,
  styles: [`
    .profile-page {
      width: 100%;
      margin: 0;
      padding: 24px 32px 64px;
    }

    .profile-container {
      display: flex;
      flex-direction: column;
      gap: 24px;
    }

    /* 1. ROYAL HERO BANNER & PROFILE HEADER */
    .profile-hero-card {
      position: relative;
      overflow: hidden;
      padding: 0;
      border: 1px solid rgba(245, 184, 15, 0.35);
      border-radius: var(--radius-md);
      box-shadow: 0 8px 30px rgba(0, 0, 0, 0.08);
      background: #ffffff;
    }

    .hero-banner {
      height: 120px;
      background: linear-gradient(135deg, #380710 0%, #681020 50%, #1f0409 100%);
      position: relative;
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      padding: 16px 24px;
    }

    .banner-overlay {
      position: absolute;
      inset: 0;
      background: radial-gradient(circle at 80% 20%, rgba(245, 184, 15, 0.25) 0%, transparent 60%);
      pointer-events: none;
    }

    .banner-badge-group {
      position: relative;
      z-index: 2;
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }

    .banner-chip {
      background: rgba(255, 255, 255, 0.15);
      backdrop-filter: blur(8px);
      border: 1px solid rgba(245, 184, 15, 0.4);
      color: #fff;
      font-size: var(--fs-sm);
      font-weight: 600;
      padding: 4px 12px;
      border-radius: 20px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .user-id-chip {
      background: rgba(0, 0, 0, 0.3);
      border: 1px solid rgba(255, 255, 255, 0.2);
      color: #f1f5f9;
      font-size: var(--fs-xs);
      padding: 4px 10px;
      border-radius: 20px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: all 0.2s ease;
    }
    .user-id-chip:hover {
      background: rgba(245, 184, 15, 0.3);
      border-color: #f5b80f;
    }

    .hero-main-content {
      padding: 0 28px 24px;
      position: relative;
      margin-top: -50px;
    }

    .hero-identity-row {
      display: flex;
      align-items: flex-start;
      gap: 24px;
      flex-wrap: wrap;
      margin-bottom: 24px;
      padding-bottom: 24px;
      border-bottom: 1px solid #e2e8f0;
    }

    /* Avatar Box & Controls */
    .avatar-box {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }

    .avatar-circle {
      position: relative;
      width: 104px;
      height: 104px;
      border-radius: 50%;
      border: 4px solid #ffffff;
      box-shadow: 0 6px 20px rgba(245, 184, 15, 0.45), 0 0 0 2px #f5b80f;
      background: #f8fafc;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: visible;
    }

    .avatar-img {
      width: 100%;
      height: 100%;
      border-radius: 50%;
      object-fit: cover;
    }

    .avatar-preset {
      width: 100%;
      height: 100%;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--fs-3xl);
      color: #ffffff;
    }

    .avatar-initials {
      font-family: var(--font-muol);
      font-size: var(--fs-3xl);
      color: #380710;
    }

    .upload-badge {
      position: absolute;
      bottom: -2px;
      right: -2px;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: #f5b80f;
      color: #380710;
      border: 2px solid #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--fs-sm);
      cursor: pointer;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);
      transition: transform 0.2s ease, background 0.2s ease;
    }
    .upload-badge:hover {
      transform: scale(1.15);
      background: #ffd043;
    }

    .avatar-controls {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .btn-avatar-control {
      width: 26px;
      height: 26px;
      border-radius: 50%;
      background: #f1f5f9;
      color: #475569;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: var(--fs-xs);
      transition: all 0.2s ease;
    }
    .btn-avatar-control:hover {
      background: #e2e8f0;
      color: #1e293b;
    }
    .btn-avatar-control.danger:hover {
      background: #fee2e2;
      color: #dc2626;
    }

    /* Preset Picker Dropdown / Box */
    .preset-picker-card {
      background: #ffffff;
      border: 1px solid rgba(245, 184, 15, 0.4);
      border-radius: 12px;
      padding: 16px;
      margin-bottom: 20px;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.08);
      animation: fadeIn 0.2s ease-out;
    }

    .preset-picker-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
      font-weight: 600;
      color: #1e293b;
    }

    .btn-close-sm {
      font-size: var(--fs-lg);
      color: #94a3b8;
      line-height: 1;
    }
    .btn-close-sm:hover { color: #1e293b; }

    .preset-items-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
      gap: 10px;
    }

    .preset-item-btn {
      padding: 10px;
      border-radius: 10px;
      border: 2px solid transparent;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      cursor: pointer;
      transition: all 0.2s ease;
      font-size: var(--fs-lg);
    }
    .preset-item-btn:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    }
    .preset-item-btn.selected {
      border-color: #f5b80f;
      box-shadow: 0 0 0 3px rgba(245, 184, 15, 0.4);
    }
    .preset-label {
      font-size: var(--fs-xs);
      font-weight: 600;
    }

    /* User Meta Box */
    .user-meta-box {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 8px;
      /* 50px clears the overlap with the banner, +16px breathing room below it */
      padding-top: 66px;
    }

    .name-tier-row {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }

    .user-display-name {
      font-size: var(--fs-2xl);
      color: #1e293b;
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }

    .verified-icon {
      color: #0284c7;
      font-size: var(--fs-md);
    }

    .role-badge {
      background: rgba(56, 7, 16, 0.08);
      color: #7a1523;
      border: 1px solid rgba(122, 21, 35, 0.2);
      font-size: var(--fs-sm);
      font-weight: 600;
      padding: 4px 10px;
      border-radius: 20px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .tier-badge {
      font-size: var(--fs-sm);
      font-weight: 700;
      padding: 4px 12px;
      border-radius: 20px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .badge-gold {
      background: linear-gradient(135deg, #ffe082 0%, #f5b80f 60%, #b45309 100%);
      color: #380710;
      box-shadow: 0 2px 10px rgba(245, 184, 15, 0.35);
    }

    .badge-free {
      background: #e2e8f0;
      color: #475569;
    }

    .user-bio {
      font-size: var(--fs-base);
      color: #475569;
      line-height: 1.5;
      font-style: italic;
    }

    .quote-icon {
      color: #f5b80f;
      margin-right: 4px;
    }

    .meta-chips-row {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      margin-top: 4px;
    }

    .meta-chip {
      font-size: var(--fs-sm);
      color: #64748b;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      padding: 4px 10px;
      border-radius: 16px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .tg-chip {
      color: #0284c7;
      border-color: rgba(2, 132, 199, 0.3);
      background: #e0f2fe;
      transition: all 0.2s ease;
    }
    .tg-chip:hover {
      background: #bae6fd;
    }

    /* Hero Actions Box */
    .hero-actions-box {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 10px;
      padding-top: 66px;
    }

    .btn-gold {
      background: linear-gradient(135deg, #ffe082 0%, #f5b80f 60%, #d97706 100%);
      color: #380710;
      font-weight: 700;
      border: 1px solid rgba(245, 184, 15, 0.6);
      box-shadow: 0 4px 14px rgba(245, 184, 15, 0.35);
      border-radius: 8px;
      padding: 10px 18px;
      transition: all 0.2s ease;
    }
    .btn-gold:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 18px rgba(245, 184, 15, 0.45);
    }

    .btn-outline-gold {
      background: rgba(245, 184, 15, 0.1);
      border: 1px solid #f5b80f;
      color: #b45309;
      font-weight: 600;
      padding: 8px 16px;
      border-radius: 8px;
    }

    .hero-sub-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .btn-light {
      border: 1px solid #e2e8f0;
      color: #475569;
      background: #fff;
    }
    .btn-light:hover {
      background: #f8fafc;
      border-color: #cbd5e1;
      color: #0f172a;
    }

    .btn-danger-outline {
      border: 1px solid #fee2e2;
      color: #dc2626;
      background: #fff;
    }
    .btn-danger-outline:hover {
      background: #fef2f2;
      border-color: #fca5a5;
    }

    /* Metrics Grid */
    .profile-metrics-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 16px;
    }

    .metric-item {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: var(--radius-sm);
      padding: 14px 16px;
      display: flex;
      align-items: center;
      gap: 14px;
      transition: all 0.2s ease;
    }
    .metric-item:hover {
      border-color: rgba(245, 184, 15, 0.4);
      background: #ffffff;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
    }

    .metric-icon {
      width: 44px;
      height: 44px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--fs-lg);
      flex-shrink: 0;
    }

    .metric-icon.blue { background: #e0f2fe; color: #0284c7; }
    .metric-icon.green { background: #dcfce7; color: #16a34a; }
    .metric-icon.burgundy { background: #fee2e2; color: #9e1c2e; }
    .metric-icon.gold { background: rgba(245, 184, 15, 0.2); color: #b45309; }

    .metric-text {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-width: 0;
    }

    .m-label {
      font-size: var(--fs-xs);
      color: #64748b;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .m-value {
      font-size: var(--fs-base);
      color: #0f172a;
    }

    .progress-bar-wrap {
      width: 100%;
      height: 5px;
      background: #e2e8f0;
      border-radius: 4px;
      margin-top: 6px;
      overflow: hidden;
    }

    .progress-fill {
      height: 100%;
      background: linear-gradient(90deg, #16a34a, #f5b80f);
      border-radius: 4px;
      transition: width 0.3s ease;
    }

    .countdown-glow {
      color: #7a1523;
      font-weight: 700;
    }

    /* 2. TABS CONTAINER */
    .profile-tabs-card {
      padding: 24px;
    }

    .tab-nav-row {
      display: flex;
      gap: 6px;
      border-bottom: 2px solid #e2e8f0;
      margin-bottom: 20px;
      overflow-x: auto;
      scrollbar-width: none;
    }
    .tab-nav-row::-webkit-scrollbar { display: none; }

    .p-tab {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 12px 18px;
      font-weight: 600;
      color: #64748b;
      border-bottom: 3px solid transparent;
      margin-bottom: -2px;
      white-space: nowrap;
      transition: all 0.2s ease;
      font-size: var(--fs-sm);
    }

    .p-tab:hover {
      color: #1e293b;
    }

    .p-tab.active {
      color: #b45309;
      border-bottom-color: #f5b80f;
    }

    /* Feedback Alerts */
    .feedback-alert {
      padding: 12px 18px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 20px;
      font-size: var(--fs-sm);
      animation: fadeIn 0.2s ease-out;
    }

    .alert-error {
      background: #fee2e2;
      color: #991b1b;
      border: 1px solid #f87171;
    }

    .alert-success {
      background: #dcfce7;
      color: #14532d;
      border: 1px solid #86efac;
    }

    /* Tab 1 Layout: Info & Live Preview */
    .tab-info-layout {
      display: grid;
      grid-template-columns: 1.3fr 1fr;
      gap: 32px;
      align-items: flex-start;
    }

    .profile-form {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .form-row-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .form-group label {
      font-size: var(--fs-sm);
      font-weight: 600;
      color: #334155;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .form-group input,
    .form-group select,
    .form-group textarea {
      padding: 10px 14px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font-size: var(--fs-base);
      outline: none;
      background: #ffffff;
      transition: border-color 0.2s ease, box-shadow 0.2s ease;
    }

    .form-group input:focus,
    .form-group select:focus,
    .form-group textarea:focus {
      border-color: #f5b80f;
      box-shadow: 0 0 0 3px rgba(245, 184, 15, 0.2);
    }

    .input-with-prefix {
      display: flex;
      align-items: center;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      overflow: hidden;
      background: #fff;
    }
    .input-prefix {
      padding: 0 10px;
      background: #f1f5f9;
      color: #64748b;
      font-weight: 600;
      height: 100%;
      display: flex;
      align-items: center;
    }
    .input-with-prefix input {
      border: none;
      flex: 1;
      padding: 10px;
    }
    .input-with-prefix:focus-within {
      border-color: #f5b80f;
      box-shadow: 0 0 0 3px rgba(245, 184, 15, 0.2);
    }

    .disabled-input-wrap {
      position: relative;
    }
    .disabled-input {
      background: #f8fafc !important;
      color: #64748b !important;
      cursor: not-allowed;
      width: 100%;
    }
    .locked-badge {
      position: absolute;
      right: 12px;
      top: 50%;
      transform: translateY(-50%);
      font-size: var(--fs-xs);
      color: #16a34a;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    .hint {
      font-size: var(--fs-xs);
      color: #94a3b8;
    }

    /* Live Profile Card Preview */
    .profile-card-preview {
      background: #f8fafc;
      border: 1px dashed rgba(245, 184, 15, 0.6);
      border-radius: 12px;
      padding: 20px;
    }

    .preview-title {
      font-size: var(--fs-sm);
      color: #334155;
      margin-bottom: 16px;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .host-identity-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 18px;
      display: flex;
      gap: 16px;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
    }

    .host-avatar-ring {
      width: 60px;
      height: 60px;
      border-radius: 50%;
      border: 2px solid #f5b80f;
      box-shadow: 0 2px 10px rgba(245, 184, 15, 0.3);
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      flex-shrink: 0;
    }

    .avatar-img-sm {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .avatar-preset-sm {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--fs-xl);
      color: #fff;
    }

    .avatar-initials-sm {
      font-family: var(--font-muol);
      font-size: var(--fs-lg);
      color: #380710;
    }

    .host-details {
      display: flex;
      flex-direction: column;
      gap: 4px;
      flex: 1;
    }

    .host-name-row {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .host-name {
      font-size: var(--fs-md);
      color: #1e293b;
    }

    .host-role-pill {
      font-size: var(--fs-xs);
      background: #f1f5f9;
      color: #475569;
      padding: 2px 8px;
      border-radius: 12px;
    }

    .host-partner, .host-location {
      font-size: var(--fs-sm);
      color: #64748b;
    }

    .host-bio-preview {
      font-size: var(--fs-sm);
      color: #334155;
      font-style: italic;
      margin-top: 6px;
      line-height: 1.4;
    }

    /* Tab 2: Subscription Layout */
    .tab-subscription-layout {
      display: flex;
      flex-direction: column;
      gap: 24px;
    }

    .plan-hero-banner {
      border-radius: 14px;
      padding: 24px 28px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 20px;
      flex-wrap: wrap;
    }

    .plan-vip {
      background: linear-gradient(135deg, #2b060d 0%, #4a0c16 50%, #200408 100%);
      color: #ffffff;
      border: 1px solid rgba(245, 184, 15, 0.4);
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.15);
    }
    .plan-vip .plan-headline { color: #ffe082; }
    .plan-vip .plan-subline { color: #f1f5f9; }

    .plan-free-banner {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
    }

    .plan-badge-lead {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: var(--fs-sm);
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 6px;
    }

    .plan-headline {
      font-size: var(--fs-lg);
      margin-bottom: 6px;
    }

    .plan-subline {
      font-size: var(--fs-sm);
      color: #64748b;
      max-width: 650px;
    }

    .vip-status-box {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 8px;
    }

    .vip-active-chip {
      background: rgba(34, 197, 94, 0.2);
      color: #4ade80;
      border: 1px solid rgba(74, 222, 128, 0.4);
      padding: 6px 14px;
      border-radius: 20px;
      font-size: var(--fs-sm);
      font-weight: 600;
    }

    /* Features Checklist Card */
    .features-checklist-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 20px;
    }

    .features-title {
      font-size: var(--fs-base);
      color: #1e293b;
      margin-bottom: 14px;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .features-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 12px;
    }

    .feature-item {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: var(--fs-sm);
      color: #94a3b8;
    }
    .feature-item.active {
      color: #334155;
    }
    .feature-item.active i {
      color: #16a34a;
    }

    /* My Events Section */
    .my-events-section {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .section-title-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .section-title-row h4 {
      font-size: var(--fs-base);
      color: #1e293b;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .events-cards-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 16px;
    }

    .event-mini-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      transition: all 0.2s ease;
    }
    .event-mini-card:hover {
      border-color: rgba(245, 184, 15, 0.4);
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.06);
    }
    .event-mini-card.active-plan-card {
      border-color: #f5b80f;
      background: rgba(245, 184, 15, 0.03);
    }

    .event-mini-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .event-type-pill {
      font-size: var(--fs-xs);
      font-weight: 600;
      color: #7a1523;
      background: #fee2e2;
      padding: 3px 8px;
      border-radius: 12px;
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }

    .active-badge {
      font-size: var(--fs-xs);
      color: #16a34a;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    .event-mini-title {
      font-size: var(--fs-base);
      color: #1e293b;
      line-height: 1.4;
    }

    .event-mini-meta {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: var(--fs-sm);
      color: #64748b;
    }
    .truncate-line {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .event-mini-actions {
      display: flex;
      gap: 8px;
      margin-top: 4px;
    }
    .event-mini-actions .btn {
      flex: 1;
    }

    /* Tab 3: Security Layout */
    .tab-security-layout {
      display: grid;
      grid-template-columns: 1.2fr 1fr;
      gap: 28px;
      align-items: flex-start;
    }

    .security-card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 20px;
      margin-bottom: 20px;
    }

    .card-inner-title {
      font-size: var(--fs-base);
      color: #1e293b;
      margin-bottom: 16px;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .password-input-wrap {
      position: relative;
      display: flex;
      align-items: center;
    }
    .password-input-wrap input {
      width: 100%;
      padding-right: 40px;
    }
    .btn-toggle-eye {
      position: absolute;
      right: 12px;
      color: #94a3b8;
      font-size: var(--fs-sm);
    }
    .btn-toggle-eye:hover { color: #334155; }

    .strength-meter {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-top: 4px;
    }
    .strength-bar-track {
      flex: 1;
      height: 4px;
      background: #e2e8f0;
      border-radius: 2px;
      overflow: hidden;
    }
    .strength-bar-fill {
      height: 100%;
      transition: width 0.3s ease;
    }
    .strength-label {
      font-size: var(--fs-xs);
      font-weight: 600;
    }

    .connected-accounts-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .account-item {
      display: flex;
      align-items: center;
      gap: 12px;
      background: #ffffff;
      padding: 12px;
      border-radius: 8px;
      border: 1px solid #e2e8f0;
    }

    .acc-icon-box {
      width: 36px;
      height: 36px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--fs-md);
    }
    .email-icon { background: #fee2e2; color: #dc2626; }
    .google-icon { background: #fef3c7; color: #d97706; }
    .telegram-icon { background: #e0f2fe; color: #0284c7; }

    .acc-info {
      flex: 1;
      display: flex;
      flex-direction: column;
    }
    .acc-info strong { font-size: var(--fs-sm); color: #1e293b; }
    .acc-info small { font-size: var(--fs-sm); color: #64748b; }

    .badge-connected {
      font-size: var(--fs-xs);
      color: #16a34a;
      background: #dcfce7;
      padding: 4px 10px;
      border-radius: 20px;
      font-weight: 600;
    }

    .session-item {
      display: flex;
      align-items: center;
      gap: 12px;
      background: #ffffff;
      padding: 12px;
      border-radius: 8px;
      border: 1px solid #e2e8f0;
    }
    .session-icon {
      font-size: var(--fs-lg);
      color: #64748b;
    }
    .session-info {
      flex: 1;
      display: flex;
      flex-direction: column;
    }
    .session-info strong { font-size: var(--fs-sm); color: #1e293b; }
    .session-info small { font-size: var(--fs-xs); color: #64748b; }

    .session-active-pill {
      font-size: var(--fs-xs);
      color: #16a34a;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .session-active-pill i { font-size: 0.5rem; }

    /* Tab 4: Preferences Layout */
    .tab-preferences-layout {
      max-width: 750px;
    }

    .preferences-form {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .pref-card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 16px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      transition: all 0.2s ease;
    }
    .pref-card:hover {
      border-color: rgba(245, 184, 15, 0.4);
      background: #ffffff;
    }

    .pref-info {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .pref-info label {
      font-size: var(--fs-sm);
      font-weight: 600;
      color: #1e293b;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .pref-info small {
      font-size: var(--fs-sm);
      color: #64748b;
    }

    .lang-switch-group, .currency-switch-group {
      display: flex;
      gap: 8px;
    }

    .lang-choice-btn, .curr-btn {
      padding: 8px 14px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      background: #ffffff;
      font-size: var(--fs-sm);
      font-weight: 600;
      color: #475569;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: all 0.2s ease;
    }
    .lang-choice-btn:hover, .curr-btn:hover {
      border-color: #94a3b8;
    }
    .lang-choice-btn.active, .curr-btn.active {
      background: #380710;
      color: #f5b80f;
      border-color: #380710;
    }

    /* iOS-style Switch Toggle */
    .switch-toggle {
      position: relative;
      display: inline-block;
      width: 46px;
      height: 24px;
      flex-shrink: 0;
    }
    .switch-toggle input {
      opacity: 0;
      width: 0;
      height: 0;
    }
    .slider {
      position: absolute;
      cursor: pointer;
      inset: 0;
      background-color: #cbd5e1;
      border-radius: 24px;
      transition: 0.3s;
    }
    .slider:before {
      position: absolute;
      content: "";
      height: 18px;
      width: 18px;
      left: 3px;
      bottom: 3px;
      background-color: white;
      border-radius: 50%;
      transition: 0.3s;
    }
    input:checked + .slider {
      background-color: #16a34a;
    }
    input:checked + .slider:before {
      transform: translateX(22px);
    }

    /* Tab 5: Activity & Data Management Layout */
    .tab-activity-layout {
      display: grid;
      grid-template-columns: 1.2fr 1fr;
      gap: 28px;
      align-items: flex-start;
    }

    .activity-timeline-card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 20px;
    }

    .timeline-container {
      display: flex;
      flex-direction: column;
      gap: 16px;
      position: relative;
      padding-left: 20px;
    }
    .timeline-container::before {
      content: '';
      position: absolute;
      top: 8px;
      bottom: 8px;
      left: 6px;
      width: 2px;
      background: #e2e8f0;
    }

    .timeline-item {
      position: relative;
      display: flex;
      gap: 14px;
    }

    .timeline-marker {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--fs-xs);
      background: #fff;
      border: 2px solid #e2e8f0;
      position: absolute;
      left: -20px;
      z-index: 2;
    }
    .timeline-marker.blue { border-color: #0284c7; color: #0284c7; }
    .timeline-marker.green { border-color: #16a34a; color: #16a34a; }
    .timeline-marker.gold { border-color: #f5b80f; color: #b45309; }

    .timeline-content {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 10px 14px;
      flex: 1;
    }

    .timeline-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 4px;
    }
    .timeline-title { font-size: var(--fs-sm); color: #1e293b; }
    .timeline-time { font-size: var(--fs-xs); color: #94a3b8; }
    .timeline-desc { font-size: var(--fs-sm); color: #64748b; }

    /* Data Management & Danger Zone */
    .data-management-column {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .backup-card {
      background: #ffffff;
      border: 1px solid rgba(245, 184, 15, 0.4);
      border-radius: 12px;
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.04);
    }

    .backup-icon-box {
      width: 44px;
      height: 44px;
      border-radius: 10px;
      background: rgba(245, 184, 15, 0.15);
      color: #b45309;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--fs-xl);
    }

    .backup-text h4 { font-size: var(--fs-base); color: #1e293b; margin-bottom: 4px; }
    .backup-text p { font-size: var(--fs-sm); color: #64748b; }

    .danger-zone-card {
      background: #fff5f5;
      border: 1px solid #fecaca;
      border-radius: 12px;
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .danger-title {
      font-size: var(--fs-base);
      color: #991b1b;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .danger-action-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      padding-top: 10px;
      border-top: 1px solid #fee2e2;
    }

    .danger-text strong { display: block; font-size: var(--fs-sm); color: #1e293b; }
    .danger-text small { font-size: var(--fs-xs); color: #64748b; }

    /* Generic Utility Classes */
    .text-gold { color: #b45309; }
    .text-danger { color: #dc2626; }
    .text-success { color: #16a34a; }
    .text-muted { color: #64748b; }
    /* Hidden visually but still focusable, so the avatar upload works from the keyboard */
    .visually-hidden {
      position: absolute;
      width: 1px;
      height: 1px;
      margin: -1px;
      padding: 0;
      overflow: hidden;
      clip: rect(0 0 0 0);
      white-space: nowrap;
      border: 0;
    }
    .upload-badge:focus-within {
      outline: 2px solid #f5b80f;
      outline-offset: 2px;
    }

    /* Responsive Queries */
    @media (max-width: 1180px) {
      .profile-metrics-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 1024px) {
      .tab-info-layout,
      .tab-security-layout,
      .tab-activity-layout {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 768px) {
      .profile-page {
        padding: 16px 14px 60px;
      }
      .hero-banner {
        height: 116px;
        padding: 12px 16px;
      }
      .hero-main-content {
        padding: 0 16px 20px;
      }
      .hero-identity-row {
        flex-direction: column;
        align-items: center;
        text-align: center;
        gap: 16px;
      }
      .user-meta-box {
        padding-top: 0;
        align-items: center;
      }
      .name-tier-row {
        justify-content: center;
      }
      .meta-chips-row {
        justify-content: center;
      }
      .hero-actions-box {
        padding-top: 0;
        align-items: center;
        width: 100%;
      }
      .hero-actions-box .btn {
        width: 100%;
      }
      .hero-sub-actions {
        width: 100%;
        justify-content: center;
      }
      .form-row-2 {
        grid-template-columns: 1fr;
      }
      .profile-metrics-grid {
        grid-template-columns: 1fr;
      }
      .plan-hero-banner {
        flex-direction: column;
        align-items: flex-start;
      }
      .plan-hero-cta {
        width: 100%;
      }
      .plan-hero-cta .btn {
        width: 100%;
      }
      .danger-action-row {
        flex-direction: column;
        align-items: flex-start;
      }
      .danger-action-row .btn {
        width: 100%;
      }
      /* Tablets & phones: tabs become an even grid so every tab stays visible (no hidden sideways scroll) */
      .tab-nav-row {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        overflow: visible;
        gap: 8px;
        padding-bottom: 16px;
        margin-bottom: 16px;
        border-bottom: 1px solid #e2e8f0;
      }
      .p-tab {
        margin-bottom: 0;
        padding: 9px 12px;
        border: 1px solid #e2e8f0;
        border-radius: 10px;
        background: #fff;
        white-space: normal;
        line-height: 1.4;
        text-align: left;
        min-width: 0;
      }
      .p-tab i {
        flex-shrink: 0;
      }
      .p-tab.active {
        background: rgba(245, 184, 15, 0.12);
        border-color: #f5b80f;
        color: #b45309;
      }
    }

    @media (max-width: 480px) {
      .profile-page {
        padding: 12px 10px 50px;
      }
      .profile-tabs-card {
        padding: 16px 12px;
      }
      .user-display-name {
        font-size: var(--fs-lg);
      }
      .name-tier-row {
        flex-wrap: wrap;
        gap: 6px;
      }
      .tab-nav-row {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      /* Odd tab out spans the full row so the grid stays even */
      .p-tab:last-child:nth-child(odd) {
        grid-column: 1 / -1;
      }
      .p-tab {
        padding: 8px 10px;
        gap: 6px;
        font-size: var(--fs-sm);
      }
      .pref-card {
        flex-direction: column;
        align-items: flex-start;
        gap: 12px;
      }
      .event-mini-actions {
        flex-direction: column;
        width: 100%;
      }
      .event-mini-actions .btn {
        width: 100%;
        justify-content: center;
      }
      .section-title-row {
        flex-direction: column;
        align-items: flex-start;
        gap: 10px;
      }
      .section-title-row .btn {
        width: 100%;
        justify-content: center;
      }
    }
  `]
})
export class ProfileComponent implements OnInit {
  readonly authService = inject(AuthService);
  readonly planService = inject(PlanService);
  readonly translationService = inject(TranslationService);
  private readonly router = inject(Router);

  readonly currentUser = this.authService.currentUser;
  readonly activeTab = signal<'info' | 'subscription' | 'security' | 'preferences' | 'activity'>('info');

  feedbackMessage = signal<string | null>(null);
  feedbackType = signal<'error' | 'success'>('success');
  showPresetPicker = signal<boolean>(false);

  // Password visibility
  showCurrentPass = signal<boolean>(false);
  showNewPass = signal<boolean>(false);
  showConfirmPass = signal<boolean>(false);

  // Edit fields (General Info)
  editName = '';
  editRole: UserRole = 'groom';
  editPartnerName = '';
  editPhone = '';
  editTelegram = '';
  editLocation = '';
  editBio = '';

  // Password fields
  currentPass = '';
  newPass = '';
  confirmPass = '';
  passwordStrength = signal<{ score: number; labelKm: string; labelEn: string; color: string }>({
    score: 0,
    labelKm: '',
    labelEn: '',
    color: '#cbd5e1'
  });

  // Preferences fields
  prefCurrency: 'USD' | 'KHR' = 'USD';
  prefTelegramNotif = true;
  prefSmsNotif = false;
  prefSoundEffects = true;
  prefAutoPlayMusic = true;

  // Preset Avatars
  readonly presetAvatars: PresetAvatar[] = [
    {
      id: 'groom',
      labelKm: 'កូនកំលោះ',
      labelEn: 'Groom',
      icon: 'fa-user-tie',
      bgGradient: 'linear-gradient(135deg, #1e293b, #334155)',
      color: '#f5b80f'
    },
    {
      id: 'bride',
      labelKm: 'កូនក្រមុំ',
      labelEn: 'Bride',
      icon: 'fa-crown',
      bgGradient: 'linear-gradient(135deg, #be185d, #ec4899)',
      color: '#ffffff'
    },
    {
      id: 'rings',
      labelKm: 'ចិញ្ចៀនមង្គល',
      labelEn: 'Rings',
      icon: 'fa-ring',
      bgGradient: 'linear-gradient(135deg, #b45309, #f5b80f)',
      color: '#ffffff'
    },
    {
      id: 'crown',
      labelKm: 'មកុដរាជវង្ស',
      labelEn: 'Royal Crown',
      icon: 'fa-chess-queen',
      bgGradient: 'linear-gradient(135deg, #7a1523, #b91c1c)',
      color: '#f5b80f'
    },
    {
      id: 'lotus',
      labelKm: 'ផ្កាឈូកមាស',
      labelEn: 'Golden Lotus',
      icon: 'fa-spa',
      bgGradient: 'linear-gradient(135deg, #047857, #10b981)',
      color: '#ffffff'
    },
    {
      id: 'heart',
      labelKm: 'បេះដូងស្នេហ៍',
      labelEn: 'Wedding Heart',
      icon: 'fa-heart',
      bgGradient: 'linear-gradient(135deg, #e11d48, #fb7185)',
      color: '#ffffff'
    }
  ];

  // Activity Log
  readonly activityLog = [
    {
      id: 1,
      title: 'បានចូលគណនី (Sign In)',
      time: 'ថ្ងៃនេះ • ១០:៣០ ព្រឹក',
      desc: 'បានចូលគណនីពីឧបករណ៍ Windows PC / Chrome',
      type: 'blue',
      icon: 'fa-arrow-right-to-bracket'
    },
    {
      id: 2,
      title: 'បានបង្កើតកម្មវិធីមង្គលការ',
      time: 'ម្សិលមិញ • ០៣:១៥ រសៀល',
      desc: 'បានបង្កើតកម្មវិធី «សិរីមង្គលពិធីភ្ជាប់ពាក្យ លឹម ហេង & រី គឹមលី»',
      type: 'green',
      icon: 'fa-calendar-plus'
    },
    {
      id: 3,
      title: 'បានទទួលចំណងដៃ KHQR',
      time: '៣ ថ្ងៃមុន',
      desc: 'ទទួលបានការផ្ទេរចំណងដៃ KHQR ចំនួន $50 ពីភ្ញៀវកិត្តិយស',
      type: 'gold',
      icon: 'fa-circle-dollar-to-slot'
    },
    {
      id: 4,
      title: 'បានកែប្រែកម្រងរូបភាពធៀប',
      time: '១ សប្តាហ៍មុន',
      desc: 'បានផ្លាស់ប្តូររូបថតគម្រប និងបទភ្លេងនិស្ស័យស្នេហ៍',
      type: 'blue',
      icon: 'fa-image'
    }
  ];

  ngOnInit(): void {
    this.populateUserData();
  }

  private populateUserData(): void {
    const user = this.currentUser();
    if (user) {
      this.editName = user.name || '';
      this.editRole = user.role || 'groom';
      this.editPartnerName = user.partnerName || '';
      this.editPhone = user.phone || '';
      this.editTelegram = user.telegramUsername || '';
      this.editLocation = user.location || '';
      this.editBio = user.bio || '';

      if (user.preferences) {
        this.prefCurrency = user.preferences.currency || 'USD';
        this.prefTelegramNotif = user.preferences.telegramNotif ?? true;
        this.prefSmsNotif = user.preferences.smsNotif ?? false;
        this.prefSoundEffects = user.preferences.soundEffects ?? true;
        this.prefAutoPlayMusic = user.preferences.autoPlayMusic ?? true;
      }
    }
  }

  getUserInitials(): string {
    const name = this.currentUser()?.name || '';
    return name.slice(0, 2).toUpperCase();
  }

  isPresetAvatar(url?: string): boolean {
    return !!url && url.startsWith('preset:');
  }

  getPresetAvatar(url?: string): PresetAvatar | undefined {
    if (!url || !url.startsWith('preset:')) return undefined;
    const id = url.replace('preset:', '');
    return this.presetAvatars.find(p => p.id === id);
  }

  togglePresetPicker(): void {
    this.showPresetPicker.set(!this.showPresetPicker());
  }

  selectPresetAvatar(presetId: string): void {
    this.authService.updateProfile({
      name: this.currentUser()?.name || '',
      avatarUrl: 'preset:' + presetId
    });
    this.showPresetPicker.set(false);
    this.showFeedback('បានជ្រើសរើសរូបតំណាងថ្មីដោយជោគជ័យ!', 'success');
  }

  removeAvatar(): void {
    this.authService.updateProfile({
      name: this.currentUser()?.name || '',
      avatarUrl: ''
    });
    this.showFeedback('បានលុបរូបភាពគណនី!', 'success');
  }

  formatJoinedDate(dateStr?: string): string {
    if (!dateStr) return '១៥ មករា ២០២៦';
    try {
      const d = new Date(dateStr);
      const isKm = this.translationService.isKhmer();
      return d.toLocaleDateString(isKm ? 'km-KH' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return dateStr;
    }
  }

  getRoleIcon(role?: UserRole): string {
    switch (role) {
      case 'groom': return 'fa-user-tie';
      case 'bride': return 'fa-crown';
      case 'host': return 'fa-house-chimney-user';
      case 'planner': return 'fa-clipboard-check';
      default: return 'fa-user';
    }
  }

  getRoleLabel(role?: UserRole): string {
    const isKm = this.translationService.isKhmer();
    switch (role) {
      case 'groom': return isKm ? 'កូនកំលោះ' : 'Groom';
      case 'bride': return isKm ? 'កូនក្រមុំ' : 'Bride';
      case 'host': return isKm ? 'ម្ចាស់កម្មវិធី' : 'Host';
      case 'planner': return isKm ? 'អ្នករៀបចំ' : 'Planner';
      default: return isKm ? 'អ្នកប្រើប្រាស់' : 'User';
    }
  }

  getQuotaPercentage(): number {
    const user = this.currentUser();
    const count = this.planService.eventCount();
    const max = user?.tier === 'premium' ? 100 : (user?.maxEvents || 3);
    return Math.min(100, Math.round((count / max) * 100));
  }

  activePlanTitle(): string {
    const plan = this.planService.activePlan();
    return plan?.title || 'កម្មវិធីសកម្ម';
  }

  activeEventCountdown(): { days: number; isPast: boolean; isToday: boolean } {
    const plan = this.planService.activePlan();
    if (!plan || !plan.date) return { days: 0, isPast: false, isToday: false };
    const target = new Date(plan.date);
    const now = new Date();
    target.setHours(0, 0, 0, 0);
    now.setHours(0, 0, 0, 0);
    const diffTime = target.getTime() - now.getTime();
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
    return {
      days: Math.abs(diffDays),
      isPast: diffDays < 0,
      isToday: diffDays === 0
    };
  }

  onAvatarSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      this.authService.updateProfile({
        name: this.currentUser()?.name || '',
        avatarUrl: base64
      });
      this.showFeedback('បានប្តូររូបភាពគណនីដោយជោគជ័យ!', 'success');
    };
    reader.readAsDataURL(file);
  }

  onSaveProfile(e: Event): void {
    e.preventDefault();
    this.authService.updateProfile({
      name: this.editName,
      phone: this.editPhone,
      telegramUsername: this.editTelegram,
      role: this.editRole,
      partnerName: this.editPartnerName,
      location: this.editLocation,
      bio: this.editBio
    });
    this.showFeedback('បានរក្សាទុកព័ត៌មានគណនីដោយជោគជ័យ!', 'success');
  }

  updatePasswordStrength(): void {
    const pass = this.newPass;
    if (!pass) {
      this.passwordStrength.set({ score: 0, labelKm: '', labelEn: '', color: '#cbd5e1' });
      return;
    }
    let score = 0;
    if (pass.length >= 6) score++;
    if (pass.length >= 10) score++;
    if (/[A-Z]/.test(pass) && /[a-z]/.test(pass)) score++;
    if (/\d/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;

    if (score <= 2) {
      this.passwordStrength.set({ score: 33, labelKm: 'ខ្សោយ', labelEn: 'Weak', color: '#ef4444' });
    } else if (score <= 3) {
      this.passwordStrength.set({ score: 66, labelKm: 'មធ្យម', labelEn: 'Medium', color: '#f59e0b' });
    } else {
      this.passwordStrength.set({ score: 100, labelKm: 'រឹងមាំខ្លាំង', labelEn: 'Strong', color: '#10b981' });
    }
  }

  onChangePassword(e: Event): void {
    e.preventDefault();
    const res = this.authService.changePassword({
      currentPassword: this.currentPass,
      newPassword: this.newPass,
      confirmPassword: this.confirmPass
    });

    if (res.success) {
      this.showFeedback(res.message || 'បានប្តូរពាក្យសម្ងាត់ដោយជោគជ័យ!', 'success');
      this.currentPass = '';
      this.newPass = '';
      this.confirmPass = '';
      this.passwordStrength.set({ score: 0, labelKm: '', labelEn: '', color: '#cbd5e1' });
    } else {
      this.showFeedback(res.message || 'ការប្តូរពាក្យសម្ងាត់មិនបានសម្រេច', 'error');
    }
  }

  selectLanguage(lang: 'km' | 'en'): void {
    this.translationService.setLanguage(lang);
    this.authService.updateProfile({
      name: this.currentUser()?.name || '',
      preferences: { language: lang }
    });
    this.showFeedback(lang === 'km' ? 'បានប្តូរភាសាទៅជា ភាសាខ្មែរ!' : 'Switched language to English!', 'success');
  }

  onSavePreferences(e: Event): void {
    e.preventDefault();
    this.authService.updateProfile({
      name: this.currentUser()?.name || '',
      preferences: {
        currency: this.prefCurrency,
        telegramNotif: this.prefTelegramNotif,
        smsNotif: this.prefSmsNotif,
        soundEffects: this.prefSoundEffects,
        autoPlayMusic: this.prefAutoPlayMusic
      }
    });
    this.showFeedback('បានរក្សាទុកការកំណត់ដោយជោគជ័យ!', 'success');
  }

  connectGoogle(): void {
    this.authService.loginWithSocial('google', {
      email: this.currentUser()?.email || 'user@gmail.com',
      name: this.currentUser()?.name
    });
    this.showFeedback('បានភ្ជាប់គណនី Google ដោយជោគជ័យ!', 'success');
  }

  connectTelegram(): void {
    const handle = this.editTelegram || 'heng_loem';
    this.authService.updateProfile({
      name: this.currentUser()?.name || '',
      telegramUsername: handle
    });
    this.showFeedback(`បានភ្ជាប់គណនី Telegram @${handle} ដោយជោគជ័យ!`, 'success');
  }

  upgradeToVip(): void {
    this.authService.upgradeToPremium();
    this.showFeedback('🎉 អបអរសាទរ! គណនីត្រូវបានដំឡើងទៅ VIP គ្មានដែនកំណត់!', 'success');
  }

  downgradeToFree(): void {
    this.authService.downgradeToFree();
    this.showFeedback('បានប្តូរទៅគម្រោងធម្មតា Free Plan!', 'success');
  }

  copyUserId(): void {
    const id = this.currentUser()?.id || '';
    navigator.clipboard.writeText(id).then(() => {
      this.showFeedback(`បានចម្លង ID: ${id}`, 'success');
    });
  }

  copyProfileSummary(): void {
    const user = this.currentUser();
    const summary = `${user?.name} (${this.getRoleLabel(user?.role)}) • Email: ${user?.email} • Phone: ${user?.phone || '-'} • Plan: ${user?.tier}`;
    navigator.clipboard.writeText(summary).then(() => {
      this.showFeedback('បានចម្លងព័ត៌មានប្រវត្តិរូបសង្ខេប!', 'success');
    });
  }

  exportDataBackup(): void {
    const user = this.currentUser();
    const plans = this.planService.plans();
    const backup = {
      exportedAt: new Date().toISOString(),
      platform: 'haw-kar',
      profile: user,
      plans
    };
    const jsonStr = JSON.stringify(backup, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wedding-profile-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    this.showFeedback('ទិន្នន័យត្រូវបានទាញយកដោយជោគជ័យ!', 'success');
  }

  onResetDemoData(): void {
    if (confirm('តើអ្នកប្រាកដជាចង់កំណត់ទិន្នន័យ Demo ឡើងវិញទេ?')) {
      this.authService.resetDemoData();
      this.populateUserData();
      this.showFeedback('បានកំណត់ទិន្នន័យ Demo ឡើងវិញរួចរាល់!', 'success');
    }
  }

  onLogout(): void {
    this.authService.logout();
    this.router.navigate(['/auth']);
  }

  private showFeedback(msg: string, type: 'success' | 'error' = 'success'): void {
    this.feedbackMessage.set(msg);
    this.feedbackType.set(type);
    setTimeout(() => this.feedbackMessage.set(null), 3500);
  }
}
