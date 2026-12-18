import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { GasApiService } from '../../core/services/gas-api.service';
import { PlanService } from '../../core/services/plan.service';
import { TranslationService, TranslatePipe } from '../../core/services/translation.service';
import { GuestWish } from '../../core/models/guest.model';
import { exportXlsx } from '../../core/utils/xlsx-export';
import { SearchableSelectDirective } from '../../core/directives/searchable-select.directive';

type FilterType = 'all' | 'attended' | 'afar' | 'popular' | 'groom' | 'bride';
type SortType = 'newest' | 'oldest' | 'likes' | 'name';

interface ConfettiParticle {
  id: number;
  x: number;
  y: number;
  color: string;
  size: number;
  rotation: number;
  delay: number;
}

@Component({
  selector: 'app-wishes',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TranslatePipe, SearchableSelectDirective],
  template: `
    <div class="wishes-page">
      <!-- 1. HERO HEADER BANNER -->
      <div class="wishes-hero glass-card">
        <div class="hero-decorations">
          <div class="rings-decor">
            <i class="fa-solid fa-heart gold-icon heart-pulse"></i>
          </div>
          <div class="couple-tag">
            <i class="fa-solid fa-ring"></i>
            <span>{{ activePlan().groomName }} &bull; {{ activePlan().brideName }}</span>
          </div>
        </div>

        <h1 class="page-title">{{ 'wish.title' | translate }}</h1>
        <p class="page-subtitle">{{ 'wish.subtitle' | translate }}</p>

        <div class="cta-actions-row">
          <button type="button" class="btn btn-primary btn-sparkle" (click)="openWishModal()">
            <i class="fa-solid fa-pen-nib"></i>
            <span>{{ 'wish.leave_wish' | translate }}</span>
          </button>

          <a [routerLink]="invitationRoute()" target="_blank" class="btn btn-outline-gold">
            <i class="fa-solid fa-arrow-up-right-from-square"></i>
            <span>{{ 'wish.view_invitation' | translate }}</span>
          </a>

          <button type="button" class="btn btn-ghost" (click)="exportToExcel()" [title]="'wish.export_btn' | translate">
            <i class="fa-solid fa-file-arrow-down"></i>
            <span>{{ 'wish.export_btn' | translate }}</span>
          </button>
        </div>
      </div>

      <!-- 2. EXECUTIVE METRICS KPI BAR -->
      <div class="stats-grid">
        <div class="stat-card glass-card">
          <div class="stat-icon-box bg-gold-subtle">
            <i class="fa-solid fa-envelope-open-text text-gold"></i>
          </div>
          <div class="stat-data">
            <span class="stat-num">{{ toDisplayNum(totalCount()) }}</span>
            <span class="stat-label">{{ 'wish.stat_total' | translate }}</span>
          </div>
        </div>

        <div class="stat-card glass-card">
          <div class="stat-icon-box bg-green-subtle">
            <i class="fa-solid fa-circle-check text-green"></i>
          </div>
          <div class="stat-data">
            <span class="stat-num">{{ toDisplayNum(attendedCount()) }}</span>
            <span class="stat-label">{{ 'wish.stat_attended' | translate }}</span>
          </div>
        </div>

        <div class="stat-card glass-card">
          <div class="stat-icon-box bg-purple-subtle">
            <i class="fa-solid fa-paper-plane text-purple"></i>
          </div>
          <div class="stat-data">
            <span class="stat-num">{{ toDisplayNum(afarCount()) }}</span>
            <span class="stat-label">{{ 'wish.stat_afar' | translate }}</span>
          </div>
        </div>

        <div class="stat-card glass-card">
          <div class="stat-icon-box bg-rose-subtle">
            <i class="fa-solid fa-heart text-rose"></i>
          </div>
          <div class="stat-data">
            <span class="stat-num">{{ toDisplayNum(totalLikes()) }}</span>
            <span class="stat-label">{{ 'wish.stat_likes' | translate }}</span>
          </div>
        </div>
      </div>

      <!-- 3. SEARCH, FILTER & SORT TOOLBAR -->
      <div class="wishes-toolbar glass-card">
        <!-- Search Field -->
        <div class="search-box-wrapper">
          <i class="fa-solid fa-magnifying-glass search-icon"></i>
          <input
            type="text"
            [ngModel]="searchQuery()"
            (ngModelChange)="searchQuery.set($event)"
            [placeholder]="'wish.search_ph' | translate"
            class="search-input"
          />
          @if (searchQuery()) {
            <button type="button" class="clear-search-btn" (click)="searchQuery.set('')">
              <i class="fa-solid fa-xmark"></i>
            </button>
          }
        </div>

        <!-- Filter Tags -->
        <div class="filter-pills-row">
          <button
            type="button"
            class="pill-btn"
            [class.active]="activeFilter() === 'all'"
            (click)="activeFilter.set('all')"
          >
            {{ 'wish.filter_all' | translate }} ({{ toDisplayNum(totalCount()) }})
          </button>
          <button
            type="button"
            class="pill-btn"
            [class.active]="activeFilter() === 'attended'"
            (click)="activeFilter.set('attended')"
          >
            <i class="fa-solid fa-check"></i> {{ 'wish.filter_attended' | translate }} ({{ toDisplayNum(attendedCount()) }})
          </button>
          <button
            type="button"
            class="pill-btn"
            [class.active]="activeFilter() === 'afar'"
            (click)="activeFilter.set('afar')"
          >
            <i class="fa-solid fa-paper-plane"></i> {{ 'wish.filter_afar' | translate }} ({{ toDisplayNum(afarCount()) }})
          </button>
          <button
            type="button"
            class="pill-btn"
            [class.active]="activeFilter() === 'popular'"
            (click)="activeFilter.set('popular')"
          >
            <i class="fa-solid fa-heart text-rose"></i> {{ 'wish.filter_popular' | translate }}
          </button>
          <button
            type="button"
            class="pill-btn"
            [class.active]="activeFilter() === 'groom'"
            (click)="activeFilter.set('groom')"
          >
            {{ 'wish.filter_groom' | translate }}
          </button>
          <button
            type="button"
            class="pill-btn"
            [class.active]="activeFilter() === 'bride'"
            (click)="activeFilter.set('bride')"
          >
            {{ 'wish.filter_bride' | translate }}
          </button>
        </div>

        <!-- Sort Select -->
        <div class="sort-select-wrapper">
          <i class="fa-solid fa-arrow-down-wide-short sort-icon"></i>
          <select
            [ngModel]="activeSort()"
            (ngModelChange)="activeSort.set($event)"
            class="sort-dropdown"
          >
            <option value="newest">{{ 'wish.sort_newest' | translate }}</option>
            <option value="oldest">{{ 'wish.sort_oldest' | translate }}</option>
            <option value="likes">{{ 'wish.sort_popular' | translate }}</option>
            <option value="name">{{ 'wish.sort_name' | translate }}</option>
          </select>
        </div>
      </div>

      <!-- 4. WISHES CARDS GRID -->
      <div class="wishes-grid">
        @if (isLoading()) {
          <!-- Skeleton Loaders -->
          @for (i of [1, 2, 3, 4, 5, 6]; track i) {
            <div class="wish-card skeleton-card glass-card">
              <div class="skeleton-header">
                <div class="skeleton-circle"></div>
                <div class="skeleton-lines">
                  <div class="skeleton-bar w-60"></div>
                  <div class="skeleton-bar w-40"></div>
                </div>
              </div>
              <div class="skeleton-body">
                <div class="skeleton-bar w-90"></div>
                <div class="skeleton-bar w-80"></div>
              </div>
            </div>
          }
        } @else {
          @for (wish of filteredWishes(); track wish.id || wish.name + $index) {
            <div class="wish-card glass-card" [class.highlighted-card]="isLiked(wish.id)">
              <div class="wish-top">
                <div class="avatar-circle" [ngClass]="getAvatarClass(wish.side)">
                  <span class="avatar-initial">{{ getInitial(wish.name) }}</span>
                </div>
                <div class="guest-info">
                  <div class="name-row">
                    <span class="guest-name">{{ wish.title ? wish.title + ' ' : '' }}{{ wish.name }}</span>
                    @if (wish.side && wish.side !== 'both') {
                      <span class="side-badge" [class.side-groom]="wish.side === 'groom'" [class.side-bride]="wish.side === 'bride'">
                        {{ wish.side === 'groom' ? ('wish.side_groom' | translate) : ('wish.side_bride' | translate) }}
                      </span>
                    }
                  </div>
                  <span class="badge" [ngClass]="wish.rsvp === 'no' ? 'badge-neutral' : 'badge-success'">
                    <i class="fa-solid" [ngClass]="wish.rsvp === 'no' ? 'fa-paper-plane' : 'fa-circle-check'"></i>
                    {{ wish.rsvp === 'no' ? ('wish.not_attended' | translate) : ('wish.attended' | translate) }}
                  </span>
                </div>
              </div>

              <div class="wish-divider">
                <img src="assets/images/underline-kbach-khmer-02.png" alt="Khmer pattern divider" />
              </div>

              <div class="wish-message-body">
                <i class="fa-solid fa-quote-left quote-icon"></i>
                <p class="wish-quote">{{ wish.note }}</p>
              </div>

              <div class="wish-footer">
                <div class="wish-meta">
                  <span class="wish-time" [title]="wish.timestamp || ''">
                    <i class="fa-regular fa-clock"></i> {{ formatRelativeTime(wish.timestamp) }}
                  </span>
                </div>

                <div class="wish-card-actions">
                  <!-- Like / Heart Button -->
                  <button
                    type="button"
                    class="action-btn like-btn"
                    [class.liked]="isLiked(wish.id)"
                    (click)="onToggleLike(wish, $event)"
                    [title]="'wish.stat_likes' | translate"
                  >
                    <i class="fa-heart" [ngClass]="isLiked(wish.id) ? 'fa-solid text-rose heart-bounce' : 'fa-regular'"></i>
                    <span class="like-counter">{{ toDisplayNum(wish.likes || 0) }}</span>
                  </button>

                  <!-- Copy Button -->
                  <button
                    type="button"
                    class="action-btn icon-only-btn"
                    (click)="copyWish(wish)"
                    [title]="'wish.copy' | translate"
                  >
                    <i class="fa-regular fa-copy"></i>
                  </button>

                  <!-- Share Button -->
                  <button
                    type="button"
                    class="action-btn icon-only-btn"
                    (click)="shareWish(wish)"
                    [title]="'wish.share' | translate"
                  >
                    <i class="fa-solid fa-share-nodes"></i>
                  </button>
                </div>
              </div>
            </div>
          } @empty {
            <div class="empty-wishes glass-card">
              <div class="empty-icon-wrap">
                <i class="fa-regular fa-heart"></i>
              </div>
              <h3 class="empty-title">{{ 'wish.empty_title' | translate }}</h3>
              <p class="empty-desc">{{ 'wish.empty_desc' | translate }}</p>
              <button type="button" class="btn btn-primary" (click)="openWishModal()">
                <i class="fa-solid fa-pen-nib"></i> {{ 'wish.send_now' | translate }}
              </button>
            </div>
          }
        }
      </div>

      <!-- 5. WRITE A WISH MODAL -->
      @if (isModalOpen()) {
        <div class="modal-backdrop" (click)="closeWishModal()">
          <div class="modal-dialog glass-card" (click)="$event.stopPropagation()">
            <!-- Modal Header -->
            <div class="modal-header">
              <div class="modal-title-wrap">
                <div class="modal-icon">
                  <i class="fa-solid fa-feather-pointed gold-icon"></i>
                </div>
                <div>
                  <h3 class="modal-title">{{ 'wish.modal_title' | translate }}</h3>
                  <p class="modal-subtitle">{{ 'wish.modal_subtitle' | translate }}</p>
                </div>
              </div>
              <button type="button" class="modal-close-btn" (click)="closeWishModal()">
                <i class="fa-solid fa-xmark"></i>
              </button>
            </div>

            <!-- Modal Form Body -->
            <form class="modal-form" (submit)="onSubmitWish($event)">
              <div class="form-row two-cols">
                <!-- Honorific / Title -->
                <div class="form-group">
                  <label class="form-label">{{ 'wish.form_title' | translate }}</label>
                  <select
                    [ngModel]="formTitle()"
                    (ngModelChange)="formTitle.set($event)"
                    name="title"
                    class="form-control"
                  >
                    <option value="">{{ 'common.all' | translate }} / គ្មាន</option>
                    <option value="ឯកឧត្តម">ឯកឧត្តម (His Excellency)</option>
                    <option value="លោកជំទាវ">លោកជំទាវ (Her Excellency)</option>
                    <option value="លោក">លោក (Mr.)</option>
                    <option value="លោកស្រី">លោកស្រី (Mrs.)</option>
                    <option value="អ្នកនាង">អ្នកនាង (Ms.)</option>
                    <option value="កញ្ញា">កញ្ញា (Miss)</option>
                    <option value="សម្លាញ់">សម្លាញ់ (Dear Friend)</option>
                    <option value="លោកគ្រូ">លោកគ្រូ (Teacher)</option>
                  </select>
                </div>

                <!-- Guest Name -->
                <div class="form-group">
                  <label class="form-label">{{ 'wish.form_name' | translate }}</label>
                  <input
                    type="text"
                    [ngModel]="formName()"
                    (ngModelChange)="formName.set($event)"
                    name="name"
                    required
                    [placeholder]="'wish.form_name_ph' | translate"
                    class="form-control"
                  />
                </div>
              </div>

              <div class="form-row two-cols">
                <!-- Connection / Side -->
                <div class="form-group">
                  <label class="form-label">{{ 'wish.form_side' | translate }}</label>
                  <select
                    [ngModel]="formSide()"
                    (ngModelChange)="formSide.set($event)"
                    name="side"
                    class="form-control"
                  >
                    <option value="both">{{ 'wish.side_both' | translate }}</option>
                    <option value="groom">{{ 'wish.side_groom' | translate }}</option>
                    <option value="bride">{{ 'wish.side_bride' | translate }}</option>
                  </select>
                </div>

                <!-- Attendance / RSVP -->
                <div class="form-group">
                  <label class="form-label">{{ 'wish.form_rsvp' | translate }}</label>
                  <div class="rsvp-toggle-group">
                    <label class="radio-pill" [class.selected]="formRsvp() === 'yes'">
                      <input
                        type="radio"
                        name="rsvp"
                        value="yes"
                        [checked]="formRsvp() === 'yes'"
                        (change)="formRsvp.set('yes')"
                      />
                      <i class="fa-solid fa-circle-check text-green"></i>
                      <span>{{ 'wish.attended' | translate }}</span>
                    </label>
                    <label class="radio-pill" [class.selected]="formRsvp() === 'no'">
                      <input
                        type="radio"
                        name="rsvp"
                        value="no"
                        [checked]="formRsvp() === 'no'"
                        (change)="formRsvp.set('no')"
                      />
                      <i class="fa-solid fa-paper-plane text-purple"></i>
                      <span>{{ 'wish.not_attended' | translate }}</span>
                    </label>
                  </div>
                </div>
              </div>

              <!-- Quick Blessing Presets -->
              <div class="presets-section">
                <span class="presets-label">
                  <i class="fa-solid fa-wand-magic-sparkles gold-icon"></i>
                  {{ 'wish.form_presets_label' | translate }}
                </span>
                <div class="preset-chips">
                  @for (preset of presetBlessings; track $index) {
                    <button
                      type="button"
                      class="preset-chip"
                      (click)="insertPreset(preset)"
                    >
                      {{ preset }}
                    </button>
                  }
                </div>
              </div>

              <!-- Blessing Message Textarea -->
              <div class="form-group">
                <div class="label-with-counter">
                  <label class="form-label">{{ 'wish.form_note' | translate }}</label>
                  <span class="char-count">{{ formNote().length }} / 350</span>
                </div>
                <textarea
                  [ngModel]="formNote()"
                  (ngModelChange)="formNote.set($event)"
                  name="note"
                  rows="3"
                  maxlength="350"
                  required
                  [placeholder]="'wish.form_note_ph' | translate"
                  class="form-control textarea-input"
                ></textarea>
              </div>

              <!-- Submit Buttons -->
              <div class="modal-footer">
                <button type="button" class="btn btn-outline" (click)="closeWishModal()">
                  {{ 'wish.form_cancel' | translate }}
                </button>
                <button
                  type="submit"
                  class="btn btn-primary"
                  [disabled]="isSubmitting() || !formName().trim() || !formNote().trim()"
                >
                  <i class="fa-solid" [ngClass]="isSubmitting() ? 'fa-spinner fa-spin' : 'fa-paper-plane'"></i>
                  <span>{{ isSubmitting() ? ('wish.form_submitting' | translate) : ('wish.form_submit' | translate) }}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- 6. CELEBRATION CONFETTI PARTICLES -->
      @if (confettiParticles().length > 0) {
        <div class="confetti-container" aria-hidden="true">
          @for (p of confettiParticles(); track p.id) {
            <span
              class="confetti-piece"
              [style.left.px]="p.x"
              [style.top.px]="p.y"
              [style.background-color]="p.color"
              [style.width.px]="p.size"
              [style.height.px]="p.size"
              [style.animation-delay.ms]="p.delay"
            ></span>
          }
        </div>
      }

      <!-- 7. FLOATING TOAST NOTIFICATION -->
      @if (toastMessage()) {
        <div class="floating-toast glass-card">
          <i class="fa-solid fa-circle-check toast-icon"></i>
          <span>{{ toastMessage() }}</span>
        </div>
      }
    </div>
  `,
  styles: [`
    .wishes-page {
      width: 100%;
      margin: 0;
      padding: 24px 32px 80px;
      display: flex;
      flex-direction: column;
      gap: 24px;
    }

    /* 1. HERO HEADER */
    .wishes-hero {
      text-align: center;
      position: relative;
      padding: 36px 24px 32px;
      border-radius: var(--radius-lg, 20px);
      background: linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(254, 249, 235, 0.85) 100%);
      border: 1px solid rgba(245, 184, 15, 0.35);
      box-shadow: 0 10px 30px rgba(56, 7, 16, 0.05);
      overflow: hidden;
    }

    .hero-decorations {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      margin-bottom: 12px;
    }

    .rings-decor {
      font-size: var(--fs-3xl);
    }

    .heart-pulse {
      animation: heartbeat 2s infinite ease-in-out;
      display: inline-block;
    }

    @keyframes heartbeat {
      0%, 100% { transform: scale(1); }
      14% { transform: scale(1.18); }
      28% { transform: scale(1); }
      42% { transform: scale(1.15); }
      70% { transform: scale(1); }
    }

    .couple-tag {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 4px 14px;
      border-radius: 999px;
      background: rgba(245, 184, 15, 0.15);
      color: #92400e;
      font-size: var(--fs-sm);
      font-weight: 600;
      letter-spacing: 0.3px;
    }

    .page-title {
      font-size: var(--fs-3xl);
      color: #380710;
      margin-bottom: 8px;
      line-height: 1.3;
    }

    .page-subtitle {
      color: #64748b;
      font-size: var(--fs-base);
      max-width: 680px;
      margin: 0 auto 24px;
      line-height: 1.6;
    }

    .cta-actions-row {
      display: flex;
      justify-content: center;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 10px 20px;
      border-radius: var(--radius-md, 14px);
      font-size: var(--fs-base);
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;
      text-decoration: none;
    }

    .btn-primary {
      background: linear-gradient(135deg, #f5b80f 0%, #d97706 100%);
      color: #380710;
      box-shadow: 0 4px 14px rgba(245, 184, 15, 0.4);
      border: 1px solid rgba(245, 184, 15, 0.6);
    }

    .btn-primary:hover:not(:disabled) {
      transform: translateY(-2px);
      box-shadow: 0 6px 20px rgba(245, 184, 15, 0.55);
    }

    .btn-outline-gold {
      background: #ffffff;
      color: #92400e;
      border: 1px solid #f5b80f;
    }

    .btn-outline-gold:hover {
      background: rgba(245, 184, 15, 0.1);
      transform: translateY(-2px);
    }

    .btn-ghost {
      background: transparent;
      color: #475569;
      border: 1px solid #cbd5e1;
    }

    .btn-ghost:hover {
      background: #f1f5f9;
      color: #1e293b;
    }

    .gold-icon {
      color: #f5b80f;
    }

    /* 2. STATS KPI GRID */
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 16px;
    }

    .stat-card {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 18px 20px;
      border-radius: var(--radius-md, 14px);
      background: #ffffff;
      border: 1px solid #e2e8f0;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.03);
      transition: transform 0.2s ease;
    }

    .stat-card:hover {
      transform: translateY(-2px);
    }

    .stat-icon-box {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--fs-lg);
      flex-shrink: 0;
    }

    .bg-gold-subtle { background: rgba(245, 184, 15, 0.15); }
    .bg-green-subtle { background: rgba(16, 185, 129, 0.15); }
    .bg-purple-subtle { background: rgba(139, 92, 246, 0.15); }
    .bg-rose-subtle { background: rgba(244, 63, 94, 0.15); }

    .text-gold { color: #d97706; }
    .text-green { color: #059669; }
    .text-purple { color: #7c3aed; }
    .text-rose { color: #e11d48; }

    .stat-data {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .stat-num {
      font-size: var(--fs-xl);
      font-weight: 700;
      color: #0f172a;
      line-height: 1.1;
    }

    .stat-label {
      font-size: var(--fs-sm);
      color: #64748b;
      font-weight: 500;
    }

    /* 3. TOOLBAR (Search, Filters, Sort) */
    .wishes-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 14px;
      padding: 14px 20px;
      background: #ffffff;
      border-radius: var(--radius-md, 14px);
      border: 1px solid #e2e8f0;
    }

    .search-box-wrapper {
      position: relative;
      display: flex;
      align-items: center;
      width: 100%;
      max-width: 320px;
    }

    .search-icon {
      position: absolute;
      left: 12px;
      color: #94a3b8;
      font-size: var(--fs-sm);
      pointer-events: none;
    }

    .search-input {
      width: 100%;
      padding: 9px 36px 9px 34px;
      border-radius: 10px;
      border: 1px solid #cbd5e1;
      background: #f8fafc;
      font-size: var(--fs-sm);
      outline: none;
      transition: all 0.2s ease;
    }

    .search-input:focus {
      border-color: #f5b80f;
      background: #ffffff;
      box-shadow: 0 0 0 3px rgba(245, 184, 15, 0.2);
    }

    .clear-search-btn {
      position: absolute;
      right: 10px;
      color: #94a3b8;
      font-size: var(--fs-sm);
      padding: 4px;
      cursor: pointer;
    }

    .clear-search-btn:hover {
      color: #334155;
    }

    .filter-pills-row {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }

    .pill-btn {
      padding: 7px 14px;
      border-radius: 999px;
      background: #f1f5f9;
      color: #475569;
      font-size: var(--fs-sm);
      font-weight: 600;
      border: 1px solid #e2e8f0;
      cursor: pointer;
      transition: all 0.15s ease;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .pill-btn:hover {
      background: #e2e8f0;
      color: #1e293b;
    }

    .pill-btn.active {
      background: #380710;
      color: #f5b80f;
      border-color: #380710;
      box-shadow: 0 2px 8px rgba(56, 7, 16, 0.25);
    }

    .sort-select-wrapper {
      position: relative;
      display: flex;
      align-items: center;
    }

    .sort-icon {
      position: absolute;
      left: 10px;
      color: #64748b;
      font-size: var(--fs-sm);
      pointer-events: none;
    }

    .sort-dropdown {
      padding: 8px 12px 8px 30px;
      border-radius: 10px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #334155;
      font-size: var(--fs-sm);
      font-weight: 500;
      outline: none;
      cursor: pointer;
    }

    .sort-dropdown:focus {
      border-color: #f5b80f;
    }

    /* 4. WISHES GRID */
    .wishes-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr));
      gap: 20px;
    }

    .wish-card {
      padding: 22px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      border-radius: var(--radius-md, 14px);
      background: #ffffff;
      border: 1px solid #e2e8f0;
      transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
      position: relative;
    }

    .wish-card:hover {
      transform: translateY(-4px);
      box-shadow: 0 12px 28px rgba(0, 0, 0, 0.08);
      border-color: rgba(245, 184, 15, 0.45);
    }

    .wish-card.highlighted-card {
      border-color: rgba(244, 63, 94, 0.3);
    }

    .wish-top {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .avatar-circle {
      width: 46px;
      height: 46px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: var(--fs-md);
      flex-shrink: 0;
    }

    .avatar-groom {
      background: linear-gradient(135deg, rgba(245, 184, 15, 0.2) 0%, rgba(217, 119, 6, 0.2) 100%);
      color: #b45309;
      border: 1.5px solid rgba(245, 184, 15, 0.5);
    }

    .avatar-bride {
      background: linear-gradient(135deg, rgba(244, 63, 94, 0.15) 0%, rgba(190, 18, 60, 0.2) 100%);
      color: #9f1239;
      border: 1.5px solid rgba(244, 63, 94, 0.4);
    }

    .avatar-neutral {
      background: linear-gradient(135deg, rgba(148, 163, 184, 0.2) 0%, rgba(100, 116, 139, 0.2) 100%);
      color: #475569;
      border: 1.5px solid rgba(148, 163, 184, 0.4);
    }

    .guest-info {
      display: flex;
      flex-direction: column;
      gap: 4px;
      flex: 1;
      min-width: 0;
    }

    .name-row {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .guest-name {
      font-size: var(--fs-base);
      font-weight: 700;
      color: #0f172a;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .side-badge {
      font-size: var(--fs-xs);
      padding: 2px 7px;
      border-radius: 999px;
      font-weight: 600;
    }

    .side-groom {
      background: rgba(245, 184, 15, 0.2);
      color: #92400e;
    }

    .side-bride {
      background: rgba(244, 63, 94, 0.15);
      color: #9f1239;
    }

    .badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: var(--fs-xs);
      padding: 2px 8px;
      border-radius: 999px;
      font-weight: 600;
      width: fit-content;
    }

    .badge-success {
      background: rgba(16, 185, 129, 0.12);
      color: #065f46;
    }

    .badge-neutral {
      background: rgba(139, 92, 246, 0.12);
      color: #5b21b6;
    }

    .wish-divider {
      text-align: center;
      opacity: 0.65;
      margin: 2px 0;
    }

    .wish-divider img {
      max-width: 130px;
      height: auto;
    }

    .wish-message-body {
      flex: 1;
      position: relative;
      padding: 4px 0 8px;
    }

    .quote-icon {
      font-size: var(--fs-md);
      color: rgba(245, 184, 15, 0.5);
      margin-bottom: 6px;
      display: block;
    }

    .wish-quote {
      font-size: var(--fs-base);
      color: #334155;
      line-height: 1.65;
      font-style: italic;
      word-break: break-word;
    }

    .wish-footer {
      border-top: 1px solid #f1f5f9;
      padding-top: 10px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .wish-time {
      font-size: var(--fs-sm);
      color: #94a3b8;
      display: flex;
      align-items: center;
      gap: 5px;
    }

    .wish-card-actions {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .action-btn {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 5px 8px;
      border-radius: 8px;
      font-size: var(--fs-sm);
      color: #64748b;
      cursor: pointer;
      transition: all 0.15s ease;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
    }

    .action-btn:hover {
      background: #f1f5f9;
      color: #1e293b;
    }

    .like-btn.liked {
      background: rgba(244, 63, 94, 0.1);
      border-color: rgba(244, 63, 94, 0.3);
      color: #e11d48;
    }

    .heart-bounce {
      animation: heartBounce 0.4s ease;
    }

    @keyframes heartBounce {
      0% { transform: scale(1); }
      50% { transform: scale(1.4); }
      100% { transform: scale(1); }
    }

    .icon-only-btn {
      padding: 6px 9px;
    }

    /* Skeleton Loading Cards */
    .skeleton-card {
      pointer-events: none;
    }

    .skeleton-header {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .skeleton-circle {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: #e2e8f0;
      animation: pulseSkeleton 1.5s infinite;
    }

    .skeleton-lines {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .skeleton-bar {
      height: 12px;
      border-radius: 6px;
      background: #e2e8f0;
      animation: pulseSkeleton 1.5s infinite;
    }

    .skeleton-body {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 12px;
    }

    .w-40 { width: 40%; }
    .w-60 { width: 60%; }
    .w-80 { width: 80%; }
    .w-90 { width: 90%; }

    @keyframes pulseSkeleton {
      0%, 100% { opacity: 0.6; }
      50% { opacity: 0.3; }
    }

    /* Empty State */
    .empty-wishes {
      grid-column: 1 / -1;
      text-align: center;
      padding: 64px 20px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
      border-radius: var(--radius-md, 14px);
    }

    .empty-icon-wrap {
      width: 72px;
      height: 72px;
      border-radius: 50%;
      background: rgba(245, 184, 15, 0.15);
      color: #d97706;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--fs-3xl);
      margin-bottom: 6px;
    }

    .empty-title {
      font-size: var(--fs-lg);
      color: #1e293b;
      margin: 0;
    }

    .empty-desc {
      color: #64748b;
      max-width: 440px;
      line-height: 1.5;
      margin-bottom: 8px;
    }

    /* 5. MODAL */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 999;
      background: rgba(15, 23, 42, 0.65);
      backdrop-filter: blur(6px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      animation: fadeIn 0.2s ease;
    }

    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    .modal-dialog {
      width: 100%;
      max-width: 600px;
      background: #ffffff;
      border-radius: 20px;
      box-shadow: 0 20px 45px rgba(0, 0, 0, 0.2);
      border: 1px solid rgba(245, 184, 15, 0.4);
      max-height: 90vh;
      overflow-y: auto;
      animation: modalSlideUp 0.25s cubic-bezier(0.16, 1, 0.3, 1);
    }

    @keyframes modalSlideUp {
      from { transform: translateY(20px) scale(0.97); }
      to { transform: translateY(0) scale(1); }
    }

    .modal-header {
      padding: 20px 24px;
      border-bottom: 1px solid #f1f5f9;
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 14px;
    }

    .modal-title-wrap {
      display: flex;
      align-items: center;
      gap: 14px;
    }

    .modal-icon {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: rgba(245, 184, 15, 0.15);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--fs-lg);
      flex-shrink: 0;
    }

    .modal-title {
      font-size: var(--fs-lg);
      color: #380710;
      margin-bottom: 2px;
    }

    .modal-subtitle {
      font-size: var(--fs-sm);
      color: #64748b;
    }

    .modal-close-btn {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      background: #f1f5f9;
      color: #64748b;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font-size: var(--fs-base);
      transition: all 0.15s ease;
    }

    .modal-close-btn:hover {
      background: #e2e8f0;
      color: #0f172a;
    }

    .modal-form {
      padding: 24px;
      display: flex;
      flex-direction: column;
      gap: 18px;
    }

    .form-row.two-cols {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .form-label {
      font-size: var(--fs-sm);
      font-weight: 600;
      color: #334155;
    }

    .label-with-counter {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .char-count {
      font-size: var(--fs-sm);
      color: #94a3b8;
    }

    .form-control {
      width: 100%;
      padding: 10px 14px;
      border-radius: 10px;
      border: 1px solid #cbd5e1;
      background: #f8fafc;
      font-size: var(--fs-sm);
      outline: none;
      transition: all 0.2s ease;
    }

    .form-control:focus {
      border-color: #f5b80f;
      background: #ffffff;
      box-shadow: 0 0 0 3px rgba(245, 184, 15, 0.2);
    }

    .textarea-input {
      resize: vertical;
      min-height: 85px;
      font-family: inherit;
    }

    .rsvp-toggle-group {
      display: flex;
      gap: 8px;
    }

    .radio-pill {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 9px 12px;
      border-radius: 10px;
      border: 1.5px solid #e2e8f0;
      background: #f8fafc;
      font-size: var(--fs-sm);
      font-weight: 600;
      color: #475569;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .radio-pill input {
      display: none;
    }

    .radio-pill.selected {
      border-color: #f5b80f;
      background: rgba(245, 184, 15, 0.1);
      color: #92400e;
    }

    /* Preset blessing chips */
    .presets-section {
      display: flex;
      flex-direction: column;
      gap: 8px;
      background: #fffbeb;
      padding: 12px 14px;
      border-radius: 12px;
      border: 1px dashed rgba(245, 184, 15, 0.5);
    }

    .presets-label {
      font-size: var(--fs-sm);
      font-weight: 600;
      color: #92400e;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .preset-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .preset-chip {
      padding: 4px 10px;
      border-radius: 8px;
      background: #ffffff;
      border: 1px solid #fde68a;
      color: #78350f;
      font-size: var(--fs-sm);
      cursor: pointer;
      transition: all 0.15s ease;
      text-align: left;
    }

    .preset-chip:hover {
      background: #fef3c7;
      border-color: #f5b80f;
      transform: translateY(-1px);
    }

    .modal-footer {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 12px;
      padding-top: 10px;
      border-top: 1px solid #f1f5f9;
    }

    .btn-outline {
      padding: 9px 18px;
      border-radius: 10px;
      background: transparent;
      border: 1px solid #cbd5e1;
      color: #475569;
      font-weight: 600;
      cursor: pointer;
    }

    .btn-outline:hover {
      background: #f1f5f9;
      color: #0f172a;
    }

    /* 6. CONFETTI ANIMATION */
    .confetti-container {
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 1000;
      overflow: hidden;
    }

    .confetti-piece {
      position: absolute;
      border-radius: 2px;
      opacity: 0.9;
      animation: confettiFall 2.8s linear forwards;
    }

    @keyframes confettiFall {
      0% {
        transform: translateY(-20px) rotate(0deg);
        opacity: 1;
      }
      80% {
        opacity: 1;
      }
      100% {
        transform: translateY(105vh) rotate(720deg);
        opacity: 0;
      }
    }

    /* 7. FLOATING TOAST */
    .floating-toast {
      position: fixed;
      bottom: 24px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 1001;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 12px 22px;
      border-radius: 999px;
      background: #0f172a;
      color: #ffffff;
      font-size: var(--fs-sm);
      font-weight: 500;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
      border: 1px solid rgba(245, 184, 15, 0.4);
      animation: toastIn 0.25s ease;
    }

    .toast-icon {
      color: #10b981;
      font-size: var(--fs-md);
    }

    @keyframes toastIn {
      from {
        opacity: 0;
        transform: translate(-50%, 15px);
      }
      to {
        opacity: 1;
        transform: translate(-50%, 0);
      }
    }

    /* RESPONSIVE BREAKPOINTS */
    @media (max-width: 1024px) {
      .wishes-page {
        padding: 24px 20px 80px;
      }
      .stats-grid {
        grid-template-columns: repeat(2, 1fr);
      }
    }

    @media (max-width: 900px) {
      .wishes-page {
        padding: 20px 16px 80px;
      }
      .page-title {
        font-size: var(--fs-2xl);
      }
      .wishes-toolbar {
        flex-direction: column;
        align-items: stretch;
      }
      .search-box-wrapper {
        max-width: 100%;
      }
      .sort-select-wrapper {
        align-self: flex-end;
      }
    }

    @media (max-width: 640px) {
      .form-row.two-cols {
        grid-template-columns: 1fr;
      }
      .cta-actions-row {
        flex-direction: column;
        width: 100%;
      }
      .btn {
        width: 100%;
        justify-content: center;
      }
      .stats-grid {
        grid-template-columns: 1fr 1fr;
      }
      .filter-pills-row {
        width: 100%;
        overflow-x: auto;
        flex-wrap: nowrap;
        -webkit-overflow-scrolling: touch;
        padding-bottom: 4px;
      }
      .pill-btn {
        flex-shrink: 0;
      }
      .sort-select-wrapper {
        align-self: stretch;
        width: 100%;
      }
    }

    @media (max-width: 480px) {
      .wishes-page {
        padding: 14px 10px 60px;
      }
      .wishes-hero {
        padding: 24px 16px 20px;
      }
      .page-title {
        font-size: var(--fs-xl);
      }
      .page-subtitle {
        font-size: var(--fs-sm);
        margin-bottom: 16px;
      }
      .stats-grid {
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }
      .stat-card {
        padding: 10px 12px;
        gap: 10px;
      }
      .stat-icon-box {
        width: 36px;
        height: 36px;
        font-size: var(--fs-base);
      }
      .stat-num {
        font-size: var(--fs-lg);
      }
      .stat-label {
        font-size: var(--fs-xs);
      }
      .modal-card {
        max-height: 94vh;
        width: 100%;
        border-radius: 14px;
      }
      .modal-body {
        padding: 16px;
      }
    }
  `]
})
export class WishesComponent implements OnInit {
  private readonly gasApi = inject(GasApiService);
  readonly planService = inject(PlanService);
  private readonly route = inject(ActivatedRoute);
  readonly translationService = inject(TranslationService);

