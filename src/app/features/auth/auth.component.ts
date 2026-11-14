import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="auth-page">
      <div class="auth-card glass-card">
        <!-- Logo & Header -->
        <div class="auth-header">
          <div class="brand-rings">
            <i class="fa-solid fa-ring"></i>
          </div>
          <h2>{{ isRegisterMode() ? 'បង្កើតគណនីថ្មី' : 'ចូលប្រើប្រាស់ប្រព័ន្ធ' }}</h2>
          <p class="auth-subtitle">
            {{ isRegisterMode() ? 'ចុះឈ្មោះដើម្បីបង្កើត និងគ្រប់គ្រងពិធីមង្គលការរបស់អ្នក' : 'បញ្ចូលព័ត៌មានគណនីរបស់អ្នកដើម្បីបន្ត' }}
          </p>
        </div>

        <!-- Mode Toggle Tabs -->
        <div class="auth-toggle-bar">
          <button class="toggle-btn" [class.active]="!isRegisterMode()" (click)="isRegisterMode.set(false)">
            ចូលគណនី (Login)
          </button>
          <button class="toggle-btn" [class.active]="isRegisterMode()" (click)="isRegisterMode.set(true)">
            ចុះឈ្មោះ (Register)
          </button>
        </div>

        <!-- Feedback Alert -->
        @if (alertMessage()) {
          <div class="alert-box" [ngClass]="alertType() === 'error' ? 'alert-error' : 'alert-success'">
            <i class="fa-solid" [ngClass]="alertType() === 'error' ? 'fa-circle-exclamation' : 'fa-circle-check'"></i>
            <span>{{ alertMessage() }}</span>
          </div>
        }

        <!-- LOGIN FORM -->
        @if (!isRegisterMode()) {
          <form (submit)="onLogin($event)" class="auth-form">
            <div class="form-group">
              <label><i class="fa-solid fa-envelope"></i> អ៊ីមែល (Email) *</label>
              <input type="email" [(ngModel)]="loginEmail" name="email" required placeholder="heng@loemheng.com" />
            </div>

            <div class="form-group">
              <label><i class="fa-solid fa-lock"></i> ពាក្យសម្ងាត់ (Password) *</label>
              <input type="password" [(ngModel)]="loginPassword" name="password" required placeholder="••••••••" />
            </div>

            <button type="submit" class="btn btn-primary btn-block">
              <i class="fa-solid fa-right-to-bracket"></i> ចូលគណនី
            </button>

            <!-- Quick Demo Login Button -->
            <div class="demo-login-divider">
              <span>ឬសាកល្បងភ្លាមៗ</span>
            </div>
            <button type="button" class="btn btn-secondary btn-block" (click)="quickDemoLogin()">
              <i class="fa-solid fa-bolt"></i> ចូលសាកល្បងជា Demo User
            </button>
          </form>
        }

        <!-- REGISTER FORM -->
        @if (isRegisterMode()) {
          <form (submit)="onRegister($event)" class="auth-form">
            <div class="form-group">
              <label><i class="fa-solid fa-user"></i> ឈ្មោះពេញ (Full Name) *</label>
              <input type="text" [(ngModel)]="regName" name="name" required placeholder="ឧ. លឹម ហេង" />
            </div>

            <div class="form-group">
              <label><i class="fa-solid fa-envelope"></i> អ៊ីមែល (Email) *</label>
              <input type="email" [(ngModel)]="regEmail" name="email" required placeholder="youremail@example.com" />
            </div>

            <div class="form-group">
              <label><i class="fa-solid fa-phone"></i> លេខទូរស័ព្ទ (Phone Number)</label>
              <input type="tel" [(ngModel)]="regPhone" name="phone" placeholder="012 345 678" />
            </div>

            <div class="form-group">
              <label><i class="fa-solid fa-lock"></i> ពាក្យសម្ងាត់ (Password) *</label>
              <input type="password" [(ngModel)]="regPassword" name="password" required placeholder="យ៉ាងហោចណាស់ ៦ តួអក្សរ" />
            </div>

            <div class="terms-note">
              <small><i class="fa-solid fa-shield-halved"></i> គណនីធម្មតាទទួលបានការបង្កើត <strong>៣ ព្រឹត្តិការណ៍ឥតគិតថ្លៃ (3 Free Events)</strong> ដោយស្វ័យប្រវត្តិ។</small>
            </div>

            <button type="submit" class="btn btn-primary btn-block">
              <i class="fa-solid fa-user-plus"></i> បង្កើតគណនី
            </button>
          </form>
        }
      </div>
    </div>
  `,
  styles: [`
    .auth-page {
      min-height: calc(100vh - 65px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 30px 16px;
      background: linear-gradient(135deg, #1c060d 0%, #2e0915 50%, #150308 100%);
    }

    .auth-card {
      width: 100%;
      max-width: 440px;
      padding: 32px 28px;
      border-radius: var(--radius-lg);
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.4);
    }

    .auth-header {
      text-align: center;
      margin-bottom: 24px;
    }

    .brand-rings {
      width: 50px;
      height: 50px;
      border-radius: 50%;
      background: var(--gold-gradient);
      color: #380710;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.4rem;
      margin: 0 auto 12px;
      box-shadow: 0 4px 14px rgba(245, 184, 15, 0.4);
    }

    .auth-header h2 {
      font-size: 1.4rem;
      color: #1e293b;
      margin-bottom: 4px;
    }

    .auth-subtitle {
      font-size: 0.85rem;
      color: #64748b;
    }

    .auth-toggle-bar {
      display: grid;
      grid-template-columns: 1fr 1fr;
      background: #f1f5f9;
      border-radius: 8px;
      padding: 4px;
      margin-bottom: 20px;
    }

    .toggle-btn {
      padding: 8px;
      font-size: 0.88rem;
      font-weight: 600;
      border-radius: 6px;
      color: #475569;
      transition: all 0.2s ease;
    }

    .toggle-btn.active {
      background: #ffffff;
      color: #380710;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
    }

    .alert-box {
      padding: 10px 14px;
      border-radius: 8px;
      font-size: 0.85rem;
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 16px;
    }

    .alert-error {
      background: #fee2e2;
      color: #b91c1c;
      border: 1px solid #fecaca;
    }

    .alert-success {
      background: #dcfce7;
      color: #15803d;
      border: 1px solid #bbf7d0;
    }

    .auth-form {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .form-group label {
      font-size: 0.82rem;
      font-weight: 600;
      color: #334155;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .form-group input {
      padding: 10px 12px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font-size: 0.9rem;
      outline: none;
    }

    .form-group input:focus {
      border-color: #f5b80f;
      box-shadow: 0 0 0 3px rgba(245, 184, 15, 0.2);
    }

    .btn-block {
      width: 100%;
      padding: 12px;
      font-size: 0.95rem;
      margin-top: 6px;
    }

    .demo-login-divider {
      text-align: center;
      margin: 8px 0;
      position: relative;
    }

    .demo-login-divider span {
      font-size: 0.75rem;
      color: #94a3b8;
      background: #ffffff;
      padding: 0 8px;
      position: relative;
      z-index: 1;
    }

    .demo-login-divider::before {
      content: '';
      position: absolute;
      left: 0;
      right: 0;
      top: 50%;
      height: 1px;
      background: #e2e8f0;
    }

    .terms-note {
      color: #64748b;
      font-size: 0.8rem;
    }

    @media (max-width: 480px) {
      .auth-page {
        padding: 20px 12px;
      }
      .auth-card {
        padding: 24px 16px;
      }
      .brand-rings {
        width: 44px;
        height: 44px;
        font-size: 1.2rem;
      }
      .auth-header h2 {
        font-size: 1.25rem;
      }
    }
  `]
})
export class AuthComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  isRegisterMode = signal<boolean>(false);
  alertMessage = signal<string | null>(null);
  alertType = signal<'error' | 'success'>('error');

  // Login inputs
  loginEmail = 'heng@loemheng.com';
  loginPassword = '';

  // Register inputs
  regName = '';
  regEmail = '';
  regPhone = '';
  regPassword = '';

  onLogin(e: Event): void {
    e.preventDefault();
    this.alertMessage.set(null);
    const res = this.authService.login({
      email: this.loginEmail,
      password: this.loginPassword
    });

    if (res.success) {
      this.alertType.set('success');
      this.alertMessage.set('ចូលគណនីជោគជ័យ! កំពុងផ្ទេរ...');
      setTimeout(() => this.router.navigate(['/plans']), 600);
    } else {
      this.alertType.set('error');
      this.alertMessage.set(res.message || 'ការចូលគណនីមិនបានសម្រេច');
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
    const res = this.authService.register({
      name: this.regName,
      email: this.regEmail,
      phone: this.regPhone,
      password: this.regPassword
    });

    if (res.success) {
      this.alertType.set('success');
      this.alertMessage.set('បានបង្កើតគណនីដោយជោគជ័យ!');
      setTimeout(() => this.router.navigate(['/plans']), 600);
    } else {
      this.alertType.set('error');
      this.alertMessage.set(res.message || 'ការចុះឈ្មោះមិនបានសម្រេច');
    }
  }
}
