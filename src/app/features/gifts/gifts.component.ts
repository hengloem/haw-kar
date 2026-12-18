import { Component, computed, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GiftService } from '../../core/services/gift.service';
import { PlanService } from '../../core/services/plan.service';
import { GasApiService } from '../../core/services/gas-api.service';
import { PaymentMethod, WeddingGift, GuestSide } from '../../core/models/gift.model';
import { Guest } from '../../core/models/guest.model';
import { TranslatePipe, TranslationService } from '../../core/services/translation.service';
import { SearchableSelectDirective } from '../../core/directives/searchable-select.directive';
import { FirebaseApiService } from '../../core/services/firebase-api.service';
import { environment } from '../../../environments/environment';
import {
  DEFAULT_GIFT_DISPLAY_STATE,
  REMOTE_HEARTBEAT_MS,
  GiftDisplayLink,
  GiftDisplayState,
  loadGiftDisplayState
} from '../../core/services/gift-display-link';

@Component({
  selector: 'app-gifts',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe, SearchableSelectDirective],
  template: `
    <div class="gifts-page">
      <!-- Toast Notification -->
      @if (toastMessage()) {
        <div class="toast-notification no-print" role="alert">
          <i class="fa-solid fa-circle-check text-gold"></i>
          <span>{{ toastMessage() }}</span>
        </div>
      }

      <!-- Top Action Bar -->
      <div class="gifts-header no-print">
        <div class="header-left">
          <h1>
            <span class="icon-orb">
              <i class="fa-solid fa-gift gold-icon"></i>
            </span>
            {{ 'gifts.title' | translate }}
          </h1>
          <div class="subtitle-row">
            <span class="plan-pill">
              <i class="fa-solid fa-gem"></i>
              {{ activePlan().title }}
            </span>
            <span class="date-hint">
              <i class="fa-regular fa-calendar-check"></i>
              {{ activePlan().date || '2026-03-01' }}
            </span>
            @if (activePlan().groomName && activePlan().brideName) {
              <span class="couple-tag">
                {{ activePlan().groomName }} ❤️ {{ activePlan().brideName }}
              </span>
            }
          </div>
        </div>

        <div class="header-right">
          <!-- Rapid Mode Toggle -->
          <button
            class="btn btn-rapid"
            [class.active]="isRapidMode()"
            (click)="toggleRapidMode()"
            [title]="'gifts.rapid_mode_desc' | translate"
          >
            <i class="fa-solid fa-bolt"></i>
            <span>{{ 'gifts.rapid_mode' | translate }}</span>
            <span class="pulse-dot" [class.on]="isRapidMode()"></span>
          </button>

          <button class="btn btn-secondary" (click)="exportExcel()">
            <i class="fa-solid fa-file-excel"></i> {{ 'common.export_csv' | translate }}
          </button>
          <button class="btn btn-secondary" (click)="printLedger()">
            <i class="fa-solid fa-print"></i> {{ 'gifts.print_formal' | translate }}
          </button>
          <button class="btn btn-primary btn-glow" (click)="openAddModal()">
            <i class="fa-solid fa-circle-plus"></i> {{ 'gifts.add_new' | translate }}
          </button>
        </div>
      </div>

      <!-- Presenter: controls the guest-facing KHQR screen (second monitor / projector) -->
      <section class="presenter-bar glass-card no-print" [class.is-live]="displayConnected()">
        <div class="presenter-main">
          <span class="presenter-icon"><i class="fa-solid fa-display"></i></span>
          <div class="presenter-text">
            <strong>{{ 'gifts.display_title' | translate }}</strong>
            <span class="presenter-status" [class.on]="displayConnected()">
              <span class="status-dot"></span>
              {{ (displayConnected() ? 'gifts.display_connected' : 'gifts.display_not_connected') | translate }}
            </span>
          </div>
          <button type="button" class="btn btn-primary btn-sm" (click)="openGuestDisplay()">
            <i class="fa-solid fa-up-right-from-square"></i>
            {{ (displayConnected() ? 'gifts.display_focus' : 'gifts.display_open') | translate }}
          </button>
          <button type="button" class="btn btn-secondary btn-sm" (click)="copyGuestDisplayLink()" [title]="'gifts.display_copy_link_hint' | translate">
            <i class="fa-solid fa-link"></i>
            {{ 'gifts.display_copy_link' | translate }}
          </button>
        </div>

        <div class="presenter-controls">
          <div class="seg" role="group" [attr.aria-label]="'gifts.display_screen' | translate">
            <span class="seg-label">{{ 'gifts.display_screen' | translate }}</span>
            <button type="button" [class.active]="displayState().screen === 'qr'" (click)="setDisplay({ screen: 'qr' })">
              <i class="fa-solid fa-qrcode"></i> KHQR
            </button>
            <button type="button" [class.active]="displayState().screen === 'welcome'" (click)="setDisplay({ screen: 'welcome' })">
              <i class="fa-solid fa-hands-holding-circle"></i> {{ 'gifts.display_welcome' | translate }}
            </button>
          </div>

          <div class="seg" role="group" [attr.aria-label]="'gifts.display_currency' | translate">
            <span class="seg-label">{{ 'gifts.display_currency' | translate }}</span>
            <button type="button" [class.active]="displayState().currency === 'both'" (click)="setDisplay({ currency: 'both' })">USD + KHR</button>
            <button type="button" [class.active]="displayState().currency === 'USD'" (click)="setDisplay({ currency: 'USD' })">USD</button>
            <button type="button" [class.active]="displayState().currency === 'KHR'" (click)="setDisplay({ currency: 'KHR' })">KHR</button>
          </div>

          <label class="switch-row">
            <input type="checkbox" [checked]="displayState().autoThanks" (change)="setDisplay({ autoThanks: $any($event.target).checked })" />
            <span class="switch"></span>
            {{ 'gifts.display_auto_thanks' | translate }}
          </label>
          <label class="switch-row">
            <input type="checkbox" [checked]="displayState().showAmount" (change)="setDisplay({ showAmount: $any($event.target).checked })" />
            <span class="switch"></span>
            {{ 'gifts.display_show_amount' | translate }}
          </label>
        </div>
      </section>

      <!-- Rapid Mode Banner if Active -->
      @if (isRapidMode()) {
        <div class="rapid-banner glass-card no-print">
          <div class="rapid-banner-content">
            <div class="rapid-icon"><i class="fa-solid fa-bolt-lightning text-gold"></i></div>
            <div>
              <strong>{{ 'gifts.rapid_mode' | translate }}:</strong>
              <span>{{ 'gifts.rapid_mode_desc' | translate }}</span>
            </div>
          </div>
          <button class="btn btn-sm btn-primary" (click)="openAddModal()">
            <i class="fa-solid fa-plus"></i> {{ 'gifts.add_new' | translate }}
          </button>
        </div>
      }

      <!-- KPI Summary Cards Grid -->
      <div class="kpi-grid">
        <!-- USD Card -->
        <div class="kpi-card glass-card">
          <div class="kpi-icon-box gold">
            <i class="fa-solid fa-dollar-sign"></i>
          </div>
          <div class="kpi-content">
            <span class="kpi-label">{{ 'gifts.total_usd' | translate }}</span>
            <h3 class="kpi-value text-blue">\${{ summary().totalUSD | number:'1.2-2' }}</h3>
            <span class="sub-hint">
              KHQR: \${{ summary().khqrTotalUSD | number:'1.0-0' }} | Cash: \${{ summary().cashTotalUSD | number:'1.0-0' }}
            </span>
          </div>
        </div>

        <!-- KHR Card -->
        <div class="kpi-card glass-card">
          <div class="kpi-icon-box green">
            <i class="fa-solid fa-money-bill-wave"></i>
          </div>
          <div class="kpi-content">
            <span class="kpi-label">{{ 'gifts.total_khr' | translate }}</span>
            <h3 class="kpi-value text-green">{{ summary().totalKHR | number:'1.0-0' }} ៛</h3>
            <span class="sub-hint">
              {{ 'gifts.combined_khr' | translate }}: {{ summary().combinedTotalKHR | number:'1.0-0' }} ៛
            </span>
          </div>
        </div>

        <!-- Combined Grand Total (Featured Highlight Card) -->
        <div class="kpi-card glass-card highlight-card">
          <div class="kpi-icon-box royal">
            <i class="fa-solid fa-coins"></i>
          </div>
          <div class="kpi-content">
            <div class="highlight-top-row">
              <span class="kpi-label">
                {{ displayCurrencyUSD() ? ('gifts.combined_usd' | translate) : ('gifts.combined_khr' | translate) }}
              </span>
              <button class="currency-flip-btn" (click)="toggleDisplayCurrency()" [title]="displayCurrencyUSD() ? ('gifts.switch_to_khr' | translate) : ('gifts.switch_to_usd' | translate)">
                <i class="fa-solid fa-arrow-right-arrow-left"></i>
                {{ displayCurrencyUSD() ? 'KHR ៛' : 'USD $' }}
              </button>
            </div>

            <h3 class="kpi-value gold-text">
              @if (displayCurrencyUSD()) {
                \${{ summary().combinedTotalUSD | number:'1.2-2' }}
              } @else {
                {{ summary().combinedTotalKHR | number:'1.0-0' }} ៛
              }
            </h3>

            <div class="rate-tag" (click)="openRateModal()">
              <span>1 USD = {{ summary().exchangeRate | number:'1.0-0' }} ៛</span>
              <i class="fa-solid fa-pen rate-pen-icon" [title]="'gifts.rate_edit' | translate"></i>
            </div>
          </div>
        </div>

        <!-- Total Count & Channel Breakdown -->
        <div class="kpi-card glass-card">
          <div class="kpi-icon-box blue">
            <i class="fa-solid fa-receipt"></i>
          </div>
          <div class="kpi-content">
            <span class="kpi-label">{{ 'gifts.total_count' | translate }}</span>
            <h3 class="kpi-value">{{ summary().totalGiftsCount }} {{ 'gifts.unit' | translate }}</h3>
            <div class="channel-pills">
              <span class="chan-pill khqr"><i class="fa-solid fa-qrcode"></i> {{ summary().khqrCount }}</span>
              <span class="chan-pill cash"><i class="fa-solid fa-money-bill-1"></i> {{ summary().cashCount }}</span>
              <span class="chan-pill thanked" [title]="'gifts.thanked' | translate">
                <i class="fa-solid fa-heart"></i> {{ summary().thankedCount }}/{{ summary().totalGiftsCount }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Side Affiliation & Quick Metrics Banner -->
      <div class="analytics-strip glass-card no-print">
        <div class="strip-item side-distribution">
          <div class="strip-header">
            <span class="strip-title">
              <i class="fa-solid fa-scale-balanced gold-text"></i>
              {{ 'gifts.stat_side_distribution' | translate }}
            </span>
            <span class="strip-stats font-mono">
              <span class="groom-stat">{{ 'dash.side_groom' | translate }}: \${{ summary().groomSideTotalUSD | number:'1.0-0' }}</span>
              <span class="sep">|</span>
              <span class="bride-stat">{{ 'dash.side_bride' | translate }}: \${{ summary().brideSideTotalUSD | number:'1.0-0' }}</span>
              <span class="sep">|</span>
              <span class="mutual-stat">{{ 'dash.side_mutual' | translate }}: \${{ summary().mutualSideTotalUSD | number:'1.0-0' }}</span>
            </span>
          </div>
          <div class="side-bar-track">
            <div
              class="bar-segment groom"
              [style.width.%]="groomPercentage()"
              [title]="('dash.side_groom' | translate) + ': ' + groomPercentage() + '%'"
            ></div>
            <div
              class="bar-segment bride"
              [style.width.%]="bridePercentage()"
              [title]="('dash.side_bride' | translate) + ': ' + bridePercentage() + '%'"
            ></div>
            <div
              class="bar-segment mutual"
              [style.width.%]="mutualPercentage()"
              [title]="('dash.side_mutual' | translate) + ': ' + mutualPercentage() + '%'"
            ></div>
          </div>
        </div>

        <div class="strip-metrics">
          <div class="metric-box">
            <span class="metric-label">{{ 'gifts.stat_avg_gift' | translate }}</span>
            <strong class="metric-value font-mono">\${{ summary().avgGiftUSD | number:'1.0-0' }}</strong>
          </div>
          <div class="metric-box">
            <span class="metric-label">{{ 'gifts.stat_highest_gift' | translate }}</span>
            <strong class="metric-value font-mono gold-text">\${{ summary().highestGiftUSD | number:'1.0-0' }}</strong>
          </div>
        </div>
      </div>

      <!-- Filter and Search Toolbar -->
      <div class="toolbar-card glass-card no-print">
        <div class="search-box">
          <i class="fa-solid fa-magnifying-glass"></i>
          <input
            type="text"
            [(ngModel)]="searchKeyword"
            [placeholder]="'gifts.search_placeholder' | translate"
          />
          @if (searchKeyword) {
            <button class="clear-search" (click)="searchKeyword = ''">
              <i class="fa-solid fa-xmark"></i>
            </button>
          }
        </div>

        <div class="filters-group">
          <!-- Method Filters -->
          <div class="filter-methods">
            <button
              class="filter-chip"
              [class.active]="selectedMethodFilter() === 'ALL'"
              (click)="selectedMethodFilter.set('ALL')"
            >
              {{ 'gifts.filter_all' | translate }} ({{ giftsList().length }})
            </button>
            <button
              class="filter-chip"
              [class.active]="selectedMethodFilter() === 'KHQR'"
              (click)="selectedMethodFilter.set('KHQR')"
            >
              <i class="fa-solid fa-qrcode"></i> KHQR
            </button>
            <button
              class="filter-chip"
              [class.active]="selectedMethodFilter() === 'CASH'"
              (click)="selectedMethodFilter.set('CASH')"
            >
              <i class="fa-solid fa-money-bill-1-wave"></i> {{ 'gifts.filter_cash' | translate }}
            </button>
          </div>

          <!-- Currency Filter -->
          <div class="filter-methods">
            <button
              class="filter-chip"
              [class.active]="selectedCurrencyFilter() === 'ALL'"
              (click)="selectedCurrencyFilter.set('ALL')"
            >
              {{ 'common.all' | translate }}
            </button>
            <button
              class="filter-chip"
              [class.active]="selectedCurrencyFilter() === 'USD'"
              (click)="selectedCurrencyFilter.set('USD')"
            >
              <i class="fa-solid fa-dollar-sign"></i> USD
            </button>
            <button
              class="filter-chip"
              [class.active]="selectedCurrencyFilter() === 'KHR'"
              (click)="selectedCurrencyFilter.set('KHR')"
            >
              <i class="fa-solid fa-money-bill-wave"></i> KHR
            </button>
          </div>

          <!-- Side Filter -->
          <select class="select-filter" [(ngModel)]="selectedSideFilter">
            <option value="ALL">-- {{ 'gifts.side_label' | translate }}: {{ 'common.all' | translate }} --</option>
            <option value="groom">{{ 'gifts.side_groom' | translate }}</option>
            <option value="bride">{{ 'gifts.side_bride' | translate }}</option>
            <option value="mutual">{{ 'gifts.side_mutual' | translate }}</option>
          </select>

          <!-- Sort Select -->
          <select class="select-filter" [(ngModel)]="sortBy">
            <option value="newest">{{ 'gifts.sort_newest' | translate }}</option>
            <option value="oldest">{{ 'gifts.sort_oldest' | translate }}</option>
            <option value="amountDesc">{{ 'gifts.sort_amount_desc' | translate }}</option>
            <option value="amountAsc">{{ 'gifts.sort_amount_asc' | translate }}</option>
            <option value="name">{{ 'gifts.sort_name' | translate }}</option>
          </select>

          <!-- View Mode Toggle -->
          <div class="view-toggle">
            <button
              class="view-btn"
              [class.active]="viewMode() === 'table'"
              (click)="viewMode.set('table')"
              [title]="'gifts.view_table' | translate"
            >
              <i class="fa-solid fa-table-list"></i>
            </button>
            <button
              class="view-btn"
              [class.active]="viewMode() === 'cards'"
              (click)="viewMode.set('cards')"
              [title]="'gifts.view_cards' | translate"
            >
              <i class="fa-solid fa-grip"></i>
            </button>
          </div>
        </div>
      </div>

      <!-- Printable Formal Ledger Header (Visible only when printing) -->
      <div class="formal-print-header">
        <div class="formal-title-box">
          <h2 class="print-ceremony-title">{{ activePlan().title }}</h2>
          <h3 class="print-ledger-title">{{ 'gifts.ledger_official_title' | translate }}</h3>
          <p class="print-meta">
            <span>{{ activePlan().date }}</span> •
            <span>{{ activePlan().location }}</span> •
            <span>{{ activePlan().groomName }} ❤️ {{ activePlan().brideName }}</span>
          </p>
        </div>
        <div class="print-summary-box">
          <div class="print-stat-item"><strong>{{ 'gifts.total_usd' | translate }}:</strong> \${{ summary().totalUSD | number:'1.2-2' }}</div>
          <div class="print-stat-item"><strong>{{ 'gifts.total_khr' | translate }}:</strong> {{ summary().totalKHR | number:'1.0-0' }} ៛</div>
          <div class="print-stat-item"><strong>{{ 'gifts.combined_usd' | translate }}:</strong> \${{ summary().combinedTotalUSD | number:'1.2-2' }}</div>
          <div class="print-stat-item"><strong>{{ 'gifts.total_count' | translate }}:</strong> {{ summary().totalGiftsCount }} {{ 'gifts.unit' | translate }}</div>
        </div>
      </div>

      <!-- Ledger Content Area -->
      @if (filteredGifts().length === 0) {
        <div class="empty-state glass-card">
          <div class="empty-icon-ring">
            <i class="fa-solid fa-book-open"></i>
          </div>
          <h3>{{ 'gifts.empty' | translate }}</h3>
          <p class="empty-hint">{{ 'gifts.subtitle' | translate }} {{ activePlan().title }}</p>
          <button class="btn btn-primary btn-glow" (click)="openAddModal()">
            <i class="fa-solid fa-plus"></i> {{ 'gifts.add_first' | translate }}
          </button>
        </div>
      } @else {
        <!-- TABLE VIEW -->
        @if (viewMode() === 'table') {
          <div class="ledger-card glass-card">
            <div class="table-responsive">
              <table class="ledger-table">
                <thead>
                  <tr>
                    <th style="width: 50px;">{{ 'gifts.th_no' | translate }}</th>
                    <th style="width: 80px;">{{ 'gifts.th_receipt' | translate }}</th>
                    <th>{{ 'gifts.th_name' | translate }}</th>
                    <th style="width: 120px;">{{ 'gifts.th_side' | translate }}</th>
                    <th class="text-right">{{ 'gifts.th_usd' | translate }}</th>
                    <th class="text-right">{{ 'gifts.th_khr' | translate }}</th>
                    <th>{{ 'gifts.th_method' | translate }}</th>
                    <th class="no-print" style="width: 100px;">{{ 'gifts.th_thanked' | translate }}</th>
                    <th>{{ 'gifts.th_notes' | translate }}</th>
                    <th>{{ 'gifts.th_datetime' | translate }}</th>
                    <th class="no-print text-center" style="width: 140px;">{{ 'common.actions' | translate }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (gift of filteredGifts(); track gift.id; let i = $index) {
                    <tr [class.row-thanked]="gift.thanked">
                      <td class="text-center font-mono">{{ i + 1 }}</td>
                      <td class="receipt-cell font-mono">{{ gift.receiptNo || ('#' + (i + 1)) }}</td>
                      <td class="guest-cell">
                        <div class="guest-info">
                          @if (gift.guestTitle) {
                            <span class="guest-title-tag">{{ gift.guestTitle }}</span>
                          }
                          <strong class="guest-name">{{ gift.guestName }}</strong>
                        </div>
                      </td>
                      <td>
                        <span class="side-badge" [ngClass]="gift.side || 'mutual'">
                          <i class="fa-solid" [ngClass]="getSideIcon(gift.side)"></i>
                          {{ getSideText(gift.side) }}
                        </span>
                      </td>
                      <td class="text-right font-mono font-bold" [class.usd-val]="gift.amountUSD > 0">
                        {{ gift.amountUSD > 0 ? ('$' + (gift.amountUSD | number:'1.2-2')) : '-' }}
                      </td>
                      <td class="text-right font-mono font-bold" [class.khr-val]="gift.amountKHR > 0">
                        {{ gift.amountKHR > 0 ? ((gift.amountKHR | number:'1.0-0') + ' ៛') : '-' }}
                      </td>
                      <td>
                        <span class="method-badge" [ngClass]="getMethodClass(gift.paymentMethod)">
                          <i class="fa-solid" [ngClass]="gift.paymentMethod.startsWith('KHQR') ? 'fa-qrcode' : 'fa-money-bill-1'"></i>
                          {{ gift.paymentMethod }}
                        </span>
                      </td>
                      <!-- Thanked Toggle Column -->
                      <td class="no-print">
                        <button
                          class="thank-toggle-btn"
                          [class.is-thanked]="gift.thanked"
                          (click)="toggleThanked(gift)"
                          [title]="gift.thanked ? ('gifts.thanked' | translate) : ('gifts.not_thanked' | translate)"
                        >
                          <i class="fa-solid" [ngClass]="gift.thanked ? 'fa-heart text-red' : 'fa-heart-crack'"></i>
                          <span>{{ gift.thanked ? ('gifts.thanked' | translate) : ('gifts.not_thanked' | translate) }}</span>
                        </button>
                      </td>
                      <td class="note-cell">
                        <span class="note-text" [title]="gift.notes || ''">
                          {{ gift.notes || '-' }}
                        </span>
                      </td>
                      <td class="date-cell font-mono">
                        {{ formatDate(gift.timestamp) }}
                      </td>
                      <!-- Actions -->
                      <td class="no-print action-cell text-center">
                        <button
                          class="btn-icon btn-thank"
                          (click)="copyThankYou(gift)"
                          [title]="'gifts.thank_action' | translate"
                        >
                          <i class="fa-solid fa-copy"></i>
                        </button>
                        <button
                          class="btn-icon btn-onscreen"
                          (click)="showThanksOnDisplay(gift)"
                          [title]="'gifts.display_send_thanks' | translate"
                        >
                          <i class="fa-solid fa-tv"></i>
                        </button>
                        <button
                          class="btn-icon btn-receipt"
                          (click)="openReceipt(gift)"
                          [title]="'gifts.print_receipt' | translate"
                        >
                          <i class="fa-solid fa-receipt"></i>
                        </button>
                        <button
                          class="btn-icon"
                          (click)="openEditModal(gift)"
                          [title]="'common.edit' | translate"
                        >
                          <i class="fa-solid fa-pen-to-square"></i>
                        </button>
                        <button
                          class="btn-icon text-red"
                          (click)="deleteGift(gift.id)"
                          [title]="'common.delete' | translate"
                        >
                          <i class="fa-solid fa-trash-can"></i>
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        } @else {
          <!-- CARDS VIEW (Great for mobile & tablets at the reception desk) -->
          <div class="cards-grid no-print">
            @for (gift of filteredGifts(); track gift.id; let i = $index) {
              <div class="gift-card glass-card" [class.card-thanked]="gift.thanked">
                <div class="gift-card-header">
                  <div class="card-guest-title">
                    <span class="card-seq font-mono">{{ gift.receiptNo || ('#' + (i + 1)) }}</span>
                    @if (gift.guestTitle) {
                      <span class="guest-title-tag">{{ gift.guestTitle }}</span>
                    }
                    <h4 class="card-name">{{ gift.guestName }}</h4>
                  </div>
                  <span class="side-badge" [ngClass]="gift.side || 'mutual'">
                    {{ getSideText(gift.side) }}
                  </span>
                </div>

                <div class="gift-card-amount">
                  @if (gift.amountUSD > 0) {
                    <div class="card-val usd font-mono">
                      <span class="sym">$</span>{{ gift.amountUSD | number:'1.2-2' }}
                    </div>
                  }
                  @if (gift.amountKHR > 0) {
                    <div class="card-val khr font-mono">
                      {{ gift.amountKHR | number:'1.0-0' }} <span class="sym">៛</span>
                    </div>
                  }
                  <span class="method-badge" [ngClass]="getMethodClass(gift.paymentMethod)">
                    <i class="fa-solid" [ngClass]="gift.paymentMethod.startsWith('KHQR') ? 'fa-qrcode' : 'fa-money-bill-1'"></i>
                    {{ gift.paymentMethod }}
                  </span>
                </div>

                @if (gift.notes) {
                  <div class="gift-card-notes">
                    <i class="fa-solid fa-quote-left text-gold-muted"></i>
                    <span>{{ gift.notes }}</span>
                  </div>
                }

                <div class="gift-card-footer">
                  <span class="card-date font-mono">
                    <i class="fa-regular fa-clock"></i> {{ formatDate(gift.timestamp) }}
                  </span>
                  <div class="card-actions">
                    <button
                      class="btn-icon btn-thank"
                      (click)="copyThankYou(gift)"
                      [title]="'gifts.thank_action' | translate"
                    >
                      <i class="fa-solid fa-copy"></i>
                    </button>
                    <button
                      class="btn-icon btn-onscreen"
                      (click)="showThanksOnDisplay(gift)"
                      [title]="'gifts.display_send_thanks' | translate"
                    >
                      <i class="fa-solid fa-tv"></i>
                    </button>
                    <button
                      class="btn-icon btn-receipt"
                      (click)="openReceipt(gift)"
                      [title]="'gifts.print_receipt' | translate"
                    >
                      <i class="fa-solid fa-receipt"></i>
                    </button>
                    <button
                      class="btn-icon"
                      (click)="openEditModal(gift)"
                      [title]="'common.edit' | translate"
                    >
                      <i class="fa-solid fa-pen-to-square"></i>
                    </button>
                    <button
                      class="btn-icon text-red"
                      (click)="deleteGift(gift.id)"
                      [title]="'common.delete' | translate"
                    >
                      <i class="fa-solid fa-trash-can"></i>
                    </button>
                  </div>
                </div>
              </div>
            }
          </div>
        }
      }

      <!-- Printable Formal Signatures Footer (Visible only when printing) -->
      <div class="formal-print-footer">
        <div class="print-signatures-row">
          <div class="sig-box">
            <div class="sig-line"></div>
            <p>{{ 'gifts.recorder_signature' | translate }}</p>
          </div>
          <div class="sig-box">
            <div class="sig-line"></div>
            <p>{{ 'gifts.couple_signature' | translate }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- ADD / EDIT GIFT MODAL -->
    @if (isModalOpen()) {
      <div class="modal-overlay" (click)="closeModal()">
        <div class="modal-card glass-modal" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>
              <i class="fa-solid" [ngClass]="editingGiftId ? 'fa-pen-to-square' : 'fa-circle-plus'"></i>
              {{ editingGiftId ? ('gifts.modal_title_edit' | translate) : ('gifts.modal_title_add' | translate) }}
            </h3>
            <button class="close-btn" (click)="closeModal()">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>

          <form (submit)="onSaveGift($event, false)" class="modal-body gift-form">
            <!-- Guest Picker from Invited Guests (Optional Fast Autocomplete) -->
            @if (invitedGuests().length > 0 && !editingGiftId) {
              <div class="form-group guest-autocomplete-box">
                <label class="section-sublabel">
                  <i class="fa-solid fa-address-book gold-text"></i>
                  {{ 'gifts.pick_from_guests' | translate }}
                </label>
                <select class="guest-select" (change)="onSelectInvitedGuest($event)">
                  <option value="">{{ 'gifts.pick_guest_ph' | translate }}</option>
                  @for (g of invitedGuests(); track g.gid) {
                    <option [value]="g.gid">
                      {{ g.title ? (g.title + ' ') : '' }}{{ g.name }} ({{ g.side === 'groom' ? 'កូនកំលោះ' : g.side === 'bride' ? 'កូនក្រមុំ' : 'មិត្តភក្តិ' }})
                    </option>
                  }
                </select>
              </div>
            }

            <!-- Guest Title, Name & Side Row -->
            <div class="form-row-grid">
              <!-- Honorific / Title -->
              <div class="form-group flex-1">
                <label>
                  <i class="fa-solid fa-crown gold-text"></i>
                  {{ 'gifts.title_label' | translate }}
                </label>
                <div class="input-with-preset">
                  <input
                    type="text"
                    [(ngModel)]="formGuestTitle"
                    name="guestTitle"
                    placeholder="ឯកឧត្តម, លោក, អ្នកស្រី..."
                  />
                  <div class="quick-title-chips">
                    <button type="button" class="mini-chip" (click)="formGuestTitle = 'ឯកឧត្តម'">ឯកឧត្តម</button>
                    <button type="button" class="mini-chip" (click)="formGuestTitle = 'លោកជំទាវ'">លោកជំទាវ</button>
                    <button type="button" class="mini-chip" (click)="formGuestTitle = 'លោក'">លោក</button>
                    <button type="button" class="mini-chip" (click)="formGuestTitle = 'អ្នកស្រី'">អ្នកស្រី</button>
                    <button type="button" class="mini-chip" (click)="formGuestTitle = 'កញ្ញា'">កញ្ញា</button>
                    <button type="button" class="mini-chip" (click)="formGuestTitle = 'លោកពូ'">លោកពូ</button>
                    <button type="button" class="mini-chip" (click)="formGuestTitle = 'អ្នកមីង'">អ្នកមីង</button>
                    <button type="button" class="mini-chip" (click)="formGuestTitle = 'សម្លាញ់'">សម្លាញ់</button>
                  </div>
                </div>
              </div>

              <!-- Guest Name -->
              <div class="form-group flex-2">
                <label>
                  <i class="fa-solid fa-user gold-text"></i>
                  {{ 'gifts.guest_name_label' | translate }}
                </label>
                <input
                  type="text"
                  [(ngModel)]="formGuestName"
                  name="guestName"
                  required
                  [placeholder]="'gifts.guest_placeholder' | translate"
                  #guestNameInput
                />
              </div>
            </div>

            <!-- Side / Affiliation Selector -->
            <div class="form-group">
              <label>
                <i class="fa-solid fa-people-arrows gold-text"></i>
                {{ 'gifts.side_label' | translate }}
              </label>
              <div class="side-selector-row">
                <button
                  type="button"
                  class="side-btn"
                  [class.active]="formSide === 'groom'"
                  (click)="formSide = 'groom'"
                >
                  <i class="fa-solid fa-user-tie"></i>
                  {{ 'gifts.side_groom' | translate }}
                </button>
                <button
                  type="button"
                  class="side-btn"
                  [class.active]="formSide === 'bride'"
                  (click)="formSide = 'bride'"
                >
                  <i class="fa-solid fa-person-dress"></i>
                  {{ 'gifts.side_bride' | translate }}
                </button>
                <button
                  type="button"
                  class="side-btn"
                  [class.active]="formSide === 'mutual'"
                  (click)="formSide = 'mutual'"
                >
                  <i class="fa-solid fa-handshake"></i>
                  {{ 'gifts.side_mutual' | translate }}
                </button>
              </div>
            </div>

            <!-- Currency Toggle -->
            <div class="form-group">
              <label><i class="fa-solid fa-money-bill-transfer gold-text"></i> {{ 'gifts.currency_label' | translate }}</label>
              <div class="currency-toggle-row">
                <button
                  type="button"
                  class="currency-btn"
                  [class.active]="formCurrency === 'USD'"
                  (click)="setCurrency('USD')"
                >
                  <i class="fa-solid fa-dollar-sign"></i> {{ 'gifts.usd_btn' | translate }}
                </button>
                <button
                  type="button"
                  class="currency-btn"
                  [class.active]="formCurrency === 'KHR'"
                  (click)="setCurrency('KHR')"
                >
                  <i class="fa-solid fa-money-bill-wave"></i> {{ 'gifts.khr_btn' | translate }}
                </button>
              </div>
            </div>

            <!-- Amount Input & Quick Chips -->
            <div class="form-group">
              <label>
                <i class="fa-solid fa-coins gold-text"></i>
                {{ 'gifts.amount_label' | translate }} ({{ formCurrency }}) *
              </label>
              <div class="input-with-symbol">
                <span class="currency-symbol">{{ formCurrency === 'USD' ? '$' : '៛' }}</span>
                <input
                  type="number"
                  [(ngModel)]="formAmount"
                  name="amount"
                  min="1"
                  required
                  placeholder="0.00"
                />
              </div>

              <!-- Quick Chips -->
              <div class="chips-row">
                @if (formCurrency === 'USD') {
                  <button type="button" class="quick-chip" (click)="formAmount = 20">+$20</button>
                  <button type="button" class="quick-chip" (click)="formAmount = 30">+$30</button>
                  <button type="button" class="quick-chip" (click)="formAmount = 50">+$50</button>
                  <button type="button" class="quick-chip" (click)="formAmount = 100">+$100</button>
                  <button type="button" class="quick-chip" (click)="formAmount = 200">+$200</button>
                  <button type="button" class="quick-chip" (click)="formAmount = 500">+$500</button>
                } @else {
                  <button type="button" class="quick-chip" (click)="formAmount = 80000">+80,000៛</button>
                  <button type="button" class="quick-chip" (click)="formAmount = 100000">+100,000៛</button>
                  <button type="button" class="quick-chip" (click)="formAmount = 200000">+200,000៛</button>
                  <button type="button" class="quick-chip" (click)="formAmount = 400000">+400,000៛</button>
                  <button type="button" class="quick-chip" (click)="formAmount = 1000000">+1,000,000៛</button>
                }
              </div>
            </div>

            <!-- Payment Method Selector -->
            <div class="form-group">
              <label><i class="fa-solid fa-credit-card gold-text"></i> {{ 'gifts.method_label' | translate }}</label>
              <div class="method-grid">
                <label class="method-option" [class.selected]="formPaymentMethod === (formCurrency === 'USD' ? 'KHQR USD' : 'KHQR KHR')">
                  <input
                    type="radio"
                    name="paymentMethod"
                    [value]="formCurrency === 'USD' ? 'KHQR USD' : 'KHQR KHR'"
                    [(ngModel)]="formPaymentMethod"
                  />
                  <div class="method-box">
                    <i class="fa-solid fa-qrcode"></i>
                    <span>KHQR {{ formCurrency }}</span>
                  </div>
                </label>

                <label class="method-option" [class.selected]="formPaymentMethod === (formCurrency === 'USD' ? 'Cash USD' : 'Cash KHR')">
                  <input
                    type="radio"
                    name="paymentMethod"
                    [value]="formCurrency === 'USD' ? 'Cash USD' : 'Cash KHR'"
                    [(ngModel)]="formPaymentMethod"
                  />
                  <div class="method-box">
                    <i class="fa-solid fa-money-bill-1"></i>
                    <span>{{ 'gifts.cash_label' | translate }} ({{ formCurrency }})</span>
                  </div>
                </label>
              </div>
            </div>

            <!-- Notes & Quick Cambodian Wedding Blessing Chips -->
            <div class="form-group">
              <div class="notes-header">
                <label><i class="fa-solid fa-comment-dots gold-text"></i> {{ 'gifts.notes_label' | translate }}</label>
              </div>
              <textarea
                [(ngModel)]="formNotes"
                name="notes"
                rows="2"
                [placeholder]="'gifts.notes_placeholder' | translate"
              ></textarea>
              <div class="quick-blessings-list">
                <span class="bless-label">{{ 'gifts.quick_wishes' | translate }}</span>
                <div class="bless-chips">
                  <button type="button" class="mini-bless-chip" (click)="formNotes = 'សូមជូនពរឱ្យស្រឡាញ់គ្នារហូតដល់ចាស់កោងខ្នង!'">
                    ស្រឡាញ់គ្នារហូតចាស់កោងខ្នង
                  </button>
                  <button type="button" class="mini-bless-chip" (click)="formNotes = 'សូមជូនពរគូស្វាមីភរិយាថ្មីមានសុភមង្គលជានិរន្តរ៍!'">
                    មានសុភមង្គលជានិរន្តរ៍
                  </button>
                  <button type="button" class="mini-bless-chip" (click)="formNotes = 'ជូនពរមានកូនប្រុសស្រីពេញផ្ទះ សម្បូរទ្រព្យស្តុកស្តម្ភ!'">
                    កូនប្រុសស្រីពេញផ្ទះ
                  </button>
                  <button type="button" class="mini-bless-chip" (click)="formNotes = 'ចងដៃដោយមេត្រីភាព និងអបអរសាទរថ្ងៃមង្គល!'">
                    ចងដៃដោយមេត្រីភាព
                  </button>
                </div>
              </div>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="closeModal()">{{ 'common.cancel' | translate }}</button>
              
              @if (!editingGiftId) {
                <button type="button" class="btn btn-gold-outline" (click)="onSaveGift($event, true)">
                  <i class="fa-solid fa-forward-step"></i> {{ 'gifts.save_and_next' | translate }}
                </button>
              }

              <button type="submit" class="btn btn-primary btn-glow">
                <i class="fa-solid fa-floppy-disk"></i> {{ 'common.save' | translate }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- FORMAL ACKNOWLEDGMENT RECEIPT MODAL (បង្កាន់ដៃទទួលចំណងដៃ) -->
    @if (selectedReceiptGift(); as receipt) {
      <div class="modal-overlay" (click)="closeReceipt()">
        <div class="modal-card receipt-modal-box glass-card" (click)="$event.stopPropagation()">
          <div class="receipt-card-wrapper" id="printable-receipt">
            <div class="receipt-border-decor">
              <!-- Khmer Ornament Corner -->
              <div class="receipt-header-center">
                <div class="receipt-emblem">
                  <i class="fa-solid fa-heart gold-icon"></i>
                </div>
                <h2 class="receipt-main-title">{{ 'gifts.receipt_title' | translate }}</h2>
                <h4 class="receipt-event-title">{{ activePlan().title }}</h4>
                <p class="receipt-couple-names">
                  {{ activePlan().groomName }} ❤️ {{ activePlan().brideName }}
                </p>
                <div class="receipt-no-badge font-mono">
                  {{ receipt.receiptNo || 'GFT-OFFICIAL' }}
                </div>
              </div>

              <div class="receipt-divider">
                <span class="star-decor">✦ ✦ ✦</span>
              </div>

              <div class="receipt-body">
                <div class="receipt-row">
                  <span class="r-label">{{ 'gifts.receipt_received_from' | translate }}:</span>
                  <strong class="r-val guest-highlight">
                    {{ receipt.guestTitle ? (receipt.guestTitle + ' ') : '' }}{{ receipt.guestName }}
                    <span class="receipt-side-pill">({{ getSideText(receipt.side) }})</span>
                  </strong>
                </div>

                <div class="receipt-row amount-row">
                  <span class="r-label">{{ 'gifts.receipt_amount' | translate }}:</span>
                  <div class="r-val-box">
                    @if (receipt.amountUSD > 0) {
                      <h3 class="receipt-amount usd font-mono">\${{ receipt.amountUSD | number:'1.2-2' }} USD</h3>
                    }
                    @if (receipt.amountKHR > 0) {
                      <h3 class="receipt-amount khr font-mono">{{ receipt.amountKHR | number:'1.0-0' }} ៛ KHR</h3>
                    }
                    <span class="receipt-method-tag">
                      <i class="fa-solid" [ngClass]="receipt.paymentMethod.startsWith('KHQR') ? 'fa-qrcode' : 'fa-money-bill-1'"></i>
                      {{ receipt.paymentMethod }}
                    </span>
                  </div>
                </div>

                @if (receipt.notes) {
                  <div class="receipt-row blessing-row">
                    <span class="r-label">{{ 'gifts.th_notes' | translate }}:</span>
                    <p class="r-notes">"{{ receipt.notes }}"</p>
                  </div>
                }

                <div class="receipt-row">
                  <span class="r-label">{{ 'gifts.receipt_date' | translate }}:</span>
                  <span class="r-val font-mono">{{ formatDate(receipt.timestamp) }}</span>
                </div>
              </div>

              <div class="receipt-footer">
                <div class="receipt-stamp-area">
                  <div class="stamp-seal">
                    <i class="fa-solid fa-stamp"></i>
                    <span>VERIFIED</span>
                  </div>
                </div>
                <div class="receipt-sign-area">
                  <div class="sign-line"></div>
                  <p class="sign-title">{{ 'gifts.receipt_collector' | translate }}</p>
                </div>
              </div>
            </div>
          </div>

          <div class="receipt-actions no-print">
            <button class="btn btn-secondary" (click)="closeReceipt()">
              <i class="fa-solid fa-xmark"></i> {{ 'gifts.receipt_close' | translate }}
            </button>
            <button class="btn btn-primary btn-glow" (click)="printSingleReceipt()">
              <i class="fa-solid fa-print"></i> {{ 'gifts.print_receipt' | translate }}
            </button>
          </div>
        </div>
      </div>
    }

    <!-- EXCHANGE RATE MODAL -->
    @if (isRateModalOpen()) {
      <div class="modal-overlay" (click)="closeRateModal()">
        <div class="modal-card modal-sm glass-modal" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3><i class="fa-solid fa-coins gold-text"></i> {{ 'gifts.rate_modal_title' | translate }}</h3>
            <button class="close-btn" (click)="closeRateModal()"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <div class="modal-body">
            <p class="rate-modal-hint">{{ 'gifts.rate_modal_desc' | translate }}</p>
            <div class="form-group">
              <label>{{ 'gifts.rate_input_label' | translate }}</label>
              <div class="input-with-symbol">
                <span class="currency-symbol">៛</span>
                <input
                  type="number"
                  [(ngModel)]="tempExchangeRate"
                  min="3800"
                  max="4500"
                  step="10"
                />
              </div>
            </div>
            <div class="rate-presets-row">
              <button type="button" class="mini-chip" (click)="tempExchangeRate = 4050">4,050 ៛</button>
              <button type="button" class="mini-chip" (click)="tempExchangeRate = 4100">4,100 ៛</button>
              <button type="button" class="mini-chip" (click)="tempExchangeRate = 4120">4,120 ៛</button>
              <button type="button" class="mini-chip" (click)="tempExchangeRate = 4150">4,150 ៛</button>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="closeRateModal()">{{ 'common.cancel' | translate }}</button>
            <button class="btn btn-primary" (click)="saveExchangeRate()">
              <i class="fa-solid fa-check"></i> {{ 'gifts.save_rate' | translate }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
    }

    .gifts-page {
      width: 100%;
      margin: 0;
      padding: 24px 32px 64px;
      box-sizing: border-box;
      position: relative;
    }

    /* Toast Notification */
    .toast-notification {
      position: fixed;
      top: 24px;
      right: 28px;
      z-index: 1050;
      background: #1e1e24;
      color: #ffffff;
      border: 1.5px solid #f5b80f;
      padding: 12px 20px;
      border-radius: 12px;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
      display: flex;
      align-items: center;
      gap: 12px;
      font-weight: 600;
      font-size: var(--fs-base);
      animation: slideInDown 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    }

    @keyframes slideInDown {
      from { transform: translateY(-30px); opacity: 0; }
      to { transform: translateY(0); opacity: 1; }
    }

    /* Top Action Bar */
    .gifts-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 18px;
      margin-bottom: 24px;
      padding-bottom: 18px;
      border-bottom: 1px solid rgba(0, 0, 0, 0.07);
    }

    .header-left h1 {
      font-size: var(--fs-2xl);
      color: #380710;
      display: flex;
      align-items: center;
      gap: 12px;
      line-height: 1.25;
      margin: 0;
      font-weight: 800;
    }

    .icon-orb {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: linear-gradient(135deg, rgba(245, 184, 15, 0.2), rgba(56, 7, 16, 0.08));
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border: 1px solid rgba(245, 184, 15, 0.4);
    }

    .subtitle-row {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 8px;
    }

    .plan-pill {
      background: rgba(56, 7, 16, 0.08);
      color: #380710;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: var(--fs-sm);
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .date-hint, .couple-tag {
      font-size: var(--fs-sm);
      color: #64748b;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .couple-tag {
      color: #b45309;
      font-weight: 600;
      background: rgba(245, 184, 15, 0.12);
      padding: 2px 8px;
      border-radius: 6px;
    }

    .header-right {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 9px 18px;
      border-radius: 10px;
      font-size: var(--fs-sm);
      font-weight: 600;
      border: 1px solid transparent;
      cursor: pointer;
      transition: all 0.2s ease;
      white-space: nowrap;
    }

    .btn-primary {
      background: linear-gradient(135deg, #380710, #5c0d1c);
      color: #f5b80f;
      border: 1px solid #f5b80f;
    }
    .btn-primary:hover {
      background: linear-gradient(135deg, #4f0a17, #721224);
      transform: translateY(-1px);
      box-shadow: 0 4px 14px rgba(56, 7, 16, 0.3);
    }

    .btn-secondary {
      background: #ffffff;
      color: #334155;
      border: 1px solid #cbd5e1;
    }
    .btn-secondary:hover {
      background: #f8fafc;
      border-color: #94a3b8;
    }

    .btn-gold-outline {
      background: #ffffff;
      color: #b45309;
      border: 1.5px solid #f5b80f;
    }
    .btn-gold-outline:hover {
      background: rgba(245, 184, 15, 0.12);
    }

    .btn-glow {
      box-shadow: 0 4px 14px rgba(245, 184, 15, 0.3);
    }

    /* Rapid Mode Button */
    .btn-rapid {
      background: #f8fafc;
      color: #475569;
      border: 1.5px solid #cbd5e1;
      position: relative;
    }
    .btn-rapid.active {
      background: #380710;
      color: #f5b80f;
      border-color: #f5b80f;
      box-shadow: 0 0 12px rgba(245, 184, 15, 0.4);
    }
    .pulse-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #94a3b8;
      display: inline-block;
    }
    .pulse-dot.on {
      background: #22c55e;
      box-shadow: 0 0 8px #22c55e;
      animation: pulseGlow 1.5s infinite;
    }
    @keyframes pulseGlow {
      0%, 100% { transform: scale(1); opacity: 1; }
      50% { transform: scale(1.4); opacity: 0.6; }
    }

    .rapid-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding: 12px 20px;
      background: linear-gradient(135deg, rgba(245, 184, 15, 0.15), rgba(56, 7, 16, 0.05));
      border: 1.5px dashed #f5b80f;
      border-radius: 12px;
      margin-bottom: 20px;
    }
    .rapid-banner-content {
      display: flex;
      align-items: center;
      gap: 14px;
      font-size: var(--fs-sm);
      color: #380710;
    }
    .rapid-icon {
      font-size: var(--fs-lg);
    }

    /* KPI Summary Cards */
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 18px;
      margin-bottom: 20px;
    }

    .glass-card {
      background: #ffffff;
      border-radius: 14px;
      border: 1px solid rgba(226, 232, 240, 0.9);
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.04);
      padding: 20px;
      transition: all 0.25s ease;
    }
    .glass-card:hover {
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.07);
    }

    .kpi-card {
      display: flex;
      align-items: center;
      gap: 16px;
    }

    .kpi-card.highlight-card {
      background: linear-gradient(135deg, #380710 0%, #520c19 100%);
      color: #ffffff;
      border: 1.5px solid #f5b80f;
      box-shadow: 0 8px 24px rgba(56, 7, 16, 0.25);
    }
    .kpi-card.highlight-card .kpi-label { color: #fde68a; font-weight: 600; }
    .kpi-card.highlight-card .sub-hint { color: #cbd5e1; }

    .highlight-top-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .currency-flip-btn {
      background: rgba(255, 255, 255, 0.15);
      border: 1px solid rgba(245, 184, 15, 0.4);
      color: #f5b80f;
      padding: 2px 8px;
      border-radius: 6px;
      font-size: var(--fs-xs);
      font-weight: 700;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 4px;
      transition: all 0.2s ease;
    }
    .currency-flip-btn:hover {
      background: rgba(245, 184, 15, 0.3);
      color: #ffffff;
    }

    .rate-tag {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: var(--fs-sm);
      color: #fde68a;
      cursor: pointer;
      background: rgba(0, 0, 0, 0.25);
      padding: 2px 8px;
      border-radius: 6px;
      margin-top: 4px;
      width: fit-content;
      transition: all 0.2s ease;
    }
    .rate-tag:hover {
      background: rgba(245, 184, 15, 0.2);
    }
    .rate-pen-icon {
      font-size: var(--fs-xs);
    }

    .kpi-icon-box {
      width: 52px;
      height: 52px;
      border-radius: 14px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--fs-xl);
      flex-shrink: 0;
    }
    .kpi-icon-box.gold { background: rgba(245, 184, 15, 0.18); color: #b45309; }
    .kpi-icon-box.green { background: #dcfce7; color: #15803d; }
    .kpi-icon-box.royal { background: #f5b80f; color: #380710; }
    .kpi-icon-box.blue { background: #e0f2fe; color: #0284c7; }

    .kpi-content {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-width: 0;
    }

    .kpi-label {
      font-size: var(--fs-sm);
      color: #64748b;
      font-weight: 500;
    }

    .kpi-value {
      font-size: var(--fs-xl);
      color: #0f172a;
      font-weight: 800;
      margin: 3px 0;
      letter-spacing: -0.02em;
    }
    .kpi-value.gold-text { color: #f5b80f; }
    .text-blue { color: #0284c7; }
    .text-green { color: #16a34a; }
    .text-gold { color: #f5b80f; }

    .sub-hint {
      font-size: var(--fs-xs);
      color: #94a3b8;
    }

    .channel-pills {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
      margin-top: 4px;
    }
    .chan-pill {
      font-size: var(--fs-xs);
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 999px;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .chan-pill.khqr { background: #e0f2fe; color: #0369a1; }
    .chan-pill.cash { background: #fef3c7; color: #b45309; }
    .chan-pill.thanked { background: #fce7f3; color: #be185d; }

    /* Analytics Strip */
    .analytics-strip {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 24px;
      flex-wrap: wrap;
      padding: 16px 20px;
      margin-bottom: 20px;
    }

    .side-distribution {
      flex: 2;
      min-width: min(100%, 300px);
    }
    .strip-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;
      font-size: var(--fs-sm);
    }
    .strip-title {
      font-weight: 700;
      color: #334155;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .strip-stats {
      font-size: var(--fs-sm);
      color: #64748b;
    }
    .strip-stats .sep { margin: 0 4px; color: #cbd5e1; }
    .groom-stat { color: #0284c7; font-weight: 600; }
    .bride-stat { color: #ec4899; font-weight: 600; }
    .mutual-stat { color: #8b5cf6; font-weight: 600; }

    .side-bar-track {
      width: 100%;
      height: 10px;
      background: #e2e8f0;
      border-radius: 999px;
      overflow: hidden;
      display: flex;
    }
    .bar-segment.groom { background: #0284c7; }
    .bar-segment.bride { background: #ec4899; }
    .bar-segment.mutual { background: #8b5cf6; }

    .strip-metrics {
      display: flex;
      gap: 20px;
      flex: 1;
      justify-content: flex-end;
    }
    .metric-box {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
    }
    .metric-label {
      font-size: var(--fs-xs);
      color: #64748b;
    }
    .metric-value {
      font-size: var(--fs-md);
      font-weight: 800;
      color: #1e293b;
    }

    /* Toolbar */
    .toolbar-card {
      padding: 14px 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 14px;
      margin-bottom: 20px;
    }

    .search-box {
      position: relative;
      display: flex;
      align-items: center;
      flex: 1;
      min-width: 240px;
      max-width: 440px;
    }
    .search-box i.fa-magnifying-glass {
      position: absolute;
      left: 14px;
      color: #94a3b8;
    }
    .search-box input {
      width: 100%;
      padding: 9px 36px 9px 38px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font-size: var(--fs-sm);
      outline: none;
      transition: all 0.2s ease;
    }
    .search-box input:focus {
      border-color: #f5b80f;
      box-shadow: 0 0 0 3px rgba(245, 184, 15, 0.2);
    }
    .clear-search {
      position: absolute;
      right: 12px;
      background: none;
      border: none;
      color: #94a3b8;
      cursor: pointer;
    }

    .filters-group {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .filter-methods {
      display: flex;
      gap: 6px;
    }

    .filter-chip {
      padding: 6px 13px;
      border-radius: 20px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      font-size: var(--fs-sm);
      color: #475569;
      font-weight: 600;
      transition: all 0.2s ease;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .filter-chip.active {
      background: #380710;
      color: #f5b80f;
      border-color: #380710;
    }

    .select-filter {
      padding: 7px 12px;
      border-radius: 8px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      font-size: var(--fs-sm);
      color: #334155;
      font-weight: 500;
      outline: none;
      cursor: pointer;
    }

    .view-toggle {
      display: flex;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      overflow: hidden;
    }
    .view-btn {
      padding: 7px 12px;
      background: #ffffff;
      border: none;
      color: #64748b;
      cursor: pointer;
      font-size: var(--fs-sm);
    }
    .view-btn.active {
      background: #380710;
      color: #f5b80f;
    }

    /* Ledger Table View */
    .ledger-card {
      padding: 0;
      overflow: hidden;
      margin-bottom: 24px;
    }

    .table-responsive {
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      width: 100%;
    }

    .ledger-table {
      width: 100%;
      min-width: 640px;
      border-collapse: collapse;
      text-align: left;
    }

    .ledger-table th {
      background: #f8fafc;
      color: #475569;
      font-size: var(--fs-sm);
      font-weight: 700;
      padding: 12px 14px;
      border-bottom: 1.5px solid #e2e8f0;
      white-space: nowrap;
    }

    .ledger-table td {
      padding: 12px 14px;
      border-bottom: 1px solid #f1f5f9;
      font-size: var(--fs-sm);
      vertical-align: middle;
    }

    .ledger-table tbody tr:hover {
      background: rgba(245, 184, 15, 0.05);
    }

    .receipt-cell {
      font-size: var(--fs-sm);
      color: #64748b;
      font-weight: 700;
    }

    .guest-info {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }

    .guest-title-tag {
      background: rgba(56, 7, 16, 0.07);
      color: #380710;
      font-size: var(--fs-xs);
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 4px;
    }

    .guest-name {
      color: #0f172a;
      font-size: var(--fs-sm);
    }

    .side-badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 3px 8px;
      border-radius: 6px;
      font-size: var(--fs-xs);
      font-weight: 700;
      white-space: nowrap;
    }
    .side-badge.groom { background: #e0f2fe; color: #0369a1; }
    .side-badge.bride { background: #fce7f3; color: #be185d; }
    .side-badge.mutual { background: #f3e8ff; color: #7e22ce; }

    .usd-val { color: #0284c7; }
    .khr-val { color: #16a34a; }

    .method-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: var(--fs-sm);
      font-weight: 600;
      white-space: nowrap;
    }
    .badge-khqr-usd { background: #e0f2fe; color: #0369a1; }
    .badge-khqr-khr { background: #dcfce7; color: #15803d; }
    .badge-cash-usd { background: #fef3c7; color: #b45309; }
    .badge-cash-khr { background: #f1f5f9; color: #475569; }

    .thank-toggle-btn {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      padding: 4px 8px;
      border-radius: 6px;
      font-size: var(--fs-xs);
      font-weight: 600;
      color: #64748b;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      transition: all 0.2s ease;
      white-space: nowrap;
    }
    .thank-toggle-btn.is-thanked {
      background: #fdf2f8;
      border-color: #fbcfe8;
      color: #db2777;
    }

    .note-text {
      color: #64748b;
      font-size: var(--fs-sm);
      max-width: 200px;
      display: inline-block;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .date-cell {
      font-size: var(--fs-sm);
      color: #64748b;
      white-space: nowrap;
    }

    .action-cell {
      white-space: nowrap;
    }

    .btn-icon {
      width: 32px;
      height: 32px;
      border-radius: 6px;
      border: 1px solid #e2e8f0;
      background: #ffffff;
      color: #475569;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      margin: 0 2px;
      cursor: pointer;
      transition: all 0.2s ease;
      font-size: var(--fs-sm);
    }
    .btn-icon:hover {
      background: #f1f5f9;
      color: #0f172a;
    }
    .btn-icon.btn-thank:hover {
      background: #eff6ff;
      color: #2563eb;
      border-color: #bfdbfe;
    }
    .btn-icon.btn-receipt:hover {
      background: #fefce8;
      color: #ca8a04;
      border-color: #fef08a;
    }
    .btn-icon.text-red:hover {
      background: #fee2e2;
      color: #dc2626;
      border-color: #fca5a5;
    }

    /* Cards Grid View */
    .cards-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
      gap: 16px;
      margin-bottom: 24px;
    }

    .gift-card {
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding: 16px;
      border-radius: 12px;
    }

    .gift-card-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 10px;
    }

    .card-guest-title {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .card-seq {
      font-size: var(--fs-xs);
      font-weight: 700;
      color: #64748b;
    }
    .card-name {
      font-size: var(--fs-base);
      color: #0f172a;
      margin: 0;
      font-weight: 700;
    }

    .gift-card-amount {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }
    .card-val {
      font-size: var(--fs-lg);
      font-weight: 800;
    }
    .card-val.usd { color: #0284c7; }
    .card-val.khr { color: #16a34a; }
    .card-val .sym { font-size: var(--fs-sm); margin-right: 2px; }

    .gift-card-notes {
      font-size: var(--fs-sm);
      color: #64748b;
      display: flex;
      gap: 8px;
      font-style: italic;
      background: #f8fafc;
      padding: 8px 10px;
      border-radius: 8px;
    }
    .text-gold-muted { color: #d97706; }

    .gift-card-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-top: 8px;
      border-top: 1px solid #f1f5f9;
    }
    .card-date {
      font-size: var(--fs-xs);
      color: #94a3b8;
    }

    /* Empty State */
    .empty-state {
      padding: 60px 20px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
      margin-bottom: 24px;
    }
    .empty-icon-ring {
      width: 72px;
      height: 72px;
      border-radius: 50%;
      background: rgba(245, 184, 15, 0.15);
      color: #b45309;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--fs-2xl);
    }
    .empty-state h3 {
      font-size: var(--fs-lg);
      color: #334155;
      margin: 0;
    }
    .empty-hint {
      color: #64748b;
      font-size: var(--fs-sm);
      margin: 0;
      max-width: 480px;
    }

    /* Modal Styling */
    .modal-overlay {
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      background: rgba(15, 23, 42, 0.65);
      backdrop-filter: blur(4px);
      z-index: 1000;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      box-sizing: border-box;
    }

    .modal-card {
      width: 100%;
      max-width: 600px;
      max-height: 90vh;
      overflow-y: auto;
      background: #ffffff;
      border-radius: 16px;
      box-shadow: 0 20px 45px rgba(0, 0, 0, 0.2);
      border: 1px solid rgba(245, 184, 15, 0.4);
      display: flex;
      flex-direction: column;
      animation: modalPop 0.25s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .modal-card.modal-sm {
      max-width: 420px;
    }

    @keyframes modalPop {
      from { transform: scale(0.92); opacity: 0; }
      to { transform: scale(1); opacity: 1; }
    }

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 16px 22px;
      border-bottom: 1px solid #e2e8f0;
      background: #fafaf9;
      border-top-left-radius: 16px;
      border-top-right-radius: 16px;
    }
    .modal-header h3 {
      font-size: var(--fs-md);
      color: #380710;
      margin: 0;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .close-btn {
      background: none;
      border: none;
      color: #94a3b8;
      font-size: var(--fs-lg);
      cursor: pointer;
    }
    .close-btn:hover { color: #0f172a; }

    .modal-body {
      padding: 20px 22px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .form-group label {
      font-size: var(--fs-sm);
      font-weight: 700;
      color: #334155;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .form-row-grid {
      display: flex;
      gap: 12px;
    }
    .flex-1 { flex: 1; }
    .flex-2 { flex: 2; }

    .guest-autocomplete-box {
      background: rgba(245, 184, 15, 0.08);
      border: 1px dashed #f5b80f;
      padding: 10px 14px;
      border-radius: 10px;
    }
    .section-sublabel {
      color: #b45309 !important;
      font-size: var(--fs-sm);
    }
    .guest-select {
      width: 100%;
      padding: 8px 12px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      background: #ffffff;
      font-size: var(--fs-sm);
      outline: none;
    }

    .input-with-preset input, .gift-form input[type="text"], .gift-form input[type="number"] {
      width: 100%;
      padding: 9px 12px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font-size: var(--fs-base);
      outline: none;
      box-sizing: border-box;
    }
    .input-with-preset input:focus, .gift-form input:focus, textarea:focus {
      border-color: #f5b80f;
      box-shadow: 0 0 0 3px rgba(245, 184, 15, 0.2);
    }

    .quick-title-chips {
      display: flex;
      gap: 4px;
      flex-wrap: wrap;
      margin-top: 5px;
    }
    .mini-chip {
      padding: 2px 7px;
      font-size: var(--fs-xs);
      border-radius: 4px;
      border: 1px solid #cbd5e1;
      background: #f8fafc;
      color: #475569;
      cursor: pointer;
    }
    .mini-chip:hover {
      background: #e2e8f0;
      color: #0f172a;
    }

    .side-selector-row {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 8px;
    }
    .side-btn {
      padding: 8px 6px;
      border-radius: 8px;
      border: 1.5px solid #cbd5e1;
      background: #ffffff;
      font-size: var(--fs-sm);
      font-weight: 600;
      color: #475569;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      transition: all 0.2s ease;
    }
    .side-btn.active {
      border-color: #380710;
      background: #380710;
      color: #f5b80f;
    }

    .currency-toggle-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }
    .currency-btn {
      padding: 9px;
      border-radius: 8px;
      border: 1.5px solid #cbd5e1;
      background: #ffffff;
      font-weight: 700;
      color: #475569;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .currency-btn.active {
      border-color: #f5b80f;
      background: rgba(245, 184, 15, 0.14);
      color: #b45309;
    }

    .input-with-symbol {
      position: relative;
      display: flex;
      align-items: center;
    }
    .currency-symbol {
      position: absolute;
      left: 14px;
      font-weight: 700;
      color: #64748b;
      font-size: var(--fs-md);
    }
    .input-with-symbol input {
      width: 100%;
      padding: 10px 14px 10px 36px;
      border: 1.5px solid #cbd5e1;
      border-radius: 8px;
      font-size: var(--fs-md);
      font-weight: 800;
      outline: none;
    }

    .chips-row {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
      margin-top: 6px;
    }
    .quick-chip {
      padding: 4px 10px;
      border-radius: 6px;
      background: #f1f5f9;
      border: 1px solid #e2e8f0;
      font-size: var(--fs-sm);
      font-weight: 700;
      color: #334155;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .quick-chip:hover {
      background: #f5b80f;
      color: #380710;
      border-color: #f5b80f;
    }

    .method-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }
    .method-option input { display: none; }
    .method-box {
      border: 1.5px solid #cbd5e1;
      border-radius: 8px;
      padding: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      cursor: pointer;
      font-weight: 600;
      color: #475569;
      font-size: var(--fs-sm);
      transition: all 0.2s ease;
    }
    .method-option.selected .method-box {
      border-color: #f5b80f;
      background: rgba(245, 184, 15, 0.12);
      color: #b45309;
    }

    textarea {
      width: 100%;
      padding: 8px 12px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      outline: none;
      resize: vertical;
      font-family: inherit;
      box-sizing: border-box;
      font-size: var(--fs-sm);
    }

    .quick-blessings-list {
      margin-top: 4px;
    }
    .bless-label {
      font-size: var(--fs-xs);
      color: #64748b;
      margin-bottom: 4px;
      display: block;
    }
    .bless-chips {
      display: flex;
      gap: 4px;
      flex-wrap: wrap;
    }
    .mini-bless-chip {
      padding: 3px 8px;
      border-radius: 4px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      font-size: var(--fs-xs);
      color: #475569;
      cursor: pointer;
      text-align: left;
    }
    .mini-bless-chip:hover {
      background: #fef3c7;
      color: #b45309;
      border-color: #fde68a;
    }

    .modal-footer {
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: 10px;
      padding: 14px 22px;
      border-top: 1px solid #e2e8f0;
      background: #fafaf9;
      border-bottom-left-radius: 16px;
      border-bottom-right-radius: 16px;
      flex-wrap: wrap;
    }

    /* Formal Receipt Certificate Styling */
    .receipt-modal-box {
      max-width: 520px;
      padding: 0;
      background: #ffffff;
      border: 2px solid #f5b80f;
    }

    .receipt-card-wrapper {
      padding: 24px;
      background: #fffdfa;
      border-radius: 14px;
    }

    .receipt-border-decor {
      border: 2px solid #d4af37;
      padding: 24px;
      border-radius: 10px;
      position: relative;
      background: url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M20 20.5V18H0v-2h20v-2H0v-2h20v-2H0V8h20V6H0V4h20V2H0V0h22v20.5h18v2H22V40h-2V20.5z' fill='%23f5b80f' fill-opacity='0.03' fill-rule='evenodd'/%3E%3C/svg%3E");
    }

    .receipt-header-center {
      text-align: center;
    }
    .receipt-emblem {
      font-size: var(--fs-2xl);
      margin-bottom: 6px;
    }
    .receipt-main-title {
      font-size: var(--fs-lg);
      color: #380710;
      margin: 0;
      font-weight: 800;
    }
    .receipt-event-title {
      font-size: var(--fs-base);
      color: #b45309;
      margin: 4px 0;
    }
    .receipt-couple-names {
      font-size: var(--fs-sm);
      color: #475569;
      margin: 0;
    }
    .receipt-no-badge {
      display: inline-block;
      margin-top: 8px;
      padding: 2px 10px;
      background: #380710;
      color: #f5b80f;
      border-radius: 999px;
      font-size: var(--fs-sm);
      font-weight: 700;
    }

    .receipt-divider {
      text-align: center;
      margin: 14px 0;
    }
    .star-decor {
      color: #f5b80f;
      font-size: var(--fs-sm);
      letter-spacing: 4px;
    }

    .receipt-body {
      display: flex;
      flex-direction: column;
      gap: 12px;
      font-size: var(--fs-sm);
    }

    .receipt-row {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      padding-bottom: 6px;
      border-bottom: 1px dashed #e2e8f0;
    }
    .receipt-row.amount-row {
      align-items: center;
      background: rgba(245, 184, 15, 0.1);
      padding: 10px 12px;
      border-radius: 8px;
      border: 1px solid rgba(245, 184, 15, 0.3);
    }
    .r-label {
      color: #64748b;
      font-size: var(--fs-sm);
    }
    .r-val {
      color: #0f172a;
      font-weight: 700;
    }
    .guest-highlight {
      font-size: var(--fs-base);
      color: #380710;
    }
    .receipt-side-pill {
      font-size: var(--fs-xs);
      font-weight: 600;
      color: #64748b;
      margin-left: 4px;
    }

    .r-val-box {
      text-align: right;
    }
    .receipt-amount {
      font-size: var(--fs-xl);
      font-weight: 800;
      margin: 0;
    }
    .receipt-amount.usd { color: #0284c7; }
    .receipt-amount.khr { color: #16a34a; }
    .receipt-method-tag {
      font-size: var(--fs-xs);
      font-weight: 700;
      color: #475569;
    }

    .receipt-row.blessing-row {
      flex-direction: column;
      align-items: flex-start;
      gap: 4px;
    }
    .r-notes {
      font-style: italic;
      color: #475569;
      margin: 0;
      font-size: var(--fs-sm);
    }

    .receipt-footer {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      margin-top: 24px;
      padding-top: 10px;
    }
    .stamp-seal {
      width: 70px;
      height: 70px;
      border: 2px dashed #dc2626;
      border-radius: 50%;
      color: #dc2626;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      font-size: var(--fs-xs);
      font-weight: 800;
      transform: rotate(-12deg);
      opacity: 0.85;
    }
    .stamp-seal i { font-size: var(--fs-lg); }

    .receipt-sign-area {
      text-align: center;
      width: 150px;
    }
    .sign-line {
      border-bottom: 1px solid #334155;
      margin-bottom: 6px;
    }
    .sign-title {
      font-size: var(--fs-xs);
      color: #64748b;
      margin: 0;
    }

    .receipt-actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      padding: 14px 20px;
      border-top: 1px solid #e2e8f0;
      background: #fafaf9;
    }

    /* Rate Presets */
    .rate-presets-row {
      display: flex;
      gap: 6px;
      margin-top: 8px;
    }

    /* Print View Only Elements */
    .formal-print-header, .formal-print-footer {
      display: none;
    }

    @media print {
      body * {
        visibility: hidden;
      }
      .no-print {
        display: none !important;
      }

      /* When printing the receipt */
      #printable-receipt, #printable-receipt * {
        visibility: visible !important;
      }
      #printable-receipt {
        position: fixed;
        left: 50%;
        top: 20%;
        transform: translateX(-50%);
        width: 80%;
      }

      /* When printing the whole ledger */
      .gifts-page, .formal-print-header, .formal-print-header *,
      .formal-print-footer, .formal-print-footer *,
      .ledger-card, .ledger-card * {
        visibility: visible !important;
      }

      .gifts-page {
        padding: 0 !important;
        max-width: 100% !important;
      }

      .formal-print-header {
        display: block !important;
        margin-bottom: 20px;
        border-bottom: 2px solid #000;
        padding-bottom: 14px;
      }
      .formal-title-box { text-align: center; }
      .print-ceremony-title { font-size: var(--fs-xl); margin: 0; color: #000; }
      .print-ledger-title { font-size: var(--fs-lg); margin: 4px 0; color: #333; }
      .print-meta { font-size: var(--fs-sm); color: #555; }

      .print-summary-box {
        display: flex;
        justify-content: space-around;
        background: #f1f5f9;
        padding: 8px 12px;
        border-radius: 6px;
        margin-top: 10px;
        font-size: var(--fs-sm);
      }

      .formal-print-footer {
        display: block !important;
        margin-top: 40px;
        page-break-inside: avoid;
      }
      .print-signatures-row {
        display: flex;
        justify-content: space-around;
      }
      .sig-box {
        width: 220px;
        text-align: center;
      }
      .sig-line {
        border-bottom: 1px solid #000;
        height: 60px;
        margin-bottom: 8px;
      }

      .ledger-card {
        box-shadow: none !important;
        border: 1px solid #94a3b8 !important;
      }
      .ledger-table th {
        background: #e2e8f0 !important;
        color: #000 !important;
        border-bottom: 1.5px solid #000 !important;
      }
      .ledger-table td {
        border-bottom: 1px solid #cbd5e1 !important;
      }
    }

    @media (max-width: 1180px) {
      .kpi-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 1024px) {
      .gifts-page {
        padding: 20px 20px 60px;
      }
      .kpi-grid {
        grid-template-columns: repeat(2, 1fr);
      }
      .analytics-strip {
        gap: 16px;
      }
    }

    @media (max-width: 768px) {
      .gifts-page {
        padding: 16px 14px 60px;
      }
      .gifts-header {
        flex-direction: column;
        align-items: stretch;
        gap: 14px;
      }
      .header-right {
        width: 100%;
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }
      .btn-primary {
        grid-column: span 2;
        justify-content: center;
      }
      .kpi-grid {
        grid-template-columns: 1fr 1fr;
        gap: 12px;
      }
      .analytics-strip {
        flex-direction: column;
        align-items: stretch;
      }
      .strip-metrics {
        justify-content: space-between;
      }
      .toolbar-card {
        flex-direction: column;
        align-items: stretch;
      }
      .search-box {
        max-width: 100%;
        width: 100%;
      }
      .filters-group {
        width: 100%;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        padding-bottom: 4px;
        flex-wrap: nowrap;
      }
      .filter-methods {
        flex-shrink: 0;
      }
      .form-row-grid {
        flex-direction: column;
      }
    }

    @media (max-width: 480px) {
      .gifts-page {
        padding: 12px 10px 50px;
      }
      .kpi-grid {
        grid-template-columns: 1fr;
      }
      .header-right {
        grid-template-columns: 1fr;
      }
      .btn-primary {
        grid-column: span 1;
      }
      .side-selector-row {
        grid-template-columns: 1fr;
      }
      .gifts-cards-grid {
        grid-template-columns: 1fr;
      }
      .receipt-modal-box {
        padding: 16px 12px;
        max-width: 100%;
      }
      .receipt-footer {
        flex-direction: column;
        align-items: center;
        gap: 14px;
      }
      .receipt-sign-area {
        width: 100%;
        max-width: 160px;
      }
      .modal-card {
        max-height: 94vh;
        width: 100%;
        border-radius: 12px;
      }
      .modal-body {
        padding: 14px;
      }
      .quick-chips-row {
        max-height: 90px;
        overflow-y: auto;
      }
    }
    /* ---------- Presenter bar (guest screen controls) ---------- */
    .presenter-bar {
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding: 14px 18px;
      margin-bottom: 20px;
      border: 1px solid rgba(245, 184, 15, 0.35);
      border-left: 4px solid #cbd5e1;
      border-radius: 14px;
      background: #fffdf7;
    }

    .presenter-bar.is-live {
      border-left-color: #16a34a;
    }

    .presenter-main {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }

    .presenter-icon {
      width: 40px;
      height: 40px;
      border-radius: 10px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, #380710, #6b1426);
      color: #f5b80f;
      font-size: 17px;
      flex-shrink: 0;
    }

    .presenter-text {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-width: 160px;
    }

    .presenter-text strong {
      color: #1e293b;
    }

    .presenter-status {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 13px;
      color: #64748b;
    }

    .presenter-status .status-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #cbd5e1;
      flex-shrink: 0;
    }

    .presenter-status.on {
      color: #15803d;
    }

    .presenter-status.on .status-dot {
      background: #16a34a;
      box-shadow: 0 0 0 3px rgba(22, 163, 74, 0.2);
    }

    .presenter-controls {
      display: flex;
      align-items: center;
      gap: 10px 18px;
      flex-wrap: wrap;
    }

    .seg {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      padding: 3px;
      border-radius: 10px;
      background: #f1f5f9;
    }

    .seg-label {
      padding: 0 8px 0 6px;
      font-size: 12px;
      font-weight: 600;
      color: #64748b;
    }

    .seg button {
      border: 0;
      background: transparent;
      padding: 6px 12px;
      border-radius: 8px;
      font: inherit;
      font-size: 13px;
      color: #475569;
      cursor: pointer;
      white-space: nowrap;
    }

    .seg button.active {
      background: #ffffff;
      color: #9a3412;
      font-weight: 700;
      box-shadow: 0 1px 3px rgba(15, 23, 42, 0.12);
    }

    .seg button:focus-visible,
    .switch-row input:focus-visible + .switch {
      outline: 2px solid #f5b80f;
      outline-offset: 2px;
    }

    .switch-row {
      position: relative;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      color: #334155;
      cursor: pointer;
      user-select: none;
    }

    .switch-row input {
      position: absolute;
      opacity: 0;
      width: 1px;
      height: 1px;
    }

    .switch {
      position: relative;
      width: 34px;
      height: 20px;
      border-radius: 999px;
      background: #cbd5e1;
      transition: background 0.2s ease;
      flex-shrink: 0;
    }

    .switch::after {
      content: '';
      position: absolute;
      top: 2px;
      left: 2px;
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: #fff;
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
      transition: transform 0.2s ease;
    }

    .switch-row input:checked + .switch {
      background: #16a34a;
    }

    .switch-row input:checked + .switch::after {
      transform: translateX(14px);
    }

    .btn-icon.btn-onscreen {
      color: #7c3aed;
    }

    @media (max-width: 600px) {
      .presenter-main .btn {
        width: 100%;
        justify-content: center;
      }
      .seg {
        width: 100%;
        flex-wrap: wrap;
      }
    }

  `]
})
export class GiftsComponent implements OnInit, OnDestroy {
  private readonly giftService = inject(GiftService);
  private readonly planService = inject(PlanService);
  private readonly gasApi = inject(GasApiService);
  private readonly firebaseApi = inject(FirebaseApiService);
  readonly translationService = inject(TranslationService);

