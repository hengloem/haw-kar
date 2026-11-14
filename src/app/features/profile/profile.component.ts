import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { PlanService } from '../../core/services/plan.service';
import { TranslatePipe } from '../../core/services/translation.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TranslatePipe],
  template: `
    <div class="profile-page">
      <div class="profile-container">
        <!-- 1. PROFILE OVERVIEW HEADER CARD -->
        <div class="overview-card glass-card">
          <div class="overview-header-layout">
            <!-- Avatar with Upload Button -->
            <div class="avatar-box">
              <div class="avatar-circle">
                @if (currentUser()?.avatarUrl) {
                  <img [src]="currentUser()!.avatarUrl" alt="User Avatar" class="avatar-img" />
                } @else {
                  <div class="avatar-initials">
                    {{ getUserInitials() }}
                  </div>
                }
                <!-- Upload Camera Action -->
                <label class="upload-badge" title="Upload Avatar">
                  <i class="fa-solid fa-camera"></i>
                  <input type="file" accept="image/*" (change)="onAvatarSelected($event)" class="visually-hidden" />
                </label>
              </div>
            </div>

            <!-- Profile Info & Meta -->
            <div class="user-meta-box">
              <div class="name-tier-row">
                <h1 class="user-display-name">{{ currentUser()?.name || 'User' }}</h1>
                <span class="badge" [ngClass]="currentUser()?.tier === 'premium' ? 'badge-gold' : 'badge-free'">
                  <i class="fa-solid" [ngClass]="currentUser()?.tier === 'premium' ? 'fa-crown' : 'fa-certificate'"></i>
                  {{ currentUser()?.tier === 'premium' ? ('profile.plan_premium' | translate) : ('profile.plan_free' | translate) }}
                </span>
              </div>
              <p class="user-email"><i class="fa-solid fa-envelope"></i> {{ currentUser()?.email }}</p>
              <p class="user-phone">
                <i class="fa-solid fa-phone"></i> {{ currentUser()?.phone || '-' }}
              </p>
            </div>
          </div>

          <!-- Metrics Highlights Grid -->
          <div class="profile-metrics-grid">
            <div class="metric-item">
              <div class="metric-icon blue">
                <i class="fa-solid fa-calendar-plus"></i>
              </div>
              <div class="metric-text">
                <span class="m-label">{{ 'profile.joined_date' | translate }}</span>
                <strong class="m-value">{{ formatJoinedDate(currentUser()?.joinedDate) }}</strong>
              </div>
            </div>

            <div class="metric-item">
              <div class="metric-icon green">
                <i class="fa-solid fa-layer-group"></i>
              </div>
              <div class="metric-text">
                <span class="m-label">{{ 'profile.events_created' | translate }}</span>
                <strong class="m-value">
                  {{ planService.eventCount() }} / {{ currentUser()?.maxEvents || 3 }}
                  <small class="quota-note">({{ planService.remainingFreeEvents() }} {{ 'profile.remaining' | translate }})</small>
                </strong>
              </div>
            </div>

            <div class="metric-item">
              <div class="metric-icon gold">
                <i class="fa-solid fa-gem"></i>
              </div>
              <div class="metric-text">
                <span class="m-label">{{ 'profile.plan_tier' | translate }}</span>
                <strong class="m-value">
                  {{ currentUser()?.tier === 'premium' ? 'VIP Unlimited' : ('profile.plan_free' | translate) }}
                </strong>
              </div>
              @if (currentUser()?.tier !== 'premium') {
                <button class="btn btn-sm btn-primary upgrade-btn" (click)="authService.upgradeToPremium()">
                  <i class="fa-solid fa-arrow-up"></i> {{ 'common.upgrade' | translate }}
                </button>
              }
            </div>
          </div>
        </div>

        <!-- 2. TABS: EDIT PROFILE & CHANGE PASSWORD -->
        <div class="profile-tabs-card glass-card">
          <div class="tab-nav-row">
            <button class="p-tab" [class.active]="activeTab() === 'info'" (click)="activeTab.set('info')">
              <i class="fa-solid fa-user-pen"></i> {{ 'profile.tab_info' | translate }}
            </button>
            <button class="p-tab" [class.active]="activeTab() === 'password'" (click)="activeTab.set('password')">
              <i class="fa-solid fa-key"></i> {{ 'profile.tab_password' | translate }}
            </button>
          </div>

          <!-- Success/Error Alert -->
          @if (feedbackMessage()) {
            <div class="feedback-alert" [ngClass]="feedbackType() === 'error' ? 'alert-error' : 'alert-success'">
              <i class="fa-solid" [ngClass]="feedbackType() === 'error' ? 'fa-circle-exclamation' : 'fa-circle-check'"></i>
              <span>{{ feedbackMessage() }}</span>
            </div>
          }

          <div class="tab-body">
            <!-- TAB 1: EDIT PROFILE -->
            @if (activeTab() === 'info') {
              <form (submit)="onSaveProfile($event)" class="profile-form">
                <div class="form-group">
                  <label><i class="fa-solid fa-user"></i> {{ 'profile.full_name' | translate }}</label>
                  <input type="text" [(ngModel)]="editName" name="name" required placeholder="លឹម ហេង" />
                </div>

                <div class="form-group">
                  <label><i class="fa-solid fa-phone"></i> {{ 'profile.phone' | translate }}</label>
                  <input type="tel" [(ngModel)]="editPhone" name="phone" placeholder="012 345 678" />
                </div>

                <div class="form-group">
                  <label><i class="fa-solid fa-envelope"></i> {{ 'profile.email' | translate }}</label>
                  <input type="email" [value]="currentUser()?.email" disabled class="disabled-input" />
                  <small class="hint">{{ 'profile.email_hint' | translate }}</small>
                </div>

                <div class="form-actions">
                  <button type="submit" class="btn btn-primary">
                    <i class="fa-solid fa-floppy-disk"></i> {{ 'profile.save_info' | translate }}
                  </button>
                </div>
              </form>
            }

            <!-- TAB 2: CHANGE PASSWORD -->
            @if (activeTab() === 'password') {
              <form (submit)="onChangePassword($event)" class="profile-form">
                <div class="form-group">
                  <label><i class="fa-solid fa-lock"></i> {{ 'profile.current_pass' | translate }}</label>
                  <input type="password" [(ngModel)]="currentPass" name="currentPass" required placeholder="••••••••" />
                </div>

                <div class="form-group">
                  <label><i class="fa-solid fa-key"></i> {{ 'profile.new_pass' | translate }}</label>
                  <input type="password" [(ngModel)]="newPass" name="newPass" required placeholder="យ៉ាងហោចណាស់ ៦ តួអក្សរ" />
                </div>

                <div class="form-group">
                  <label><i class="fa-solid fa-check-double"></i> {{ 'profile.confirm_pass' | translate }}</label>
                  <input type="password" [(ngModel)]="confirmPass" name="confirmPass" required placeholder="••••••••" />
                </div>

                <div class="form-actions">
                  <button type="submit" class="btn btn-primary">
                    <i class="fa-solid fa-shield-halved"></i> {{ 'profile.save_pass' | translate }}
                  </button>
                </div>
              </form>
            }
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .profile-page {
      width: 100%;
      max-width: 1100px;
      margin: 0;
      padding: 24px 32px 64px;
    }

    .profile-container {
      display: flex;
      flex-direction: column;
      gap: 24px;
    }

    /* Overview Header Card */
    .overview-card {
      padding: 28px;
    }

    .overview-header-layout {
      display: flex;
      align-items: center;
      gap: 24px;
      flex-wrap: wrap;
      margin-bottom: 24px;
      padding-bottom: 24px;
      border-bottom: 1px solid #e2e8f0;
    }

    .avatar-box {
      position: relative;
    }

    .avatar-circle {
      position: relative;
      width: 100px;
      height: 100px;
      border-radius: 50%;
      border: 3px solid #f5b80f;
      box-shadow: 0 4px 14px rgba(245, 184, 15, 0.4);
      background: #f1f5f9;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .avatar-img {
      width: 100%;
      height: 100%;
      border-radius: 50%;
      object-fit: cover;
    }

    .avatar-initials {
      font-family: var(--font-muol);
      font-size: 2rem;
      color: #380710;
    }

    .upload-badge {
      position: absolute;
      bottom: 0;
      right: 0;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: #f5b80f;
      color: #380710;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.9rem;
      cursor: pointer;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);
      transition: transform 0.2s ease;
    }
    .upload-badge:hover { transform: scale(1.1); }

    .user-meta-box {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .name-tier-row {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }

    .user-display-name {
      font-size: 1.6rem;
      color: #1e293b;
    }

    .badge-gold {
      background: linear-gradient(135deg, #f5b80f, #d97706);
      color: #380710;
      font-weight: 700;
      padding: 4px 12px;
    }

    .badge-free {
      background: #e2e8f0;
      color: #334155;
      padding: 4px 12px;
    }

    .user-email, .user-phone {
      font-size: 0.9rem;
      color: #64748b;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    /* Metrics Grid */
    .profile-metrics-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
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
      position: relative;
    }

    .metric-icon {
      width: 44px;
      height: 44px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.2rem;
      flex-shrink: 0;
    }

    .metric-icon.blue { background: #e0f2fe; color: #0284c7; }
    .metric-icon.green { background: #dcfce7; color: #16a34a; }
    .metric-icon.gold { background: rgba(245, 184, 15, 0.2); color: #b45309; }

    .metric-text {
      display: flex;
      flex-direction: column;
    }

    .m-label {
      font-size: 0.78rem;
      color: #64748b;
    }

    .m-value {
      font-size: 1rem;
      color: #0f172a;
    }

    .quota-note {
      font-size: 0.75rem;
      color: #16a34a;
      font-weight: 400;
    }

    .upgrade-btn {
      margin-left: auto;
    }

    /* Tabs Card */
    .profile-tabs-card {
      padding: 24px;
    }

    .tab-nav-row {
      display: flex;
      gap: 12px;
      border-bottom: 2px solid #e2e8f0;
      margin-bottom: 20px;
    }

    .p-tab {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 10px 16px;
      font-weight: 600;
      color: #64748b;
      border-bottom: 3px solid transparent;
      transition: all 0.2s ease;
    }

    .p-tab.active {
      color: #b45309;
      border-bottom-color: #f5b80f;
    }

    .feedback-alert {
      padding: 10px 16px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 16px;
      font-size: 0.9rem;
    }

    .alert-error { background: #fee2e2; color: #b91c1c; }
    .alert-success { background: #dcfce7; color: #15803d; }

    .profile-form {
      display: flex;
      flex-direction: column;
      gap: 16px;
      max-width: 500px;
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
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .form-group input {
      padding: 10px 14px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font-size: 0.95rem;
      outline: none;
    }

    .form-group input:focus {
      border-color: #f5b80f;
      box-shadow: 0 0 0 3px rgba(245, 184, 15, 0.2);
    }

    .disabled-input {
      background: #f1f5f9;
      color: #64748b;
      cursor: not-allowed;
    }

    .hint {
      font-size: 0.75rem;
      color: #94a3b8;
    }

    .form-actions {
      margin-top: 8px;
    }

    .visually-hidden {
      display: none;
    }

    @media (max-width: 640px) {
      .profile-page {
        padding: 20px 14px 60px;
      }
      .overview-card {
        padding: 20px 16px;
      }
      .overview-header-layout {
        flex-direction: column;
        align-items: center;
        text-align: center;
        gap: 16px;
        margin-bottom: 20px;
        padding-bottom: 20px;
      }
      .user-meta-box {
        align-items: center;
        text-align: center;
      }
      .name-tier-row {
        justify-content: center;
      }
      .user-email, .user-phone {
        justify-content: center;
      }
      .profile-metrics-grid {
        grid-template-columns: 1fr;
        gap: 12px;
      }
      .metric-item {
        flex-wrap: wrap;
      }
      .upgrade-btn {
        width: 100%;
        margin-left: 0;
        margin-top: 8px;
        justify-content: center;
      }
      .profile-tabs-card {
        padding: 20px 16px;
      }
      .tab-nav-row {
        width: 100%;
      }
      .p-tab {
        flex: 1;
        justify-content: center;
        padding: 10px 8px;
        font-size: 0.85rem;
      }
      .profile-form {
        max-width: 100%;
      }
      .profile-form .btn {
        width: 100%;
        justify-content: center;
      }
    }

    @media (max-width: 440px) {
      .user-display-name {
        font-size: 1.35rem;
      }
      .avatar-circle {
        width: 86px;
        height: 86px;
      }
    }
  `]
})
export class ProfileComponent {
  readonly authService = inject(AuthService);
  readonly planService = inject(PlanService);