  readonly wishes = signal<GuestWish[]>([]);
  readonly isLoading = signal(true);
  readonly activePlan = this.planService.activePlan;

  // Filter & Search states
  readonly searchQuery = signal('');
  readonly activeFilter = signal<FilterType>('all');
  readonly activeSort = signal<SortType>('newest');

  // Modal & Form states
  readonly isModalOpen = signal(false);
  readonly isSubmitting = signal(false);
  readonly formTitle = signal('');
  readonly formName = signal('');
  readonly formSide = signal<'both' | 'groom' | 'bride'>('both');
  readonly formRsvp = signal<'yes' | 'no'>('yes');
  readonly formNote = signal('');

  // Toast & Confetti states
  readonly toastMessage = signal<string | null>(null);
  readonly confettiParticles = signal<ConfettiParticle[]>([]);
  private toastTimer: any = null;

  // Liked tracking (set of wish ids liked by current user)
  readonly likedIds = signal<Set<string>>(new Set());

  // Quick blessing suggestions
  readonly presetBlessings: string[] = [
    'សូមជូនពរឱ្យមានសុភមង្គល និងទ្រព្យសម្បត្តិហូរហៀរជានិរន្តរ៍! 💖',
    'សូមឱ្យស្រឡាញ់គ្នារហូតដល់ចាស់កោងខ្នង កាន់ដៃគ្នារហូតទៅ! 💑',
    'សូមឱ្យឆាប់ទទួលបានកូនប្រុសស្រីពេញផ្ទះ សុខភាពល្អបរិបូរណ៍! 👶',
    'រីករាយថ្ងៃមង្គលការ សមគ្នាដូចគូព្រេងព្រឹទ្ធ! ✨🎉',
    'សូមឱ្យចំណងអាពាហ៍ពិពាហ៍នេះពោរពេញដោយភាពកក់ក្តៅ និងជោគជ័យ! 💐'
  ];