  readonly activePlan = this.planService.activePlan;
  readonly planId = computed(() => this.activePlan()?.id || 'plan_hl_engagement_2026');

  // Filter & Search Signals
  searchKeyword = '';
  selectedMethodFilter = signal<'ALL' | 'KHQR' | 'CASH'>('ALL');
  selectedCurrencyFilter = signal<'ALL' | 'USD' | 'KHR'>('ALL');
  selectedSideFilter: 'ALL' | 'groom' | 'bride' | 'mutual' = 'ALL';
  sortBy: 'newest' | 'oldest' | 'amountDesc' | 'amountAsc' | 'name' = 'newest';
  viewMode = signal<'table' | 'cards'>('table');

  // Rapid Reception Mode
  isRapidMode = signal<boolean>(false);

  // Guest-facing display (second screen) — presenter state
  readonly displayState = signal<GiftDisplayState>(DEFAULT_GIFT_DISPLAY_STATE);
  readonly displayConnected = signal<boolean>(false);
  private displayLink: GiftDisplayLink | null = null;
  private displayLinkPlanId: string | null = null;
  private displayWindow: Window | null = null;
  private lastLocalHello = 0;
  private lastRemoteHello = 0;
  private displayWatch: ReturnType<typeof setInterval> | null = null;

  // Display Currency in highlight card (USD vs KHR)
  displayCurrencyUSD = signal<boolean>(true);

