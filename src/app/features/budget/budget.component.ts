import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BudgetService } from '../../core/services/budget.service';
import { TranslationService, TranslatePipe } from '../../core/services/translation.service';
import { BudgetCategory, BudgetItem, PaymentStatus } from '../../core/models/budget.model';

@Component({
  selector: 'app-budget',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  template: `
    <div class="budget-page">
      <!-- Page Header -->
      <div class="page-header">
        <div class="header-content">
          <div class="header-title-box">
            <h1><i class="fa-solid fa-wallet gold-icon"></i> {{ 'budget.title' | translate }}</h1>
            <p class="subtitle">{{ 'budget.subtitle' | translate }}</p>
          </div>
          <div class="header-actions no-print">
            <button class="btn btn-outline" (click)="toggleCurrency()">
              <i class="fa-solid fa-arrow-right-arrow-left"></i>
              <span>{{ 'budget.currency_label' | translate }} <strong>{{ budgetService.displayCurrency() }}</strong></span>
            </button>
            <button class="btn btn-secondary" (click)="exportCSV()">
              <i class="fa-solid fa-file-csv"></i>
              <span>{{ 'common.export_csv' | translate }}</span>
            </button>
            <button class="btn btn-secondary" (click)="printReport()">
              <i class="fa-solid fa-print"></i>
              <span>{{ 'common.print' | translate }}</span>
            </button>
            <button class="btn btn-primary" (click)="openAddModal()">
              <i class="fa-solid fa-plus"></i>
              <span>{{ 'budget.add_expense' | translate }}</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Financial Metrics Summary Cards -->
      <div class="summary-grid">
        <!-- Allocated Budget -->
        <div class="stat-card">
          <div class="stat-icon-wrapper gold">
            <i class="fa-solid fa-sack-dollar"></i>
          </div>
          <div class="stat-info">
            <span class="stat-label">{{ 'budget.total_budget' | translate }}</span>
            <span class="stat-value gold-text">{{ formatMoney(budgetService.totalAllocated()) }}</span>
            <span class="stat-sub">{{ 'budget.total_budget_sub' | translate }}</span>
          </div>
        </div>

        <!-- Estimated -->
        <div class="stat-card">
          <div class="stat-icon-wrapper blue">
            <i class="fa-solid fa-calculator"></i>
          </div>
          <div class="stat-info">
            <span class="stat-label">{{ 'budget.estimated' | translate }}</span>
            <span class="stat-value">{{ formatMoney(budgetService.totalEstimated()) }}</span>
            <span class="stat-sub">{{ budgetService.items().length }} {{ 'budget.items_count' | translate }}</span>
          </div>
        </div>

        <!-- Actual Spent -->
        <div class="stat-card">
          <div class="stat-icon-wrapper purple">
            <i class="fa-solid fa-receipt"></i>
          </div>
          <div class="stat-info">
            <span class="stat-label">{{ 'budget.actual_spent' | translate }}</span>
            <span class="stat-value">{{ formatMoney(budgetService.totalActual()) }}</span>
            <span class="stat-sub">
              {{ budgetService.utilizationRate() }}% {{ 'budget.utilization' | translate }}
            </span>
          </div>
        </div>

        <!-- Total Paid -->
        <div class="stat-card">
          <div class="stat-icon-wrapper green">
            <i class="fa-solid fa-circle-check"></i>
          </div>
          <div class="stat-info">
            <span class="stat-label">{{ 'budget.total_paid' | translate }}</span>
            <span class="stat-value text-green">{{ formatMoney(budgetService.totalPaid()) }}</span>
            <span class="stat-sub">{{ 'budget.paid_sub' | translate }}</span>
          </div>
        </div>

        <!-- Remaining Due -->
        <div class="stat-card">
          <div class="stat-icon-wrapper red">
            <i class="fa-solid fa-clock-rotate-left"></i>
          </div>
          <div class="stat-info">
            <span class="stat-label">{{ 'budget.remaining_due' | translate }}</span>
            <span class="stat-value text-red">{{ formatMoney(budgetService.totalDue()) }}</span>
            <span class="stat-sub">{{ 'budget.remaining_due_sub' | translate }}</span>
          </div>
        </div>

        <!-- Remaining Balance -->
        <div class="stat-card">
          <div class="stat-icon-wrapper" [ngClass]="budgetService.remainingBudget() >= 0 ? 'emerald' : 'rose'">
            <i class="fa-solid" [ngClass]="budgetService.remainingBudget() >= 0 ? 'fa-piggy-bank' : 'fa-triangle-exclamation'"></i>
          </div>
          <div class="stat-info">
            <span class="stat-label">{{ 'edash.kpi_remaining' | translate }}</span>
            <span class="stat-value" [ngClass]="budgetService.remainingBudget() >= 0 ? 'text-green' : 'text-red'">
              {{ formatMoney(budgetService.remainingBudget()) }}
            </span>
            <span class="stat-sub">{{ budgetService.remainingBudget() >= 0 ? ('common.all' | translate) : ('budget.remaining_due' | translate) }}</span>
          </div>
        </div>
      </div>

      <!-- Budget Progress Bar -->
      <div class="progress-box glass-card">
        <div class="progress-label-row">
          <span class="progress-title">
            <i class="fa-solid fa-chart-line gold-icon"></i> {{ 'budget.actual_spent' | translate }}
          </span>
          <span class="progress-ratio">
            {{ formatMoney(budgetService.totalActual()) }} / {{ formatMoney(budgetService.totalAllocated()) }}
            ({{ budgetService.utilizationRate() }}%)
          </span>
        </div>
        <div class="progress-track">
          <div class="progress-fill"
               [style.width.%]="budgetService.utilizationRate()"
               [ngClass]="{
                 'fill-green': budgetService.utilizationRate() <= 85,
                 'fill-amber': budgetService.utilizationRate() > 85 && budgetService.utilizationRate() <= 100,
                 'fill-red': budgetService.utilizationRate() > 100
               }">
          </div>
        </div>
      </div>

      <!-- Category Filter Tabs -->
      <div class="category-tabs-container no-print">
        <div class="category-tabs">
          <button class="tab-btn" [class.active]="selectedCategory() === 'all'" (click)="selectedCategory.set('all')">
            <i class="fa-solid fa-list-check"></i>
            <span>{{ 'budget.filter_all' | translate }} ({{ budgetService.items().length }})</span>
          </button>
          @for (cat of budgetService.categories(); track cat.id) {
            <button class="tab-btn" [class.active]="selectedCategory() === cat.id" (click)="selectedCategory.set(cat.id)">
              <i class="fa-solid" [ngClass]="cat.icon" [style.color]="cat.color"></i>
              <span>{{ translationService.isEnglish() ? cat.nameEn : cat.nameKm }}</span>
              <span class="cat-count">({{ getCategoryItemCount(cat.id) }})</span>
            </button>
          }
        </div>
      </div>

      <!-- Expenses Table View -->
      <div class="table-card glass-card">
        <div class="table-header-row">
          <h2>
            <i class="fa-solid fa-table-list gold-icon"></i>
            {{ 'budget.categories_title' | translate }}
          </h2>
          <div class="table-search-box no-print">
            <i class="fa-solid fa-magnifying-glass"></i>
            <input type="text" [(ngModel)]="searchQuery" [placeholder]="'budget.search_ph' | translate" />
          </div>
        </div>

        <div class="table-responsive">
          <table class="budget-table">
            <thead>
              <tr>
                <th>{{ 'budget.th_item' | translate }}</th>
                <th>{{ 'budget.th_category' | translate }}</th>
                <th>{{ 'budget.th_estimated' | translate }}</th>
                <th>{{ 'budget.th_actual' | translate }}</th>
                <th>{{ 'budget.th_paid' | translate }}</th>
                <th>{{ 'budget.th_due' | translate }}</th>
                <th>{{ 'budget.th_status' | translate }}</th>
                <th>{{ 'plan.tab_vendors' | translate }}</th>
                <th class="no-print">{{ 'common.actions' | translate }}</th>
              </tr>
            </thead>
            <tbody>
              @for (item of filteredItems(); track item.id) {
                <tr>
                  <td>
                    <div class="item-title-box">
                      <strong class="item-km">{{ translationService.isEnglish() ? item.titleEn : item.titleKm }}</strong>
                    </div>
                  </td>
                  <td>
                    <span class="category-pill" [style.border-color]="getCategoryColor(item.categoryId)">
                      <i class="fa-solid" [ngClass]="getCategoryIcon(item.categoryId)" [style.color]="getCategoryColor(item.categoryId)"></i>
                      {{ getCategoryName(item.categoryId) }}
                    </span>
                  </td>
                  <td>{{ formatMoney(item.estimatedUSD) }}</td>
                  <td class="font-bold">{{ formatMoney(item.actualUSD) }}</td>
                  <td class="text-green">{{ formatMoney(item.paidUSD) }}</td>
                  <td [class.text-red]="(item.actualUSD - item.paidUSD) > 0">
                    {{ formatMoney(Math.max(0, item.actualUSD - item.paidUSD)) }}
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
                  <td>
                    <span class="vendor-text">{{ item.vendor || '—' }}</span>
                  </td>
                  <td class="no-print">
                    <div class="actions-cell">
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
                  <td colspan="9" class="empty-cell">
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
          </table>
        </div>
      </div>
    </div>

    <!-- Add / Edit Modal -->
    @if (isModalOpen()) {
      <div class="modal-overlay" (click)="closeModal()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>
              <i class="fa-solid" [ngClass]="isEditing() ? 'fa-pen-to-square' : 'fa-plus'"></i>
              {{ isEditing() ? ('budget.modal_edit_title' | translate) : ('budget.modal_add_title' | translate) }}
            </h3>
            <button class="close-btn" (click)="closeModal()">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
          <div class="modal-body">
            <div class="form-group">
              <label>{{ 'budget.field_name' | translate }}</label>
              <input type="text" [(ngModel)]="formData.titleKm" placeholder="ឧ. ឈុតកូនកំលោះកូនក្រមុំ" required />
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
                <label>{{ 'budget.field_estimated' | translate }}</label>
                <input type="number" [(ngModel)]="formData.estimatedUSD" min="0" step="10" />
              </div>
              <div class="form-group">
                <label>{{ 'budget.field_actual' | translate }}</label>
                <input type="number" [(ngModel)]="formData.actualUSD" min="0" step="10" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>{{ 'budget.field_paid' | translate }}</label>
                <input type="number" [(ngModel)]="formData.paidUSD" min="0" step="10" />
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
                <label>{{ 'common.date' | translate }}</label>
                <input type="date" [(ngModel)]="formData.dueDate" />
              </div>
            </div>
            <div class="form-group">
              <label>{{ 'budget.field_notes' | translate }}</label>
              <textarea [(ngModel)]="formData.notes" rows="2"></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="closeModal()">{{ 'common.cancel' | translate }}</button>
            <button class="btn btn-primary" (click)="saveItem()">
              <i class="fa-solid fa-floppy-disk"></i> {{ 'common.save' | translate }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .budget-page {
      width: 100%;
      max-width: 1560px;
      margin: 0;
      padding: 24px 32px 64px;
    }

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

    .header-title-box h1 {
      font-size: 1.65rem;
      color: #380710;
      display: flex;
      align-items: center;
      gap: 12px;
      line-height: 1.25;
    }

    .subtitle {
      color: #64748b;
      font-size: 0.95rem;
      margin-top: 4px;
    }

    .gold-icon {
      color: #f5b80f;
    }

    .header-actions {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    /* Summary Grid */
    .summary-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr));
      gap: 16px;
      margin-bottom: 24px;
    }

    .stat-card {
      background: #ffffff;
      border: 1px solid rgba(245, 184, 15, 0.3);
      border-radius: var(--radius-md);
      padding: 16px;
      display: flex;
      align-items: center;
      gap: 14px;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.05);
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }

    .stat-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
    }

    .stat-icon-wrapper {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.3rem;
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
      overflow: hidden;
    }

    .stat-label {
      font-size: 0.8rem;
      color: #64748b;
      font-weight: 500;
    }

    .stat-value {
      font-size: 1.25rem;
      font-weight: 700;
      color: #0f172a;
      line-height: 1.2;
      margin: 2px 0;
      white-space: nowrap;
    }

    .stat-sub {
      font-size: 0.72rem;
      color: #94a3b8;
    }

    .gold-text { color: #d97706; }
    .text-green { color: #16a34a; }
    .text-red { color: #dc2626; }

    /* Progress Box */
    .progress-box {
      padding: 16px 20px;
      margin-bottom: 24px;
    }

    .progress-label-row {
      display: flex;
      justify-content: space-between;
      font-size: 0.95rem;
      font-weight: 600;
      margin-bottom: 8px;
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

    /* Category Tabs */
    .category-tabs-container {
      margin-bottom: 20px;
      overflow-x: auto;
      padding-bottom: 6px;
    }

    .category-tabs {
      display: flex;
      gap: 8px;
      white-space: nowrap;
    }

    .tab-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 16px;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: var(--radius-full);
      font-size: 0.85rem;
      font-weight: 600;
      color: #475569;
      transition: all 0.2s ease;
    }

    .tab-btn:hover {
      background: #f1f5f9;
      border-color: #cbd5e1;
    }

    .tab-btn.active {
      background: #380710;
      color: #f5b80f;
      border-color: #380710;
      box-shadow: 0 4px 12px rgba(56, 7, 16, 0.25);
    }

    .cat-count {
      opacity: 0.75;
      font-size: 0.75rem;
    }

    /* Table Card */
    .table-card {
      padding: 20px;
      overflow: hidden;
    }

    .table-header-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 16px;
      margin-bottom: 16px;
    }

    .table-header-row h2 {
      font-size: 1.25rem;
      color: #1e293b;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .table-search-box {
      display: flex;
      align-items: center;
      gap: 8px;
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      border-radius: var(--radius-sm);
      padding: 8px 14px;
      min-width: 280px;
    }

    .table-search-box input {
      border: none;
      background: transparent;
      outline: none;
      width: 100%;
      font-size: 0.9rem;
    }

    .table-responsive {
      overflow-x: auto;
    }

    .budget-table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
      font-size: 0.9rem;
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

    .item-title-box {
      display: flex;
      flex-direction: column;
    }

    .item-km {
      color: #0f172a;
      font-size: 0.95rem;
    }

    .item-en {
      color: #64748b;
      font-size: 0.8rem;
    }

    .category-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border: 1px solid;
      border-radius: 999px;
      font-size: 0.8rem;
      background: #ffffff;
      white-space: nowrap;
    }

    .actions-cell {
      display: flex;
      gap: 6px;
    }

    .icon-btn {
      width: 32px;
      height: 32px;
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.85rem;
      transition: all 0.15s ease;
    }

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

    .empty-state {
      text-align: center;
      padding: 40px 20px;
      color: #94a3b8;
    }

    .empty-state i {
      font-size: 2.5rem;
      margin-bottom: 12px;
      opacity: 0.6;
    }

    /* Form Styles in Modal */
    .modal-header {
      padding: 16px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid #e2e8f0;
      background: #fafaf9;
    }

    .close-btn {
      font-size: 1.2rem;
      color: #64748b;
    }

    .modal-body {
      padding: 20px;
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
      font-size: 0.85rem;
      font-weight: 600;
      color: #334155;
    }

    .form-group input, .form-group select, .form-group textarea {
      padding: 9px 12px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font-size: 0.9rem;
      outline: none;
    }

    .form-group input:focus, .form-group select:focus, .form-group textarea:focus {
      border-color: #f5b80f;
      box-shadow: 0 0 0 3px rgba(245, 184, 15, 0.2);
    }

    .form-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }

    .modal-footer {
      padding: 14px 20px;
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      border-top: 1px solid #e2e8f0;
      background: #fafaf9;
    }

    @media (max-width: 768px) {
      .budget-page {
        padding: 20px 14px 60px;
      }
      .header-content {
        flex-direction: column;
        align-items: stretch;
        gap: 16px;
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
        font-size: 0.82rem;
      }
      .header-actions .btn-primary {
        flex: 1 1 100%;
      }
      .summary-grid {
        grid-template-columns: 1fr 1fr;
        gap: 12px;
      }
      .progress-label-row {
        flex-direction: column;
        gap: 4px;
        font-size: 0.85rem;
      }
      .table-header-row {
        flex-direction: column;
        align-items: stretch;
      }
      .table-search-box {
        min-width: 0;
        width: 100%;
      }
      .form-row {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 480px) {
      .summary-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class BudgetComponent {
  readonly budgetService = inject(BudgetService);
  readonly translationService = inject(TranslationService);
  readonly Math = Math;

  readonly selectedCategory = signal<string>('all');
  searchQuery = '';

  readonly isModalOpen = signal<boolean>(false);
  readonly isEditing = signal<boolean>(false);
  editingId: string | null = null;

  formData: {
    titleKm: string;
    titleEn: string;
    categoryId: string;
    estimatedUSD: number;
    actualUSD: number;
    paidUSD: number;
    status: PaymentStatus;
    vendor: string;
    dueDate: string;
    notes: string;
  } = this.getEmptyFormData();

  readonly filteredItems = computed(() => {
    let list = this.budgetService.items();
    const cat = this.selectedCategory();
    if (cat !== 'all') {
      list = list.filter(item => item.categoryId === cat);
    }

    const query = this.searchQuery.trim().toLowerCase();
    if (query) {
      list = list.filter(item =>
        item.titleKm.toLowerCase().includes(query) ||
        item.titleEn.toLowerCase().includes(query) ||
        (item.vendor && item.vendor.toLowerCase().includes(query))
      );
    }
    return list;
  });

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

  formatMoney(amountUSD: number): string {
    return this.budgetService.formatMoney(amountUSD);
  }

  toggleCurrency(): void {
    this.budgetService.toggleCurrency();
  }

  exportCSV(): void {
    this.budgetService.exportCSV();
  }

  printReport(): void {
    window.print();
  }

  openAddModal(): void {
    this.formData = this.getEmptyFormData();
    this.isEditing.set(false);
    this.editingId = null;
    this.isModalOpen.set(true);
  }

  openEditModal(item: BudgetItem): void {
    this.formData = {
      titleKm: item.titleKm,
      titleEn: item.titleEn,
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
    this.isModalOpen.set(true);
  }

  closeModal(): void {
    this.isModalOpen.set(false);
  }

  saveItem(): void {
    if (!this.formData.titleKm.trim()) {
      alert('សូមបញ្ចូលឈ្មោះមុខចំណាយជាភាសាខ្មែរ');
      return;
    }

    if (this.isEditing() && this.editingId) {
      this.budgetService.updateItem({
        ...this.formData,
        id: this.editingId
      });
    } else {
      this.budgetService.addItem(this.formData);
    }
    this.closeModal();
  }

  deleteItem(id: string): void {
    if (confirm('តើអ្នកប្រាកដជាចង់លុបមុខចំណាយនេះមែនទេ?')) {
      this.budgetService.deleteItem(id);
    }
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