  readonly currentUser = this.authService.currentUser;
  readonly activeTab = signal<'info' | 'password'>('info');

  feedbackMessage = signal<string | null>(null);
  feedbackType = signal<'error' | 'success'>('success');

  // Edit fields
  editName = this.currentUser()?.name || '';
  editPhone = this.currentUser()?.phone || '';

  // Password fields
  currentPass = '';
  newPass = '';
  confirmPass = '';

  getUserInitials(): string {
    const name = this.currentUser()?.name || '';
    return name.slice(0, 2).toUpperCase();
  }

  formatJoinedDate(dateStr?: string): string {
    if (!dateStr) return '១៥ មករា ២០២៦';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('km-KH', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return dateStr;
    }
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
      this.feedbackType.set('success');
      this.feedbackMessage.set('បានប្តូររូបភាពគណនីដោយជោគជ័យ!');
      setTimeout(() => this.feedbackMessage.set(null), 3000);
    };
    reader.readAsDataURL(file);
  }

  onSaveProfile(e: Event): void {
    e.preventDefault();
    this.authService.updateProfile({
      name: this.editName,
      phone: this.editPhone
    });
    this.feedbackType.set('success');
    this.feedbackMessage.set('បានរក្សាទុកព័ត៌មានគណនីដោយជោគជ័យ!');
    setTimeout(() => this.feedbackMessage.set(null), 3000);
  }

  onChangePassword(e: Event): void {
    e.preventDefault();
    const res = this.authService.changePassword({
      currentPassword: this.currentPass,
      newPassword: this.newPass,
      confirmPassword: this.confirmPass
    });

    if (res.success) {
      this.feedbackType.set('success');
      this.feedbackMessage.set(res.message || 'បានប្តូរពាក្យសម្ងាត់ដោយជោគជ័យ!');
      this.currentPass = '';
      this.newPass = '';
      this.confirmPass = '';
    } else {
      this.feedbackType.set('error');
      this.feedbackMessage.set(res.message || 'ការប្តូរពាក្យសម្ងាត់មិនបានសម្រេច');
    }
  }
}