  // Toast Notification Signal
  toastMessage = signal<string | null>(null);

  // Invited Guests list for auto-fill
  readonly invitedGuests = signal<Guest[]>([]);

  // Modal State
  isModalOpen = signal<boolean>(false);
  editingGiftId: string | null = null;

  // Rate Modal State
  isRateModalOpen = signal<boolean>(false);
  tempExchangeRate = 4100;

  // Receipt Modal State
  selectedReceiptGift = signal<WeddingGift | null>(null);

  // Form State
  formGuestId: string | null = null;
  formGuestTitle = '';
  formGuestName = '';
  formSide: GuestSide = 'groom';
  formCurrency: 'USD' | 'KHR' = 'USD';
  formAmount: number | null = 50;
  formPaymentMethod: PaymentMethod = 'KHQR USD';
  formNotes = '';

  readonly giftsList = computed(() => {
    return this.giftService.getGiftsByPlan(this.planId());
  });

  readonly summary = computed(() => {
    return this.giftService.getSummary(this.planId());
  });

  readonly groomPercentage = computed(() => {
    const total = this.summary().combinedTotalUSD;
    if (total <= 0) return 33.3;
    return Math.min(100, Math.round((this.summary().groomSideTotalUSD / total) * 100));
  });

  readonly bridePercentage = computed(() => {
    const total = this.summary().combinedTotalUSD;
    if (total <= 0) return 33.3;
    return Math.min(100, Math.round((this.summary().brideSideTotalUSD / total) * 100));
  });

