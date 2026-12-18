import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { TranslationService, TranslatePipe } from '../../core/services/translation.service';
import { AuthProvider } from '../../core/models/user.model';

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
          @if (activeMode() === 'forgot') {
            <div class="brand-emblem">
              <i class="fa-solid fa-key"></i>
            </div>
          } @else {
            <img class="brand-logo" src="assets/images/logo-mark.png" alt="ហៅការ HawKar" width="88" height="88" />
          }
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

        <!-- Mode Segmented Navigation (reset password has its own page) -->
        @if (activeMode() !== 'forgot') {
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
        </div>
        }

        <!-- Feedback Alert Banner -->
        @if (alertMessage()) {
          <div class="alert-box" [ngClass]="alertType() === 'error' ? 'alert-error' : 'alert-success'">
            <i class="fa-solid" [ngClass]="alertType() === 'error' ? 'fa-circle-exclamation' : 'fa-circle-check'"></i>
            <span>{{ alertMessage() }}</span>
          </div>
        }

        <!-- 1. LOGIN MODE -->
        @if (activeMode() === 'login') {
          <!-- Social Login Options (Google & Telegram) -->
          <div class="social-login-group">
            <button type="button" class="btn-social btn-google" (click)="openSocialModal('google')">
              <svg class="google-svg" viewBox="0 0 24 24" width="18" height="18">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"/>
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"/>
                <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 10.02 0 12s.45 3.82 1.25 5.42l4.03-3.15z"/>
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
              </svg>
              <span>{{ 'auth.continue_google' | translate }}</span>
            </button>

            <button type="button" class="btn-social btn-telegram" (click)="openSocialModal('telegram')">
              <i class="fa-brands fa-telegram"></i>
              <span>{{ 'auth.continue_telegram' | translate }}</span>
            </button>
          </div>

          <div class="divider-line">
            <span>{{ 'auth.or_with_email' | translate }}</span>
          </div>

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
                  (click)="goToResetPassword()"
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
          </form>
        }

        <!-- 2. REGISTER MODE -->
        @if (activeMode() === 'register') {
          <!-- Social Register Options (Google & Telegram) -->
          <div class="social-login-group">
            <button type="button" class="btn-social btn-google" (click)="openSocialModal('google')">
              <svg class="google-svg" viewBox="0 0 24 24" width="18" height="18">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"/>
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"/>
                <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 10.02 0 12s.45 3.82 1.25 5.42l4.03-3.15z"/>
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
              </svg>
              <span>{{ 'auth.continue_google' | translate }}</span>
            </button>

            <button type="button" class="btn-social btn-telegram" (click)="openSocialModal('telegram')">
              <i class="fa-brands fa-telegram"></i>
              <span>{{ 'auth.continue_telegram' | translate }}</span>
            </button>
          </div>

          <div class="divider-line">
            <span>{{ 'auth.or_with_email' | translate }}</span>
          </div>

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

            <button type="button" class="btn btn-ghost btn-block" (click)="goToLogin()">
              <i class="fa-solid fa-arrow-left"></i>
              <span>{{ 'auth.back_to_login' | translate }}</span>
            </button>
          </form>
        }
      </div>

      <!-- SOCIAL AUTH POPUP MODAL (Google / Telegram) -->
      @if (showSocialModal()) {
        <div class="modal-backdrop" (click)="closeSocialModal()">
          <div class="social-modal glass-card" (click)="$event.stopPropagation()">
            <button
              type="button"
              class="modal-close-btn"
              (click)="closeSocialModal()"
              [attr.aria-label]="'auth.close' | translate"
            >
              <i class="fa-solid fa-xmark"></i>
            </button>

            <!-- Google Dialog -->
            @if (socialProvider() === 'google') {
              <div class="modal-header">
                <div class="social-avatar google-avatar">
                  <svg viewBox="0 0 24 24" width="28" height="28">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"/>
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"/>
                    <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 10.02 0 12s.45 3.82 1.25 5.42l4.03-3.15z"/>
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
                  </svg>
                </div>
                <h3>{{ 'auth.social_modal_google_title' | translate }}</h3>
                <p>{{ 'auth.social_google_desc' | translate }}</p>
              </div>

              <div class="quick-accounts">
                <span class="quick-title">{{ 'auth.quick_select' | translate }}</span>
                <button
                  type="button"
                  class="account-row"
                  (click)="selectGoogleAccount('heng.liem@gmail.com', 'លឹម ហេង')"
                >
                  <div class="acc-avatar">H</div>
                  <div class="acc-text">
                    <span class="acc-name">លឹម ហេង</span>
                    <span class="acc-sub">heng.liem@gmail.com</span>
                  </div>
                  <i class="fa-solid fa-arrow-right-to-bracket"></i>
                </button>
                <button
                  type="button"
                  class="account-row"
                  (click)="selectGoogleAccount('kimly.ry@gmail.com', 'រី គឹមលី')"
                >
                  <div class="acc-avatar acc-avatar-alt">K</div>
                  <div class="acc-text">
                    <span class="acc-name">រី គឹមលី</span>
                    <span class="acc-sub">kimly.ry@gmail.com</span>
                  </div>
                  <i class="fa-solid fa-arrow-right-to-bracket"></i>
                </button>
              </div>

              <form (submit)="onConfirmGoogle($event)" class="custom-social-form">
                <div class="form-group">
                  <label for="custom-google-email">
                    <i class="fa-solid fa-envelope"></i>
                    <span>{{ 'auth.google_account_label' | translate }}</span>
                  </label>
                  <div class="input-wrap">
                    <input
                      id="custom-google-email"
                      type="email"
                      [(ngModel)]="customGoogleEmail"
                      name="googleEmail"
                      required
                      [placeholder]="'auth.google_account_placeholder' | translate"
                    />
                  </div>
                </div>
                <button type="submit" class="btn btn-primary btn-block">
                  <i class="fa-brands fa-google"></i>
                  <span>{{ 'auth.social_btn_confirm' | translate }}</span>
                </button>
              </form>
            }

            <!-- Telegram Dialog -->
            @if (socialProvider() === 'telegram') {
              <div class="modal-header">
                <div class="social-avatar tg-avatar">
                  <i class="fa-brands fa-telegram"></i>
                </div>
                <h3>{{ 'auth.social_modal_telegram_title' | translate }}</h3>
                <p>{{ 'auth.social_telegram_desc' | translate }}</p>
              </div>

              <div class="quick-accounts">
                <span class="quick-title">{{ 'auth.quick_select' | translate }}</span>
                <button
                  type="button"
                  class="account-row"
                  (click)="selectTelegramAccount('heng_loem', '012 888 999', 'លឹម ហេង')"
                >
                  <div class="acc-avatar acc-avatar-tg">
                    <i class="fa-brands fa-telegram"></i>
                  </div>
                  <div class="acc-text">
                    <span class="acc-name">លឹម ហេង</span>
                    <span class="acc-sub">&#64;heng_loem • 012 888 999</span>
                  </div>
                  <i class="fa-solid fa-arrow-right-to-bracket"></i>
                </button>
                <button
                  type="button"
                  class="account-row"
                  (click)="selectTelegramAccount('kimly_ry', '098 777 666', 'រី គឹមលី')"
                >
                  <div class="acc-avatar acc-avatar-tg">
                    <i class="fa-brands fa-telegram"></i>
                  </div>
                  <div class="acc-text">
                    <span class="acc-name">រី គឹមលី</span>
                    <span class="acc-sub">&#64;kimly_ry • 098 777 666</span>
                  </div>
                  <i class="fa-solid fa-arrow-right-to-bracket"></i>
                </button>
              </div>

              <form (submit)="onConfirmTelegram($event)" class="custom-social-form">
                <div class="form-group">
                  <label for="custom-tg-handle">
                    <i class="fa-brands fa-telegram"></i>
                    <span>{{ 'auth.telegram_handle_label' | translate }}</span>
                  </label>
                  <div class="input-wrap">
                    <input
                      id="custom-tg-handle"
                      type="text"
                      [(ngModel)]="customTelegramHandle"
                      name="telegramHandle"
                      required
                      [placeholder]="'auth.telegram_handle_placeholder' | translate"
                    />
                  </div>
                </div>
                <button type="submit" class="btn btn-telegram-action btn-block">
                  <i class="fa-brands fa-telegram"></i>
                  <span>{{ 'auth.social_btn_confirm' | translate }}</span>
                </button>
              </form>
            }
          </div>
        </div>
      }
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
      font-size: var(--fs-sm);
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
      font-size: var(--fs-sm);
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
      font-size: var(--fs-base);
      line-height: 1;
    }

    .auth-header {
      text-align: center;
      margin-bottom: 22px;
    }

    .brand-logo {
      display: block;
      width: 88px;
      height: 88px;
      margin: 0 auto 14px;
      border-radius: 50%;
      object-fit: contain;
      box-shadow: 0 8px 24px rgba(245, 184, 15, 0.35);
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
      font-size: var(--fs-xl);
      margin: 0 auto 14px;
      box-shadow: 0 8px 20px rgba(245, 184, 15, 0.35);
    }

    .auth-header h2 {
      font-size: var(--fs-lg);
      font-weight: 700;
      color: #0f172a;
      margin: 0 0 6px;
      letter-spacing: -0.01em;
    }

    .auth-subtitle {
      font-size: var(--fs-sm);
      color: #64748b;
      margin: 0;
      line-height: 1.5;
    }

    .auth-tabs {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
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
      font-size: var(--fs-sm);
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
      font-size: var(--fs-sm);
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

    /* Social Auth Group */
    .social-login-group {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      margin-bottom: 16px;
    }

    .btn-social {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      height: 42px;
      padding: 0 12px;
      border-radius: 10px;
      font-size: var(--fs-sm);
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;
      text-decoration: none;
    }

    .btn-google {
      background: #ffffff;
      border: 1.5px solid #e2e8f0;
      color: #1e293b;
    }

    .btn-google:hover {
      background: #f8fafc;
      border-color: #cbd5e1;
      box-shadow: 0 3px 8px rgba(0, 0, 0, 0.05);
      transform: translateY(-1px);
    }

    .google-svg {
      flex-shrink: 0;
    }

    .btn-telegram {
      background: #24A1DE;
      border: 1.5px solid #24A1DE;
      color: #ffffff;
    }

    .btn-telegram:hover {
      background: #1b8ec5;
      border-color: #1b8ec5;
      box-shadow: 0 3px 10px rgba(36, 161, 222, 0.35);
      transform: translateY(-1px);
    }

    .btn-telegram i {
      font-size: var(--fs-base);
    }

    .divider-line {
      text-align: center;
      margin: 14px 0 16px;
      position: relative;
    }

    .divider-line span {
      position: relative;
      z-index: 1;
      background: #ffffff;
      padding: 0 12px;
      font-size: var(--fs-sm);
      color: #94a3b8;
      font-weight: 500;
    }

    .divider-line::before {
      content: '';
      position: absolute;
      left: 0;
      right: 0;
      top: 50%;
      height: 1px;
      background: #e2e8f0;
    }

    .alert-box {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 12px 14px;
      border-radius: 10px;
      font-size: var(--fs-sm);
      line-height: 1.45;
      margin-bottom: 18px;
    }

    .alert-box i {
      margin-top: 2px;
      font-size: var(--fs-base);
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
      font-size: var(--fs-sm);
      font-weight: 600;
      color: #334155;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .form-group label i {
      color: #d97706;
      font-size: var(--fs-sm);
    }

    .text-link {
      background: none;
      border: none;
      padding: 0;
      font-size: var(--fs-sm);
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
      font-size: var(--fs-sm);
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
      font-size: var(--fs-base);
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
      font-size: var(--fs-sm);
      color: #1e40af;
      line-height: 1.4;
    }

    .quota-note i {
      color: #3b82f6;
      font-size: var(--fs-sm);
      flex-shrink: 0;
    }

    .btn-block {
      width: 100%;
      height: 46px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      font-size: var(--fs-sm);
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

    .btn-telegram-action {
      background: #24A1DE;
      color: #ffffff;
      box-shadow: 0 4px 14px rgba(36, 161, 222, 0.3);
    }

    .btn-telegram-action:hover {
      background: #1b8ec5;
      transform: translateY(-1px);
    }

    /* Modal Backdrop & Container */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 999;
      background: rgba(15, 23, 42, 0.65);
      backdrop-filter: blur(8px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      animation: fadeIn 0.2s ease-out;
    }

    .social-modal {
      position: relative;
      width: 100%;
      max-width: 420px;
      background: #ffffff;
      border-radius: 20px;
      padding: 28px 24px 30px;
      box-shadow: 0 25px 60px rgba(0, 0, 0, 0.35);
      animation: slideUp 0.25s ease-out;
    }

    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    @keyframes slideUp {
      from { opacity: 0; transform: translateY(16px) scale(0.96); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }

    .modal-close-btn {
      position: absolute;
      top: 14px;
      right: 14px;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: #f1f5f9;
      border: none;
      color: #64748b;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font-size: var(--fs-base);
      transition: all 0.2s ease;
    }

    .modal-close-btn:hover {
      background: #e2e8f0;
      color: #0f172a;
    }

    .modal-header {
      text-align: center;
      margin-bottom: 20px;
    }

    .social-avatar {
      width: 52px;
      height: 52px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 12px;
    }

    .google-avatar {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
    }

    .tg-avatar {
      background: #24A1DE;
      color: #ffffff;
      font-size: var(--fs-xl);
      box-shadow: 0 6px 16px rgba(36, 161, 222, 0.35);
    }

    .modal-header h3 {
      font-size: var(--fs-lg);
      font-weight: 700;
      color: #0f172a;
      margin: 0 0 6px;
    }

    .modal-header p {
      font-size: var(--fs-sm);
      color: #64748b;
      margin: 0;
      line-height: 1.45;
    }

    .quick-accounts {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-bottom: 18px;
    }

    .quick-title {
      font-size: var(--fs-xs);
      font-weight: 700;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .account-row {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 12px;
      background: #f8fafc;
      border: 1.5px solid #e2e8f0;
      border-radius: 12px;
      cursor: pointer;
      text-align: left;
      transition: all 0.2s ease;
      width: 100%;
    }

    .account-row:hover {
      background: #eff6ff;
      border-color: #93c5fd;
      transform: translateY(-1px);
    }

    .acc-avatar {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      background: #2563eb;
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: var(--fs-base);
      flex-shrink: 0;
    }

    .acc-avatar-alt {
      background: #ec4899;
    }

    .acc-avatar-tg {
      background: #24A1DE;
      font-size: var(--fs-md);
    }

    .acc-text {
      flex: 1;
      display: flex;
      flex-direction: column;
    }

    .acc-name {
      font-size: var(--fs-sm);
      font-weight: 700;
      color: #1e293b;
    }

    .acc-sub {
      font-size: var(--fs-sm);
      color: #64748b;
    }

    .account-row i {
      font-size: var(--fs-sm);
      color: #94a3b8;
    }

    .account-row:hover i {
      color: #2563eb;
    }

    .custom-social-form {
      display: flex;
      flex-direction: column;
      gap: 12px;
      border-top: 1px dashed #e2e8f0;
      padding-top: 16px;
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
        font-size: var(--fs-lg);
      }
      .brand-logo {
        width: 72px;
        height: 72px;
      }
      .auth-header h2 {
        font-size: var(--fs-lg);
      }
      .tab-btn {
        padding: 8px 4px;
        gap: 4px;
      }
      .tab-btn span {
        font-size: var(--fs-sm);
      }
      .social-login-group {
        grid-template-columns: 1fr;
      }
      .social-modal {
        max-width: calc(100vw - 24px);
        padding: 22px 16px 24px;
      }
    }

    @media (max-width: 360px) {
      .auth-card {
        padding: 18px 14px 24px;
      }
      .tab-btn i {
        display: none;
      }
      .tab-btn span {
        font-size: var(--fs-xs);
      }
    }
  `]
})
export class AuthComponent {
  private readonly authService = inject(AuthService);
  private readonly translationService = inject(TranslationService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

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

  // Social Auth Modal signals
  showSocialModal = signal<boolean>(false);
  socialProvider = signal<AuthProvider>('google');
  customGoogleEmail = '';
  customTelegramHandle = '';

  // Login inputs
  loginEmail = '';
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

  constructor() {
    // /reset-password reuses this page in 'forgot' mode; ?email= pre-fills the form.
    const snapshot = this.route.snapshot;
    const email = snapshot.queryParamMap.get('email') || '';
    if (snapshot.data['mode'] === 'forgot') {
      this.activeMode.set('forgot');
      this.forgotEmail = email;
    } else {
      this.loginEmail = email;
    }
  }

  setMode(mode: AuthMode): void {
    this.activeMode.set(mode);
    this.alertMessage.set(null);
  }

  goToResetPassword(): void {
    this.router.navigate(['/reset-password'], { queryParams: this.carryParams(this.loginEmail) });
  }

  goToLogin(email = ''): void {
    this.router.navigate(['/auth'], { queryParams: this.carryParams(email) });
  }

  /** Keeps the typed email and the guard's returnUrl when moving between sign-in and reset. */
  private carryParams(email: string): Record<string, string> {
    const params: Record<string, string> = {};
    if (email.trim()) params['email'] = email.trim();
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    if (returnUrl) params['returnUrl'] = returnUrl;
    return params;
  }

  toggleLanguage(): void {
    this.translationService.toggleLanguage();
  }

  openSocialModal(provider: AuthProvider): void {
    this.socialProvider.set(provider);
    this.customGoogleEmail = '';
    this.customTelegramHandle = '';
    this.showSocialModal.set(true);
  }

  closeSocialModal(): void {
    this.showSocialModal.set(false);
  }

  selectGoogleAccount(email: string, name: string): void {
    const res = this.authService.loginWithSocial('google', { email, name });
    if (res.success) {
      this.closeSocialModal();
      this.alertType.set('success');
      this.alertMessage.set(this.translationService.t('auth.login_success'));
      setTimeout(() => this.goAfterLogin(), 600);
    }
  }

  onConfirmGoogle(e: Event): void {
    e.preventDefault();
    if (!this.customGoogleEmail.trim()) return;
    this.selectGoogleAccount(this.customGoogleEmail.trim(), this.customGoogleEmail.split('@')[0]);
  }

  selectTelegramAccount(username: string, phone: string, name: string): void {
    const res = this.authService.loginWithSocial('telegram', {
      telegramUsername: username,
      phone,
      name
    });
    if (res.success) {
      this.closeSocialModal();
      this.alertType.set('success');
      this.alertMessage.set(this.translationService.t('auth.login_success'));
      setTimeout(() => this.goAfterLogin(), 600);
    }
  }

  onConfirmTelegram(e: Event): void {
    e.preventDefault();
    const handle = this.customTelegramHandle.trim();
    if (!handle) return;
    const isPhone = /^[0-9+ ]+$/.test(handle);
    this.selectTelegramAccount(
      isPhone ? '' : handle.replace(/^@/, ''),
      isPhone ? handle : '',
      handle
    );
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
      setTimeout(() => this.goAfterLogin(), 600);
    } else {
      this.alertType.set('error');
      this.alertMessage.set(res.message || 'Error');
    }
  }

  /** Back to the page the guard sent the visitor away from, or the events hub. */
  private goAfterLogin(): void {
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    const safe = !!returnUrl && returnUrl.startsWith('/') && !returnUrl.startsWith('//') && !returnUrl.startsWith('/auth');
    this.router.navigateByUrl(safe ? returnUrl! : '/plans');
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
      setTimeout(() => this.goAfterLogin(), 600);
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
      // Back to sign-in with the email pre-filled
      setTimeout(() => this.goToLogin(this.forgotEmail), 1200);
    } else {
      this.alertType.set('error');
      this.alertMessage.set(res.message || 'Error');
    }
  }
}