  // Route for invitation link
  readonly invitationRoute = computed(() => {
    const parentId = this.route.parent?.snapshot.paramMap.get('id');
    const directId = this.route.snapshot.paramMap.get('id');
    const id = parentId || directId || this.planService.activePlanId();
    return id ? ['/plans', id, 'invitation'] : ['/invitation'];
  });

  // KPI Computations
  readonly totalCount = computed(() => this.wishes().length);
  readonly attendedCount = computed(() => this.wishes().filter(w => w.rsvp !== 'no').length);
  readonly afarCount = computed(() => this.wishes().filter(w => w.rsvp === 'no').length);
  readonly totalLikes = computed(() =>
    this.wishes().reduce((acc, w) => acc + (w.likes || 0), 0)
  );

  // Filtered & Sorted Wishes
  readonly filteredWishes = computed(() => {
    let list = [...this.wishes()];
    const query = this.searchQuery().trim().toLowerCase();
    const filter = this.activeFilter();
    const sort = this.activeSort();

    // 1. Search Query Filter
    if (query) {
      list = list.filter(w =>
        w.name.toLowerCase().includes(query) ||
        (w.title && w.title.toLowerCase().includes(query)) ||
        (w.note && w.note.toLowerCase().includes(query))
      );
    }

    // 2. Category / RSVP / Side Filter
    if (filter === 'attended') {
      list = list.filter(w => w.rsvp !== 'no');
    } else if (filter === 'afar') {
      list = list.filter(w => w.rsvp === 'no');
    } else if (filter === 'popular') {
      list = list.filter(w => (w.likes || 0) >= 5);
    } else if (filter === 'groom') {
      list = list.filter(w => w.side === 'groom');
    } else if (filter === 'bride') {
      list = list.filter(w => w.side === 'bride');
    }

    // 3. Sorting
    if (sort === 'newest') {
      list.sort((a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime());
    } else if (sort === 'oldest') {
      list.sort((a, b) => new Date(a.timestamp || 0).getTime() - new Date(b.timestamp || 0).getTime());
    } else if (sort === 'likes') {
      list.sort((a, b) => (b.likes || 0) - (a.likes || 0));
    } else if (sort === 'name') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }

    return list;
  });