  readonly mutualPercentage = computed(() => {
    const total = this.summary().combinedTotalUSD;
    if (total <= 0) return 33.4;
    return Math.max(0, 100 - this.groomPercentage() - this.bridePercentage());
  });

  readonly filteredGifts = computed(() => {
    let list = this.giftsList();
    const keyword = this.searchKeyword.toLowerCase().trim();
    const methodFilter = this.selectedMethodFilter();
    const currFilter = this.selectedCurrencyFilter();
    const sideFilter = this.selectedSideFilter;

    if (keyword) {
      list = list.filter(g =>
        g.guestName.toLowerCase().includes(keyword) ||
        (g.guestTitle && g.guestTitle.toLowerCase().includes(keyword)) ||
        (g.receiptNo && g.receiptNo.toLowerCase().includes(keyword)) ||
        (g.notes && g.notes.toLowerCase().includes(keyword))
      );
    }

    if (methodFilter === 'KHQR') {
      list = list.filter(g => g.paymentMethod.startsWith('KHQR'));
    } else if (methodFilter === 'CASH') {
      list = list.filter(g => g.paymentMethod.startsWith('Cash'));
    }

    if (currFilter === 'USD') {
      list = list.filter(g => g.amountUSD > 0);
    } else if (currFilter === 'KHR') {
      list = list.filter(g => g.amountKHR > 0);
    }

    if (sideFilter !== 'ALL') {
      list = list.filter(g => g.side === sideFilter);
    }

    // Sorting
    const rate = this.summary().exchangeRate || 4100;
    const sorted = [...list];

    switch (this.sortBy) {
      case 'newest':
        sorted.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        break;
      case 'oldest':
        sorted.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
        break;
      case 'amountDesc':
        sorted.sort((a, b) => {
          const valA = (a.amountUSD || 0) + ((a.amountKHR || 0) / rate);
          const valB = (b.amountUSD || 0) + ((b.amountKHR || 0) / rate);
          return valB - valA;
        });
        break;
      case 'amountAsc':
        sorted.sort((a, b) => {
          const valA = (a.amountUSD || 0) + ((a.amountKHR || 0) / rate);
          const valB = (b.amountUSD || 0) + ((b.amountKHR || 0) / rate);
          return valA - valB;
        });
        break;
      case 'name':
        sorted.sort((a, b) => a.guestName.localeCompare(b.guestName, 'km-KH'));
        break;
    }

    return sorted;
  });

