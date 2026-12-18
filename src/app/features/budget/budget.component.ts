import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BudgetService } from '../../core/services/budget.service';
import { TranslationService, TranslatePipe } from '../../core/services/translation.service';
import { BudgetCategory, BudgetItem, PaymentStatus } from '../../core/models/budget.model';
import { SearchableSelectDirective } from '../../core/directives/searchable-select.directive';

interface DonutSegment {
  cat: BudgetCategory;
  amount: number;
  percent: number;
  strokeDasharray: string;
  strokeDashoffset: number;
}

interface VendorGroup {
  name: string;
  totalActual: number;
  totalPaid: number;
  balanceDue: number;
  items: BudgetItem[];
}

@Component({
  selector: 'app-budget',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe, SearchableSelectDirective],
  template: `
    <div class="budget-page">
      <!-- Toast Alert Feedback -->
      @if (toastMessage()) {
        <div class="toast-banner">
          <i class="fa-solid fa-circle-check"></i>
          <span>{{ toastMessage() }}</span>
        </div>
      }

      <!-- Page Header -->
      <div class="page-header">
        <div class="header-content">
          <div class="header-title-box">
            <div class="title-pill">
              <i class="fa-solid fa-gem gold-icon"></i>
              <span>{{ 'budget.title' | translate }}</span>
            </div>
            <h1>{{ 'budget.title' | translate }}</h1>
            <p class="subtitle">{{ 'budget.subtitle' | translate }}</p>
          </div>
          <div class="header-actions no-print">
            <!-- Currency Switcher & Rate Quick Modal -->
            <div class="currency-group">
              <button class="btn btn-outline currency-btn" (click)="toggleCurrency()" [title]="'budget.currency_label' | translate">
                <i class="fa-solid fa-arrow-right-arrow-left"></i>
                <span><strong>{{ budgetService.displayCurrency() }}</strong></span>
              </button>
              <button class="btn btn-outline rate-btn" (click)="openExchangeRateModal()" [title]="'budget.exchange_rate_title' | translate">
                <small>1$ = {{ budgetService.exchangeRateKHR().toLocaleString() }}៛</small>
                <i class="fa-solid fa-gear"></i>
              </button>
            </div>

            <!-- Manage Allocations -->
            <button class="btn btn-secondary" (click)="openCategoryModal()">
              <i class="fa-solid fa-sliders"></i>
              <span>{{ 'budget.manage_categories' | translate }}</span>
            </button>

            <!-- Export & Print -->
            <button class="btn btn-secondary" (click)="exportExcel()">
              <i class="fa-solid fa-file-excel"></i>
              <span>{{ 'common.export_csv' | translate }}</span>
            </button>
            <button class="btn btn-secondary" (click)="printReport()">
              <i class="fa-solid fa-print"></i>
              <span>{{ 'common.print' | translate }}</span>
            </button>

            <!-- Reset to Defaults -->
            <button class="btn btn-outline-danger" (click)="confirmResetDefaults()" [title]="'budget.reset_defaults' | translate">
              <i class="fa-solid fa-rotate-left"></i>
            </button>

            <!-- Add Expense -->
            <button class="btn btn-primary" (click)="openAddModal()">
              <i class="fa-solid fa-plus"></i>
              <span>{{ 'budget.add_expense' | translate }}</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Financial Metrics Summary Cards (KPIs) -->
      <div class="summary-grid">
        <!-- 1. Allocated Budget -->
        <div class="stat-card glass-card">
          <div class="stat-icon-wrapper gold">
            <i class="fa-solid fa-sack-dollar"></i>
          </div>
          <div class="stat-info">
            <span class="stat-label">{{ 'budget.total_budget' | translate }}</span>
            <span class="stat-value gold-text">{{ formatMoney(budgetService.totalAllocated()) }}</span>
            <div class="stat-meta">
              <span class="stat-sub">{{ 'budget.total_budget_sub' | translate }}</span>
              <button class="stat-link-btn" (click)="openCategoryModal()">
                <i class="fa-solid fa-pen-to-square"></i>
              </button>
            </div>
          </div>
        </div>

        <!-- 2. Actual Committed -->
        <div class="stat-card glass-card">
          <div class="stat-icon-wrapper purple">
            <i class="fa-solid fa-receipt"></i>
          </div>
          <div class="stat-info">
            <span class="stat-label">{{ 'budget.actual_spent' | translate }}</span>
            <span class="stat-value">{{ formatMoney(budgetService.totalActual()) }}</span>
            <div class="stat-meta">
              <span class="rate-pill" [ngClass]="budgetService.utilizationRate() <= 85 ? 'pill-green' : budgetService.utilizationRate() <= 100 ? 'pill-amber' : 'pill-red'">
                {{ budgetService.utilizationRate() }}% {{ 'budget.utilization' | translate }}
              </span>
            </div>
          </div>
        </div>

        <!-- 3. Total Paid -->
        <div class="stat-card glass-card">
          <div class="stat-icon-wrapper green">
            <i class="fa-solid fa-circle-check"></i>
          </div>
          <div class="stat-info">
            <span class="stat-label">{{ 'budget.total_paid' | translate }}</span>
            <span class="stat-value text-green">{{ formatMoney(budgetService.totalPaid()) }}</span>
            <span class="stat-sub">{{ paidPercentOfActual() }}% {{ 'budget.total_paid' | translate }}</span>
          </div>
        </div>

        <!-- 4. Remaining Due -->
        <div class="stat-card glass-card">
          <div class="stat-icon-wrapper red">
            <i class="fa-solid fa-clock-rotate-left"></i>
          </div>
          <div class="stat-info">
            <span class="stat-label">{{ 'budget.remaining_due' | translate }}</span>
            <span class="stat-value text-red">{{ formatMoney(budgetService.totalDue()) }}</span>
            <span class="stat-sub">{{ unpaidItemsCount() }} {{ 'budget.items_count' | translate }} {{ 'budget.remaining_due_sub' | translate }}</span>
          </div>
        </div>

        <!-- 5. Net Budget Balance -->
        <div class="stat-card glass-card">
          <div class="stat-icon-wrapper" [ngClass]="budgetService.remainingBudget() >= 0 ? 'emerald' : 'rose'">
            <i class="fa-solid" [ngClass]="budgetService.remainingBudget() >= 0 ? 'fa-piggy-bank' : 'fa-triangle-exclamation'"></i>
          </div>
          <div class="stat-info">
            <span class="stat-label">{{ 'edash.kpi_remaining' | translate }}</span>
            <span class="stat-value" [ngClass]="budgetService.remainingBudget() >= 0 ? 'text-green' : 'text-red'">
              {{ formatMoney(budgetService.remainingBudget()) }}
            </span>
            <span class="stat-sub">
              @if (budgetService.remainingBudget() >= 0) {
                <span class="text-green"><i class="fa-solid fa-check"></i> {{ 'budget.under_budget' | translate }}</span>
              } @else {
                <span class="text-red"><i class="fa-solid fa-triangle-exclamation"></i> {{ 'budget.over_budget' | translate }}</span>
              }
            </span>
          </div>
        </div>

        <!-- 6. Estimated vs Actual Variance -->
        <div class="stat-card glass-card">
          <div class="stat-icon-wrapper blue">
            <i class="fa-solid fa-scale-balanced"></i>
          </div>
          <div class="stat-info">
            <span class="stat-label">{{ 'budget.variance' | translate }}</span>
            <span class="stat-value" [ngClass]="budgetVariance() <= 0 ? 'text-green' : 'text-amber'">
              {{ formatMoney(Math.abs(budgetVariance())) }}
            </span>
            <span class="stat-sub">
              @if (budgetVariance() <= 0) {
                <span class="text-green"><i class="fa-solid fa-arrow-down"></i> {{ 'budget.variance_save' | translate }}</span>
              } @else {
                <span class="text-amber"><i class="fa-solid fa-arrow-up"></i> {{ 'budget.variance_over' | translate }}</span>
              }
            </span>
          </div>
        </div>
      </div>

      <!-- Overall Budget Utilization Bar -->
      <div class="progress-box glass-card">
        <div class="progress-label-row">
          <span class="progress-title">
            <i class="fa-solid fa-chart-line gold-icon"></i>
            {{ 'budget.actual_spent' | translate }} vs {{ 'budget.total_budget' | translate }}
          </span>
          <span class="progress-ratio">
            <strong>{{ formatMoney(budgetService.totalActual()) }}</strong> / {{ formatMoney(budgetService.totalAllocated()) }}
            <span class="badge" [ngClass]="budgetService.utilizationRate() <= 85 ? 'badge-success' : budgetService.utilizationRate() <= 100 ? 'badge-warning' : 'badge-danger'">
              {{ budgetService.utilizationRate() }}%
            </span>
          </span>
        </div>
        <div class="progress-track">
          <div class="progress-fill"
               [style.width.%]="Math.min(100, budgetService.utilizationRate())"
               [ngClass]="{
                 'fill-green': budgetService.utilizationRate() <= 85,
                 'fill-amber': budgetService.utilizationRate() > 85 && budgetService.utilizationRate() <= 100,
                 'fill-red': budgetService.utilizationRate() > 100
               }">
          </div>
        </div>
      </div>

      <!-- Spending Analytics & Category Breakdown Section -->
      <div class="analytics-row no-print">
        <!-- Left: Donut Chart & Category Distribution -->
        <div class="analytics-card glass-card donut-card">
          <div class="card-header-line">
            <h3><i class="fa-solid fa-chart-pie gold-icon"></i> {{ 'budget.spending_distribution' | translate }}</h3>
            <span class="sub-badge">{{ donutSegments().length }} {{ 'budget.categories_title' | translate }}</span>
          </div>

          <div class="donut-wrapper">
            <!-- SVG Donut Chart -->
            <div class="donut-graphic">
              <svg class="donut-svg" viewBox="0 0 130 130">
                <circle class="donut-bg" cx="65" cy="65" r="52" />
                @for (seg of donutSegments(); track seg.cat.id) {
                  <circle
                    class="donut-segment"
                    cx="65"
                    cy="65"
                    r="52"
                    [attr.stroke]="seg.cat.color"
                    [attr.stroke-dasharray]="seg.strokeDasharray"
                    [attr.stroke-dashoffset]="seg.strokeDashoffset"
                    [class.highlighted]="hoveredCategoryId() === seg.cat.id"
                    (mouseenter)="hoveredCategoryId.set(seg.cat.id)"
                    (mouseleave)="hoveredCategoryId.set(null)"
                  />
                }
              </svg>
              <div class="donut-center-info">
                @if (hoveredCategory()) {
                  <span class="donut-active-cat" [style.color]="hoveredCategory()?.color">
                    <i class="fa-solid" [ngClass]="hoveredCategory()?.icon"></i>
                  </span>
                  <strong class="donut-active-amount">{{ formatMoney(getCategorySpent(hoveredCategory()!.id)) }}</strong>
                  <span class="donut-active-label">{{ translationService.isEnglish() ? hoveredCategory()?.nameEn : hoveredCategory()?.nameKm }}</span>
                } @else {
                  <span class="donut-center-sub">{{ 'budget.actual_spent' | translate }}</span>
                  <strong class="donut-center-val">{{ formatMoney(budgetService.totalActual()) }}</strong>
                  <span class="donut-center-foot">{{ budgetService.items().length }} {{ 'budget.items_count' | translate }}</span>
                }
              </div>
            </div>

            <!-- Legend Pills -->
            <div class="donut-legend">
              @for (seg of donutSegments(); track seg.cat.id) {
                <div class="legend-item"
                     [class.active]="hoveredCategoryId() === seg.cat.id || selectedCategory() === seg.cat.id"
                     (mouseenter)="hoveredCategoryId.set(seg.cat.id)"
                     (mouseleave)="hoveredCategoryId.set(null)"
                     (click)="filterByCategory(seg.cat.id)">
                  <span class="legend-color-dot" [style.background-color]="seg.cat.color"></span>
                  <div class="legend-text-col">
                    <span class="legend-name">{{ translationService.isEnglish() ? seg.cat.nameEn : seg.cat.nameKm }}</span>
                    <span class="legend-values">
                      <strong>{{ formatMoney(seg.amount) }}</strong>
                      <small class="legend-pct">({{ seg.percent }}%)</small>
                    </span>
                  </div>
                </div>
              }
            </div>
          </div>
        </div>

        <!-- Right: Category Budget vs Actual Quick Health -->
        <div class="analytics-card glass-card category-bars-card">
          <div class="card-header-line">
            <h3><i class="fa-solid fa-chart-simple gold-icon"></i> {{ 'budget.category_allocations' | translate }}</h3>
            <button class="btn btn-sm btn-outline" (click)="openCategoryModal()">
              <i class="fa-solid fa-sliders"></i> {{ 'budget.manage_categories' | translate }}
            </button>
          </div>

          <div class="cat-bars-list">
            @for (cat of budgetService.categories(); track cat.id) {
              <div class="cat-bar-item" (click)="filterByCategory(cat.id)">
                <div class="cat-bar-header">
                  <div class="cat-identity">
                    <span class="cat-bar-icon" [style.color]="cat.color">
                      <i class="fa-solid" [ngClass]="cat.icon"></i>
                    </span>
                    <span class="cat-bar-name">{{ translationService.isEnglish() ? cat.nameEn : cat.nameKm }}</span>
                  </div>
                  <div class="cat-bar-figures">
                    <span class="cat-bar-spent">{{ formatMoney(getCategorySpent(cat.id)) }}</span>
                    <span class="cat-bar-delim">/</span>
                    <span class="cat-bar-alloc">{{ formatMoney(cat.allocatedUSD) }}</span>
                    <span class="variance-badge"
                          [ngClass]="getCategoryVariance(cat.id) <= 0 ? 'var-green' : 'var-red'">
                      @if (getCategoryVariance(cat.id) <= 0) {
                        +{{ formatMoney(Math.abs(getCategoryVariance(cat.id))) }}
                      } @else {
                        -{{ formatMoney(getCategoryVariance(cat.id)) }}
                      }
                    </span>
                  </div>
                </div>
                <div class="cat-bar-track">
                  <div class="cat-bar-fill"
                       [style.width.%]="Math.min(100, getCategoryUtilization(cat.id))"
                       [style.background-color]="getCategoryUtilization(cat.id) > 100 ? '#ef4444' : cat.color">
                  </div>
                </div>
              </div>
            }
          </div>
        </div>
      </div>

      <!-- Main Section: View Switcher & Toolbar -->
      <div class="main-content-card glass-card">
        <!-- View Mode Navigation Tabs -->
        <div class="view-mode-tabs-bar no-print">
          <div class="view-tabs">
            <button class="view-tab" [class.active]="activeView() === 'table'" (click)="activeView.set('table')">
              <i class="fa-solid fa-table-list"></i>
              <span>{{ 'budget.view_table' | translate }}</span>
            </button>
            <button class="view-tab" [class.active]="activeView() === 'categories'" (click)="activeView.set('categories')">
              <i class="fa-solid fa-layer-group"></i>
              <span>{{ 'budget.view_categories' | translate }}</span>
            </button>
            <button class="view-tab" [class.active]="activeView() === 'timeline'" (click)="activeView.set('timeline')">
              <i class="fa-solid fa-calendar-days"></i>
              <span>{{ 'budget.view_timeline' | translate }}</span>
              @if (overdueItemsCount() > 0) {
                <span class="tab-badge-alert">{{ overdueItemsCount() }}</span>
              }
            </button>
            <button class="view-tab" [class.active]="activeView() === 'vendors'" (click)="activeView.set('vendors')">
              <i class="fa-solid fa-handshake"></i>
              <span>{{ 'budget.view_vendors' | translate }}</span>
            </button>
          </div>

          <!-- Quick stats in toolbar -->
          <div class="toolbar-stats">
            <span class="stat-chip">
              <i class="fa-solid fa-receipt"></i>
              {{ filteredItems().length }} / {{ budgetService.items().length }}
            </span>
          </div>
        </div>

        <!-- Filter & Search Controls Bar -->
        <div class="controls-toolbar no-print">
          <div class="search-box">
            <i class="fa-solid fa-magnifying-glass"></i>
            <input type="text" [(ngModel)]="searchQuery" [placeholder]="'budget.search_ph' | translate" />
            @if (searchQuery) {
              <button class="clear-search" (click)="searchQuery = ''">
                <i class="fa-solid fa-xmark"></i>
              </button>
            }
          </div>

          <!-- Category Selector -->
          <div class="select-box">
            <label><i class="fa-solid fa-tags"></i></label>
            <select [(ngModel)]="selectedCategory">
              <option value="all">{{ 'budget.filter_all' | translate }} ({{ budgetService.items().length }})</option>
              @for (cat of budgetService.categories(); track cat.id) {
                <option [value]="cat.id">
                  {{ translationService.isEnglish() ? cat.nameEn : cat.nameKm }} ({{ getCategoryItemCount(cat.id) }})
                </option>
              }
            </select>
          </div>

          <!-- Status Selector -->
          <div class="select-box">
            <label><i class="fa-solid fa-filter"></i></label>
            <select [(ngModel)]="selectedStatus">
              <option value="all">{{ 'budget.filter_status' | translate }}: {{ 'common.all' | translate }}</option>
              <option value="pending">{{ 'budget.status_unpaid' | translate }}</option>
              <option value="deposit">{{ 'budget.status_partial' | translate }}</option>
              <option value="paid">{{ 'budget.status_paid' | translate }}</option>
            </select>
          </div>

          <!-- Sorting Selector -->
          <div class="select-box">
            <label><i class="fa-solid fa-arrow-down-wide-short"></i></label>
            <select [(ngModel)]="selectedSort">
              <option value="default">{{ 'budget.sort_by' | translate }}: {{ 'budget.sort_default' | translate }}</option>
              <option value="amount_desc">{{ 'budget.sort_amount_desc' | translate }}</option>
              <option value="amount_asc">{{ 'budget.sort_amount_asc' | translate }}</option>
              <option value="due_desc">{{ 'budget.sort_due_desc' | translate }}</option>
              <option value="due_date">{{ 'budget.sort_due_date' | translate }}</option>
            </select>
          </div>
        </div>

        <!-- ============================================== -->
        <!-- VIEW 1: DETAILED SPREADSHEET TABLE             -->
        <!-- ============================================== -->
        @if (activeView() === 'table') {
          <div class="table-responsive">
            <table class="budget-table">
              <thead>
                <tr>
                  <th>{{ 'budget.th_item' | translate }}</th>
                  <th>{{ 'budget.th_category' | translate }}</th>
                  <th>{{ 'plan.tab_vendors' | translate }}</th>
                  <th class="num-col">{{ 'budget.th_estimated' | translate }}</th>
                  <th class="num-col">{{ 'budget.th_actual' | translate }}</th>
                  <th class="num-col">{{ 'budget.th_paid' | translate }}</th>
                  <th class="num-col">{{ 'budget.th_due' | translate }}</th>
                  <th>{{ 'budget.due_date' | translate }}</th>
                  <th>{{ 'budget.th_status' | translate }}</th>
                  <th class="no-print actions-col">{{ 'budget.th_actions' | translate }}</th>
                </tr>
              </thead>
              <tbody>
                @for (item of filteredItems(); track item.id) {
                  <tr>
                    <td>
                      <div class="item-title-box">
                        <strong class="item-km">{{ translationService.isEnglish() ? (item.titleEn || item.titleKm) : item.titleKm }}</strong>
                        @if (item.notes) {
                          <span class="item-note"><i class="fa-regular fa-comment-dots"></i> {{ item.notes }}</span>
                        }
                      </div>
                    </td>
                    <td>
                      <span class="category-pill" [style.border-color]="getCategoryColor(item.categoryId)">
                        <i class="fa-solid" [ngClass]="getCategoryIcon(item.categoryId)" [style.color]="getCategoryColor(item.categoryId)"></i>
                        {{ getCategoryName(item.categoryId) }}
                      </span>
                    </td>
                    <td>
                      <span class="vendor-cell">{{ item.vendor || '—' }}</span>
                    </td>
                    <td class="num-col text-muted">{{ formatMoney(item.estimatedUSD) }}</td>
                    <td class="num-col font-bold">{{ formatMoney(item.actualUSD) }}</td>
                    <td class="num-col text-green font-semibold">{{ formatMoney(item.paidUSD) }}</td>
                    <td class="num-col font-bold" [class.text-red]="(item.actualUSD - item.paidUSD) > 0">
                      {{ formatMoney(Math.max(0, item.actualUSD - item.paidUSD)) }}
                    </td>
                    <td>
                      @if (item.dueDate) {
                        <span class="date-badge" [ngClass]="getDueStatusClass(item)">
                          <i class="fa-regular" [ngClass]="getDueStatusIcon(item)"></i>
                          {{ item.dueDate }}
                        </span>
                      } @else {
                        <span class="text-muted small">—</span>
                      }
                    </td>
                    <td>
                      <span class="badge" [ngClass]="{
                        'badge-success': item.status === 'paid',
                        'badge-warning': item.status === 'deposit',
                        'badge-danger': item.status === 'pending'
                      }">
                        <i class="fa-solid" [ngClass]="{
                          'fa-check': item.status === 'paid',
                          'fa-hourglass-half': item.status === 'deposit',
                          'fa-clock': item.status === 'pending'
                        }"></i>
                        {{ item.status === 'paid' ? ('budget.status_paid' | translate) : item.status === 'deposit' ? ('budget.status_partial' | translate) : ('budget.status_unpaid' | translate) }}
                      </span>
                    </td>
                    <td class="no-print actions-col">
                      <div class="actions-cell">
                        <!-- Quick Pay Button (if not fully paid) -->
                        @if (item.status !== 'paid' && (item.actualUSD - item.paidUSD) > 0) {
                          <button class="icon-btn pay" [title]="'budget.pay_now' | translate" (click)="openQuickPayModal(item)">
                            <i class="fa-solid fa-hand-holding-dollar"></i>
                          </button>
                        }
                        <button class="icon-btn edit" [title]="'common.edit' | translate" (click)="openEditModal(item)">
                          <i class="fa-solid fa-pen-to-square"></i>
                        </button>
                        <button class="icon-btn delete" [title]="'common.delete' | translate" (click)="deleteItem(item.id)">
                          <i class="fa-solid fa-trash-can"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="10" class="empty-cell">
                      <div class="empty-state">
                        <i class="fa-solid fa-receipt"></i>
                        <p>{{ 'budget.empty_items' | translate }}</p>
                        <button class="btn btn-sm btn-primary" (click)="openAddModal()">
                          <i class="fa-solid fa-plus"></i> {{ 'budget.add_expense' | translate }}
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
              @if (filteredItems().length > 0) {
                <tfoot>
                  <tr class="table-total-row">
                    <td colspan="3" class="total-label">
                      <strong>{{ 'common.all' | translate }} ({{ filteredItems().length }} {{ 'budget.items_count' | translate }})</strong>
                    </td>
                    <td class="num-col font-bold">{{ formatMoney(filteredEstimatedSum()) }}</td>
                    <td class="num-col font-bold gold-text">{{ formatMoney(filteredActualSum()) }}</td>
                    <td class="num-col font-bold text-green">{{ formatMoney(filteredPaidSum()) }}</td>
                    <td class="num-col font-bold text-red">{{ formatMoney(filteredDueSum()) }}</td>
                    <td colspan="3"></td>
                  </tr>
                </tfoot>
              }
            </table>
          </div>
        }

        <!-- ============================================== -->
        <!-- VIEW 2: GROUPED BY CATEGORY CARDS              -->
        <!-- ============================================== -->
        @if (activeView() === 'categories') {
          <div class="category-cards-grid">
            @for (cat of activeCategoriesWithItems(); track cat.id) {
              <div class="cat-group-card glass-card">
                <div class="cat-group-header">
                  <div class="cat-group-title">
                    <span class="cat-avatar" [style.background-color]="cat.color + '20'" [style.color]="cat.color">
                      <i class="fa-solid" [ngClass]="cat.icon"></i>
                    </span>
                    <div>
                      <h4>{{ translationService.isEnglish() ? cat.nameEn : cat.nameKm }}</h4>
                      <span class="cat-sub-stat">{{ getCategoryItemCount(cat.id) }} {{ 'budget.items_count' | translate }}</span>
                    </div>
                  </div>
                  <div class="cat-group-badge" [ngClass]="getCategoryVariance(cat.id) <= 0 ? 'badge-success' : 'badge-danger'">
                    {{ getCategoryUtilization(cat.id) }}% {{ 'budget.utilization' | translate }}
                  </div>
                </div>

                <div class="cat-group-stats">
                  <div class="cat-stat-box">
                    <span class="label">{{ 'budget.allocated' | translate }}</span>
                    <strong>{{ formatMoney(cat.allocatedUSD) }}</strong>
                  </div>
                  <div class="cat-stat-box">
                    <span class="label">{{ 'budget.actual_spent' | translate }}</span>
                    <strong class="gold-text">{{ formatMoney(getCategorySpent(cat.id)) }}</strong>
                  </div>
                  <div class="cat-stat-box">
                    <span class="label">{{ 'budget.total_paid' | translate }}</span>
                    <strong class="text-green">{{ formatMoney(getCategoryPaid(cat.id)) }}</strong>
                  </div>
                  <div class="cat-stat-box">
                    <span class="label">{{ 'budget.remaining_due' | translate }}</span>
                    <strong class="text-red">{{ formatMoney(getCategoryDue(cat.id)) }}</strong>
                  </div>
                </div>

                <!-- Mini Progress -->
                <div class="cat-group-progress">
                  <div class="cat-progress-track">
                    <div class="cat-progress-bar"
                         [style.width.%]="Math.min(100, getCategoryUtilization(cat.id))"
                         [style.background-color]="getCategoryUtilization(cat.id) > 100 ? '#ef4444' : cat.color">
                    </div>
                  </div>
                </div>

                <!-- Item rows within category -->
                <div class="cat-items-list">
                  @for (item of getItemsForCategory(cat.id); track item.id) {
                    <div class="cat-item-row">
                      <div class="cat-item-info">
                        <span class="item-name">{{ translationService.isEnglish() ? (item.titleEn || item.titleKm) : item.titleKm }}</span>
                        @if (item.vendor) {
                          <span class="item-vendor-tag"><i class="fa-solid fa-store"></i> {{ item.vendor }}</span>
                        }
                      </div>
                      <div class="cat-item-actions">
                        <span class="item-cost font-bold">{{ formatMoney(item.actualUSD) }}</span>
                        @if (item.status === 'paid') {
                          <span class="badge badge-success badge-sm"><i class="fa-solid fa-check"></i></span>
                        } @else {
                          <button class="btn-micro-pay" (click)="openQuickPayModal(item)" [title]="'budget.pay_now' | translate">
                            {{ formatMoney(item.actualUSD - item.paidUSD) }}
                          </button>
                        }
                      </div>
                    </div>
                  }
                </div>
              </div>
            }
          </div>
        }

        <!-- ============================================== -->
        <!-- VIEW 3: PAYMENT SCHEDULE & DEADLINES TIMELINE   -->
        <!-- ============================================== -->
        @if (activeView() === 'timeline') {
          <div class="timeline-view-wrapper">
            <!-- Summary Banner -->
            <div class="timeline-summary-bar">
              <div class="timeline-stat alert" *ngIf="overdueItems().length > 0">
                <i class="fa-solid fa-triangle-exclamation"></i>
                <span>{{ overdueItems().length }} {{ 'budget.deadline_overdue' | translate }} ({{ formatMoney(overdueTotalDue()) }})</span>
              </div>
              <div class="timeline-stat warning" *ngIf="dueSoonItems().length > 0">
                <i class="fa-solid fa-clock"></i>
                <span>{{ dueSoonItems().length }} {{ 'budget.deadline_due_soon' | translate }} ({{ formatMoney(dueSoonTotalDue()) }})</span>
              </div>
              <div class="timeline-stat normal">
                <i class="fa-solid fa-calendar-check"></i>
                <span>{{ upcomingItems().length }} {{ 'budget.deadline_upcoming' | translate }} ({{ formatMoney(upcomingTotalDue()) }})</span>
              </div>
            </div>

            <!-- Overdue Installments -->
            @if (overdueItems().length > 0) {
              <div class="timeline-section">
                <div class="timeline-section-title text-red">
                  <i class="fa-solid fa-circle-exclamation"></i>
                  <span>{{ 'budget.deadline_overdue' | translate }}</span>
                </div>
                <div class="timeline-cards-grid">
                  @for (item of overdueItems(); track item.id) {
                    <div class="timeline-card overdue">
                      <div class="tc-top">
                        <span class="tc-date text-red font-bold">
                          <i class="fa-solid fa-calendar-xmark"></i> {{ item.dueDate }}
                        </span>
                        <span class="category-pill-sm">{{ getCategoryName(item.categoryId) }}</span>
                      </div>
                      <h4 class="tc-title">{{ translationService.isEnglish() ? (item.titleEn || item.titleKm) : item.titleKm }}</h4>
                      <div class="tc-vendor">{{ item.vendor || '—' }}</div>
                      <div class="tc-bottom">
                        <div class="tc-amounts">
                          <span class="tc-due text-red font-bold">{{ formatMoney(item.actualUSD - item.paidUSD) }}</span>
                          <span class="tc-sub">{{ 'budget.th_due' | translate }}</span>
                        </div>
                        <button class="btn btn-sm btn-primary" (click)="openQuickPayModal(item)">
                          <i class="fa-solid fa-hand-holding-dollar"></i> {{ 'budget.pay_now' | translate }}
                        </button>
                      </div>
                    </div>
                  }
                </div>
              </div>
            }

            <!-- Due Soon (Within 7 Days) -->
            @if (dueSoonItems().length > 0) {
              <div class="timeline-section">
                <div class="timeline-section-title text-amber">
                  <i class="fa-solid fa-clock"></i>
                  <span>{{ 'budget.deadline_due_soon' | translate }}</span>
                </div>
                <div class="timeline-cards-grid">
                  @for (item of dueSoonItems(); track item.id) {
                    <div class="timeline-card due-soon">
                      <div class="tc-top">
                        <span class="tc-date text-amber font-bold">
                          <i class="fa-regular fa-clock"></i> {{ item.dueDate }}
                        </span>
                        <span class="category-pill-sm">{{ getCategoryName(item.categoryId) }}</span>
                      </div>
                      <h4 class="tc-title">{{ translationService.isEnglish() ? (item.titleEn || item.titleKm) : item.titleKm }}</h4>
                      <div class="tc-vendor">{{ item.vendor || '—' }}</div>
                      <div class="tc-bottom">
                        <div class="tc-amounts">
                          <span class="tc-due text-amber font-bold">{{ formatMoney(item.actualUSD - item.paidUSD) }}</span>
                          <span class="tc-sub">{{ 'budget.th_due' | translate }}</span>
                        </div>
                        <button class="btn btn-sm btn-primary" (click)="openQuickPayModal(item)">
                          <i class="fa-solid fa-hand-holding-dollar"></i> {{ 'budget.pay_now' | translate }}
                        </button>
                      </div>
                    </div>
                  }
                </div>
              </div>
            }

            <!-- Upcoming / Later Installments -->
            @if (upcomingItems().length > 0) {
              <div class="timeline-section">
                <div class="timeline-section-title">
                  <i class="fa-regular fa-calendar-check gold-icon"></i>
                  <span>{{ 'budget.deadline_upcoming' | translate }}</span>
                </div>
                <div class="timeline-cards-grid">
                  @for (item of upcomingItems(); track item.id) {
                    <div class="timeline-card">
                      <div class="tc-top">
                        <span class="tc-date text-muted">
                          <i class="fa-regular fa-calendar"></i> {{ item.dueDate }}
                        </span>
                        <span class="category-pill-sm">{{ getCategoryName(item.categoryId) }}</span>
                      </div>
                      <h4 class="tc-title">{{ translationService.isEnglish() ? (item.titleEn || item.titleKm) : item.titleKm }}</h4>
                      <div class="tc-vendor">{{ item.vendor || '—' }}</div>
                      <div class="tc-bottom">
                        <div class="tc-amounts">
                          <span class="tc-due text-red font-bold">{{ formatMoney(item.actualUSD - item.paidUSD) }}</span>
                          <span class="tc-sub">{{ 'budget.th_due' | translate }}</span>
                        </div>
                        <button class="btn btn-sm btn-secondary" (click)="openQuickPayModal(item)">
                          <i class="fa-solid fa-hand-holding-dollar"></i> {{ 'budget.pay_now' | translate }}
                        </button>
                      </div>
                    </div>
                  }
                </div>
              </div>
            }

            <!-- Settled / Fully Paid -->
            @if (settledItems().length > 0) {
              <div class="timeline-section">
                <div class="timeline-section-title text-green">
                  <i class="fa-solid fa-circle-check"></i>
                  <span>{{ 'budget.deadline_settled' | translate }} ({{ settledItems().length }})</span>
                </div>
                <div class="timeline-cards-grid">
                  @for (item of settledItems(); track item.id) {
                    <div class="timeline-card settled">
                      <div class="tc-top">
                        <span class="badge badge-success badge-sm"><i class="fa-solid fa-check"></i> {{ 'budget.status_paid' | translate }}</span>
                        <span class="category-pill-sm">{{ getCategoryName(item.categoryId) }}</span>
                      </div>
                      <h4 class="tc-title">{{ translationService.isEnglish() ? (item.titleEn || item.titleKm) : item.titleKm }}</h4>
                      <div class="tc-vendor">{{ item.vendor || '—' }}</div>
                      <div class="tc-bottom">
                        <div class="tc-amounts">
                          <span class="tc-due text-green font-bold">{{ formatMoney(item.paidUSD) }}</span>
                          <span class="tc-sub">{{ 'budget.total_paid' | translate }}</span>
                        </div>
                      </div>
                    </div>
                  }
                </div>
              </div>
            }
          </div>
        }

        <!-- ============================================== -->
        <!-- VIEW 4: VENDOR LEDGER                          -->
        <!-- ============================================== -->
        @if (activeView() === 'vendors') {
          <div class="vendor-ledger-grid">
            @for (v of vendorGroups(); track v.name) {
              <div class="vendor-card glass-card">
                <div class="vendor-card-header">
                  <div class="vendor-info-box">
                    <span class="vendor-avatar">
                      <i class="fa-solid fa-store"></i>
                    </span>
                    <div>
                      <h4>{{ v.name }}</h4>
                      <span class="vendor-items-count">{{ v.items.length }} {{ 'budget.vendor_items_count' | translate }}</span>
                    </div>
                  </div>
                  <div class="vendor-due-pill" [ngClass]="v.balanceDue > 0 ? 'pill-red' : 'pill-green'">
                    @if (v.balanceDue > 0) {
                      <i class="fa-solid fa-hourglass-half"></i> {{ formatMoney(v.balanceDue) }} {{ 'budget.th_due' | translate }}
                    } @else {
                      <i class="fa-solid fa-circle-check"></i> {{ 'budget.status_paid' | translate }}
                    }
                  </div>
                </div>

                <div class="vendor-metrics-row">
                  <div class="vm-box">
                    <span class="vm-lbl">{{ 'budget.vendor_total_contract' | translate }}</span>
                    <strong>{{ formatMoney(v.totalActual) }}</strong>
                  </div>
                  <div class="vm-box">
                    <span class="vm-lbl">{{ 'budget.vendor_total_paid' | translate }}</span>
                    <strong class="text-green">{{ formatMoney(v.totalPaid) }}</strong>
                  </div>
                  <div class="vm-box">
                    <span class="vm-lbl">{{ 'budget.vendor_balance_due' | translate }}</span>
                    <strong class="text-red">{{ formatMoney(v.balanceDue) }}</strong>
                  </div>
                </div>

                <!-- Vendor items list -->
                <div class="vendor-items-table">
                  @for (it of v.items; track it.id) {
                    <div class="vendor-item-line">
                      <span class="vi-title">{{ translationService.isEnglish() ? (it.titleEn || it.titleKm) : it.titleKm }}</span>
                      <span class="vi-cost font-bold">{{ formatMoney(it.actualUSD) }}</span>
                      @if (it.actualUSD > it.paidUSD) {
                        <button class="btn-micro-pay" (click)="openQuickPayModal(it)">
                          {{ 'budget.pay_now' | translate }} {{ formatMoney(it.actualUSD - it.paidUSD) }}
                        </button>
                      } @else {
                        <span class="badge badge-success badge-sm"><i class="fa-solid fa-check"></i></span>
                      }
                    </div>
                  }
                </div>
              </div>
            }
          </div>
        }
      </div>
    </div>

    <!-- ============================================== -->
    <!-- MODAL 1: ADD / EDIT EXPENSE ITEM               -->
    <!-- ============================================== -->
    @if (isExpenseModalOpen()) {
      <div class="modal-overlay" (click)="closeExpenseModal()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>
              <i class="fa-solid" [ngClass]="isEditing() ? 'fa-pen-to-square' : 'fa-plus'"></i>
              {{ isEditing() ? ('budget.modal_edit_title' | translate) : ('budget.modal_add_title' | translate) }}
            </h3>
            <button class="close-btn" (click)="closeExpenseModal()">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
          <div class="modal-body">
            <div class="form-group">
              <label>{{ 'budget.field_name' | translate }} (ខ្មែរ)</label>
              <input type="text" [(ngModel)]="formData.titleKm" placeholder="ឧ. ឈុតកូនកំលោះកូនក្រមុំ" required />
            </div>
            <div class="form-group">
              <label>{{ 'budget.field_name' | translate }} (English)</label>
              <input type="text" [(ngModel)]="formData.titleEn" placeholder="e.g. Groom & Bride Traditional Outfits" />
            </div>
            <div class="form-group">
              <label>{{ 'budget.field_category' | translate }}</label>
              <select [(ngModel)]="formData.categoryId">
                @for (cat of budgetService.categories(); track cat.id) {
                  <option [value]="cat.id">{{ translationService.isEnglish() ? cat.nameEn : cat.nameKm }}</option>
                }
              </select>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>{{ 'budget.field_estimated' | translate }} ($)</label>
                <input type="number" [(ngModel)]="formData.estimatedUSD" min="0" step="10" />
              </div>
              <div class="form-group">
                <label>{{ 'budget.field_actual' | translate }} ($)</label>
                <input type="number" [(ngModel)]="formData.actualUSD" min="0" step="10" (ngModelChange)="onActualOrPaidChange()" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>{{ 'budget.field_paid' | translate }} ($)</label>
                <input type="number" [(ngModel)]="formData.paidUSD" min="0" step="10" (ngModelChange)="onActualOrPaidChange()" />
              </div>
              <div class="form-group">
                <label>{{ 'budget.th_status' | translate }}</label>
                <select [(ngModel)]="formData.status">
                  <option value="pending">{{ 'budget.status_unpaid' | translate }}</option>
                  <option value="deposit">{{ 'budget.status_partial' | translate }}</option>
                  <option value="paid">{{ 'budget.status_paid' | translate }}</option>
                </select>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>{{ 'budget.field_vendor' | translate }}</label>
                <input type="text" [(ngModel)]="formData.vendor" placeholder="ឧ. សំអាងការ សិរីមង្គល" />
              </div>
              <div class="form-group">
                <label>{{ 'budget.due_date' | translate }}</label>
                <input type="date" [(ngModel)]="formData.dueDate" />
              </div>
            </div>
            <div class="form-group">
              <label>{{ 'budget.field_notes' | translate }}</label>
              <textarea [(ngModel)]="formData.notes" rows="2" placeholder="កំណត់ចំណាំបន្ថែម..."></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="closeExpenseModal()">{{ 'common.cancel' | translate }}</button>
            <button class="btn btn-primary" (click)="saveItem()">
              <i class="fa-solid fa-floppy-disk"></i> {{ 'common.save' | translate }}
            </button>
          </div>
        </div>
      </div>
    }

    <!-- ============================================== -->
    <!-- MODAL 2: QUICK RECORD PAYMENT                  -->
    <!-- ============================================== -->
    @if (isPaymentModalOpen() && selectedPaymentItem()) {
      <div class="modal-overlay" (click)="closeQuickPayModal()">
        <div class="modal-card modal-sm" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>
              <i class="fa-solid fa-hand-holding-dollar gold-icon"></i>
              {{ 'budget.record_payment' | translate }}
            </h3>
            <button class="close-btn" (click)="closeQuickPayModal()">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
          <div class="modal-body">
            <div class="payment-item-summary">
              <h4>{{ translationService.isEnglish() ? (selectedPaymentItem()?.titleEn || selectedPaymentItem()?.titleKm) : selectedPaymentItem()?.titleKm }}</h4>
              @if (selectedPaymentItem()?.vendor) {
                <span class="vendor-tag"><i class="fa-solid fa-store"></i> {{ selectedPaymentItem()?.vendor }}</span>
              }
              <div class="pay-stats-box">
                <div class="ps-row">
                  <span>{{ 'budget.th_actual' | translate }}:</span>
                  <strong>{{ formatMoney(selectedPaymentItem()!.actualUSD) }}</strong>
                </div>
                <div class="ps-row text-green">
                  <span>{{ 'budget.th_paid' | translate }}:</span>
                  <strong>{{ formatMoney(selectedPaymentItem()!.paidUSD) }}</strong>
                </div>
                <div class="ps-row text-red font-bold">
                  <span>{{ 'budget.th_due' | translate }}:</span>
                  <strong>{{ formatMoney(getRemainingDue(selectedPaymentItem()!)) }}</strong>
                </div>
              </div>
            </div>

            <div class="form-group">
              <label>{{ 'budget.payment_amount' | translate }}</label>
              <div class="pay-input-row">
                <input type="number" [(ngModel)]="quickPaymentAmount" min="1" [max]="getRemainingDue(selectedPaymentItem()!)" step="10" />
                <button class="btn btn-sm btn-outline" (click)="payFullBalance()">
                  {{ 'budget.pay_remaining' | translate }}
                </button>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="closeQuickPayModal()">{{ 'common.cancel' | translate }}</button>
            <button class="btn btn-primary" (click)="confirmRecordPayment()" [disabled]="quickPaymentAmount <= 0">
              <i class="fa-solid fa-check"></i> {{ 'budget.pay_now' | translate }} ({{ formatMoney(quickPaymentAmount) }})
            </button>
          </div>
        </div>
      </div>
    }

    <!-- ============================================== -->
    <!-- MODAL 3: MANAGE CATEGORY ALLOCATIONS           -->
    <!-- ============================================== -->
    @if (isCategoryModalOpen()) {
      <div class="modal-overlay" (click)="closeCategoryModal()">
        <div class="modal-card modal-lg" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>
              <i class="fa-solid fa-sliders gold-icon"></i>
              {{ 'budget.modal_category_title' | translate }}
            </h3>
            <button class="close-btn" (click)="closeCategoryModal()">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
          <div class="modal-body">
            <div class="allocations-overview-box">
              <span>{{ 'budget.total_budget' | translate }}:</span>
              <strong class="gold-text">{{ formatMoney(draftAllocationsTotal()) }}</strong>
            </div>

            <div class="allocations-form-grid">
              @for (cat of categoryAllocationsDraft(); track cat.id) {
                <div class="alloc-input-card">
                  <div class="alloc-cat-header">
                    <span class="alloc-icon" [style.color]="cat.color">
                      <i class="fa-solid" [ngClass]="cat.icon"></i>
                    </span>
                    <span class="alloc-title">{{ translationService.isEnglish() ? cat.nameEn : cat.nameKm }}</span>
                  </div>
                  <div class="alloc-input-field">
                    <span class="currency-prefix">$</span>
                    <input type="number" [(ngModel)]="cat.allocatedUSD" min="0" step="50" />
                  </div>
                </div>
              }
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="closeCategoryModal()">{{ 'common.cancel' | translate }}</button>
            <button class="btn btn-primary" (click)="saveCategoryAllocations()">
              <i class="fa-solid fa-floppy-disk"></i> {{ 'budget.save_categories' | translate }}
            </button>
          </div>
        </div>
      </div>
    }

    <!-- ============================================== -->
    <!-- MODAL 4: EXCHANGE RATE SETTINGS                -->
    <!-- ============================================== -->
    @if (isExchangeRateModalOpen()) {
      <div class="modal-overlay" (click)="closeExchangeRateModal()">
        <div class="modal-card modal-sm" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>
              <i class="fa-solid fa-arrow-right-arrow-left gold-icon"></i>
              {{ 'budget.exchange_rate_title' | translate }}
            </h3>
            <button class="close-btn" (click)="closeExchangeRateModal()">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
          <div class="modal-body">
            <p class="rate-hint">1 USD ($) = ៛ (KHR)</p>
            <div class="form-group">
              <input type="number" [(ngModel)]="draftExchangeRate" min="3000" max="5000" step="10" />
            </div>
            <div class="rate-presets">
              <button class="preset-btn" (click)="draftExchangeRate = 4000">4,000</button>
              <button class="preset-btn" (click)="draftExchangeRate = 4050">4,050</button>
              <button class="preset-btn" (click)="draftExchangeRate = 4100">4,100</button>
              <button class="preset-btn" (click)="draftExchangeRate = 4120">4,120</button>
              <button class="preset-btn" (click)="draftExchangeRate = 4150">4,150</button>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="closeExchangeRateModal()">{{ 'common.cancel' | translate }}</button>
            <button class="btn btn-primary" (click)="saveExchangeRate()">
              <i class="fa-solid fa-check"></i> {{ 'common.save' | translate }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .budget-page {
      width: 100%;
      margin: 0;
      padding: 24px 32px 64px;
    }

    /* Toast Alert Banner */
    .toast-banner {
      position: fixed;
      top: 24px;
      right: 28px;
      z-index: 1000;
      background: #0f172a;
      color: #ffffff;
      padding: 12px 20px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      gap: 10px;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
      border: 1px solid rgba(245, 184, 15, 0.5);
      font-size: var(--fs-sm);
      animation: toastSlideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .toast-banner i { color: #22c55e; font-size: var(--fs-md); }
    @keyframes toastSlideIn {
      from { transform: translateY(-20px); opacity: 0; }
      to { transform: translateY(0); opacity: 1; }
    }

    /* Header */
    .page-header {
      margin-bottom: 24px;
      padding-bottom: 16px;
      border-bottom: 1px solid rgba(0, 0, 0, 0.06);
    }

    .header-content {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 16px;
    }

    .title-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      background: rgba(245, 184, 15, 0.15);
      color: #92400e;
      border-radius: 999px;
      font-size: var(--fs-xs);
      font-weight: 600;
      margin-bottom: 6px;
    }

    .header-title-box h1 {
      font-size: var(--fs-2xl);
      color: #380710;
      line-height: 1.25;
      margin: 0;
    }

    .subtitle {
      color: #64748b;
      font-size: var(--fs-base);
      margin-top: 4px;
    }

    .gold-icon { color: #f5b80f; }

    .header-actions {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .currency-group {
      display: inline-flex;
      border-radius: 8px;
      overflow: hidden;
      border: 1px solid #cbd5e1;
      background: #ffffff;
    }

    .currency-group .btn {
      border: none;
      border-radius: 0;
      padding: 8px 12px;
      font-size: var(--fs-sm);
    }

    .currency-group .rate-btn {
      border-left: 1px solid #e2e8f0;
      display: flex;
      align-items: center;
      gap: 6px;
      color: #64748b;
    }

    .btn-outline-danger {
      padding: 8px 12px;
      border: 1px solid #fca5a5;
      color: #ef4444;
      background: #ffffff;
      border-radius: 8px;
      transition: all 0.2s ease;
    }
    .btn-outline-danger:hover {
      background: #fee2e2;
    }

    /* KPI Cards Grid */
    .summary-grid {
      display: grid;
      grid-template-columns: repeat(6, minmax(0, 1fr));
      gap: 16px;
      margin-bottom: 20px;
    }

    .stat-card {
      background: #ffffff;
      border: 1px solid rgba(245, 184, 15, 0.25);
      border-radius: var(--radius-md);
      padding: 16px;
      display: flex;
      align-items: flex-start;
      gap: 14px;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }

    .stat-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
    }

    .stat-icon-wrapper {
      width: 46px;
      height: 46px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--fs-lg);
      flex-shrink: 0;
    }

    .stat-icon-wrapper.gold { background: rgba(245, 184, 15, 0.15); color: #d97706; }
    .stat-icon-wrapper.blue { background: rgba(59, 130, 246, 0.15); color: #2563eb; }
    .stat-icon-wrapper.purple { background: rgba(139, 92, 246, 0.15); color: #7c3aed; }
    .stat-icon-wrapper.green { background: rgba(34, 197, 94, 0.15); color: #16a34a; }
    .stat-icon-wrapper.red { background: rgba(239, 68, 68, 0.15); color: #dc2626; }
    .stat-icon-wrapper.emerald { background: rgba(16, 185, 129, 0.15); color: #059669; }
    .stat-icon-wrapper.rose { background: rgba(244, 63, 94, 0.15); color: #e11d48; }

    .stat-info {
      display: flex;
      flex-direction: column;
      flex: 1;
      overflow: hidden;
    }

    .stat-label {
      font-size: var(--fs-sm);
      color: #64748b;
      font-weight: 500;
    }

    .stat-value {
      font-size: var(--fs-lg);
      font-weight: 700;
      color: #0f172a;
      line-height: 1.25;
      margin: 2px 0 4px;
      white-space: nowrap;
    }

    .stat-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
    }

    .stat-sub {
      font-size: var(--fs-xs);
      color: #94a3b8;
    }

    .stat-link-btn {
      color: #94a3b8;
      font-size: var(--fs-sm);
      transition: color 0.15s ease;
    }
    .stat-link-btn:hover { color: #d97706; }

    .rate-pill {
      font-size: var(--fs-xs);
      padding: 2px 8px;
      border-radius: 999px;
      font-weight: 600;
    }
    .pill-green { background: #dcfce7; color: #15803d; }
    .pill-amber { background: #fef3c7; color: #b45309; }
    .pill-red { background: #fee2e2; color: #b91c1c; }

    .gold-text { color: #d97706; }
    .text-green { color: #16a34a; }
    .text-red { color: #dc2626; }
    .text-amber { color: #d97706; }

    /* Progress Box */
    .progress-box {
      background: #ffffff;
      padding: 16px 20px;
      border-radius: var(--radius-md);
      border: 1px solid rgba(245, 184, 15, 0.2);
      margin-bottom: 24px;
    }

    .progress-label-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: var(--fs-base);
      font-weight: 600;
      margin-bottom: 10px;
    }

    .progress-track {
      width: 100%;
      height: 12px;
      background: #e2e8f0;
      border-radius: 999px;
      overflow: hidden;
    }

    .progress-fill {
      height: 100%;
      border-radius: 999px;
      transition: width 0.4s ease;
    }

    .fill-green { background: linear-gradient(90deg, #22c55e, #16a34a); }
    .fill-amber { background: linear-gradient(90deg, #f59e0b, #d97706); }
    .fill-red { background: linear-gradient(90deg, #ef4444, #b91c1c); }

    /* Analytics Row (Donut & Bars) */
    .analytics-row {
      display: grid;
      grid-template-columns: 1fr 1.2fr;
      gap: 20px;
      margin-bottom: 24px;
    }

    .analytics-card {
      background: #ffffff;
      border: 1px solid rgba(245, 184, 15, 0.2);
      border-radius: var(--radius-md);
      padding: 20px;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
    }

    .card-header-line {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 16px;
      padding-bottom: 12px;
      border-bottom: 1px solid #f1f5f9;
    }

    .card-header-line h3 {
      font-size: var(--fs-base);
      color: #1e293b;
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0;
    }

    .sub-badge {
      font-size: var(--fs-xs);
      background: #f1f5f9;
      color: #64748b;
      padding: 3px 8px;
      border-radius: 6px;
      font-weight: 600;
    }

    /* Donut Chart Visuals */
    .donut-wrapper {
      display: flex;
      align-items: center;
      gap: 24px;
      flex-wrap: wrap;
    }

    .donut-graphic {
      position: relative;
      width: 170px;
      height: 170px;
      flex-shrink: 0;
    }

    .donut-svg {
      width: 100%;
      height: 100%;
      transform: rotate(-90deg);
    }

    .donut-bg {
      fill: none;
      stroke: #f1f5f9;
      stroke-width: 16;
    }

    .donut-segment {
      fill: none;
      stroke-width: 16;
      transition: stroke-width 0.2s ease, opacity 0.2s ease;
      cursor: pointer;
    }

    .donut-segment:hover, .donut-segment.highlighted {
      stroke-width: 20;
      opacity: 0.95;
    }

    .donut-center-info {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      pointer-events: none;
      padding: 8px;
    }

    .donut-center-sub { font-size: var(--fs-xs); color: #94a3b8; }
    .donut-center-val { font-size: var(--fs-base); color: #0f172a; font-weight: 700; line-height: 1.2; }
    .donut-center-foot { font-size: var(--fs-xs); color: #64748b; }

    .donut-active-cat { font-size: var(--fs-md); }
    .donut-active-amount { font-size: var(--fs-base); font-weight: 700; color: #0f172a; }
    .donut-active-label { font-size: var(--fs-xs); color: #64748b; max-width: 100px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

    .donut-legend {
      flex: 1;
      display: grid;
      grid-template-columns: 1fr;
      gap: 6px;
      max-height: 200px;
      overflow-y: auto;
      padding-right: 6px;
    }

    .legend-item {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 8px;
      border-radius: 6px;
      font-size: var(--fs-sm);
      cursor: pointer;
      transition: background 0.15s ease;
    }

    .legend-item:hover, .legend-item.active {
      background: #f8fafc;
    }

    .legend-color-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      flex-shrink: 0;
    }

    .legend-text-col {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex: 1;
    }

    .legend-name {
      color: #334155;
      font-weight: 500;
    }

    .legend-values {
      color: #64748b;
      font-size: var(--fs-sm);
    }

    .legend-pct {
      margin-left: 4px;
      color: #94a3b8;
    }

    /* Category Bars Card */
    .cat-bars-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
      max-height: 220px;
      overflow-y: auto;
      padding-right: 6px;
    }

    .cat-bar-item {
      padding: 6px 10px;
      border-radius: 8px;
      cursor: pointer;
      transition: background 0.15s ease;
    }

    .cat-bar-item:hover {
      background: #f8fafc;
    }

    .cat-bar-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: var(--fs-sm);
      margin-bottom: 4px;
    }

    .cat-identity {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .cat-bar-icon { font-size: var(--fs-sm); }
    .cat-bar-name { font-weight: 600; color: #1e293b; }

    .cat-bar-figures {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: var(--fs-sm);
    }

    .cat-bar-spent { font-weight: 700; color: #0f172a; }
    .cat-bar-delim { color: #cbd5e1; }
    .cat-bar-alloc { color: #64748b; }

    .variance-badge {
      font-size: var(--fs-xs);
      padding: 1px 6px;
      border-radius: 4px;
      font-weight: 600;
    }
    .var-green { background: #dcfce7; color: #16a34a; }
    .var-red { background: #fee2e2; color: #ef4444; }

    .cat-bar-track {
      width: 100%;
      height: 6px;
      background: #f1f5f9;
      border-radius: 999px;
      overflow: hidden;
    }

    .cat-bar-fill {
      height: 100%;
      border-radius: 999px;
      transition: width 0.3s ease;
    }

    /* Main Content Card */
    .main-content-card {
      background: #ffffff;
      border: 1px solid rgba(245, 184, 15, 0.25);
      border-radius: var(--radius-md);
      padding: 20px;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05);
    }

    .view-mode-tabs-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1.5px solid #e2e8f0;
      padding-bottom: 12px;
      margin-bottom: 16px;
      flex-wrap: wrap;
      gap: 12px;
    }

    .view-tabs {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }

    .view-tab {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 8px 16px;
      border-radius: 8px;
      font-size: var(--fs-sm);
      font-weight: 600;
      color: #64748b;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      transition: all 0.2s ease;
    }

    .view-tab:hover {
      background: #f1f5f9;
      color: #334155;
    }

    .view-tab.active {
      background: #380710;
      color: #f5b80f;
      border-color: #380710;
      box-shadow: 0 4px 12px rgba(56, 7, 16, 0.25);
    }

    .tab-badge-alert {
      background: #ef4444;
      color: #ffffff;
      font-size: var(--fs-xs);
      padding: 1px 6px;
      border-radius: 999px;
      font-weight: 700;
    }

    .toolbar-stats {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .stat-chip {
      font-size: var(--fs-sm);
      color: #64748b;
      background: #f1f5f9;
      padding: 6px 12px;
      border-radius: 6px;
      font-weight: 600;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    /* Controls Toolbar */
    .controls-toolbar {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
      margin-bottom: 16px;
    }

    .search-box {
      display: flex;
      align-items: center;
      gap: 8px;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 8px 12px;
      min-width: 260px;
      flex: 1;
    }

    .search-box input {
      border: none;
      background: transparent;
      outline: none;
      width: 100%;
      font-size: var(--fs-sm);
      color: #1e293b;
    }

    .clear-search {
      color: #94a3b8;
      font-size: var(--fs-sm);
    }
    .clear-search:hover { color: #475569; }

    .select-box {
      display: flex;
      align-items: center;
      gap: 6px;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 8px 10px;
      font-size: var(--fs-sm);
    }

    .select-box label { color: #64748b; }

    .select-box select {
      border: none;
      background: transparent;
      outline: none;
      font-size: var(--fs-sm);
      color: #334155;
      cursor: pointer;
    }

    /* Table Styles */
    .table-responsive {
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      width: 100%;
    }

    .budget-table {
      width: 100%;
      min-width: 650px;
      border-collapse: collapse;
      text-align: left;
      font-size: var(--fs-sm);
    }

    .budget-table th {
      background: #f8fafc;
      padding: 12px 14px;
      font-weight: 600;
      color: #475569;
      border-bottom: 1.5px solid #e2e8f0;
      white-space: nowrap;
    }

    .budget-table td {
      padding: 12px 14px;
      border-bottom: 1px solid #f1f5f9;
      vertical-align: middle;
    }

    .budget-table tr:hover {
      background: rgba(245, 184, 15, 0.04);
    }

    .num-col { text-align: right; }

    .item-title-box {
      display: flex;
      flex-direction: column;
      gap: 2px;
      /* The table scrolls sideways on small screens; keep the item name readable */
      min-width: 180px;
    }

    .item-km { color: #0f172a; font-size: var(--fs-base); }
    .item-note { color: #94a3b8; font-size: var(--fs-sm); }

    .category-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border: 1px solid;
      border-radius: 999px;
      font-size: var(--fs-sm);
      background: #ffffff;
      white-space: nowrap;
    }

    .vendor-cell { color: #475569; font-size: var(--fs-sm); }

    .date-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: var(--fs-sm);
      padding: 3px 8px;
      border-radius: 6px;
      white-space: nowrap;
    }
    .date-overdue { background: #fee2e2; color: #dc2626; font-weight: 600; }
    .date-soon { background: #fef3c7; color: #b45309; font-weight: 600; }
    .date-normal { background: #f1f5f9; color: #64748b; }

    .actions-cell {
      display: flex;
      gap: 6px;
      justify-content: flex-end;
    }

    .icon-btn {
      width: 32px;
      height: 32px;
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--fs-sm);
      transition: all 0.15s ease;
    }

    .icon-btn.pay {
      background: #dcfce7;
      color: #15803d;
    }
    .icon-btn.pay:hover { background: #bbf7d0; }

    .icon-btn.edit {
      background: #e0f2fe;
      color: #0284c7;
    }
    .icon-btn.edit:hover { background: #bae6fd; }

    .icon-btn.delete {
      background: #fee2e2;
      color: #ef4444;
    }
    .icon-btn.delete:hover { background: #fecaca; }

    .table-total-row td {
      padding: 14px;
      background: #fafaf9;
      border-top: 2px solid #e2e8f0;
      border-bottom: none;
    }

    .empty-state {
      text-align: center;
      padding: 40px 20px;
      color: #94a3b8;
    }

    .empty-state i {
      font-size: var(--fs-3xl);
      margin-bottom: 12px;
      opacity: 0.6;
    }

    /* Category Cards Grid View */
    .category-cards-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
      gap: 20px;
    }

    .cat-group-card {
      background: #ffffff;
      border: 1px solid rgba(245, 184, 15, 0.2);
      border-radius: var(--radius-md);
      padding: 18px;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
    }

    .cat-group-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 14px;
    }

    .cat-group-title {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .cat-avatar {
      width: 40px;
      height: 40px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--fs-md);
    }

    .cat-group-title h4 {
      margin: 0;
      font-size: var(--fs-base);
      color: #1e293b;
    }

    .cat-sub-stat {
      font-size: var(--fs-xs);
      color: #94a3b8;
    }

    .cat-group-badge {
      font-size: var(--fs-xs);
      padding: 3px 8px;
      border-radius: 999px;
      font-weight: 600;
    }

    .cat-group-stats {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;
      background: #f8fafc;
      padding: 10px;
      border-radius: 8px;
      margin-bottom: 12px;
      text-align: center;
    }

    .cat-stat-box .label {
      display: block;
      font-size: var(--fs-xs);
      color: #64748b;
      margin-bottom: 2px;
    }

    .cat-stat-box strong {
      font-size: var(--fs-sm);
    }

    .cat-group-progress {
      margin-bottom: 14px;
    }

    .cat-progress-track {
      width: 100%;
      height: 6px;
      background: #e2e8f0;
      border-radius: 999px;
      overflow: hidden;
    }

    .cat-progress-bar {
      height: 100%;
      border-radius: 999px;
    }

    .cat-items-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      border-top: 1px solid #f1f5f9;
      padding-top: 12px;
    }

    .cat-item-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: var(--fs-sm);
      padding: 4px 0;
    }

    .cat-item-info {
      display: flex;
      flex-direction: column;
    }

    .item-name { color: #334155; font-weight: 500; }
    .item-vendor-tag { font-size: var(--fs-xs); color: #94a3b8; }

    .cat-item-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .btn-micro-pay {
      font-size: var(--fs-xs);
      padding: 2px 8px;
      background: #dcfce7;
      color: #15803d;
      border-radius: 6px;
      font-weight: 600;
      transition: background 0.15s ease;
    }
    .btn-micro-pay:hover { background: #bbf7d0; }

    /* Timeline View */
    .timeline-view-wrapper {
      display: flex;
      flex-direction: column;
      gap: 24px;
    }

    .timeline-summary-bar {
      display: flex;
      gap: 12px;
      flex-wrap: wrap;
    }

    .timeline-stat {
      padding: 10px 16px;
      border-radius: 8px;
      font-size: var(--fs-sm);
      font-weight: 600;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .timeline-stat.alert { background: #fee2e2; color: #b91c1c; }
    .timeline-stat.warning { background: #fef3c7; color: #b45309; }
    .timeline-stat.normal { background: #f1f5f9; color: #475569; }

    .timeline-section-title {
      font-size: var(--fs-base);
      font-weight: 700;
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 12px;
      color: #1e293b;
    }

    .timeline-cards-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 16px;
    }

    .timeline-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: var(--radius-sm);
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
    }

    .timeline-card.overdue { border-color: #fca5a5; background: #fff5f5; }
    .timeline-card.due-soon { border-color: #fde68a; background: #fffbeb; }
    .timeline-card.settled { opacity: 0.85; background: #fafaf9; }

    .tc-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: var(--fs-sm);
    }

    .category-pill-sm {
      font-size: var(--fs-xs);
      background: #f1f5f9;
      color: #64748b;
      padding: 2px 8px;
      border-radius: 999px;
    }

    .tc-title {
      margin: 0;
      font-size: var(--fs-base);
      color: #0f172a;
    }

    .tc-vendor {
      font-size: var(--fs-sm);
      color: #64748b;
    }

    .tc-bottom {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      margin-top: 6px;
      padding-top: 8px;
      border-top: 1px dashed rgba(0, 0, 0, 0.08);
    }

    .tc-amounts {
      display: flex;
      flex-direction: column;
    }

    .tc-due { font-size: var(--fs-md); }
    .tc-sub { font-size: var(--fs-xs); color: #94a3b8; }

    /* Vendor Ledger View */
    .vendor-ledger-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
      gap: 20px;
    }

    .vendor-card {
      background: #ffffff;
      border: 1px solid rgba(245, 184, 15, 0.2);
      border-radius: var(--radius-md);
      padding: 18px;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
    }

    .vendor-card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
    }

    .vendor-info-box {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .vendor-avatar {
      width: 38px;
      height: 38px;
      border-radius: 8px;
      background: rgba(245, 184, 15, 0.15);
      color: #d97706;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--fs-md);
    }

    .vendor-info-box h4 {
      margin: 0;
      font-size: var(--fs-base);
      color: #1e293b;
    }

    .vendor-items-count { font-size: var(--fs-xs); color: #94a3b8; }

    .vendor-due-pill {
      font-size: var(--fs-xs);
      padding: 3px 10px;
      border-radius: 999px;
      font-weight: 600;
    }

    .vendor-metrics-row {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
      background: #f8fafc;
      padding: 10px;
      border-radius: 8px;
      margin-bottom: 12px;
      text-align: center;
    }

    .vm-box .vm-lbl {
      display: block;
      font-size: var(--fs-xs);
      color: #64748b;
      margin-bottom: 2px;
    }

    .vm-box strong { font-size: var(--fs-sm); }

    .vendor-items-table {
      display: flex;
      flex-direction: column;
      gap: 6px;
      border-top: 1px solid #f1f5f9;
      padding-top: 10px;
    }

    .vendor-item-line {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: var(--fs-sm);
      padding: 4px 0;
    }

    .vi-title { color: #334155; }

    /* Modals */
    .modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.5);
      backdrop-filter: blur(4px);
      z-index: 1000;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      animation: fadeIn 0.2s ease;
    }

    .modal-card {
      background: #ffffff;
      border-radius: var(--radius-md);
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.2);
      width: 100%;
      max-width: 580px;
      max-height: 90vh;
      overflow-y: auto;
      overflow-x: hidden;
      display: flex;
      flex-direction: column;
    }

    .modal-card.modal-sm { max-width: 440px; }
    .modal-card.modal-lg { max-width: 760px; }

    .modal-header {
      padding: 16px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid #e2e8f0;
      background: #fafaf9;
    }

    .modal-header h3 {
      margin: 0;
      font-size: var(--fs-md);
      display: flex;
      align-items: center;
      gap: 8px;
      color: #1e293b;
    }

    .close-btn { font-size: var(--fs-lg); color: #64748b; }

    .modal-body {
      padding: 20px;
      overflow-x: hidden;
      display: flex;
      flex-direction: column;
      gap: 14px;
      min-width: 0;
      width: 100%;
      box-sizing: border-box;
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
      min-width: 0;
      width: 100%;
    }

    .form-group label {
      font-size: var(--fs-sm);
      font-weight: 600;
      color: #334155;
    }

    .form-group input, .form-group select, .form-group textarea {
      padding: 9px 12px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font-size: var(--fs-sm);
      outline: none;
      width: 100%;
      max-width: 100%;
      min-width: 0;
      box-sizing: border-box;
    }

    .form-group input:focus, .form-group select:focus, .form-group textarea:focus {
      border-color: #f5b80f;
      box-shadow: 0 0 0 3px rgba(245, 184, 15, 0.2);
    }

    .form-row {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
      width: 100%;
      min-width: 0;
    }

    .modal-footer {
      padding: 14px 20px;
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      border-top: 1px solid #e2e8f0;
      background: #fafaf9;
    }

    /* Quick Pay Modal specifics */
    .payment-item-summary {
      background: #f8fafc;
      padding: 12px;
      border-radius: 8px;
      border: 1px solid #e2e8f0;
    }

    .payment-item-summary h4 { margin: 0 0 4px; font-size: var(--fs-base); color: #0f172a; }
    .vendor-tag { font-size: var(--fs-sm); color: #64748b; }

    .pay-stats-box {
      margin-top: 8px;
      padding-top: 8px;
      border-top: 1px dashed #cbd5e1;
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: var(--fs-sm);
    }

    .ps-row { display: flex; justify-content: space-between; }

    .pay-input-row {
      display: flex;
      gap: 8px;
    }

    .pay-input-row input { flex: 1; }

    /* Category Allocations Form */
    .allocations-overview-box {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 16px;
      background: #fafaf9;
      border-radius: 8px;
      font-size: var(--fs-base);
      font-weight: 600;
      border: 1px solid rgba(245, 184, 15, 0.3);
    }

    .allocations-form-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 12px;
      max-height: 50vh;
      overflow-y: auto;
      padding-right: 4px;
    }

    .alloc-input-card {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 12px;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      background: #ffffff;
    }

    .alloc-cat-header {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .alloc-icon { font-size: var(--fs-base); }
    .alloc-title { font-size: var(--fs-sm); font-weight: 600; color: #1e293b; }

    .alloc-input-field {
      position: relative;
      width: 110px;
    }

    .currency-prefix {
      position: absolute;
      left: 8px;
      top: 50%;
      transform: translateY(-50%);
      color: #94a3b8;
      font-size: var(--fs-sm);
      pointer-events: none;
    }

    .alloc-input-field input {
      width: 100%;
      padding: 6px 8px 6px 20px;
      font-size: var(--fs-sm);
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      text-align: right;
    }

    /* Exchange Rate presets */
    .rate-hint { font-size: var(--fs-sm); color: #64748b; margin-bottom: 4px; }
    .rate-presets {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    .preset-btn {
      padding: 4px 10px;
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      font-size: var(--fs-sm);
      color: #475569;
    }
    .preset-btn:hover { background: #e2e8f0; }

    /* Responsive */
    @media (max-width: 1500px) {
      .summary-grid {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
    }

    /* Donut legend gets cramped beside the bars; stack the analytics row */
    @media (max-width: 1360px) {
      .analytics-row {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 1024px) {
      .budget-page {
        padding: 20px 20px 60px;
      }
      .analytics-row {
        grid-template-columns: 1fr;
      }
      .summary-grid {
        grid-template-columns: repeat(2, 1fr);
      }
      .header-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
    }

    @media (max-width: 768px) {
      .budget-page {
        padding: 20px 14px 60px;
      }
      .header-content {
        flex-direction: column;
        align-items: stretch;
      }
      .header-actions {
        width: 100%;
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .header-actions .btn {
        flex: 1 1 calc(50% - 8px);
        justify-content: center;
        font-size: var(--fs-sm);
      }
      .header-actions .btn-primary {
        flex: 1 1 100%;
      }
      .summary-grid {
        grid-template-columns: 1fr 1fr;
        gap: 12px;
      }
      .form-row {
        grid-template-columns: 1fr;
      }
      .controls-toolbar {
        flex-direction: column;
        align-items: stretch;
      }
      .search-box {
        min-width: 0;
        width: 100%;
      }
      .select-box {
        width: 100%;
        justify-content: space-between;
      }
      .view-mode-tabs-bar {
        overflow-x: auto;
        flex-wrap: nowrap;
        -webkit-overflow-scrolling: touch;
        width: 100%;
        padding-bottom: 4px;
      }
      .view-tab {
        white-space: nowrap;
        flex-shrink: 0;
      }
      .donut-wrapper {
        flex-direction: column;
        align-items: center;
        justify-content: center;
      }
      .donut-legend {
        width: 100%;
        max-width: 380px;
      }
    }

    @media (max-width: 480px) {
      .budget-page {
        padding: 14px 10px 50px;
      }
      .header-actions .btn {
        flex: 1 1 100%;
      }
      .summary-grid {
        grid-template-columns: 1fr;
      }
      .cat-group-stats {
        grid-template-columns: 1fr 1fr;
      }
      .category-cards-grid {
        grid-template-columns: 1fr;
      }
      .timeline-cards-grid {
        grid-template-columns: 1fr;
      }
      .vendor-ledger-grid {
        grid-template-columns: 1fr;
      }
      .modal-card {
        max-height: 94vh;
        width: 100%;
        border-radius: 12px;
      }
      .modal-body {
        padding: 14px;
      }
    }

    /* Print Styles */
    @media print {
      .no-print, .header-actions, .view-mode-tabs-bar, .controls-toolbar, .actions-col, .analytics-row {
        display: none !important;
      }
      .budget-page {
        padding: 0;
        max-width: 100%;
      }
      .main-content-card, .stat-card, .progress-box {
        box-shadow: none;
        border: 1px solid #ccc;
      }
    }
  `]
})
export class BudgetComponent {
  readonly budgetService = inject(BudgetService);
  readonly translationService = inject(TranslationService);
  readonly Math = Math;