  async ngOnInit(): Promise<void> {
    // Sync active plan if routed under /plans/:id/wishes
    const pId = this.route.parent?.snapshot.paramMap.get('id') || this.route.snapshot.paramMap.get('id');
    if (pId && pId !== this.planService.activePlanId()) {
      this.planService.setActivePlan(pId);
    }

    // Load liked wishes set
    this.likedIds.set(this.gasApi.getUserLikedSet());

    try {
      this.isLoading.set(true);
      const data = await this.gasApi.getAllMessages();
      const currentPlanId = this.activePlan().id;
      const planWishes = data.filter(w =>
        w.planId === currentPlanId || (!w.planId && currentPlanId === 'plan_hl_engagement_2026')
      );
      this.wishes.set(planWishes);
    } finally {
      this.isLoading.set(false);
    }
  }

  isLiked(wishId?: string): boolean {
    if (!wishId) return false;
    return this.likedIds().has(wishId);
  }

  onToggleLike(wish: GuestWish, event: MouseEvent): void {
    event.stopPropagation();
    const id = wish.id || `${wish.name}_${wish.timestamp}`;
    const result = this.gasApi.toggleWishLike(id, wish.likes || 0);

    // Update liked set signal
    const updatedSet = new Set(this.likedIds());
    if (result.liked) {
      updatedSet.add(id);
    } else {
      updatedSet.delete(id);
    }
    this.likedIds.set(updatedSet);

    // Update in wishes signal list
    this.wishes.update(items =>
      items.map(item =>
        (item.id === id || item.id === wish.id) ? { ...item, likes: result.likes } : item
      )
    );
  }