  async ngOnInit(): Promise<void> {
    this.connectDisplayLink();
    try {
      const guests = await this.gasApi.getAllGuests();
      this.invitedGuests.set(guests || []);
    } catch (e) {
      console.warn('Could not load guests for gifts autocomplete', e);
    }
  }

  toggleRapidMode(): void {
    this.isRapidMode.update(v => !v);
    if (this.isRapidMode()) {
      this.showToast('បានបើករបៀបកត់ត្រារហ័សសម្រាប់តុទទួលភ្ញៀវ!');
    }
  }

  toggleDisplayCurrency(): void {
    this.displayCurrencyUSD.update(v => !v);
  }

  setCurrency(curr: 'USD' | 'KHR'): void {
    this.formCurrency = curr;
    if (curr === 'USD') {
      this.formAmount = 50;
      this.formPaymentMethod = 'KHQR USD';
    } else {
      this.formAmount = 200000;
      this.formPaymentMethod = 'KHQR KHR';
    }
  }

  getMethodClass(method: PaymentMethod): string {
    switch (method) {
      case 'KHQR USD': return 'badge-khqr-usd';
      case 'KHQR KHR': return 'badge-khqr-khr';
      case 'Cash USD': return 'badge-cash-usd';
      case 'Cash KHR': return 'badge-cash-khr';
    }
  }

