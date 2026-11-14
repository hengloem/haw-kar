import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { TranslationService, TranslatePipe } from '../../core/services/translation.service';

export type AuthMode = 'login' | 'register' | 'forgot';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TranslatePipe],
  template: `
    <div class="auth-page">
      <!-- Ambient decorative glow -->
      <div class="ambient-glow glow-top"></div>
      <div class="ambient-glow glow-bottom"></div>

      <div class="auth-card glass-card">
        <!-- Top Toolbar: Language Switcher & Home link -->
        <div class="card-toolbar">
          <a routerLink="/plans" class="home-link" [title]="'nav.my_events' | translate">
            <i class="fa-solid fa-arrow-left"></i>
            <span>{{ 'nav.my_events' | translate }}</span>
          </a>
          <button
            type="button"
            class="lang-pill"
            (click)="toggleLanguage()"
            [attr.aria-label]="isKhmer() ? 'Switch to English' : 'ប្តូរជាភាសាខ្មែរ'"
          >
            <span class="flag-icon">{{ isKhmer() ? '🇰🇭' : '🇬🇧' }}</span>
            <span class="lang-label">{{ isKhmer() ? 'ខ្មែរ' : 'EN' }}</span>
          </button>
        </div>

        <!-- Brand Emblem & Header -->
        <div class="auth-header">
          <div class="brand-emblem">
            <i class="fa-solid fa-ring"></i>
          </div>
          <h2>
            @switch (activeMode()) {
              @case ('login') { {{ 'auth.login_title' | translate }} }
              @case ('register') { {{ 'auth.register_title' | translate }} }
              @case ('forgot') { {{ 'auth.forgot_title' | translate }} }
            }
          </h2>
          <p class="auth-subtitle">
            @switch (activeMode()) {
              @case ('login') { {{ 'auth.login_subtitle' | translate }} }
              @case ('register') { {{ 'auth.register_subtitle' | translate }} }
              @case ('forgot') { {{ 'auth.forgot_subtitle' | translate }} }
            }
          </p>
        </div>

        <!-- Mode Segmented Navigation -->
        <div class="auth-tabs" role="tablist">
          <button
            type="button"
            class="tab-btn"
            [class.active]="activeMode() === 'login'"
            (click)="setMode('login')"
          >
            <i class="fa-solid fa-right-to-bracket"></i>
            <span>{{ 'auth.login_tab' | translate }}</span>
          </button>
          <button
            type="button"
            class="tab-btn"
            [class.active]="activeMode() === 'register'"
            (click)="setMode('register')"
          >
            <i class="fa-solid fa-user-plus"></i>
            <span>{{ 'auth.register_tab' | translate }}</span>
          </button>
          <button
            type="button"
            class="tab-btn"
            [class.active]="activeMode() === 'forgot'"
            (click)="setMode('forgot')"
          >
            <i class="fa-solid fa-key"></i>
            <span>{{ 'auth.forgot_tab' | translate }}</span>
          </button>
        </div>

        <!-- Feedback Alert Banner -->
        @if (alertMessage()) {
          <div class="alert-box" [ngClass]="alertType() === 'error' ? 'alert-error' : 'alert-success'">
            <i class="fa-solid" [ngClass]="alertType() === 'error' ? 'fa-circle-exclamation' : 'fa-circle-check'"></i>
            <span>{{ alertMessage() }}</span>
          </div>
        }

        <!-- 1. LOGIN MODE -->
        @if (activeMode() === 'login') {
          <form (submit)="onLogin($event)" class="auth-form" novalidate>
            <div class="form-group">
              <label for="login-email">
                <i class="fa-solid fa-envelope"></i>
                <span>{{ 'auth.email_label' | translate }}</span>
              </label>
              <div class="input-wrap">
                <input
                  id="login-email"
                  type="email"
                  [(ngModel)]="loginEmail"
                  name="email"
                  required
                  [placeholder]="'auth.email_placeholder' | translate"
                  autocomplete="email"
                />
              </div>
            </div>

            <div class="form-group">
              <div class="label-row">
                <label for="login-pwd">
                  <i class="fa-solid fa-lock"></i>
                  <span>{{ 'auth.password_label' | translate }}</span>
                </label>
                <button
                  type="button"
                  class="text-link"
                  (click)="setMode('forgot')"
                >
                  {{ 'auth.forgot_link' | translate }}
                </button>
              </div>
              <div class="input-wrap password-wrap">
                <input
                  id="login-pwd"
                  [type]="showLoginPassword() ? 'text' : 'password'"
                  [(ngModel)]="loginPassword"
                  name="password"
                  required
                  [placeholder]="'auth.password_placeholder' | translate"
                  autocomplete="current-password"
                />
                <button
                  type="button"
                  class="toggle-eye-btn"
                  (click)="showLoginPassword.set(!showLoginPassword())"
                  [attr.aria-label]="showLoginPassword() ? ('auth.hide_password' | translate) : ('auth.show_password' | translate)"
                >
                  <i class="fa-regular" [ngClass]="showLoginPassword() ? 'fa-eye-slash' : 'fa-eye'"></i>
                </button>
              </div>
            </div>

            <button type="submit" class="btn btn-primary btn-block">
              <i class="fa-solid fa-right-to-bracket"></i>
              <span>{{ 'auth.btn_login' | translate }}</span>
            </button>

            <!-- Quick Demo Login Button -->
            <div class="demo-divider">
              <span>{{ 'auth.demo_divider' | translate }}</span>
            </div>

            <button type="button" class="btn btn-demo btn-block" (click)="quickDemoLogin()">
              <i class="fa-solid fa-bolt"></i>
              <span>{{ 'auth.btn_demo' | translate }}</span>
            </button>
          </form>
        }

        <!-- 2. REGISTER MODE -->
        @if (activeMode() === 'register') {
          <form (submit)="onRegister($event)" class="auth-form" novalidate>
            <div class="form-group">
              <label for="reg-name">
                <i class="fa-solid fa-user"></i>
                <span>{{ 'auth.fullname_label' | translate }}</span>
              </label>
              <div class="input-wrap">
                <input
                  id="reg-name"
                  type="text"
                  [(ngModel)]="regName"
                  name="name"
                  required
                  [placeholder]="'auth.fullname_placeholder' | translate"
                  autocomplete="name"
                />
              </div>
            </div>

            <div class="form-group">
              <label for="reg-email">
                <i class="fa-solid fa-envelope"></i>
                <span>{{ 'auth.email_label' | translate }}</span>
              </label>
              <div class="input-wrap">
                <input
                  id="reg-email"
                  type="email"
                  [(ngModel)]="regEmail"
                  name="email"
                  required
                  [placeholder]="'auth.email_placeholder' | translate"
                  autocomplete="email"
                />
              </div>
            </div>

            <div class="form-group">
              <label for="reg-phone">
                <i class="fa-solid fa-phone"></i>
                <span>{{ 'auth.phone_label' | translate }}</span>
              </label>
              <div class="input-wrap">
                <input
                  id="reg-phone"
                  type="tel"
                  [(ngModel)]="regPhone"
                  name="phone"
                  [placeholder]="'auth.phone_placeholder' | translate"
                  autocomplete="tel"
                />
              </div>
            </div>

            <div class="form-group">
              <label for="reg-pwd">
                <i class="fa-solid fa-lock"></i>
                <span>{{ 'auth.password_label' | translate }}</span>
              </label>
              <div class="input-wrap password-wrap">
                <input
                  id="reg-pwd"
                  [type]="showRegPassword() ? 'text' : 'password'"
                  [(ngModel)]="regPassword"
                  name="password"
                  required
                  [placeholder]="'auth.new_password_placeholder' | translate"
                  autocomplete="new-password"
                />
                <button
                  type="button"
                  class="toggle-eye-btn"
                  (click)="showRegPassword.set(!showRegPassword())"
                  [attr.aria-label]="showRegPassword() ? ('auth.hide_password' | translate) : ('auth.show_password' | translate)"
                >
                  <i class="fa-regular" [ngClass]="showRegPassword() ? 'fa-eye-slash' : 'fa-eye'"></i>
                </button>
              </div>
            </div>

            <div class="quota-note">
              <i class="fa-solid fa-shield-heart"></i>
              <span>{{ 'auth.quota_note' | translate }}</span>
            </div>

            <button type="submit" class="btn btn-primary btn-block">
              <i class="fa-solid fa-user-plus"></i>
              <span>{{ 'auth.btn_register' | translate }}</span>
            </button>
          </form>
        }

        <!-- 3. FORGOT PASSWORD MODE -->
        @if (activeMode() === 'forgot') {
          <form (submit)="onResetPassword($event)" class="auth-form" novalidate>
            <div class="form-group">
              <label for="forgot-email">
                <i class="fa-solid fa-envelope"></i>
                <span>{{ 'auth.email_label' | translate }}</span>
              </label>
              <div class="input-wrap">
                <input
                  id="forgot-email"
                  type="email"
                  [(ngModel)]="forgotEmail"
                  name="email"
                  required
                  [placeholder]="'auth.email_placeholder' | translate"
                  autocomplete="email"
                />
              </div>
            </div>

            <div class="form-group">
              <label for="forgot-new-pwd">
                <i class="fa-solid fa-lock"></i>
                <span>{{ 'auth.new_password_label' | translate }}</span>
              </label>
              <div class="input-wrap password-wrap">
                <input
                  id="forgot-new-pwd"
                  [type]="showNewPassword() ? 'text' : 'password'"
                  [(ngModel)]="forgotNewPassword"
                  name="newPassword"
                  required
                  [placeholder]="'auth.new_password_placeholder' | translate"
                  autocomplete="new-password"
                />
                <button
                  type="button"
                  class="toggle-eye-btn"
                  (click)="showNewPassword.set(!showNewPassword())"
                  [attr.aria-label]="showNewPassword() ? ('auth.hide_password' | translate) : ('auth.show_password' | translate)"
                >
                  <i class="fa-regular" [ngClass]="showNewPassword() ? 'fa-eye-slash' : 'fa-eye'"></i>
                </button>
              </div>
            </div>

            <div class="form-group">
              <label for="forgot-confirm-pwd">
                <i class="fa-solid fa-shield-check"></i>
                <span>{{ 'auth.confirm_password_label' | translate }}</span>
              </label>
              <div class="input-wrap password-wrap">
                <input
                  id="forgot-confirm-pwd"
                  [type]="showConfirmPassword() ? 'text' : 'password'"
                  [(ngModel)]="forgotConfirmPassword"
                  name="confirmPassword"
                  required
                  [placeholder]="'auth.confirm_password_placeholder' | translate"
                  autocomplete="new-password"
                />
                <button
                  type="button"
                  class="toggle-eye-btn"
                  (click)="showConfirmPassword.set(!showConfirmPassword())"
                  [attr.aria-label]="showConfirmPassword() ? ('auth.hide_password' | translate) : ('auth.show_password' | translate)"
                >
                  <i class="fa-regular" [ngClass]="showConfirmPassword() ? 'fa-eye-slash' : 'fa-eye'"></i>
                </button>
              </div>
            </div>

            <button type="submit" class="btn btn-primary btn-block">
              <i class="fa-solid fa-key"></i>
              <span>{{ 'auth.btn_reset' | translate }}</span>
            </button>

            <button type="button" class="btn btn-ghost btn-block" (click)="setMode('login')">
              <i class="fa-solid fa-arrow-left"></i>
              <span>{{ 'auth.back_to_login' | translate }}</span>
            </button>
          </form>
        }
      </div>
    </div>
  `,
  styles: [`
    .auth-page {
      position: relative;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 32px 16px;
      background: radial-gradient(ellipse at 50% 20%, #4a0d1b 0%, #20040b 55%, #0f0206 100%);
      overflow: hidden;
    }

    .ambient-glow {
      position: absolute;
      width: 500px;
      height: 500px;
      border-radius: 50%;
      filter: blur(120px);
      opacity: 0.25;
      pointer-events: none;
    }

    .glow-top {
      top: -150px;
      left: 50%;
      transform: translateX(-50%);
      background: #f5b80f;
    }

    .glow-bottom {
      bottom: -200px;
      right: 10%;
      background: #e11d48;
    }

    .auth-card {
      position: relative;
      z-index: 2;
      width: 100%;
      max-width: 460px;
      background: rgba(255, 255, 255, 0.98);
      border-radius: 20px;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(245, 184, 15, 0.25);
      padding: 28px 32px 36px;
      backdrop-filter: blur(16px);
      transition: all 0.3s ease;
    }

    .card-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 20px;
    }

    .home-link {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 0.85rem;
      font-weight: 600;
      color: #64748b;
      text-decoration: none;
      padding: 6px 10px;
      border-radius: 8px;
      transition: all 0.2s ease;
    }

    .home-link:hover {
      color: #380710;
      background: #f1f5f9;
    }

    .lang-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 12px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 9999px;
      font-size: 0.82rem;
      font-weight: 700;
      color: #334155;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .lang-pill:hover {
      background: #fef3c7;
      border-color: #f5b80f;
      color: #92400e;
    }

    .flag-icon {
      font-size: 1rem;
      line-height: 1;
    }

    .auth-header {
      text-align: center;
      margin-bottom: 22px;
    }

    .brand-emblem {
      width: 54px;
      height: 54px;
      border-radius: 50%;
      background: linear-gradient(135deg, #f5b80f 0%, #d97706 100%);
      color: #380710;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.4rem;
      margin: 0 auto 14px;
      box-shadow: 0 8px 20px rgba(245, 184, 15, 0.35);
    }

    .auth-header h2 {
      font-size: 1.35rem;
      font-weight: 700;
      color: #0f172a;
      margin: 0 0 6px;
      letter-spacing: -0.01em;
    }

    .auth-subtitle {
      font-size: 0.88rem;
      color: #64748b;
      margin: 0;
      line-height: 1.5;
    }

    .auth-tabs {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 4px;
      background: #f1f5f9;
      border-radius: 12px;
      padding: 4px;
      margin-bottom: 20px;
    }

    .tab-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 9px 8px;
      font-size: 0.84rem;
      font-weight: 600;
      border: none;
      border-radius: 8px;
      background: transparent;
      color: #64748b;
      cursor: pointer;
      transition: all 0.2s ease;
      white-space: nowrap;
    }

    .tab-btn i {
      font-size: 0.8rem;
    }

    .tab-btn:hover {
      color: #0f172a;
    }

    .tab-btn.active {
      background: #ffffff;
      color: #380710;
      font-weight: 700;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
    }

    .alert-box {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 12px 14px;
      border-radius: 10px;
      font-size: 0.86rem;
      line-height: 1.45;
      margin-bottom: 18px;
    }

    .alert-box i {
      margin-top: 2px;
      font-size: 1rem;
      flex-shrink: 0;
    }

    .alert-error {
      background: #fef2f2;
      color: #b91c1c;
      border: 1px solid #fecaca;
    }

    .alert-success {
      background: #f0fdf4;
      color: #15803d;
      border: 1px solid #bbf7d0;
    }

    .auth-form {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .label-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .form-group label {
      font-size: 0.84rem;
      font-weight: 600;
      color: #334155;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .form-group label i {
      color: #d97706;
      font-size: 0.82rem;
    }

    .text-link {
      background: none;
      border: none;
      padding: 0;
      font-size: 0.8rem;
      font-weight: 600;
      color: #b45309;
      cursor: pointer;
      transition: color 0.2s ease;
    }

    .text-link:hover {
      color: #78350f;
      text-decoration: underline;
    }

    .input-wrap {
      position: relative;
      display: flex;
      align-items: center;
    }

    .input-wrap input {
      width: 100%;
      height: 44px;
      padding: 0 14px;
      border: 1.5px solid #cbd5e1;
      border-radius: 10px;
      font-size: 0.92rem;
      color: #0f172a;
      background: #ffffff;
      outline: none;
      transition: all 0.2s ease;
    }

    .input-wrap input:focus {
      border-color: #f5b80f;
      box-shadow: 0 0 0 3px rgba(245, 184, 15, 0.22);
    }

    .password-wrap input {
      padding-right: 42px;
    }

    .toggle-eye-btn {
      position: absolute;
      right: 10px;
      top: 50%;
      transform: translateY(-50%);
      background: none;
      border: none;
      padding: 6px;
      font-size: 0.95rem;
      color: #94a3b8;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: color 0.2s ease;
    }

    .toggle-eye-btn:hover {
      color: #380710;
    }

    .quota-note {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 12px;
      background: #eff6ff;
      border: 1px solid #dbeafe;
      border-radius: 8px;
      font-size: 0.82rem;
      color: #1e40af;
      line-height: 1.4;
    }

    .quota-note i {
      color: #3b82f6;
      font-size: 0.9rem;
      flex-shrink: 0;
    }

    .btn-block {
      width: 100%;
      height: 46px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      font-size: 0.94rem;
      font-weight: 700;
      border-radius: 10px;
      cursor: pointer;
      transition: all 0.2s ease;
      margin-top: 4px;
      border: none;
    }

    .btn-primary {
      background: linear-gradient(135deg, #380710 0%, #560c1d 100%);
      color: #f5b80f;
      box-shadow: 0 4px 12px rgba(56, 7, 16, 0.25);
    }

    .btn-primary:hover {
      background: linear-gradient(135deg, #460914 0%, #680e23 100%);
      box-shadow: 0 6px 16px rgba(56, 7, 16, 0.35);
      transform: translateY(-1px);
    }

    .btn-demo {
      background: #f8fafc;
      border: 1.5px dashed #cbd5e1;
      color: #334155;
    }

    .btn-demo:hover {
      background: #f1f5f9;
      border-color: #94a3b8;
      color: #0f172a;
    }

    .btn-demo i {
      color: #f59e0b;
    }

    .btn-ghost {
      background: transparent;
      color: #64748b;
      border: 1px solid #e2e8f0;
      margin-top: 2px;
    }

    .btn-ghost:hover {
      background: #f8fafc;
      color: #0f172a;
    }

    .demo-divider {
      text-align: center;
      margin: 6px 0;
      position: relative;
    }

    .demo-divider span {
      position: relative;
      z-index: 1;
      background: #ffffff;
      padding: 0 12px;
      font-size: 0.78rem;
      color: #94a3b8;
      font-weight: 500;
    }

    .demo-divider::before {
      content: '';
      position: absolute;
      left: 0;
      right: 0;
      top: 50%;
      height: 1px;
      background: #e2e8f0;
    }

    @media (max-width: 480px) {
      .auth-page {
        padding: 20px 12px;
      }
      .auth-card {
        padding: 22px 18px 28px;
        border-radius: 16px;
      }
      .brand-emblem {
        width: 48px;
        height: 48px;
        font-size: 1.25rem;
      }
      .auth-header h2 {
        font-size: 1.2rem;
      }
      .tab-btn span {
        font-size: 0.78rem;
      }
    }
  `]
})
export class AuthComponent {
  private readonly authService = inject(AuthService);
  private readonly translationService = inject(TranslationService);
  private readonly router = inject(Router);