  // View Mode
  readonly activeView = signal<'table' | 'categories' | 'timeline' | 'vendors'>('table');

  // Filters & Sorting
  readonly selectedCategory = signal<string>('all');
  readonly selectedStatus = signal<string>('all');
  readonly selectedSort = signal<string>('default');
  searchQuery = '';

  // Hovered Category for Donut Chart
  readonly hoveredCategoryId = signal<string | null>(null);

  // Modals State
  readonly isExpenseModalOpen = signal<boolean>(false);
  readonly isPaymentModalOpen = signal<boolean>(false);
  readonly isCategoryModalOpen = signal<boolean>(false);
  readonly isExchangeRateModalOpen = signal<boolean>(false);

  // Edit Expense State
  readonly isEditing = signal<boolean>(false);
  editingId: string | null = null;
  formData = this.getEmptyFormData();

  // Quick Payment State
  readonly selectedPaymentItem = signal<BudgetItem | null>(null);
  quickPaymentAmount: number = 0;

  // Category Allocations Draft
  categoryAllocationsDraft = signal<BudgetCategory[]>([]);

  // Exchange Rate Draft
  draftExchangeRate: number = 4100;

  // Feedback Toast
  readonly toastMessage = signal<string | null>(null);
  private toastTimeout: any;

  // ==========================================
  // COMPUTED METRICS & LISTS
  // ==========================================