  getSideIcon(side?: GuestSide): string {
    switch (side) {
      case 'groom': return 'fa-user-tie';
      case 'bride': return 'fa-person-dress';
      default: return 'fa-handshake';
    }
  }

  getSideText(side?: GuestSide): string {
    const isKm = this.translationService.isKhmer();
    switch (side) {
      case 'groom': return isKm ? 'ខាងកូនកំលោះ' : "Groom's Side";
      case 'bride': return isKm ? 'ខាងកូនក្រមុំ' : "Bride's Side";
      default: return isKm ? 'ទាំងសងខាង' : 'Mutual';
    }
  }

  formatDate(dateStr: string): string {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(this.translationService.isKhmer() ? 'km-KH' : 'en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateStr;
    }
  }

  onSelectInvitedGuest(event: Event): void {
    const target = event.target as HTMLSelectElement;
    const gid = target.value;
    if (!gid) return;

    const guest = this.invitedGuests().find(g => g.gid === gid);
    if (guest) {
      this.formGuestId = guest.gid;
      this.formGuestTitle = guest.title || '';
      this.formGuestName = guest.name || '';
      if (guest.side === 'groom' || guest.side === 'bride') {
        this.formSide = guest.side;
      } else {
        this.formSide = 'mutual';
      }
    }
  }