  readonly isKhmer = this.translationService.isKhmer;
  readonly isEnglish = this.translationService.isEnglish;

  activeMode = signal<AuthMode>('login');
  alertMessage = signal<string | null>(null);
  alertType = signal<'error' | 'success'>('error');

  // Password visibility signals
  showLoginPassword = signal<boolean>(false);
  showRegPassword = signal<boolean>(false);
  showNewPassword = signal<boolean>(false);
  showConfirmPassword = signal<boolean>(false);

  // Login inputs
  loginEmail = 'heng@loemheng.com';
  loginPassword = '';

  // Register inputs
  regName = '';
  regEmail = '';
  regPhone = '';
  regPassword = '';

  // Forgot Password inputs
  forgotEmail = '';
  forgotNewPassword = '';
  forgotConfirmPassword = '';

  setMode(mode: AuthMode): void {
    this.activeMode.set(mode);
    this.alertMessage.set(null);
  }

  toggleLanguage(): void {
    this.translationService.toggleLanguage();
  }

  onLogin(e: Event): void {
    e.preventDefault();
    this.alertMessage.set(null);

    if (!this.loginEmail.trim() || !this.loginPassword) {
      this.alertType.set('error');
      this.alertMessage.set(this.translationService.t('auth.required_fields'));
      return;
    }

    const res = this.authService.login({
      email: this.loginEmail,
      password: this.loginPassword
    });

    if (res.success) {
      this.alertType.set('success');
      this.alertMessage.set(this.translationService.t('auth.login_success'));
      setTimeout(() => this.router.navigate(['/plans']), 600);
    } else {
      this.alertType.set('error');
      this.alertMessage.set(res.message || 'Error');
    }
  }