  readonly filteredItems = computed(() => {
    let list = this.budgetService.items();

    // Category filter
    const cat = this.selectedCategory();
    if (cat !== 'all') {
      list = list.filter(item => item.categoryId === cat);
    }

    // Status filter
    const status = this.selectedStatus();
    if (status !== 'all') {
      list = list.filter(item => item.status === status);
    }

    // Search query
    const query = this.searchQuery.trim().toLowerCase();
    if (query) {
      list = list.filter(item =>
        item.titleKm.toLowerCase().includes(query) ||
        (item.titleEn && item.titleEn.toLowerCase().includes(query)) ||
        (item.vendor && item.vendor.toLowerCase().includes(query)) ||
        (item.notes && item.notes.toLowerCase().includes(query))
      );
    }

    // Sorting
    const sort = this.selectedSort();
    if (sort === 'amount_desc') {
      list = [...list].sort((a, b) => (b.actualUSD || 0) - (a.actualUSD || 0));
    } else if (sort === 'amount_asc') {
      list = [...list].sort((a, b) => (a.actualUSD || 0) - (b.actualUSD || 0));
    } else if (sort === 'due_desc') {
      list = [...list].sort((a, b) => {
        const dueA = Math.max(0, a.actualUSD - a.paidUSD);
        const dueB = Math.max(0, b.actualUSD - b.paidUSD);
        return dueB - dueA;
      });
    } else if (sort === 'due_date') {
      list = [...list].sort((a, b) => {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
    }

    return list;
  });

  readonly budgetVariance = computed(() => {
    return this.budgetService.totalActual() - this.budgetService.totalEstimated();
  });

  readonly unpaidItemsCount = computed(() => {
    return this.budgetService.items().filter(it => it.status !== 'paid' && (it.actualUSD - it.paidUSD) > 0).length;
  });

  readonly paidPercentOfActual = computed(() => {
    const actual = this.budgetService.totalActual();
    if (actual <= 0) return 0;
    return Math.min(100, Math.round((this.budgetService.totalPaid() / actual) * 100));
  });

  // Donut Segments
  readonly donutSegments = computed<DonutSegment[]>(() => {
    const items = this.budgetService.items();
    const cats = this.budgetService.categories();
    const total = this.budgetService.totalActual();
    if (total <= 0) return [];

    const C = 2 * Math.PI * 52; // 326.726
    let accumulatedPercent = 0;

    return cats.map(cat => {
      const catTotal = items.filter(it => it.categoryId === cat.id).reduce((s, it) => s + (it.actualUSD || 0), 0);
      const percent = (catTotal / total) * 100;
      const strokeDasharray = `${((percent / 100) * C).toFixed(2)} ${C.toFixed(2)}`;
      const strokeDashoffset = -((accumulatedPercent / 100) * C);
      accumulatedPercent += percent;
      return {
        cat,
        amount: catTotal,
        percent: Math.round(percent),
        strokeDasharray,
        strokeDashoffset
      };
    }).filter(s => s.amount > 0);
  });

  readonly hoveredCategory = computed(() => {
    const id = this.hoveredCategoryId();
    if (!id) return null;
    return this.budgetService.categories().find(c => c.id === id) || null;
  });

  // Table Totals
  readonly filteredEstimatedSum = computed(() => this.filteredItems().reduce((s, it) => s + (it.estimatedUSD || 0), 0));
  readonly filteredActualSum = computed(() => this.filteredItems().reduce((s, it) => s + (it.actualUSD || 0), 0));
  readonly filteredPaidSum = computed(() => this.filteredItems().reduce((s, it) => s + (it.paidUSD || 0), 0));
  readonly filteredDueSum = computed(() => this.filteredItems().reduce((s, it) => s + Math.max(0, it.actualUSD - it.paidUSD), 0));

  // Category Groups View
  readonly activeCategoriesWithItems = computed(() => {
    return this.budgetService.categories();
  });

  // Timeline Groups
  readonly overdueItems = computed(() => {
    const today = new Date().toISOString().slice(0, 10);
    return this.budgetService.items().filter(it => it.status !== 'paid' && it.dueDate && it.dueDate < today && (it.actualUSD - it.paidUSD) > 0);
  });

  readonly dueSoonItems = computed(() => {
    const today = new Date();
    const todayStr = today.toISOString().slice(0, 10);
    const in7Days = new Date();
    in7Days.setDate(today.getDate() + 7);
    const in7DaysStr = in7Days.toISOString().slice(0, 10);

    return this.budgetService.items().filter(it =>
      it.status !== 'paid' &&
      it.dueDate &&
      it.dueDate >= todayStr &&
      it.dueDate <= in7DaysStr &&
      (it.actualUSD - it.paidUSD) > 0
    );
  });

  readonly upcomingItems = computed(() => {
    const today = new Date();
    const in7Days = new Date();
    in7Days.setDate(today.getDate() + 7);
    const in7DaysStr = in7Days.toISOString().slice(0, 10);

    return this.budgetService.items().filter(it =>
      it.status !== 'paid' &&
      (it.actualUSD - it.paidUSD) > 0 &&
      (!it.dueDate || it.dueDate > in7DaysStr)
    );
  });

  readonly settledItems = computed(() => {
    return this.budgetService.items().filter(it => it.status === 'paid' || (it.actualUSD - it.paidUSD) <= 0);
  });

  readonly overdueTotalDue = computed(() => this.overdueItems().reduce((s, it) => s + Math.max(0, it.actualUSD - it.paidUSD), 0));
  readonly dueSoonTotalDue = computed(() => this.dueSoonItems().reduce((s, it) => s + Math.max(0, it.actualUSD - it.paidUSD), 0));
  readonly upcomingTotalDue = computed(() => this.upcomingItems().reduce((s, it) => s + Math.max(0, it.actualUSD - it.paidUSD), 0));
  readonly overdueItemsCount = computed(() => this.overdueItems().length);

  // Vendor Groups
  readonly vendorGroups = computed<VendorGroup[]>(() => {
    const items = this.budgetService.items();
    const map = new Map<string, BudgetItem[]>();

    items.forEach(it => {
      const v = it.vendor?.trim() || (this.translationService.isEnglish() ? 'Unassigned Vendor' : 'មិនទាន់មានអ្នកផ្គត់ផ្គង់');
      if (!map.has(v)) map.set(v, []);
      map.get(v)!.push(it);
    });

    const groups: VendorGroup[] = [];
    map.forEach((vItems, vName) => {
      const totalActual = vItems.reduce((s, i) => s + (i.actualUSD || 0), 0);
      const totalPaid = vItems.reduce((s, i) => s + (i.paidUSD || 0), 0);
      const balanceDue = Math.max(0, totalActual - totalPaid);
      groups.push({
        name: vName,
        totalActual,
        totalPaid,
        balanceDue,
        items: vItems
      });
    });

    return groups.sort((a, b) => b.balanceDue - a.balanceDue || b.totalActual - a.totalActual);
  });

  readonly draftAllocationsTotal = computed(() => {
    return this.categoryAllocationsDraft().reduce((s, c) => s + (Number(c.allocatedUSD) || 0), 0);
  });

  // ==========================================
  // HELPERS
  // ==========================================

  getCategoryItemCount(catId: string): number {
    return this.budgetService.items().filter(item => item.categoryId === catId).length;
  }

  getCategoryName(catId: string): string {
    const cat = this.budgetService.categories().find(c => c.id === catId);
    if (!cat) return catId;
    return this.translationService.isEnglish() ? cat.nameEn : cat.nameKm;
  }

  getCategoryIcon(catId: string): string {
    return this.budgetService.categories().find(c => c.id === catId)?.icon || 'fa-tag';
  }

  getCategoryColor(catId: string): string {
    return this.budgetService.categories().find(c => c.id === catId)?.color || '#64748b';
  }

  getCategorySpent(catId: string): number {
    return this.budgetService.items()
      .filter(item => item.categoryId === catId)
      .reduce((sum, item) => sum + (item.actualUSD || 0), 0);
  }

  getCategoryPaid(catId: string): number {
    return this.budgetService.items()
      .filter(item => item.categoryId === catId)
      .reduce((sum, item) => sum + (item.paidUSD || 0), 0);
  }

  getCategoryDue(catId: string): number {
    return Math.max(0, this.getCategorySpent(catId) - this.getCategoryPaid(catId));
  }

  getCategoryUtilization(catId: string): number {
    const cat = this.budgetService.categories().find(c => c.id === catId);
    if (!cat || !cat.allocatedUSD || cat.allocatedUSD <= 0) return 0;
    return Math.round((this.getCategorySpent(catId) / cat.allocatedUSD) * 100);
  }

  getCategoryVariance(catId: string): number {
    const cat = this.budgetService.categories().find(c => c.id === catId);
    if (!cat) return 0;
    return this.getCategorySpent(catId) - (cat.allocatedUSD || 0);
  }

  getItemsForCategory(catId: string): BudgetItem[] {
    return this.budgetService.items().filter(item => item.categoryId === catId);
  }

  getRemainingDue(item: BudgetItem): number {
    return Math.max(0, (item.actualUSD || 0) - (item.paidUSD || 0));
  }

  getDueStatusClass(item: BudgetItem): string {
    if (item.status === 'paid') return 'date-normal';
    if (!item.dueDate) return 'date-normal';
    const today = new Date().toISOString().slice(0, 10);
    if (item.dueDate < today) return 'date-overdue';

    const in7Days = new Date();
    in7Days.setDate(in7Days.getDate() + 7);
    if (item.dueDate <= in7Days.toISOString().slice(0, 10)) return 'date-soon';

    return 'date-normal';
  }

  getDueStatusIcon(item: BudgetItem): string {
    if (item.status === 'paid') return 'fa-circle-check';
    if (!item.dueDate) return 'fa-calendar';
    const today = new Date().toISOString().slice(0, 10);
    if (item.dueDate < today) return 'fa-calendar-xmark';
    return 'fa-calendar';
  }

  filterByCategory(catId: string): void {
    this.selectedCategory.set(catId);
  }

  formatMoney(amountUSD: number): string {
    return this.budgetService.formatMoney(amountUSD);
  }

  toggleCurrency(): void {
    this.budgetService.toggleCurrency();
  }

  exportExcel(): void {
    this.budgetService.exportExcel()
      .then(() => this.showToast(this.translationService.isEnglish() ? 'Excel report exported successfully' : 'បានទាញយកឯកសារ Excel ដោយជោគជ័យ'))
      .catch(err => console.error('Excel export failed', err));
  }

  printReport(): void {
    window.print();
  }

  // ==========================================
  // ADD / EDIT EXPENSE MODAL ACTIONS
  // ==========================================

  openAddModal(): void {
    this.formData = this.getEmptyFormData();
    this.isEditing.set(false);
    this.editingId = null;
    this.isExpenseModalOpen.set(true);
  }

  openEditModal(item: BudgetItem): void {
    this.formData = {
      titleKm: item.titleKm,
      titleEn: item.titleEn || '',
      categoryId: item.categoryId,
      estimatedUSD: item.estimatedUSD,
      actualUSD: item.actualUSD,
      paidUSD: item.paidUSD,
      status: item.status,
      vendor: item.vendor || '',
      dueDate: item.dueDate || '',
      notes: item.notes || ''
    };
    this.isEditing.set(true);
    this.editingId = item.id;
    this.isExpenseModalOpen.set(true);
  }

  closeExpenseModal(): void {
    this.isExpenseModalOpen.set(false);
  }

  onActualOrPaidChange(): void {
    if (this.formData.paidUSD >= this.formData.actualUSD && this.formData.actualUSD > 0) {
      this.formData.status = 'paid';
    } else if (this.formData.paidUSD > 0) {
      this.formData.status = 'deposit';
    } else {
      this.formData.status = 'pending';
    }
  }

  saveItem(): void {
    if (!this.formData.titleKm.trim()) {
      alert(this.translationService.isEnglish() ? 'Please enter expense name in Khmer' : 'សូមបញ្ចូលឈ្មោះមុខចំណាយជាភាសាខ្មែរ');
      return;
    }

    if (this.isEditing() && this.editingId) {
      this.budgetService.updateItem({
        ...this.formData,
        id: this.editingId
      });
      this.showToast(this.translationService.isEnglish() ? 'Expense updated successfully' : 'បានកែសម្រួលមុខចំណាយដោយជោគជ័យ');
    } else {
      this.budgetService.addItem(this.formData);
      this.showToast(this.translationService.isEnglish() ? 'New expense added' : 'បានបន្ថែមមុខចំណាយថ្មីដោយជោគជ័យ');
    }
    this.closeExpenseModal();
  }

  deleteItem(id: string): void {
    const msg = this.translationService.isEnglish()
      ? 'Are you sure you want to delete this expense item?'
      : 'តើអ្នកប្រាកដជាចង់លុបមុខចំណាយនេះមែនទេ?';
    if (confirm(msg)) {
      this.budgetService.deleteItem(id);
      this.showToast(this.translationService.isEnglish() ? 'Expense item deleted' : 'បានលុបមុខចំណាយដោយជោគជ័យ');
    }
  }

  // ==========================================
  // QUICK PAYMENT ACTIONS
  // ==========================================

  openQuickPayModal(item: BudgetItem): void {
    this.selectedPaymentItem.set(item);
    this.quickPaymentAmount = Math.max(0, item.actualUSD - item.paidUSD);
    this.isPaymentModalOpen.set(true);
  }

  closeQuickPayModal(): void {
    this.isPaymentModalOpen.set(false);
    this.selectedPaymentItem.set(null);
  }

  payFullBalance(): void {
    const item = this.selectedPaymentItem();
    if (item) {
      this.quickPaymentAmount = this.getRemainingDue(item);
    }
  }

  confirmRecordPayment(): void {
    const item = this.selectedPaymentItem();
    if (!item || this.quickPaymentAmount <= 0) return;

    this.budgetService.recordPayment(item.id, this.quickPaymentAmount);
    this.showToast(
      this.translationService.isEnglish()
        ? `Payment of $${this.quickPaymentAmount} recorded for ${item.titleEn || item.titleKm}`
        : `បានកត់ត្រាការបង់ប្រាក់ $${this.quickPaymentAmount} សម្រាប់ ${item.titleKm}`
    );
    this.closeQuickPayModal();
  }

  // ==========================================
  // CATEGORY ALLOCATION MODAL ACTIONS
  // ==========================================

  openCategoryModal(): void {
    this.categoryAllocationsDraft.set(
      this.budgetService.categories().map(c => ({ ...c }))
    );
    this.isCategoryModalOpen.set(true);
  }

  closeCategoryModal(): void {
    this.isCategoryModalOpen.set(false);
  }

  saveCategoryAllocations(): void {
    const allocations = this.categoryAllocationsDraft().map(c => ({
      id: c.id,
      allocatedUSD: Math.max(0, Number(c.allocatedUSD) || 0)
    }));
    this.budgetService.updateCategoryAllocations(allocations);
    this.showToast(
      this.translationService.isEnglish()
        ? 'Category allocations updated successfully'
        : 'បានរក្សាទុកកញ្ចប់ថវិកាតាមផ្នែកដោយជោគជ័យ'
    );
    this.closeCategoryModal();
  }

  // ==========================================
  // EXCHANGE RATE MODAL ACTIONS
  // ==========================================

  openExchangeRateModal(): void {
    this.draftExchangeRate = this.budgetService.exchangeRateKHR();
    this.isExchangeRateModalOpen.set(true);
  }

  closeExchangeRateModal(): void {
    this.isExchangeRateModalOpen.set(false);
  }

  saveExchangeRate(): void {
    if (this.draftExchangeRate > 0) {
      this.budgetService.setExchangeRate(this.draftExchangeRate);
      this.showToast(
        this.translationService.isEnglish()
          ? `Exchange rate set to 1 USD = ${this.draftExchangeRate} KHR`
          : `បានកំណត់អត្រាប្តូរប្រាក់ 1$ = ${this.draftExchangeRate}៛`
      );
      this.closeExchangeRateModal();
    }
  }

  // ==========================================
  // RESET DEFAULTS
  // ==========================================

  confirmResetDefaults(): void {
    const msg = this.translationService.isEnglish()
      ? 'Are you sure you want to reset all budget items and categories to defaults?'
      : 'តើអ្នកប្រាកដជាចង់កំណត់ទិន្នន័យចំណាយទាំងអស់ទៅដូចដើមវិញ?';
    if (confirm(msg)) {
      this.budgetService.resetToDefaults();
      this.showToast(this.translationService.isEnglish() ? 'Budget data reset to defaults' : 'បានកំណត់ទិន្នន័យចំណាយឡើងវិញ');
    }
  }

  private showToast(msg: string): void {
    if (this.toastTimeout) clearTimeout(this.toastTimeout);
    this.toastMessage.set(msg);
    this.toastTimeout = setTimeout(() => {
      this.toastMessage.set(null);
    }, 3500);
  }

  private getEmptyFormData() {
    return {
      titleKm: '',
      titleEn: '',
      categoryId: 'attire',
      estimatedUSD: 0,
      actualUSD: 0,
      paidUSD: 0,
      status: 'pending' as PaymentStatus,
      vendor: '',
      dueDate: '',
      notes: ''
    };
  }
}