  openAddModal(): void {
    this.editingGiftId = null;
    this.formGuestId = null;
    this.formGuestTitle = '';
    this.formGuestName = '';
    this.formSide = 'groom';
    this.setCurrency('USD');
    this.formNotes = '';
    this.isModalOpen.set(true);
  }

  openEditModal(gift: WeddingGift): void {
    this.editingGiftId = gift.id;
    this.formGuestId = gift.guestId || null;
    this.formGuestTitle = gift.guestTitle || '';
    this.formGuestName = gift.guestName;
    this.formSide = gift.side || 'mutual';
    if (gift.amountUSD > 0) {
      this.formCurrency = 'USD';
      this.formAmount = gift.amountUSD;
    } else {
      this.formCurrency = 'KHR';
      this.formAmount = gift.amountKHR;
    }
    this.formPaymentMethod = gift.paymentMethod;
    this.formNotes = gift.notes || '';
    this.isModalOpen.set(true);
  }

  closeModal(): void {
    this.isModalOpen.set(false);
  }

  onSaveGift(e: Event, continueNext = false): void {
    e.preventDefault();
    if (!this.formGuestName.trim() || !this.formAmount) return;

    const amountUSD = this.formCurrency === 'USD' ? Number(this.formAmount) : 0;
    const amountKHR = this.formCurrency === 'KHR' ? Number(this.formAmount) : 0;

    if (this.editingGiftId) {
      const existing = this.giftsList().find(g => g.id === this.editingGiftId);
      this.giftService.updateGift({
        id: this.editingGiftId,
        planId: this.planId(),
        guestId: this.formGuestId || undefined,
        receiptNo: existing?.receiptNo,
        guestTitle: this.formGuestTitle.trim() || undefined,
        guestName: this.formGuestName.trim(),
        side: this.formSide,
        amountUSD,
        amountKHR,
        paymentMethod: this.formPaymentMethod,
        notes: this.formNotes.trim(),
        thanked: existing?.thanked ?? false,
        timestamp: existing?.timestamp || new Date().toISOString()
      });
      this.showToast('បានកែប្រែព័ត៌មានចំណងដៃដោយជោគជ័យ!');
      this.closeModal();
    } else {
      const recorded = this.giftService.addGift({
        planId: this.planId(),
        guestId: this.formGuestId || undefined,
        guestTitle: this.formGuestTitle.trim() || undefined,
        guestName: this.formGuestName.trim(),
        side: this.formSide,
        amountUSD,
        amountKHR,
        paymentMethod: this.formPaymentMethod,
        notes: this.formNotes.trim(),
        thanked: false
      });

      this.playChime();
      this.showToast('បានកត់ត្រាចំណងដៃជោគជ័យ!');
      if (this.displayState().autoThanks && this.displayConnected()) {
        this.showThanksOnDisplay(recorded, true);
      }

      if (continueNext || this.isRapidMode()) {
        // Reset inputs for next guest and keep open
        this.formGuestId = null;
        this.formGuestTitle = '';
        this.formGuestName = '';
        this.formNotes = '';
      } else {
        this.closeModal();
      }
    }
  }