  openWishModal(): void {
    this.isModalOpen.set(true);
  }

  closeWishModal(): void {
    this.isModalOpen.set(false);
    this.formTitle.set('');
    this.formName.set('');
    this.formSide.set('both');
    this.formRsvp.set('yes');
    this.formNote.set('');
  }

  insertPreset(preset: string): void {
    const current = this.formNote().trim();
    if (current) {
      this.formNote.set(`${current} ${preset}`);
    } else {
      this.formNote.set(preset);
    }
  }

  async onSubmitWish(e: Event): Promise<void> {
    e.preventDefault();
    const name = this.formName().trim();
    const note = this.formNote().trim();
    if (!name || !note) return;

    this.isSubmitting.set(true);
    try {
      const newWish: GuestWish = {
        planId: this.activePlan().id,
        title: this.formTitle(),
        name,
        side: this.formSide(),
        rsvp: this.formRsvp(),
        note,
        likes: 1,
        timestamp: new Date().toISOString()
      };

      const saved = await this.gasApi.addWish(newWish);
      this.wishes.update(prev => [saved, ...prev]);

      // Automatically mark as liked by author
      if (saved.id) {
        this.onToggleLike(saved, e as unknown as MouseEvent);
      }

      this.closeWishModal();
      this.triggerConfetti();
      this.showToast(this.translationService.t('wish.success_msg'));
    } finally {
      this.isSubmitting.set(false);
    }
  }