  quickDemoLogin(): void {
    this.loginEmail = 'heng@loemheng.com';
    this.loginPassword = '123456';
    const res = this.authService.login({
      email: this.loginEmail,
      password: this.loginPassword
    });
    if (res.success) {
      this.router.navigate(['/plans']);
    }
  }

  onRegister(e: Event): void {
    e.preventDefault();
    this.alertMessage.set(null);

    if (!this.regName.trim() || !this.regEmail.trim() || !this.regPassword) {
      this.alertType.set('error');
      this.alertMessage.set(this.translationService.t('auth.required_fields'));
      return;
    }

    if (this.regPassword.length < 6) {
      this.alertType.set('error');
      this.alertMessage.set(this.translationService.t('auth.password_min'));
      return;
    }

    const res = this.authService.register({
      name: this.regName,
      email: this.regEmail,
      phone: this.regPhone,
      password: this.regPassword
    });

    if (res.success) {
      this.alertType.set('success');
      this.alertMessage.set(this.translationService.t('auth.register_success'));
      setTimeout(() => this.router.navigate(['/plans']), 600);
    } else {
      this.alertType.set('error');
      this.alertMessage.set(res.message || 'Error');
    }
  }

  onResetPassword(e: Event): void {
    e.preventDefault();
    this.alertMessage.set(null);

    if (!this.forgotEmail.trim() || !this.forgotNewPassword || !this.forgotConfirmPassword) {
      this.alertType.set('error');
      this.alertMessage.set(this.translationService.t('auth.required_fields'));
      return;
    }

    if (this.forgotNewPassword.length < 6) {
      this.alertType.set('error');
      this.alertMessage.set(this.translationService.t('auth.password_min'));
      return;
    }

    if (this.forgotNewPassword !== this.forgotConfirmPassword) {
      this.alertType.set('error');
      this.alertMessage.set(this.translationService.t('auth.password_mismatch'));
      return;
    }

    const res = this.authService.resetPassword(this.forgotEmail, this.forgotNewPassword);

    if (res.success) {
      this.alertType.set('success');
      this.alertMessage.set(this.translationService.t('auth.reset_success'));
      // Pre-populate email in login form
      this.loginEmail = this.forgotEmail;
      this.loginPassword = '';
      setTimeout(() => {
        this.setMode('login');
      }, 1200);
    } else {
      this.alertType.set('error');
      this.alertMessage.set(res.message || 'Error');
    }
  }
}