  toggleThanked(gift: WeddingGift): void {
    this.giftService.toggleThanked(gift.id);
    const updated = !gift.thanked;
    this.showToast(updated ? 'បានសម្គាល់ថាបានថ្លែងអំណរគុណ!' : 'បានដកការសម្គាល់អរគុណ');
  }

  copyThankYou(gift: WeddingGift): void {
    const plan = this.activePlan();
    const guestLabel = (gift.guestTitle ? (gift.guestTitle + ' ') : '') + gift.guestName;
    const amountLabel = gift.amountUSD > 0
      ? `(\$${gift.amountUSD})`
      : `(${gift.amountKHR.toLocaleString()} ៛)`;

    const msg = `សូមគោរពថ្លែងអំណរគុណយ៉ាងជ្រាលជ្រៅចំពោះ ${guestLabel} ដែលបានចំណាយពេលវេលាដ៏មានតម្លៃអញ្ជើញចូលរួមជាកិត្តិយស និងបានប្រសិទ្ធពរជ័យព្រមទាំងចំណងដៃដ៏ថ្លៃថ្លា ${amountLabel} ក្នុងពិធី ${plan.title} របស់យើងខ្ញុំ។\n\nសូមបួងសួងដល់គុណបុណ្យព្រះរតនត្រ័យ និងវត្ថុស័ក្តិសិទ្ធិក្នុងលោក ប្រសិទ្ធពរជ័យ សិរីសួស្តី ជ័យមង្គល វិបុលសុខគ្រប់ប្រការជូន ${guestLabel} និងក្រុមគ្រួសារ!\n\nដោយសេចក្តីគោរពរាប់អានដ៏ខ្ពង់ខ្ពស់ពី៖ ${plan.groomName} & ${plan.brideName}`;

    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(msg).then(() => {
        if (!gift.thanked) {
          this.giftService.toggleThanked(gift.id);
        }
        this.showToast(this.translationService.isKhmer()
          ? 'បានចម្លងសារថ្លែងអំណរគុណទៅកាន់ Clipboard!'
          : 'Thank you message copied to clipboard!');
      });
    } else {
      alert(msg);
    }
  }

  openReceipt(gift: WeddingGift): void {
    this.selectedReceiptGift.set(gift);
  }

  closeReceipt(): void {
    this.selectedReceiptGift.set(null);
  }

  printSingleReceipt(): void {
    if (typeof window !== 'undefined') {
      window.print();
    }
  }

  openRateModal(): void {
    this.tempExchangeRate = this.summary().exchangeRate || 4100;
    this.isRateModalOpen.set(true);
  }

  closeRateModal(): void {
    this.isRateModalOpen.set(false);
  }

  saveExchangeRate(): void {
    if (this.tempExchangeRate > 0) {
      this.giftService.setExchangeRate(this.tempExchangeRate);
      this.showToast('បានកែសម្រួលអត្រាប្តូរប្រាក់ដោយជោគជ័យ!');
      this.closeRateModal();
    }
  }

  deleteGift(id: string): void {
    const promptMsg = this.translationService.isKhmer()
      ? 'តើអ្នកប្រាកដជាចង់លុបកំណត់ត្រាចំណងដៃនេះ?'
      : 'Are you sure you want to delete this gift entry?';
    if (confirm(promptMsg)) {
      this.giftService.deleteGift(id);
      this.showToast('បានលុបកំណត់ត្រាចំណងដៃ!');
    }
  }

  exportExcel(): void {
    this.giftService.exportExcel(this.planId(), this.activePlan().title).catch(err => console.error('Excel export failed', err));
  }

  printLedger(): void {
    if (typeof window !== 'undefined') {
      window.print();
    }
  }

  private showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      if (this.toastMessage() === msg) {
        this.toastMessage.set(null);
      }
    }, 2800);
  }

  private playChime(): void {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } catch (e) {}
  }

  // ---------------------------------------------------------------- Guest display (presenter)

  private connectDisplayLink(): void {
    const planId = this.planId();
    if (this.displayLink && this.displayLinkPlanId === planId) return;
    this.displayLink?.close();
    this.displayLinkPlanId = planId;
    this.displayState.set(loadGiftDisplayState(planId));
    // Firestore carries the screen to other devices (tablet, TV, phone); skipped on a Sheets-only backend.
    const remote = environment.dataBackend === 'sheets' ? null : this.firebaseApi;
    this.displayLink = new GiftDisplayLink(planId, {
      onHello: via => {
        const isNew = !this.displayConnected();
        if (via === 'local') this.lastLocalHello = Date.now();
        else this.lastRemoteHello = Date.now();
        this.displayConnected.set(true);
        // A display that just opened (or reloaded) on this computer gets the current settings straight away.
        if (isNew && via === 'local') this.displayLink?.publishState(this.displayState());
      },
      onBye: () => {
        this.lastLocalHello = 0;
        this.refreshDisplayConnected();
      },
      // Settings changed from another ledger device (or loaded from Firestore): keep this one in step.
      onState: state => this.displayState.set(state)
    }, remote);
    if (!this.displayWatch) {
      // No heartbeat for a while: the display was closed or its tab was frozen.
      this.displayWatch = setInterval(() => this.refreshDisplayConnected(), 2000);
    }
  }

  /** Live if a display on this computer spoke in the last 8 s, or one on another device within its heartbeat window. */
  private refreshDisplayConnected(): void {
    const now = Date.now();
    const local = now - this.lastLocalHello < 8000;
    const remote = now - this.lastRemoteHello < REMOTE_HEARTBEAT_MS * 2.5;
    this.displayConnected.set(local || remote);
  }

  /** Link to the guest screen, for opening on another device. */
  guestDisplayUrl(): string {
    return `${location.origin}/plans/${encodeURIComponent(this.planId())}/gift-display`;
  }

  async copyGuestDisplayLink(): Promise<void> {
    const km = this.translationService.isKhmer();
    try {
      await navigator.clipboard.writeText(this.guestDisplayUrl());
      this.showToast(km ? 'បានចម្លងតំណអេក្រង់ភ្ញៀវ — បើកវានៅលើថេប្លេត ឬទូរស័ព្ទ' : 'Guest screen link copied — open it on the tablet or phone');
    } catch {
      window.prompt(km ? 'ចម្លងតំណនេះ' : 'Copy this link', this.guestDisplayUrl());
    }
  }

  openGuestDisplay(): void {
    this.connectDisplayLink();
    if (this.displayWindow && !this.displayWindow.closed) {
      this.displayWindow.focus();
      return;
    }
    const url = `/plans/${encodeURIComponent(this.planId())}/gift-display`;
    this.displayWindow = window.open(url, `haw-kar-gift-display-${this.planId()}`, 'popup,width=1280,height=800');
    if (!this.displayWindow) {
      // Popup blocked: fall back to a normal tab.
      this.displayWindow = window.open(url, '_blank');
    }
  }

  setDisplay(patch: Partial<GiftDisplayState>): void {
    this.connectDisplayLink();
    const next = { ...this.displayState(), ...patch };
    this.displayState.set(next);
    this.displayLink?.publishState(next);
  }

  showThanksOnDisplay(gift: WeddingGift, silent = false): void {
    this.connectDisplayLink();
    this.displayLink?.sendThanks({
      id: gift.id,
      guestTitle: gift.guestTitle,
      guestName: gift.guestName,
      // The amount only leaves this device when "Show amount" is on.
      amountText: this.displayState().showAmount ? this.formatGiftAmount(gift) : ''
    });
    if (silent) return;
    const km = this.translationService.isKhmer();
    if (!this.displayConnected()) {
      this.showToast(km ? 'សូមបើកអេក្រង់ភ្ញៀវជាមុនសិន' : 'Open the guest screen first');
    } else {
      this.showToast(km ? 'បានបង្ហាញការអរគុណលើអេក្រង់ភ្ញៀវ' : 'Thank-you shown on the guest screen');
    }
  }

  private formatGiftAmount(gift: WeddingGift): string {
    const parts: string[] = [];
    if (gift.amountUSD > 0) parts.push(`$${gift.amountUSD.toLocaleString('en-US')}`);
    if (gift.amountKHR > 0) parts.push(`${gift.amountKHR.toLocaleString('en-US')} ៛`);
    return parts.join(' + ');
  }

  ngOnDestroy(): void {
    this.displayLink?.close();
    this.displayLink = null;
    if (this.displayWatch) clearInterval(this.displayWatch);
  }
}
