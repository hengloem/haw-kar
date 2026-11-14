import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { GiftService } from '../../core/services/gift.service';
import { PlanService } from '../../core/services/plan.service';
import { PaymentMethod, WeddingGift } from '../../core/models/gift.model';
import { TranslatePipe } from '../../core/services/translation.service';

@Component({
  selector: 'app-gifts',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  template: `
    <div class="gifts-page">
      <!-- Top Action Bar -->
      <div class="gifts-header">
        <div class="header-left">
          <h1>
            <i class="fa-solid fa-gift gold-icon"></i>
            {{ 'gifts.title' | translate }}
          </h1>
          <p class="subtitle">
            {{ 'gifts.subtitle' | translate }}
            <strong>{{ activePlan().title }}</strong>
          </p>
        </div>

        <div class="header-right no-print">
          <button class="btn btn-secondary" (click)="exportCSV()">
            <i class="fa-solid fa-file-csv"></i> {{ 'common.export_csv' | translate }}
          </button>
          <button class="btn btn-secondary" (click)="printLedger()">
            <i class="fa-solid fa-print"></i> {{ 'common.print' | translate }}
          </button>
          <button class="btn btn-primary" (click)="openAddModal()">
            <i class="fa-solid fa-circle-plus"></i> {{ 'gifts.add_new' | translate }}
          </button>
        </div>
      </div>

      <!-- KPI Summary Cards -->
      <div class="kpi-grid">
        <div class="kpi-card glass-card">
          <div class="kpi-icon-box gold">
            <i class="fa-solid fa-dollar-sign"></i>
          </div>
          <div class="kpi-content">
            <span class="kpi-label">{{ 'gifts.total_usd' | translate }}</span>
            <h3 class="kpi-value">\${{ summary().totalUSD | number:'1.2-2' }}</h3>
          </div>
        </div>

        <div class="kpi-card glass-card">
          <div class="kpi-icon-box green">
            <i class="fa-solid fa-money-bill-wave"></i>
          </div>
          <div class="kpi-content">
            <span class="kpi-label">{{ 'gifts.total_khr' | translate }}</span>
            <h3 class="kpi-value">{{ summary().totalKHR | number:'1.0-0' }} ៛</h3>
          </div>
        </div>

        <div class="kpi-card glass-card highlight-card">
          <div class="kpi-icon-box royal">
            <i class="fa-solid fa-coins"></i>
          </div>
          <div class="kpi-content">
            <span class="kpi-label">{{ 'gifts.combined_usd' | translate }}</span>
            <h3 class="kpi-value gold-text">\${{ summary().combinedTotalUSD | number:'1.2-2' }}</h3>
            <span class="sub-hint">{{ 'gifts.rate_hint' | translate }}</span>
          </div>
        </div>

        <div class="kpi-card glass-card">
          <div class="kpi-icon-box blue">
            <i class="fa-solid fa-receipt"></i>
          </div>
          <div class="kpi-content">
            <span class="kpi-label">{{ 'gifts.total_count' | translate }}</span>
            <h3 class="kpi-value">{{ summary().totalGiftsCount }} {{ 'gifts.unit' | translate }}</h3>
            <span class="sub-hint">{{ 'gifts.stat_khqr' | translate }}: {{ summary().khqrCount }} | {{ 'gifts.stat_cash' | translate }}: {{ summary().cashCount }}</span>
          </div>
        </div>
      </div>

      <!-- Filter and Search Bar -->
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
      </div>

      <!-- Ledger Table Card -->
      <div class="ledger-card glass-card">
        @if (filteredGifts().length === 0) {
          <div class="empty-state">
            <i class="fa-solid fa-book-open"></i>
            <p>{{ 'gifts.empty' | translate }}</p>
            <button class="btn btn-primary" (click)="openAddModal()">
              <i class="fa-solid fa-plus"></i> {{ 'gifts.add_first' | translate }}
            </button>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="ledger-table">
              <thead>
                <tr>
                  <th style="width: 50px;">{{ 'gifts.th_no' | translate }}</th>
                  <th>{{ 'gifts.th_name' | translate }}</th>
                  <th class="text-right">{{ 'gifts.th_usd' | translate }}</th>
                  <th class="text-right">{{ 'gifts.th_khr' | translate }}</th>
                  <th>{{ 'gifts.th_method' | translate }}</th>
                  <th>{{ 'gifts.th_notes' | translate }}</th>
                  <th>{{ 'gifts.th_datetime' | translate }}</th>
                  <th class="no-print text-center" style="width: 90px;">{{ 'common.actions' | translate }}</th>
                </tr>
              </thead>
              <tbody>
                @for (gift of filteredGifts(); track gift.id; let i = $index) {
                  <tr>
                    <td class="text-center font-mono">{{ i + 1 }}</td>
                    <td class="guest-cell">
                      <strong class="guest-name">{{ gift.guestName }}</strong>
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
                    <td class="note-cell">
                      <span class="note-text">{{ gift.notes || '-' }}</span>
                    </td>
                    <td class="date-cell font-mono">
                      {{ formatDate(gift.timestamp) }}
                    </td>
                    <td class="no-print action-cell text-center">
                      <button class="btn-icon" (click)="openEditModal(gift)" [title]="'common.edit' | translate">
                        <i class="fa-solid fa-pen-to-square"></i>
                      </button>
                      <button class="btn-icon text-red" (click)="deleteGift(gift.id)" [title]="'common.delete' | translate">
                        <i class="fa-solid fa-trash-can"></i>
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    </div>

    <!-- Add / Edit Modal -->
    @if (isModalOpen()) {
      <div class="modal-overlay" (click)="closeModal()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>
              <i class="fa-solid" [ngClass]="editingGiftId ? 'fa-pen-to-square' : 'fa-circle-plus'"></i>
              {{ editingGiftId ? ('gifts.modal_title_edit' | translate) : ('gifts.modal_title_add' | translate) }}
            </h3>
            <button class="close-btn" (click)="closeModal()">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>

          <form (submit)="onSaveGift($event)" class="modal-body gift-form">
            <!-- Guest Name -->
            <div class="form-group">
              <label><i class="fa-solid fa-user"></i> {{ 'gifts.guest_name_label' | translate }}</label>
              <input
                type="text"
                [(ngModel)]="formGuestName"
                name="guestName"
                required
                [placeholder]="'gifts.guest_placeholder' | translate"
                autofocus
              />
            </div>

            <!-- Currency Toggle -->
            <div class="form-group">
              <label><i class="fa-solid fa-money-bill-transfer"></i> {{ 'gifts.currency_label' | translate }}</label>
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
                <i class="fa-solid fa-coins"></i>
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
                  <button type="button" class="quick-chip" (click)="formAmount = 10">+$10</button>
                  <button type="button" class="quick-chip" (click)="formAmount = 20">+$20</button>
                  <button type="button" class="quick-chip" (click)="formAmount = 50">+$50</button>
                  <button type="button" class="quick-chip" (click)="formAmount = 100">+$100</button>
                  <button type="button" class="quick-chip" (click)="formAmount = 200">+$200</button>
                } @else {
                  <button type="button" class="quick-chip" (click)="formAmount = 40000">+40,000៛</button>
                  <button type="button" class="quick-chip" (click)="formAmount = 100000">+100,000៛</button>
                  <button type="button" class="quick-chip" (click)="formAmount = 200000">+200,000៛</button>
                  <button type="button" class="quick-chip" (click)="formAmount = 400000">+400,000៛</button>
                }
              </div>
            </div>

            <!-- Payment Method Selector -->
            <div class="form-group">
              <label><i class="fa-solid fa-credit-card"></i> {{ 'gifts.method_label' | translate }}</label>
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
                    <span>{{ 'gifts.cash_label' | translate }}</span>
                  </div>
                </label>
              </div>
            </div>

            <!-- Notes / Blessing -->
            <div class="form-group">
              <label><i class="fa-solid fa-comment-dots"></i> {{ 'gifts.notes_label' | translate }}</label>
              <textarea
                [(ngModel)]="formNotes"
                name="notes"
                rows="2"
                [placeholder]="'gifts.notes_placeholder' | translate"
              ></textarea>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="closeModal()">{{ 'common.cancel' | translate }}</button>
              <button type="submit" class="btn btn-primary">
                <i class="fa-solid fa-floppy-disk"></i> {{ 'common.save' | translate }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [`
    .gifts-page {
      width: 100%;
      max-width: 1560px;
      margin: 0;
      padding: 24px 32px 64px;
    }

    .gifts-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 16px;
      margin-bottom: 24px;
      padding-bottom: 16px;
      border-bottom: 1px solid rgba(0, 0, 0, 0.06);
    }

    .header-left h1 {
      font-size: 1.65rem;
      color: #380710;
      display: flex;
      align-items: center;
      gap: 12px;
      line-height: 1.25;
    }

    .subtitle {
      color: #64748b;
      font-size: 0.92rem;
      margin-top: 4px;
    }

    .header-right {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    /* KPI Summary Cards */
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
      gap: 16px;
      margin-bottom: 24px;
    }

    .kpi-card {
      padding: 20px;
      display: flex;
      align-items: center;
      gap: 16px;
    }

    .kpi-card.highlight-card {
      background: linear-gradient(135deg, rgba(56, 7, 16, 0.95), rgba(90, 16, 28, 0.95));
      color: #ffffff;
      border: 1.5px solid #f5b80f;
    }

    .kpi-card.highlight-card .kpi-label { color: #fde68a; }
    .kpi-card.highlight-card .sub-hint { color: #cbd5e1; }

    .kpi-icon-box {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.3rem;
      flex-shrink: 0;
    }

    .kpi-icon-box.gold { background: rgba(245, 184, 15, 0.2); color: #b45309; }
    .kpi-icon-box.green { background: #dcfce7; color: #15803d; }
    .kpi-icon-box.royal { background: #f5b80f; color: #380710; }
    .kpi-icon-box.blue { background: #e0f2fe; color: #0284c7; }

    .kpi-content {
      display: flex;
      flex-direction: column;
    }

    .kpi-label {
      font-size: 0.8rem;
      color: #64748b;
    }

    .kpi-value {
      font-size: 1.35rem;
      color: #0f172a;
      font-weight: 700;
      margin: 2px 0;
    }

    .kpi-value.gold-text {
      color: #f5b80f;
    }

    .sub-hint {
      font-size: 0.75rem;
      color: #94a3b8;
    }

    /* Toolbar */
    .toolbar-card {
      padding: 14px 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 16px;
      margin-bottom: 20px;
    }

    .search-box {
      position: relative;
      display: flex;
      align-items: center;
      flex: 1;
      min-width: 0;
      max-width: 420px;
    }

    .search-box i.fa-magnifying-glass {
      position: absolute;
      left: 12px;
      color: #94a3b8;
    }

    .search-box input {
      width: 100%;
      padding: 9px 36px 9px 36px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font-size: 0.9rem;
      outline: none;
    }

    .search-box input:focus {
      border-color: #f5b80f;
      box-shadow: 0 0 0 3px rgba(245, 184, 15, 0.2);
    }

    .clear-search {
      position: absolute;
      right: 10px;
      background: none;
      border: none;
      color: #94a3b8;
      cursor: pointer;
    }

    .filter-methods {
      display: flex;
      gap: 8px;
    }

    .filter-chip {
      padding: 7px 14px;
      border-radius: 20px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      font-size: 0.85rem;
      color: #475569;
      font-weight: 500;
      transition: all 0.2s ease;
      cursor: pointer;
    }

    .filter-chip.active {
      background: #380710;
      color: #f5b80f;
      border-color: #380710;
    }

    /* Ledger Table */
    .ledger-card {
      padding: 0;
      overflow: hidden;
    }

    .table-responsive {
      overflow-x: auto;
    }

    .ledger-table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
    }

    .ledger-table th {
      background: #f8fafc;
      color: #475569;
      font-size: 0.82rem;
      font-weight: 700;
      padding: 12px 16px;
      border-bottom: 1.5px solid #e2e8f0;
      white-space: nowrap;
    }

    .ledger-table td {
      padding: 12px 16px;
      border-bottom: 1px solid #f1f5f9;
      font-size: 0.9rem;
      vertical-align: middle;
    }

    .ledger-table tbody tr:hover {
      background: rgba(245, 184, 15, 0.04);
    }

    .guest-name {
      color: #0f172a;
      font-family: var(--font-body);
    }

    .usd-val { color: #0284c7; }
    .khr-val { color: #16a34a; }

    .method-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 0.78rem;
      font-weight: 600;
    }

    .badge-khqr-usd { background: #e0f2fe; color: #0369a1; }
    .badge-khqr-khr { background: #dcfce7; color: #15803d; }
    .badge-cash-usd { background: #fef3c7; color: #b45309; }
    .badge-cash-khr { background: #f1f5f9; color: #475569; }

    .note-text {
      color: #64748b;
      font-size: 0.85rem;
    }

    .date-cell {
      font-size: 0.8rem;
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
      margin: 0 3px;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .btn-icon:hover {
      background: #f1f5f9;
      color: #0f172a;
    }
    .btn-icon.text-red:hover {
      background: #fee2e2;
      color: #dc2626;
      border-color: #fca5a5;
    }

    .empty-state {
      padding: 60px 20px;
      text-align: center;
      color: #94a3b8;
    }
    .empty-state i {
      font-size: 3rem;
      color: #cbd5e1;
      margin-bottom: 12px;
    }

    /* Modal Styling */
    .gift-form {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .currency-toggle-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }

    .currency-btn {
      padding: 10px;
      border-radius: 8px;
      border: 1.5px solid #cbd5e1;
      background: #ffffff;
      font-weight: 600;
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
      background: rgba(245, 184, 15, 0.12);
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
      font-size: 1.1rem;
    }

    .input-with-symbol input {
      width: 100%;
      padding: 10px 14px 10px 34px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font-size: 1.1rem;
      font-weight: 700;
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
      font-size: 0.8rem;
      font-weight: 600;
      color: #334155;
      cursor: pointer;
    }
    .quick-chip:hover {
      background: #e2e8f0;
      color: #0f172a;
    }

    .method-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }

    .method-option input {
      display: none;
    }

    .method-box {
      border: 1.5px solid #cbd5e1;
      border-radius: 8px;
      padding: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      cursor: pointer;
      font-weight: 600;
      color: #475569;
      transition: all 0.2s ease;
    }

    .method-option.selected .method-box {
      border-color: #f5b80f;
      background: rgba(245, 184, 15, 0.12);
      color: #b45309;
    }

    textarea {
      width: 100%;
      padding: 10px 12px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      outline: none;
      resize: vertical;
      font-family: inherit;
    }

    @media (max-width: 768px) {
      .gifts-page {
        padding: 20px 14px 60px;
      }
      .gifts-header {
        flex-direction: column;
        align-items: stretch;
        gap: 14px;
      }
      .header-right {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        width: 100%;
      }
      .header-right .btn {
        flex: 1 1 calc(50% - 8px);
        justify-content: center;
        font-size: 0.85rem;
      }
      .header-right .btn-primary {
        flex: 1 1 100%;
      }
      .kpi-grid {
        grid-template-columns: 1fr 1fr;
        gap: 12px;
      }
      .kpi-card {
        padding: 14px 12px;
        gap: 10px;
      }
      .kpi-value {
        font-size: 1.15rem;
      }
      .toolbar-card {
        flex-direction: column;
        align-items: stretch;
        gap: 12px;
        padding: 12px 14px;
      }
      .search-box {
        min-width: 0;
        max-width: 100%;
        width: 100%;
      }
      .filter-methods {
        width: 100%;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        padding-bottom: 4px;
      }
      .filter-chip {
        white-space: nowrap;
        flex-shrink: 0;
        font-size: 0.8rem;
        padding: 6px 12px;
      }
    }

    @media (max-width: 480px) {
      .kpi-grid {
        grid-template-columns: 1fr;
      }
      .currency-toggle-row {
        grid-template-columns: 1fr;
      }
      .method-grid {
        grid-template-columns: 1fr;
      }
    }

    @media print {
      .no-print { display: none !important; }
      .gifts-page { padding: 0; }
      .ledger-card { box-shadow: none; border: none; }
    }
  `]
})
export class GiftsComponent {
  private readonly giftService = inject(GiftService);
  private readonly planService = inject(PlanService);
  private readonly route = inject(ActivatedRoute);

  readonly activePlan = this.planService.activePlan;
  readonly planId = computed(() => this.activePlan()?.id || 'plan_hl_engagement_2026');

  // Filter & Search
  searchKeyword = '';
  selectedMethodFilter = signal<'ALL' | 'KHQR' | 'CASH'>('ALL');

  // Modal State
  isModalOpen = signal<boolean>(false);
  editingGiftId: string | null = null;

  // Form State
  formGuestName = '';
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

  readonly filteredGifts = computed(() => {
    let list = this.giftsList();
    const keyword = this.searchKeyword.toLowerCase().trim();
    const methodFilter = this.selectedMethodFilter();

    if (keyword) {
      list = list.filter(g =>
        g.guestName.toLowerCase().includes(keyword) ||
        (g.notes && g.notes.toLowerCase().includes(keyword))
      );
    }

    if (methodFilter === 'KHQR') {
      list = list.filter(g => g.paymentMethod.startsWith('KHQR'));
    } else if (methodFilter === 'CASH') {
      list = list.filter(g => g.paymentMethod.startsWith('Cash'));
    }

    return list;
  });

  setCurrency(curr: 'USD' | 'KHR'): void {
    this.formCurrency = curr;
    if (curr === 'USD') {
      this.formAmount = 50;
      this.formPaymentMethod = 'KHQR USD';
    } else {
      this.formAmount = 100000;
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

  formatDate(dateStr: string): string {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('km-KH', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateStr;
    }
  }

  openAddModal(): void {
    this.editingGiftId = null;
    this.formGuestName = '';
    this.setCurrency('USD');
    this.formNotes = '';
    this.isModalOpen.set(true);
  }

  openEditModal(gift: WeddingGift): void {
    this.editingGiftId = gift.id;
    this.formGuestName = gift.guestName;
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

  onSaveGift(e: Event): void {
    e.preventDefault();
    if (!this.formGuestName.trim() || !this.formAmount) return;

    const amountUSD = this.formCurrency === 'USD' ? Number(this.formAmount) : 0;
    const amountKHR = this.formCurrency === 'KHR' ? Number(this.formAmount) : 0;

    if (this.editingGiftId) {
      this.giftService.updateGift({
        id: this.editingGiftId,
        planId: this.planId(),
        guestName: this.formGuestName.trim(),
        amountUSD,
        amountKHR,
        paymentMethod: this.formPaymentMethod,
        notes: this.formNotes.trim(),
        timestamp: new Date().toISOString()
      });
    } else {
      this.giftService.addGift({
        planId: this.planId(),
        guestName: this.formGuestName.trim(),
        amountUSD,
        amountKHR,
        paymentMethod: this.formPaymentMethod,
        notes: this.formNotes.trim()
      });
    }

    this.closeModal();
  }

  deleteGift(id: string): void {
    if (confirm('តើអ្នកប្រាកដជាចង់លុបកំណត់ត្រាចំណងដៃនេះ?')) {
      this.giftService.deleteGift(id);
    }
  }

  exportCSV(): void {
    this.giftService.exportCSV(this.planId());
  }

  printLedger(): void {
    if (typeof window !== 'undefined') {
      window.print();
    }
  }
}