  copyWish(wish: GuestWish): void {
    const text = `"${wish.note}" - ${wish.title ? wish.title + ' ' : ''}${wish.name}`;
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        this.showToast(this.translationService.t('wish.copied'));
      }).catch(() => {
        this.fallbackCopy(text);
      });
    } else {
      this.fallbackCopy(text);
    }
  }

  private fallbackCopy(text: string): void {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    this.showToast(this.translationService.t('wish.copied'));
  }

  shareWish(wish: GuestWish): void {
    const title = `${this.activePlan().groomName} & ${this.activePlan().brideName} - ពាក្យជូនពរ`;
    const text = `"${wish.note}" - ${wish.title ? wish.title + ' ' : ''}${wish.name}`;
    const url = typeof window !== 'undefined' ? window.location.href : '';

    if (navigator?.share) {
      navigator.share({ title, text, url }).catch(() => {});
    } else {
      const tgUrl = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
      window.open(tgUrl, '_blank');
    }
  }

  exportToExcel(): void {
    const wishes = this.wishes();
    if (!wishes.length) {
      this.showToast('មិនមានទិន្នន័យដើម្បីទាញយកទេ');
      return;
    }

    const rows = wishes.map(w => [
      w.name || '',
      w.title || '',
      w.rsvp === 'no' ? 'ជូនពរពីចម្ងាយ' : 'បានចូលរួម',
      w.side === 'groom' ? 'ខាងកូនកំលោះ' : (w.side === 'bride' ? 'ខាងកូនក្រមុំ' : 'រួម'),
      w.note || '',
      w.timestamp && !isNaN(new Date(w.timestamp).getTime()) ? new Date(w.timestamp).toLocaleString('km-KH') : '',
      w.likes || 0
    ]);

    exportXlsx({
      filename: `wishes-guestbook-${new Date().toISOString().slice(0, 10)}`,
      sheetName: 'Wishes',
      columns: [
        { header: 'ឈ្មោះ (Name)' },
        { header: 'គោរមងារ (Title)' },
        { header: 'ការចូលរួម (RSVP)' },
        { header: 'ភាគី (Side)' },
        { header: 'សារជូនពរ (Blessing)', width: 50 },
        { header: 'កាលបរិច្ឆេទ (Date)' },
        { header: 'ចំនួនបេះដូង (Likes)', numberFormat: 'integer' }
      ],
      rows
    })
      .then(() => this.showToast(this.translationService.t('wish.export_btn')))
      .catch(err => console.error('Excel export failed', err));
  }

  triggerConfetti(): void {
    const colors = ['#f5b80f', '#f43f5e', '#10b981', '#3b82f6', '#8b5cf6', '#f59e0b', '#ec4899'];
    const particles: ConfettiParticle[] = [];
    const count = 35;
    const width = typeof window !== 'undefined' ? window.innerWidth : 800;

    for (let i = 0; i < count; i++) {
      particles.push({
        id: i,
        x: Math.random() * width,
        y: -10 - Math.random() * 80,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: 7 + Math.random() * 8,
        rotation: Math.random() * 360,
        delay: Math.random() * 500
      });
    }

    this.confettiParticles.set(particles);
    setTimeout(() => {
      this.confettiParticles.set([]);
    }, 3200);
  }

  showToast(message: string): void {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastMessage.set(message);
    this.toastTimer = setTimeout(() => {
      this.toastMessage.set(null);
    }, 3000);
  }

  getInitial(name: string): string {
    if (!name) return 'ភ្ញៀវ';
    const trimmed = name.trim();
    return trimmed.charAt(0);
  }

  getAvatarClass(side?: string): string {
    if (side === 'groom') return 'avatar-groom';
    if (side === 'bride') return 'avatar-bride';
    return 'avatar-neutral';
  }

  formatRelativeTime(ts?: string): string {
    if (!ts) return this.translationService.t('wish.time_just_now');
    try {
      const past = new Date(ts).getTime();
      const now = Date.now();
      const diffSec = Math.floor((now - past) / 1000);

      if (isNaN(past) || diffSec < 60) {
        return this.translationService.t('wish.time_just_now');
      }

      const diffMin = Math.floor(diffSec / 60);
      if (diffMin < 60) {
        return `${this.toDisplayNum(diffMin)} ${this.translationService.t('wish.time_min_ago')}`;
      }

      const diffHours = Math.floor(diffMin / 60);
      if (diffHours < 24) {
        return `${this.toDisplayNum(diffHours)} ${this.translationService.t('wish.time_hour_ago')}`;
      }

      const diffDays = Math.floor(diffHours / 24);
      if (diffDays < 7) {
        return `${this.toDisplayNum(diffDays)} ${this.translationService.t('wish.time_day_ago')}`;
      }

      const d = new Date(ts);
      return d.toLocaleDateString(this.translationService.isKhmer() ? 'km-KH' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return ts;
    }
  }

  toDisplayNum(num: number): string {
    if (this.translationService.isKhmer()) {
      const khmerDigits = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];
      return num.toString().replace(/[0-9]/g, d => khmerDigits[parseInt(d, 10)]);
    }
    return num.toLocaleString();
  }
}
