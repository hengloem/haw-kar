import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { GasApiService } from '../../core/services/gas-api.service';
import { QrGeneratorService, BatchProgress } from '../../core/services/qr-generator.service';
import { TranslationService, TranslatePipe } from '../../core/services/translation.service';
import { PlanService } from '../../core/services/plan.service';
import { Guest } from '../../core/models/guest.model';
import { exportXlsx } from '../../core/utils/xlsx-export';
import { readXlsxRows } from '../../core/utils/xlsx-import';
import { SearchableSelectDirective } from '../../core/directives/searchable-select.directive';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TranslatePipe, SearchableSelectDirective],
  template: `
    <div class="dashboard-page">
      <!-- 1. Header & Event Information -->
      <header class="dash-header no-print">
        <div class="header-left">
          <div class="title-with-badge">
            <h1><i class="fa-solid fa-users-viewfinder gold-icon"></i> {{ 'dash.title' | translate }}</h1>
            <span class="event-pill">
              <i class="fa-solid fa-ring"></i> {{ activePlan().title }}
            </span>
          </div>
          <p class="subtitle">
            {{ 'dash.subtitle' | translate }} &bull;
            <strong>{{ activePlan().groomName }} &amp; {{ activePlan().brideName }}</strong> ({{ activePlan().date }})
          </p>
        </div>

        <div class="header-actions">
          <button class="btn btn-primary" (click)="openAddGuestModal()">
            <i class="fa-solid fa-user-plus"></i> {{ 'dash.add_guest' | translate }}
          </button>
          <button class="btn btn-secondary" (click)="openImportModal()">
            <i class="fa-solid fa-file-import"></i> {{ 'dash.btn_import_csv' | translate }}
          </button>
          <button class="btn btn-outline" (click)="exportExcel()">
            <i class="fa-solid fa-file-excel"></i> {{ 'dash.btn_export_csv' | translate }}
          </button>
          <button class="btn btn-outline" (click)="printGuestList()">
            <i class="fa-solid fa-print"></i> {{ 'dash.btn_print_list' | translate }}
          </button>
          <button class="btn btn-icon" (click)="refreshGuests()" [title]="'dash.refresh' | translate">
            <i class="fa-solid fa-arrows-rotate" [class.fa-spin]="isLoading()"></i>
          </button>
        </div>
      </header>

      <!-- 2. KPI Summary Cards -->
      <section class="kpi-grid no-print">
        <div class="kpi-card glass-card">
          <div class="kpi-icon-box gold">
            <i class="fa-solid fa-users"></i>
          </div>
          <div class="kpi-content">
            <span class="kpi-label">{{ 'dash.total_guests' | translate }}</span>
            <div class="kpi-value-row">
              <h3 class="kpi-value">{{ guests().length }}</h3>
              <span class="kpi-sub">{{ totalPax() }} Pax</span>
            </div>
          </div>
        </div>

        <div class="kpi-card glass-card">
          <div class="kpi-icon-box green">
            <i class="fa-solid fa-circle-check"></i>
          </div>
          <div class="kpi-content">
            <span class="kpi-label">{{ 'dash.kpi_attending' | translate }}</span>
            <div class="kpi-value-row">
              <h3 class="kpi-value text-green">{{ confirmedCount() }}</h3>
              <span class="kpi-badge badge-green">{{ confirmedPax() }} Pax</span>
            </div>
            <span class="kpi-hint">{{ confirmedPercentage() }}% {{ 'dash.rsvp_yes' | translate }}</span>
          </div>
        </div>

        <div class="kpi-card glass-card">
          <div class="kpi-icon-box amber">
            <i class="fa-solid fa-clock"></i>
          </div>
          <div class="kpi-content">
            <span class="kpi-label">{{ 'dash.kpi_pending' | translate }}</span>
            <div class="kpi-value-row">
              <h3 class="kpi-value text-amber">{{ pendingCount() }}</h3>
              <span class="kpi-sub">{{ pendingPax() }} Pax</span>
            </div>
          </div>
        </div>

        <div class="kpi-card glass-card">
          <div class="kpi-icon-box red">
            <i class="fa-solid fa-circle-xmark"></i>
          </div>
          <div class="kpi-content">
            <span class="kpi-label">{{ 'dash.kpi_declined' | translate }}</span>
            <div class="kpi-value-row">
              <h3 class="kpi-value text-red">{{ declinedCount() }}</h3>
            </div>
          </div>
        </div>

        <div class="kpi-card glass-card">
          <div class="kpi-icon-box blue">
            <i class="fa-solid fa-paper-plane"></i>
          </div>
          <div class="kpi-content">
            <span class="kpi-label">{{ 'dash.kpi_delivery_rate' | translate }}</span>
            <div class="kpi-value-row">
              <h3 class="kpi-value text-blue">{{ invitedCount() }} / {{ guests().length }}</h3>
              <span class="kpi-badge badge-blue">{{ invitedPercentage() }}%</span>
            </div>
          </div>
        </div>

        <div class="kpi-card glass-card">
          <div class="kpi-icon-box purple">
            <i class="fa-solid fa-qrcode"></i>
          </div>
          <div class="kpi-content">
            <span class="kpi-label">{{ 'dash.kpi_qr_ready' | translate }}</span>
            <div class="kpi-value-row">
              <h3 class="kpi-value text-purple">{{ processedCount() }}</h3>
              <span class="kpi-sub">{{ processedPercentage() }}%</span>
            </div>
          </div>
        </div>
      </section>

      <!-- 3. Side & Seating Breakdown Bar -->
      <section class="breakdown-bar-card glass-card no-print">
        <div class="distribution-header">
          <div class="dist-stat">
            <span class="dist-dot groom"></span>
            <strong>{{ 'dash.distribution_groom' | translate }}:</strong>
            <span>{{ groomSideCount() }} {{ 'edash.kpi_guests_unit' | translate }} ({{ groomSidePax() }} Pax)</span>
          </div>
          <div class="dist-stat">
            <span class="dist-dot bride"></span>
            <strong>{{ 'dash.distribution_bride' | translate }}:</strong>
            <span>{{ brideSideCount() }} {{ 'edash.kpi_guests_unit' | translate }} ({{ brideSidePax() }} Pax)</span>
          </div>
          <div class="dist-stat">
            <span class="dist-dot mutual"></span>
            <strong>{{ 'dash.distribution_mutual' | translate }}:</strong>
            <span>{{ mutualSideCount() }} {{ 'edash.kpi_guests_unit' | translate }} ({{ mutualSidePax() }} Pax)</span>
          </div>
          <div class="dist-stat tables">
            <i class="fa-solid fa-chair text-gold"></i>
            <strong>{{ 'dash.table_assigned_count' | translate }}:</strong>
            <span>{{ assignedTablesCount() }} {{ 'common.tables_unit' | translate }}</span>
          </div>
        </div>
        <div class="multi-progress-track">
          <div class="track-fill groom-fill" [style.width.%]="groomPercentage()" [title]="'dash.side_groom' | translate"></div>
          <div class="track-fill bride-fill" [style.width.%]="bridePercentage()" [title]="'dash.side_bride' | translate"></div>
          <div class="track-fill mutual-fill" [style.width.%]="mutualPercentage()" [title]="'dash.side_mutual' | translate"></div>
        </div>
      </section>

      <!-- 4. Main Split Content (Left Preview & Template, Right Management Table) -->
      <div class="split-layout no-print">
        <!-- LEFT PANEL: Preview Card & Quick Actions -->
        <aside class="left-panel">
          <!-- Live Preview Card -->
          <div class="preview-card glass-card">
            <div class="panel-header">
              <h2><i class="fa-solid fa-eye gold-icon"></i> {{ 'dash.preview_title' | translate }}</h2>
              <span class="dim-badge">857 × 450px</span>
            </div>

            <div class="preview-frame-wrapper">
              <div class="invitation-preview-card" id="invitationCard">
                <img src="assets/images/qr-code-cover.png" alt="Card Background" class="card-bg" />
                <div class="preview-guest-overlay">
                  <span class="preview-guest-text">{{ currentGuestName() }}</span>
                </div>
                <div class="preview-qr-box">
                  <canvas id="previewQrCanvas"></canvas>
                </div>
              </div>
            </div>

            <!-- Current Guest Meta Info -->
            <div class="current-meta-grid">
              <div class="meta-item">
                <span class="meta-label">{{ 'dash.current_guest' | translate }}</span>
                <strong class="meta-val">{{ currentGuestName() }}</strong>
              </div>
              <div class="meta-item">
                <span class="meta-label">{{ 'dash.guest_id' | translate }}</span>
                <span class="meta-val">#{{ currentGuest() ? currentGuest()!.gid : '—' }}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">{{ 'dash.rsvp_status' | translate }}</span>
                @if (currentGuest()) {
                  <span class="badge" [ngClass]="getRSVPClass(currentGuest()!.rsvp)">
                    {{ getRSVPText(currentGuest()!.rsvp) }}
                    @if (currentGuest()!.pax) { ({{ currentGuest()!.pax }} Pax) }
                  </span>
                } @else {
                  <span class="meta-val">—</span>
                }
              </div>
              <div class="meta-item">
                <span class="meta-label">{{ 'dash.th_table' | translate }} / {{ 'dash.th_side' | translate }}</span>
                @if (currentGuest()) {
                  <span class="meta-val">
                    {{ currentGuest()!.tableId || '—' }} &bull;
                    <span class="badge-side-mini" [ngClass]="currentGuest()!.side || 'groom'">
                      {{ getSideLabel(currentGuest()!.side) }}
                    </span>
                  </span>
                } @else {
                  <span class="meta-val">—</span>
                }
              </div>
            </div>

            <!-- Action Buttons for Current Guest -->
            <div class="panel-actions-row">
              <button class="btn btn-primary" (click)="downloadCurrent()" [disabled]="isDownloading() || !currentGuest()">
                <i class="fa-solid fa-download"></i> {{ 'dash.download_png' | translate }}
              </button>
              <button class="btn btn-secondary" (click)="openShareModal(currentGuest()!)" [disabled]="!currentGuest()">
                <i class="fa-solid fa-share-nodes"></i> {{ 'dash.share_title' | translate }}
              </button>
              <button class="btn btn-outline" (click)="downloadAll()" [disabled]="isDownloading() || guests().length === 0">
                <i class="fa-solid fa-file-zipper"></i> {{ 'dash.download_zip' | translate }}
              </button>
            </div>
          </div>

          <!-- Automated Message Template Editor -->
          <div class="template-card glass-card">
            <div class="panel-header">
              <h2><i class="fa-solid fa-envelope-open-text gold-icon"></i> {{ 'dash.template_title' | translate }}</h2>
            </div>
            <div class="template-body">
              <div class="template-toolbar">
                <button class="btn btn-sm btn-outline" (click)="copyMessageToSelected()" [disabled]="selectedGuests().size === 0">
                  <i class="fa-solid fa-copy"></i> {{ 'dash.copy_selected' | translate }} ({{ selectedGuests().size }})
                </button>
                <button class="btn btn-sm btn-primary" (click)="syncMessagesToSheet()" [disabled]="selectedGuests().size === 0">
                  <i class="fa-solid fa-cloud-arrow-up"></i> {{ 'dash.save_to_sheet' | translate }} ({{ selectedGuests().size }})
                </button>
                <button class="btn btn-sm btn-secondary" (click)="loadDefaultTemplate()">
                  <i class="fa-solid fa-rotate-left"></i> {{ 'dash.load_default' | translate }}
                </button>
              </div>
              <textarea [(ngModel)]="messageTemplate" rows="5" class="template-textarea" [placeholder]="'dash.template_ph' | translate"></textarea>
              <div class="template-footer">
                <small class="hint-text">
                  <i class="fa-solid fa-circle-info"></i> {{ 'dash.template_hint' | translate }}
                  <code>{{ '{title}' }}</code>, <code>{{ '{name}' }}</code>, <code>{{ '{table}' }}</code>, <code>{{ '{link}' }}</code>
                </small>
                <button class="btn btn-sm btn-primary" (click)="saveTemplateToSheet()">
                  <i class="fa-solid fa-floppy-disk"></i> {{ 'common.save' | translate }}
                </button>
              </div>
            </div>
          </div>
        </aside>

        <!-- RIGHT PANEL: Guest Table, Multi-Filters & Batch Controls -->
        <main class="right-panel">
          <div class="guest-card glass-card">
            <!-- Filter & Search Toolbar -->
            <div class="table-top-bar">
              <div class="search-input-wrapper">
                <i class="fa-solid fa-magnifying-glass"></i>
                <input
                  type="text"
                  [(ngModel)]="searchTerm"
                  [placeholder]="'dash.search_ph' | translate"
                  (keyup)="onSearchChange()"
                />
                @if (searchTerm) {
                  <button class="clear-search-btn" (click)="searchTerm = ''; onSearchChange()">
                    <i class="fa-solid fa-xmark"></i>
                  </button>
                }
              </div>

              <div class="filter-controls-row">
                <!-- RSVP Filter -->
                <select class="filter-select" [(ngModel)]="filterRSVP" (change)="onFilterChange()">
                  <option value="all">{{ 'dash.filter_all_rsvp' | translate }}</option>
                  <option value="yes">{{ 'dash.filter_attending' | translate }}</option>
                  <option value="pending">{{ 'dash.filter_pending' | translate }}</option>
                  <option value="no">{{ 'dash.filter_declined' | translate }}</option>
                </select>

                <!-- Side Filter -->
                <select class="filter-select" [(ngModel)]="filterSide" (change)="onFilterChange()">
                  <option value="all">{{ 'dash.filter_all_sides' | translate }}</option>
                  <option value="groom">{{ 'dash.filter_groom' | translate }}</option>
                  <option value="bride">{{ 'dash.filter_bride' | translate }}</option>
                  <option value="mutual">{{ 'dash.filter_mutual' | translate }}</option>
                </select>

                <!-- Delivery Filter -->
                <select class="filter-select" [(ngModel)]="filterStatus" (change)="onFilterChange()">
                  <option value="all">{{ 'dash.filter_all_status' | translate }}</option>
                  <option value="sent">{{ 'dash.filter_sent' | translate }}</option>
                  <option value="unsent">{{ 'dash.filter_unsent' | translate }}</option>
                </select>

                <!-- Table Filter -->
                <select class="filter-select" [(ngModel)]="filterTable" (change)="onFilterChange()">
                  <option value="all">{{ 'dash.filter_all_tables' | translate }}</option>
                  @for (tbl of uniqueTables(); track tbl) {
                    <option [value]="tbl">{{ tbl }}</option>
                  }
                  <option value="unassigned">{{ 'dash.filter_no_table' | translate }}</option>
                </select>

                <!-- Sort By -->
                <select class="filter-select sort-select" [(ngModel)]="sortBy" (change)="onSortChange()">
                  <option value="id_asc">{{ 'dash.sort_id_asc' | translate }}</option>
                  <option value="id_desc">{{ 'dash.sort_id_desc' | translate }}</option>
                  <option value="name_asc">{{ 'dash.sort_name_asc' | translate }}</option>
                  <option value="pax_desc">{{ 'dash.sort_pax_desc' | translate }}</option>
                </select>
              </div>
            </div>

            <!-- Batch Action Bar (Sticky or Active when guests are selected) -->
            @if (selectedGuests().size > 0) {
              <div class="batch-action-bar">
                <div class="batch-left">
                  <span class="selected-pill">
                    <i class="fa-solid fa-circle-check"></i> {{ selectedGuests().size }} {{ 'dash.all_selected' | translate }}
                  </span>
                  <button class="btn btn-xs btn-outline" (click)="clearSelection()">
                    {{ 'dash.clear_selection' | translate }}
                  </button>
                </div>
                <div class="batch-right">
                  <button class="btn btn-xs btn-outline" (click)="batchMarkSent(true)">
                    <i class="fa-solid fa-paper-plane text-green"></i> {{ 'dash.batch_mark_sent' | translate }}
                  </button>
                  <button class="btn btn-xs btn-outline" (click)="batchMarkSent(false)">
                    <i class="fa-solid fa-envelope text-amber"></i> {{ 'dash.batch_mark_unsent' | translate }}
                  </button>
                  <button class="btn btn-xs btn-outline" (click)="promptBatchAssignTable()">
                    <i class="fa-solid fa-chair text-blue"></i> {{ 'dash.batch_assign_table' | translate }}
                  </button>
                  <button class="btn btn-xs btn-outline" (click)="promptBatchAssignSide()">
                    <i class="fa-solid fa-people-arrows text-purple"></i> {{ 'dash.batch_assign_side' | translate }}
                  </button>
                  <button class="btn btn-xs btn-danger" (click)="confirmBatchDelete()">
                    <i class="fa-solid fa-trash-can"></i> {{ 'dash.batch_delete' | translate }}
                  </button>
                </div>
              </div>
            }

            <!-- Responsive Table -->
            <div class="table-responsive">
              <table class="guest-table">
                <thead>
                  <tr>
                    <th class="col-check">
                      <input type="checkbox" [checked]="isAllSelected()" (change)="toggleSelectAll()" />
                    </th>
                    <th class="col-num">#</th>
                    <th>{{ 'dash.th_name' | translate }}</th>
                    <th>{{ 'dash.th_side' | translate }}</th>
                    <th>{{ 'dash.th_table' | translate }}</th>
                    <th>{{ 'dash.th_pax' | translate }}</th>
                    <th>{{ 'dash.th_qr' | translate }}</th>
                    <th>{{ 'dash.th_rsvp' | translate }}</th>
                    <th class="text-right">{{ 'dash.th_actions' | translate }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (guest of pagedGuests(); track guest.gid) {
                    <tr
                      [class.selected]="selectedGuests().has(guest.gid)"
                      [class.active-preview]="currentGuest() && currentGuest()!.gid === guest.gid"
                      (click)="selectGuestForPreview(guest)"
                    >
                      <td class="col-check" (click)="$event.stopPropagation()">
                        <input
                          type="checkbox"
                          [checked]="selectedGuests().has(guest.gid)"
                          (change)="toggleGuestSelect(guest.gid)"
                        />
                      </td>
                      <td class="col-num">#{{ guest.gid }}</td>
                      <td>
                        <div class="guest-name-cell">
                          <strong class="g-name">{{ qrService.getFullName(guest) }}</strong>
                          <div class="guest-sub-meta">
                            @if (guest.phone) {
                              <small class="g-phone"><i class="fa-solid fa-phone"></i> {{ guest.phone }}</small>
                            }
                            @if (guest.opened_at) {
                              <small class="g-opened text-green"><i class="fa-regular fa-envelope-open"></i> {{ 'dash.opened_inv' | translate }}</small>
                            }
                            <!-- Sent Status Pill -->
                            @if (guest.is_invited === 'yes') {
                              <span
                                class="badge badge-invited"
                                (click)="toggleInvited(guest); $event.stopPropagation()"
                                [title]="'dash.sent' | translate"
                              >
                                <i class="fa-solid fa-paper-plane"></i> {{ 'dash.sent' | translate }}
                              </span>
                            } @else {
                              <span
                                class="badge badge-not-invited"
                                (click)="toggleInvited(guest); $event.stopPropagation()"
                                [title]="'dash.not_sent' | translate"
                              >
                                <i class="fa-regular fa-paper-plane"></i> {{ 'dash.not_sent' | translate }}
                              </span>
                            }
                          </div>
                          @if (guest.note) {
                            <small class="g-wish"><i class="fa-solid fa-heart text-red"></i> "{{ guest.note }}"</small>
                          }
                        </div>
                      </td>
                      <td>
                        <span class="badge-side" [ngClass]="guest.side || 'groom'">
                          {{ getSideLabel(guest.side) }}
                        </span>
                      </td>
                      <td>
                        @if (guest.tableId) {
                          <span class="badge-table"><i class="fa-solid fa-chair"></i> {{ guest.tableId }}</span>
                        } @else {
                          <span class="badge-table-empty">—</span>
                        }
                      </td>
                      <td>
                        <span class="badge-pax">
                          <i class="fa-solid fa-user-group"></i> {{ guest.pax || 1 }}
                        </span>
                      </td>
                      <td>
                        <span class="badge" [ngClass]="guest.qr_generated === 'yes' || guest.generated ? 'badge-success' : 'badge-warning'">
                          <i class="fa-solid" [ngClass]="guest.qr_generated === 'yes' || guest.generated ? 'fa-circle-check' : 'fa-clock'"></i>
                          {{ (guest.qr_generated === 'yes' || guest.generated) ? ('dash.qr_generated' | translate) : ('dash.qr_pending' | translate) }}
                        </span>
                      </td>
                      <td>
                        <span
                          class="badge cursor-pointer"
                          [ngClass]="getRSVPClass(guest.rsvp)"
                          (click)="quickToggleRSVP(guest); $event.stopPropagation()"
                          title="Click to toggle RSVP"
                        >
                          <i class="fa-solid" [ngClass]="getRSVPIcon(guest.rsvp)"></i>
                          {{ getRSVPText(guest.rsvp) }}
                        </span>
                      </td>
                      <td class="text-right" (click)="$event.stopPropagation()">
                        <div class="actions-group">
                          <button class="btn-action share" [title]="'dash.share_title' | translate" (click)="openShareModal(guest)">
                            <i class="fa-solid fa-share-nodes"></i>
                          </button>
                          <button class="btn-action edit" [title]="'common.edit' | translate" (click)="openEditGuestModal(guest)">
                            <i class="fa-solid fa-pen-to-square"></i>
                          </button>
                          <button class="btn-action download" [title]="'dash.download_png' | translate" (click)="downloadGuestDirectly(guest)">
                            <i class="fa-solid fa-download"></i>
                          </button>
                          <button class="btn-action text-red delete" [title]="'common.delete' | translate" (click)="confirmDeleteGuest(guest)">
                            <i class="fa-solid fa-trash-can"></i>
                          </button>
                        </div>
                      </td>
                    </tr>
                  } @empty {
                    <tr>
                      <td colspan="9" class="empty-state">
                        <i class="fa-solid fa-users-slash empty-icon"></i>
                        <p>{{ 'dash.empty_guests' | translate }}</p>
                        <button class="btn btn-sm btn-primary" (click)="openAddGuestModal()">
                          <i class="fa-solid fa-user-plus"></i> {{ 'dash.add_guest' | translate }}
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            <!-- Table Pagination -->
            <div class="table-pagination">
              <div class="pagination-info">
                <span>{{ 'common.all' | translate }}: {{ filteredGuests().length }} {{ 'edash.kpi_guests_unit' | translate }}</span>
                <span class="page-size-selector">
                  | {{ 'dash.order_label' | translate }}
                  <select [(ngModel)]="pageSize" (change)="currentPage.set(1)">
                    <option [ngValue]="10">10 / ទំព័រ</option>
                    <option [ngValue]="25">25 / ទំព័រ</option>
                    <option [ngValue]="50">50 / ទំព័រ</option>
                    <option [ngValue]="100">100 / ទំព័រ</option>
                  </select>
                </span>
              </div>
              <div class="pagination-buttons">
                <button class="btn-page" [disabled]="currentPage() <= 1" (click)="prevPage()">
                  <i class="fa-solid fa-chevron-left"></i>
                </button>
                <span class="page-current">{{ currentPage() }} / {{ totalPages() }}</span>
                <button class="btn-page" [disabled]="currentPage() >= totalPages()" (click)="nextPage()">
                  <i class="fa-solid fa-chevron-right"></i>
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>

      <!-- 5. Printable Guest Attendance & Table Roster View (Only shown when printing) -->
      <div class="print-roster-view print-only">
        <div class="print-header">
          <div class="print-title-box">
            <h2>{{ activePlan().title }}</h2>
            <p>{{ 'dash.print_roster_header' | translate }}</p>
            <small>{{ activePlan().date }} &bull; {{ activePlan().location }}</small>
          </div>
          <div class="print-meta-box">
            <span>{{ 'dash.total_guests' | translate }}: {{ guests().length }} {{ 'edash.kpi_guests_unit' | translate }} ({{ totalPax() }} Pax)</span>
            <span>{{ 'dash.kpi_attending' | translate }}: {{ confirmedCount() }} {{ 'edash.kpi_guests_unit' | translate }} ({{ confirmedPax() }} Pax)</span>
            <span>{{ 'dash.print_date' | translate }} {{ printDateString }}</span>
          </div>
        </div>

        <table class="print-table">
          <thead>
            <tr>
              <th style="width: 45px;">#</th>
              <th>{{ 'dash.th_name' | translate }}</th>
              <th style="width: 100px;">{{ 'dash.th_side' | translate }}</th>
              <th style="width: 100px;">{{ 'dash.th_table' | translate }}</th>
              <th style="width: 60px;">Pax</th>
              <th style="width: 100px;">RSVP</th>
              <th style="width: 140px;">កត់ចំណាំ / វត្តមាន</th>
            </tr>
          </thead>
          <tbody>
            @for (g of sortedPrintGuests(); track g.gid; let idx = $index) {
              <tr>
                <td>{{ idx + 1 }}</td>
                <td>
                  <strong>{{ qrService.getFullName(g) }}</strong>
                  @if (g.phone) { <span class="print-phone">({{ g.phone }})</span> }
                </td>
                <td>{{ getSideLabel(g.side) }}</td>
                <td><strong>{{ g.tableId || '—' }}</strong></td>
                <td>{{ g.pax || 1 }}</td>
                <td>{{ getRSVPText(g.rsvp) }}</td>
                <td></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>

    <!-- MODAL: Share Invitation & Social Messaging -->
    @if (sharingGuest()) {
      <div class="modal-overlay" (click)="closeShareModal()">
        <div class="modal-card share-modal" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3><i class="fa-solid fa-share-nodes gold-icon"></i> {{ 'dash.share_title' | translate }}</h3>
            <button class="close-btn" (click)="closeShareModal()"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <div class="modal-body">
            <!-- Guest Brief Header -->
            <div class="share-guest-pill">
              <i class="fa-solid fa-user gold-icon"></i>
              <div>
                <strong>{{ qrService.getFullName(sharingGuest()!) }}</strong>
                <small>#{{ sharingGuest()!.gid }} &bull; {{ getSideLabel(sharingGuest()!.side) }} &bull; {{ sharingGuest()!.tableId || 'មិនទាន់រៀបចំតុ' }}</small>
              </div>
            </div>

            <!-- Social Direct Share Buttons -->
            <div class="share-buttons-grid">
              <button class="btn-share telegram" (click)="shareViaTelegram(sharingGuest()!)">
                <i class="fa-brands fa-telegram"></i> {{ 'dash.share_telegram' | translate }}
              </button>
              <button class="btn-share whatsapp" (click)="shareViaWhatsApp(sharingGuest()!)">
                <i class="fa-brands fa-whatsapp"></i> {{ 'dash.share_whatsapp' | translate }}
              </button>
              <button class="btn-share link-copy" (click)="copyInvitationLink(sharingGuest()!)">
                <i class="fa-solid fa-link"></i> {{ 'dash.copy_invitation_link' | translate }}
              </button>
            </div>

            <!-- Full Message View -->
            <div class="form-group">
              <label><i class="fa-solid fa-envelope-open-text"></i> សារលិខិតអញ្ជើញពេញលេញ (Full Invitation Message):</label>
              <textarea [value]="generateGuestFullMessage(sharingGuest()!)" rows="7" readonly class="generated-textarea"></textarea>
              <div class="modal-action-row">
                <button class="btn btn-sm btn-primary" (click)="copyText(generateGuestFullMessage(sharingGuest()!))">
                  <i class="fa-solid fa-copy"></i> ចម្លងសារពេញលេញ
                </button>
              </div>
            </div>

            <!-- Short Message View -->
            <div class="form-group">
              <label><i class="fa-brands fa-facebook-messenger"></i> សារខ្លីសម្រាប់ Chat / SMS (Short Message):</label>
              <textarea [value]="generateGuestShortMessage(sharingGuest()!)" rows="3" readonly class="generated-textarea"></textarea>
              <div class="modal-action-row">
                <button class="btn btn-sm btn-secondary" (click)="copyText(generateGuestShortMessage(sharingGuest()!))">
                  <i class="fa-solid fa-copy"></i> ចម្លងសារខ្លី
                </button>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="closeShareModal()">{{ 'common.cancel' | translate }}</button>
          </div>
        </div>
      </div>
    }

    <!-- MODAL: Add Guest -->
    @if (isAddModalOpen()) {
      <div class="modal-overlay" (click)="closeAddGuestModal()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3><i class="fa-solid fa-user-plus gold-icon"></i> {{ 'dash.modal_add_title' | translate }}</h3>
            <button class="close-btn" (click)="closeAddGuestModal()"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <form (submit)="submitAddGuest($event)" class="modal-body">
            <!-- Quick Title Helper Tags -->
            <div class="title-tags-group">
              <span class="quick-title-label">{{ 'dash.field_title' | translate }}:</span>
              <div class="quick-tags-list">
                @for (t of titleSuggestions; track t) {
                  <button type="button" class="quick-tag" [class.active]="newGuestTitle === t" (click)="newGuestTitle = t">
                    {{ t }}
                  </button>
                }
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>{{ 'dash.guest_id' | translate }} *</label>
                <input type="text" [(ngModel)]="newGuestGid" name="newGid" required />
              </div>
              <div class="form-group">
                <label>{{ 'dash.field_title' | translate }}</label>
                <input type="text" [(ngModel)]="newGuestTitle" name="newTitle" placeholder="ឧ. ឯកឧត្តម, លោក, អ្នកស្រី..." />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>{{ 'dash.field_name' | translate }}</label>
                <input type="text" [(ngModel)]="newGuestName" name="newName" required placeholder="ឧ. ជា សុផារ៉ា" />
              </div>
              <div class="form-group">
                <label>{{ 'dash.field_phone' | translate }}</label>
                <input type="text" [(ngModel)]="newGuestPhone" name="newPhone" placeholder="012 345 678" />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>{{ 'dash.field_side' | translate }}</label>
                <select [(ngModel)]="newGuestSide" name="newSide">
                  <option value="groom">{{ 'dash.side_groom' | translate }}</option>
                  <option value="bride">{{ 'dash.side_bride' | translate }}</option>
                  <option value="mutual">{{ 'dash.side_mutual' | translate }}</option>
                </select>
              </div>
              <div class="form-group">
                <label>{{ 'dash.field_table' | translate }}</label>
                <input type="text" [(ngModel)]="newGuestTable" name="newTable" [placeholder]="'dash.field_table_ph' | translate" />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>{{ 'dash.field_pax' | translate }}</label>
                <input type="number" [(ngModel)]="newGuestPax" name="newPax" min="1" max="20" />
              </div>
              <div class="form-group">
                <label>{{ 'dash.th_rsvp' | translate }}</label>
                <select [(ngModel)]="newGuestRSVP" name="newRSVP">
                  <option value="pending">{{ 'dash.rsvp_pending' | translate }}</option>
                  <option value="yes">{{ 'dash.rsvp_yes' | translate }}</option>
                  <option value="no">{{ 'dash.rsvp_no' | translate }}</option>
                </select>
              </div>
            </div>

            <div class="form-group">
              <label>{{ 'dash.template_title' | translate }}</label>
              <textarea [(ngModel)]="newGuestMessage" name="newMsg" rows="2" [placeholder]="'dash.template_ph' | translate"></textarea>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="closeAddGuestModal()">{{ 'common.cancel' | translate }}</button>
              <button type="submit" class="btn btn-primary">
                <i class="fa-solid fa-check"></i> {{ 'common.save' | translate }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- MODAL: Edit Guest -->
    @if (editingGuest()) {
      <div class="modal-overlay" (click)="closeEditGuestModal()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3><i class="fa-solid fa-pen-to-square gold-icon"></i> {{ 'dash.modal_edit_title' | translate }} (#{{ editingGuest()!.gid }})</h3>
            <button class="close-btn" (click)="closeEditGuestModal()"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <form (submit)="submitEditGuest($event)" class="modal-body">
            <div class="form-row">
              <div class="form-group">
                <label>{{ 'dash.field_title' | translate }}</label>
                <input type="text" [(ngModel)]="editTitle" name="editTitle" placeholder="ឧ. លោក, អ្នកស្រី..." />
              </div>
              <div class="form-group">
                <label>{{ 'dash.field_name' | translate }}</label>
                <input type="text" [(ngModel)]="editName" name="editName" required />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>{{ 'dash.field_phone' | translate }}</label>
                <input type="text" [(ngModel)]="editPhone" name="editPhone" placeholder="012 345 678" />
              </div>
              <div class="form-group">
                <label>{{ 'dash.field_side' | translate }}</label>
                <select [(ngModel)]="editSide" name="editSide">
                  <option value="groom">{{ 'dash.side_groom' | translate }}</option>
                  <option value="bride">{{ 'dash.side_bride' | translate }}</option>
                  <option value="mutual">{{ 'dash.side_mutual' | translate }}</option>
                </select>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>{{ 'dash.field_table' | translate }}</label>
                <input type="text" [(ngModel)]="editTable" name="editTable" [placeholder]="'dash.field_table_ph' | translate" />
              </div>
              <div class="form-group">
                <label>{{ 'dash.field_pax' | translate }}</label>
                <input type="number" [(ngModel)]="editPax" name="editPax" min="1" max="20" />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>{{ 'dash.th_rsvp' | translate }}</label>
                <select [(ngModel)]="editRSVP" name="editRSVP">
                  <option value="pending">{{ 'dash.rsvp_pending' | translate }}</option>
                  <option value="yes">{{ 'dash.rsvp_yes' | translate }}</option>
                  <option value="no">{{ 'dash.rsvp_no' | translate }}</option>
                </select>
              </div>
              <div class="form-group">
                <label>{{ 'dash.kpi_delivery_rate' | translate }}</label>
                <select [(ngModel)]="editIsInvited" name="editIsInvited">
                  <option value="yes">{{ 'dash.sent' | translate }}</option>
                  <option value="no">{{ 'dash.not_sent' | translate }}</option>
                </select>
              </div>
            </div>

            <div class="form-group">
              <label>URL</label>
              <input type="text" [(ngModel)]="editUrl" name="editUrl" />
            </div>

            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="closeEditGuestModal()">{{ 'common.cancel' | translate }}</button>
              <button type="submit" class="btn btn-primary">
                <i class="fa-solid fa-floppy-disk"></i> {{ 'common.save' | translate }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- MODAL: Import CSV / Excel -->
    @if (isImportModalOpen()) {
      <div class="modal-overlay" (click)="closeImportModal()">
        <div class="modal-card import-modal" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3><i class="fa-solid fa-file-import gold-icon"></i> {{ 'dash.modal_import_title' | translate }}</h3>
            <button class="close-btn" (click)="closeImportModal()"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <div class="modal-body">
            <p class="import-instructions">
              {{ 'dash.import_info' | translate }}
            </p>

            <div
              class="file-drop-area"
              [class.is-dragging]="isImportDragging()"
              (dragover)="onImportDragOver($event)"
              (dragleave)="isImportDragging.set(false)"
              (drop)="onImportDrop($event)"
            >
              <i class="fa-solid fa-file-excel drop-icon"></i>
              <label for="csvFileInput" class="btn btn-sm btn-outline">
                <i class="fa-solid fa-folder-open"></i> {{ 'dash.import_choose_file' | translate }}
              </label>
              <input
                type="file"
                id="csvFileInput"
                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,.csv,text/csv,text/plain"
                (change)="onCsvFileSelected($event)"
                class="file-input-hidden"
              />
              @if (importFileStatus()) {
                <small class="import-file-status" [class.is-error]="importFileStatus()!.error">
                  <i class="fa-solid" [ngClass]="importFileStatus()!.error ? 'fa-circle-exclamation' : 'fa-circle-check'"></i>
                  {{ importFileStatus()!.text }}
                </small>
              } @else {
                <small class="text-muted">{{ 'dash.import_drop_hint' | translate }}</small>
              }
              <button type="button" class="btn-template-link" (click)="downloadImportTemplate()">
                <i class="fa-solid fa-download"></i> {{ 'dash.import_template' | translate }}
              </button>
            </div>

            <div class="form-group">
              <label>{{ 'dash.import_paste_placeholder' | translate }}</label>
              <textarea
                [(ngModel)]="importRawText"
                rows="8"
                class="import-textarea"
                placeholder="គោរមងារ	ឈ្មោះ	ភាគី	តុ	Pax
ឯកឧត្តម	ជា សុផារ៉ា	groom	តុ VIP 1	2
កញ្ញា	សុខ គីមហុង	bride	តុ 02	1"
              ></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" (click)="closeImportModal()">{{ 'common.cancel' | translate }}</button>
            <button type="button" class="btn btn-primary" (click)="processImport()" [disabled]="!importRawText.trim()">
              <i class="fa-solid fa-cloud-arrow-up"></i> {{ 'dash.import_submit' | translate }}
            </button>
          </div>
        </div>
      </div>
    }

    <!-- MODAL: Batch Download ZIP Progress -->
    @if (batchProgress()) {
      <div class="modal-overlay">
        <div class="modal-card progress-modal-card">
          <div class="progress-modal-header">
            <i class="fa-solid fa-qrcode fa-spin gold-icon"></i>
            <h3>កំពុងបង្កើតរូបភាព QR លិខិតអញ្ជើញ...</h3>
          </div>
          <div class="progress-modal-body">
            <div class="progress-bar-track">
              <div class="progress-bar-fill" [style.width.%]="batchProgress()!.percent"></div>
            </div>
            <p class="progress-status-text">
              កំពុងដំណើរការ៖ <strong>{{ batchProgress()!.guestName }}</strong>
            </p>
            <div class="progress-stats-row">
              <span>បានបញ្ចប់៖ {{ batchProgress()!.current }} / {{ batchProgress()!.total }}</span>
              <span>{{ batchProgress()!.percent }}%</span>
            </div>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .dashboard-page {
      width: 100%;
      margin: 0;
      padding: 24px 32px 64px;
    }

    /* 1. Header */
    .dash-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 16px;
      margin-bottom: 24px;
      padding-bottom: 16px;
      border-bottom: 1px solid rgba(0, 0, 0, 0.06);
    }

    .title-with-badge {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }

    .title-with-badge h1 {
      font-size: var(--fs-xl);
      color: #380710;
      display: flex;
      align-items: center;
      gap: 10px;
      margin: 0;
      font-family: inherit;
    }

    .event-pill {
      background: #fef3c7;
      color: #92400e;
      border: 1px solid #fde68a;
      padding: 4px 10px;
      border-radius: 20px;
      font-size: var(--fs-sm);
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .subtitle {
      color: #64748b;
      font-size: var(--fs-base);
      margin-top: 6px;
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

    /* 2. KPI Summary Grid */
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(6, minmax(0, 1fr));
      gap: 14px;
      margin-bottom: 20px;
    }

    .kpi-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 14px 16px;
      display: flex;
      align-items: center;
      gap: 12px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
      transition: transform 0.15s ease, box-shadow 0.15s ease;
    }

    .kpi-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 16px rgba(0, 0, 0, 0.08);
    }

    .kpi-icon-box {
      width: 44px;
      height: 44px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--fs-lg);
      flex-shrink: 0;
    }

    .kpi-icon-box.gold { background: #fef3c7; color: #b45309; }
    .kpi-icon-box.green { background: #dcfce7; color: #15803d; }
    .kpi-icon-box.amber { background: #fef9c3; color: #a16207; }
    .kpi-icon-box.red { background: #fee2e2; color: #b91c1c; }
    .kpi-icon-box.blue { background: #e0f2fe; color: #0369a1; }
    .kpi-icon-box.purple { background: #f3e8ff; color: #7e22ce; }

    .kpi-content {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-width: 0;
    }

    .kpi-label {
      font-size: var(--fs-xs);
      color: #64748b;
      font-weight: 500;
    }

    .kpi-value-row {
      display: flex;
      align-items: baseline;
      gap: 6px;
    }

    .kpi-value {
      font-size: var(--fs-lg);
      font-weight: 700;
      color: #0f172a;
      margin: 2px 0 0;
      line-height: 1.1;
    }

    .kpi-sub {
      font-size: var(--fs-sm);
      color: #64748b;
    }

    .kpi-badge {
      font-size: var(--fs-xs);
      padding: 1px 6px;
      border-radius: 4px;
      font-weight: 600;
    }

    .badge-green { background: #dcfce7; color: #166534; }
    .badge-blue { background: #e0f2fe; color: #075985; }

    .kpi-hint {
      font-size: var(--fs-xs);
      color: #16a34a;
      margin-top: 2px;
    }

    /* 3. Breakdown Bar */
    .breakdown-bar-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 14px 20px;
      margin-bottom: 24px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
    }

    .distribution-header {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 16px;
      font-size: var(--fs-sm);
      color: #334155;
      margin-bottom: 10px;
    }

    .dist-stat {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .dist-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
    }
    .dist-dot.groom { background: #2563eb; }
    .dist-dot.bride { background: #db2777; }
    .dist-dot.mutual { background: #eab308; }

    .multi-progress-track {
      height: 8px;
      background: #f1f5f9;
      border-radius: 4px;
      overflow: hidden;
      display: flex;
      width: 100%;
    }

    .groom-fill { background: #2563eb; }
    .bride-fill { background: #db2777; }
    .mutual-fill { background: #eab308; }

    /* 4. Split Layout */
    .split-layout {
      display: grid;
      grid-template-columns: 460px 1fr;
      gap: 24px;
    }

    .left-panel {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .preview-card, .template-card, .guest-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.04);
    }

    .panel-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 20px;
      border-bottom: 1px solid #e2e8f0;
    }

    .panel-header h2 {
      font-size: var(--fs-md);
      color: #1e293b;
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0;
    }

    .dim-badge {
      background: #f1f5f9;
      color: #64748b;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: var(--fs-xs);
    }

    .preview-frame-wrapper {
      padding: 18px 20px;
      background: #0f172a;
      display: flex;
      justify-content: center;
      border-radius: 0;
    }

    .invitation-preview-card {
      position: relative;
      width: 100%;
      max-width: 420px;
      aspect-ratio: 857 / 450;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
    }

    .card-bg {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .preview-guest-overlay {
      position: absolute;
      top: 24%;
      left: 66%;
      transform: translate(-50%, -50%);
      width: 55%;
      text-align: center;
    }

    .preview-guest-text {
      font-family: var(--font-muol, "Khmer OS Muol Light", serif);
      color: rgb(245, 184, 15);
      font-size: var(--fs-sm);
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.8);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      display: block;
    }

    .preview-qr-box {
      position: absolute;
      top: 42%;
      left: 58%;
      width: 18%;
      aspect-ratio: 1 / 1;
      background: #ffffff;
      padding: 2px;
      border-radius: 4px;
    }

    .preview-qr-box canvas {
      width: 100% !important;
      height: 100% !important;
    }

    .current-meta-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      padding: 16px 20px;
      background: #fafaf9;
      border-bottom: 1px solid #e2e8f0;
      font-size: var(--fs-sm);
    }

    .meta-label {
      color: #64748b;
      display: block;
      font-size: var(--fs-xs);
    }

    .meta-val {
      color: #0f172a;
      font-weight: 500;
    }

    .panel-actions-row {
      display: flex;
      gap: 10px;
      padding: 16px 20px;
    }

    .panel-actions-row .btn {
      flex: 1;
      font-size: var(--fs-sm);
      padding: 8px 10px;
      justify-content: center;
    }

    /* Template Editor */
    .template-body {
      padding: 16px 20px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .template-toolbar {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }

    .template-textarea {
      width: 100%;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 10px;
      font-size: var(--fs-sm);
      outline: none;
      resize: vertical;
      font-family: inherit;
    }

    .template-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
    }

    .hint-text {
      color: #64748b;
      font-size: var(--fs-xs);
    }

    /* Right Panel & Table */
    .right-panel {
      min-width: 0;
    }

    .guest-card {
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .table-top-bar {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
    }

    .search-input-wrapper {
      display: flex;
      align-items: center;
      gap: 8px;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      padding: 8px 12px;
      border-radius: 8px;
      width: 100%;
      max-width: 280px;
    }

    .search-input-wrapper input {
      border: none;
      background: transparent;
      outline: none;
      width: 100%;
      font-size: var(--fs-sm);
    }

    .clear-search-btn {
      background: none;
      border: none;
      color: #94a3b8;
      cursor: pointer;
      padding: 0;
    }

    .filter-controls-row {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .filter-select {
      background: #ffffff;
      border: 1px solid #cbd5e1;
      padding: 7px 10px;
      border-radius: 6px;
      font-size: var(--fs-sm);
      color: #334155;
      outline: none;
    }

    .sort-select {
      border-color: #f5b80f;
    }

    /* Batch Actions Bar */
    .batch-action-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      padding: 10px 16px;
      border-radius: 8px;
      gap: 12px;
      flex-wrap: wrap;
    }

    .batch-left {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .selected-pill {
      font-weight: 600;
      color: #1e40af;
      font-size: var(--fs-sm);
    }

    .batch-right {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }

    /* Table Styles */
    .table-responsive {
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      width: 100%;
    }

    .guest-table {
      width: 100%;
      min-width: 680px;
      border-collapse: collapse;
      font-size: var(--fs-sm);
    }

    .guest-table th {
      background: #f8fafc;
      padding: 10px 12px;
      text-align: left;
      font-weight: 600;
      color: #475569;
      border-bottom: 1px solid #e2e8f0;
      white-space: nowrap;
    }

    .guest-table td {
      padding: 10px 12px;
      border-bottom: 1px solid #f1f5f9;
      vertical-align: middle;
      cursor: pointer;
    }

    .guest-table tr:hover {
      background: rgba(245, 184, 15, 0.05);
    }

    .guest-table tr.active-preview {
      background: rgba(245, 184, 15, 0.12);
      border-left: 3px solid #f5b80f;
    }

    .col-check {
      width: 32px;
      text-align: center;
    }

    .col-num {
      width: 50px;
      color: #64748b;
      font-weight: 500;
      font-size: var(--fs-sm);
    }

    .guest-name-cell {
      display: flex;
      flex-direction: column;
    }

    .g-name {
      color: #0f172a;
      font-size: var(--fs-sm);
    }

    .guest-sub-meta {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-top: 3px;
      flex-wrap: wrap;
    }

    .g-phone {
      font-size: var(--fs-xs);
      color: #64748b;
      display: inline-flex;
      align-items: center;
      gap: 3px;
    }

    .g-opened {
      font-size: var(--fs-xs);
      color: #16a34a;
      display: inline-flex;
      align-items: center;
      gap: 3px;
    }

    .g-wish {
      color: #92400e;
      font-size: var(--fs-sm);
      margin-top: 2px;
      font-style: italic;
    }

    /* Badges */
    .badge-side {
      font-size: var(--fs-xs);
      padding: 3px 8px;
      border-radius: 4px;
      font-weight: 600;
      display: inline-block;
    }

    .badge-side.groom { background: #dbeafe; color: #1e40af; }
    .badge-side.bride { background: #fce7f3; color: #9d174d; }
    .badge-side.mutual { background: #fef3c7; color: #92400e; }

    .badge-side-mini {
      font-size: var(--fs-xs);
      padding: 1px 6px;
      border-radius: 3px;
      font-weight: 600;
    }
    .badge-side-mini.groom { background: #dbeafe; color: #1e40af; }
    .badge-side-mini.bride { background: #fce7f3; color: #9d174d; }
    .badge-side-mini.mutual { background: #fef3c7; color: #92400e; }

    .badge-table {
      background: #f1f5f9;
      color: #334155;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: var(--fs-xs);
      font-weight: 600;
      white-space: nowrap;
    }

    .badge-table-empty {
      color: #cbd5e1;
    }

    .badge-pax {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      color: #475569;
      padding: 2px 6px;
      border-radius: 4px;
      font-size: var(--fs-xs);
      white-space: nowrap;
    }

    .badge-invited {
      background: #dcfce7;
      color: #15803d;
      font-size: var(--fs-xs);
      padding: 2px 6px;
      border-radius: 4px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 3px;
      transition: all 0.15s;
    }
    .badge-invited:hover { background: #bbf7d0; }

    .badge-not-invited {
      background: #f1f5f9;
      color: #64748b;
      font-size: var(--fs-xs);
      padding: 2px 6px;
      border-radius: 4px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 3px;
      transition: all 0.15s;
    }
    .badge-not-invited:hover { background: #e2e8f0; color: #1e293b; }

    .badge-success { background: #dcfce7; color: #15803d; }
    .badge-warning { background: #fef9c3; color: #a16207; }
    .badge-danger { background: #fee2e2; color: #b91c1c; }

    .cursor-pointer { cursor: pointer; }

    /* Action Buttons Group */
    .actions-group {
      display: flex;
      justify-content: flex-end;
      gap: 5px;
    }

    .btn-action {
      width: 30px;
      height: 30px;
      border-radius: 6px;
      border: none;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--fs-sm);
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .btn-action.share { background: #e0f2fe; color: #0284c7; }
    .btn-action.share:hover { background: #bae6fd; }

    .btn-action.download { background: #fef3c7; color: #b45309; }
    .btn-action.download:hover { background: #fde68a; }

    .btn-action.edit { background: #f3e8ff; color: #7e22ce; }
    .btn-action.edit:hover { background: #e9d5ff; }

    .btn-action.delete { background: #fee2e2; color: #dc2626; }
    .btn-action.delete:hover { background: #fecaca; }

    /* Empty state */
    .empty-state {
      text-align: center;
      padding: 40px 20px;
      color: #64748b;
    }

    .empty-icon {
      font-size: var(--fs-3xl);
      color: #cbd5e1;
      margin-bottom: 12px;
    }

    /* Table Pagination */
    .table-pagination {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-top: 14px;
      border-top: 1px solid #e2e8f0;
      font-size: var(--fs-sm);
      color: #64748b;
      flex-wrap: wrap;
      gap: 10px;
    }

    .pagination-buttons {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .btn-page {
      width: 32px;
      height: 32px;
      border-radius: 6px;
      border: 1px solid #e2e8f0;
      background: #ffffff;
      color: #334155;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }

    .btn-page:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }

    /* Modals */
    .modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.65);
      backdrop-filter: blur(4px);
      z-index: 1000;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }

    .modal-card {
      background: #ffffff;
      border-radius: 12px;
      width: 100%;
      max-width: 580px;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.2);
      overflow: hidden;
      max-height: 90vh;
      display: flex;
      flex-direction: column;
    }

    .share-modal { max-width: 640px; }
    .import-modal { max-width: 620px; }

    .modal-header {
      padding: 16px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid #e2e8f0;
      background: #fafaf9;
    }

    .modal-header h3 {
      font-size: var(--fs-md);
      color: #1e293b;
      margin: 0;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .close-btn {
      font-size: var(--fs-lg);
      color: #64748b;
      background: none;
      border: none;
      cursor: pointer;
      padding: 4px;
    }
    .close-btn:hover { color: #0f172a; }

    .modal-body {
      padding: 20px;
      overflow-y: auto;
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
      font-family: inherit;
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

    .title-tags-group {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .quick-title-label {
      font-size: var(--fs-sm);
      color: #64748b;
    }

    .quick-tags-list {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }

    .quick-tag {
      background: #f1f5f9;
      border: 1px solid #e2e8f0;
      color: #334155;
      padding: 3px 8px;
      border-radius: 4px;
      font-size: var(--fs-xs);
      cursor: pointer;
      transition: all 0.15s;
    }

    .quick-tag:hover, .quick-tag.active {
      background: #fef3c7;
      border-color: #f5b80f;
      color: #92400e;
      font-weight: 600;
    }

    .modal-footer {
      padding: 14px 20px;
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      border-top: 1px solid #e2e8f0;
      background: #fafaf9;
    }

    /* Share Modal Elements */
    .share-guest-pill {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      padding: 10px 14px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .share-guest-pill strong {
      display: block;
      color: #0f172a;
    }

    .share-guest-pill small {
      color: #64748b;
    }

    .share-buttons-grid {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 10px;
    }

    .btn-share {
      padding: 10px 14px;
      border-radius: 8px;
      border: none;
      font-size: var(--fs-sm);
      font-weight: 600;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      transition: all 0.15s;
    }

    .btn-share.telegram { background: #229ed9; color: #ffffff; }
    .btn-share.telegram:hover { background: #1b86ba; }

    .btn-share.whatsapp { background: #25d366; color: #ffffff; }
    .btn-share.whatsapp:hover { background: #1eb956; }

    .btn-share.link-copy { background: #fef3c7; color: #92400e; }
    .btn-share.link-copy:hover { background: #fde68a; }

    .generated-textarea {
      width: 100%;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 10px;
      font-size: var(--fs-sm);
      outline: none;
      font-family: inherit;
    }

    .modal-action-row {
      margin-top: 6px;
      display: flex;
      gap: 8px;
    }

    /* Import Modal Elements */
    .import-instructions {
      font-size: var(--fs-sm);
      color: #475569;
      margin: 0;
    }

    .import-file-status {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      color: #15803d;
      font-weight: 600;
    }

    .import-file-status.is-error {
      color: #b91c1c;
    }

    .file-drop-area {
      border: 2px dashed #cbd5e1;
      border-radius: 8px;
      padding: 20px;
      text-align: center;
      background: #f8fafc;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }

    .file-drop-area.is-dragging {
      border-color: #16a34a;
      background: #f0fdf4;
    }

    .drop-icon {
      font-size: var(--fs-2xl);
      color: #16a34a;
    }

    /* Visually hidden but still reachable from the keyboard */
    .file-input-hidden {
      position: absolute;
      width: 1px;
      height: 1px;
      margin: -1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
      white-space: nowrap;
      border: 0;
    }

    .file-drop-area:focus-within label {
      outline: 2px solid #f5b80f;
      outline-offset: 2px;
    }

    .btn-template-link {
      background: none;
      border: none;
      padding: 2px 4px;
      color: #15803d;
      font-size: var(--fs-sm);
      font-weight: 600;
      text-decoration: underline;
      text-underline-offset: 3px;
      cursor: pointer;
    }

    .btn-template-link:hover {
      color: #166534;
    }

    .import-textarea {
      /* Wide tab stops so tab-separated rows pasted from Excel line up in columns */
      tab-size: 16;
      width: 100%;
      font-family: monospace;
      font-size: var(--fs-sm);
      padding: 10px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
    }

    /* Progress Modal */
    .progress-modal-card {
      text-align: center;
      padding: 30px;
      max-width: 440px;
    }

    .progress-modal-header i {
      font-size: var(--fs-3xl);
      margin-bottom: 12px;
    }

    .progress-bar-track {
      background: #e2e8f0;
      height: 8px;
      border-radius: 4px;
      overflow: hidden;
      margin: 16px 0 10px;
    }

    .progress-bar-fill {
      background: #f5b80f;
      height: 100%;
      transition: width 0.2s ease;
    }

    .progress-status-text {
      font-size: var(--fs-sm);
      color: #475569;
      margin: 10px 0;
    }

    .progress-stats-row {
      display: flex;
      justify-content: space-between;
      font-size: var(--fs-sm);
      color: #64748b;
    }

    /* Print Only View */
    .print-only {
      display: none;
    }

    @media print {
      .no-print {
        display: none !important;
      }

      .print-only {
        display: block !important;
      }

      .dashboard-page {
        padding: 0;
        max-width: 100%;
      }

      .print-roster-view {
        width: 100%;
        color: #000000;
        font-family: "Kantumruy Pro", sans-serif;
      }

      .print-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        border-bottom: 2px solid #000000;
        padding-bottom: 12px;
        margin-bottom: 16px;
      }

      .print-title-box h2 {
        font-size: var(--fs-xl);
        margin: 0 0 4px;
      }

      .print-title-box p {
        font-size: var(--fs-base);
        font-weight: 600;
        margin: 0;
      }

      .print-meta-box {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        font-size: var(--fs-sm);
      }

      .print-table {
        width: 100%;
        border-collapse: collapse;
        font-size: var(--fs-sm);
      }

      .print-table th, .print-table td {
        border: 1px solid #333333;
        padding: 6px 8px;
        vertical-align: middle;
      }

      .print-table th {
        background: #f0f0f0 !important;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }

      .print-phone {
        font-size: var(--fs-xs);
        color: #555555;
        margin-left: 4px;
      }
    }

    /* Keep status pills on one line inside the guest table */
    .guest-table .badge,
    .guest-table .badge-side,
    .guest-table .badge-pax {
      white-space: nowrap;
    }

    /* Responsive */
    @media (max-width: 1500px) {
      .kpi-grid {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
    }

    /* Below wide desktops the guest table needs the full width */
    @media (max-width: 1400px) {
      .split-layout {
        grid-template-columns: 1fr;
      }
      .left-panel {
        order: 2;
      }
      .right-panel {
        order: 1;
      }
    }

    @media (max-width: 1024px) {
      .dashboard-page {
        padding: 20px 20px 60px;
      }
      .kpi-grid {
        grid-template-columns: repeat(3, 1fr);
      }
      .header-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
    }

    @media (max-width: 768px) {
      .dashboard-page {
        padding: 16px 14px 60px;
      }
      .dash-header {
        flex-direction: column;
        align-items: stretch;
      }
      .header-actions {
        width: 100%;
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        justify-content: flex-start;
      }
      .header-actions .btn {
        flex: 1 1 calc(50% - 6px);
      }
      .kpi-grid {
        grid-template-columns: 1fr 1fr;
      }
      .distribution-header {
        flex-direction: column;
        gap: 8px;
      }
      .table-top-bar {
        flex-direction: column;
        align-items: stretch;
      }
      .search-input-wrapper {
        max-width: 100%;
      }
      .filter-controls-row {
        width: 100%;
      }
      .filter-select {
        flex: 1 1 calc(50% - 6px);
      }
      .batch-action-bar {
        flex-direction: column;
        align-items: stretch;
        gap: 10px;
      }
      .batch-right {
        width: 100%;
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .batch-right .btn {
        flex: 1 1 auto;
        justify-content: center;
        font-size: var(--fs-sm);
        padding: 6px 8px;
      }
      .form-row {
        grid-template-columns: 1fr;
      }
      .share-buttons-grid {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 480px) {
      .dashboard-page {
        padding: 12px 10px 50px;
      }
      .kpi-grid {
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }
      .kpi-card {
        padding: 10px 8px;
        gap: 8px;
      }
      .kpi-icon-box {
        width: 36px;
        height: 36px;
        font-size: var(--fs-base);
      }
      .kpi-value {
        font-size: var(--fs-md);
      }
      .header-actions .btn {
        flex: 1 1 100%;
      }
      .filter-select {
        flex: 1 1 100%;
        width: 100%;
      }
      .modal-card {
        max-height: 94vh;
        width: 100%;
        border-radius: 12px;
      }
      .modal-body {
        padding: 14px;
        gap: 10px;
      }
      .quick-tags-list {
        max-height: 80px;
        overflow-y: auto;
      }
      .pagination-row {
        flex-direction: column;
        gap: 10px;
        align-items: center;
      }
    }
  `]
})
export class DashboardComponent implements OnInit {
  readonly gasApi = inject(GasApiService);
  readonly qrService = inject(QrGeneratorService);
  readonly translationService = inject(TranslationService);
  readonly planService = inject(PlanService);
  readonly route = inject(ActivatedRoute);

  readonly activePlan = this.planService.activePlan;

  readonly guests = signal<Guest[]>([]);
  readonly selectedGuests = signal<Set<string>>(new Set());
  readonly currentIndex = signal<number>(0);
  readonly isDownloading = signal<boolean>(false);
  readonly isLoading = signal<boolean>(false);
  readonly batchProgress = signal<BatchProgress | null>(null);

  // Filters & Search
  searchTerm = '';
  filterRSVP = 'all';
  filterSide = 'all';
  filterStatus = 'all';
  filterTable = 'all';
  sortBy = 'id_asc';

  currentPage = signal<number>(1);
  pageSize = 10;
  messageTemplate = '';

  // Modals & Active Selections
  sharingGuest = signal<Guest | null>(null);
  readonly isAddModalOpen = signal<boolean>(false);
  readonly isImportModalOpen = signal<boolean>(false);
  readonly editingGuest = signal<Guest | null>(null);

  // Add Guest Modal Fields
  newGuestGid = '';
  newGuestTitle = '';
  newGuestName = '';
  newGuestPhone = '';
  newGuestSide = 'groom';
  newGuestTable = '';
  newGuestPax = 1;
  newGuestRSVP = 'pending';
  newGuestMessage = '';

  // Edit Guest Modal Fields
  editTitle = '';
  editName = '';
  editPhone = '';
  editSide = 'groom';
  editTable = '';
  editPax = 1;
  editRSVP = 'pending';
  editIsInvited = 'no';
  editUrl = '';

  // CSV / Excel Import State
  importRawText = '';
  readonly importFileStatus = signal<{ text: string; error: boolean } | null>(null);
  readonly isImportDragging = signal<boolean>(false);

  readonly titleSuggestions = ['ឯកឧត្តម', 'លោកជំទាវ', 'លោក', 'លោកស្រី', 'កញ្ញា', 'សម្លាញ់', 'លោកគ្រូ', 'អ្នកគ្រូ'];

  // --- Statistics & KPI Computations ---
  readonly processedCount = computed(() =>
    this.guests().filter(g => g.qr_generated === 'yes' || g.generated).length
  );
  readonly processedPercentage = computed(() => {
    const total = this.guests().length;
    return total > 0 ? Math.round((this.processedCount() / total) * 100) : 0;
  });

  readonly pendingCount = computed(() =>
    this.guests().filter(g => !g.rsvp || g.rsvp === 'pending' || g.rsvp === 'PENDING').length
  );
  readonly pendingPax = computed(() =>
    this.guests()
      .filter(g => !g.rsvp || g.rsvp === 'pending' || g.rsvp === 'PENDING')
      .reduce((sum, g) => sum + (Number(g.pax) || 1), 0)
  );

  readonly confirmedCount = computed(() =>
    this.guests().filter(g => g.rsvp === 'yes' || g.rsvp === 'YES').length
  );
  readonly confirmedPax = computed(() =>
    this.guests()
      .filter(g => g.rsvp === 'yes' || g.rsvp === 'YES')
      .reduce((sum, g) => sum + (Number(g.pax) || 1), 0)
  );
  readonly confirmedPercentage = computed(() => {
    const total = this.guests().length;
    return total > 0 ? Math.round((this.confirmedCount() / total) * 100) : 0;
  });

  readonly declinedCount = computed(() =>
    this.guests().filter(g => g.rsvp === 'no' || g.rsvp === 'NO').length
  );

  readonly invitedCount = computed(() =>
    this.guests().filter(g => g.is_invited === 'yes' || g.is_invited === true).length
  );
  readonly invitedPercentage = computed(() => {
    const total = this.guests().length;
    return total > 0 ? Math.round((this.invitedCount() / total) * 100) : 0;
  });

  readonly totalPax = computed(() =>
    this.guests().reduce((sum, g) => sum + (Number(g.pax) || 1), 0)
  );

  readonly groomSideCount = computed(() =>
    this.guests().filter(g => g.side === 'groom' || !g.side).length
  );
  readonly groomSidePax = computed(() =>
    this.guests().filter(g => g.side === 'groom' || !g.side).reduce((sum, g) => sum + (Number(g.pax) || 1), 0)
  );

  readonly brideSideCount = computed(() =>
    this.guests().filter(g => g.side === 'bride').length
  );
  readonly brideSidePax = computed(() =>
    this.guests().filter(g => g.side === 'bride').reduce((sum, g) => sum + (Number(g.pax) || 1), 0)
  );

  readonly mutualSideCount = computed(() =>
    this.guests().filter(g => g.side === 'mutual' || g.side === 'both').length
  );
  readonly mutualSidePax = computed(() =>
    this.guests().filter(g => g.side === 'mutual' || g.side === 'both').reduce((sum, g) => sum + (Number(g.pax) || 1), 0)
  );

  readonly groomPercentage = computed(() => {
    const total = this.guests().length;
    return total > 0 ? (this.groomSideCount() / total) * 100 : 50;
  });
  readonly bridePercentage = computed(() => {
    const total = this.guests().length;
    return total > 0 ? (this.brideSideCount() / total) * 100 : 40;
  });
  readonly mutualPercentage = computed(() => {
    const total = this.guests().length;
    return total > 0 ? (this.mutualSideCount() / total) * 100 : 10;
  });

  readonly uniqueTables = computed(() => {
    const set = new Set<string>();
    this.guests().forEach(g => {
      if (g.tableId && g.tableId.trim()) set.add(g.tableId.trim());
    });
    return Array.from(set).sort();
  });

  readonly assignedTablesCount = computed(() => this.uniqueTables().length);

  readonly currentGuest = computed(() => {
    const list = this.guests();
    const idx = this.currentIndex();
    return list[idx] || null;
  });

  readonly currentGuestName = computed(() => {
    const g = this.currentGuest();
    return g ? this.qrService.getFullName(g) : 'ភ្ញៀវកិត្តិយស';
  });

  // Filtered & Sorted Guests
  readonly filteredGuests = computed(() => {
    const query = this.searchTerm.trim().toLowerCase();
    const rsvpF = this.filterRSVP;
    const sideF = this.filterSide;
    const statusF = this.filterStatus;
    const tableF = this.filterTable;

    let result = this.guests().filter(g => {
      // Search matching
      if (query) {
        const full = `${g.title || ''} ${g.name || ''} ${g.phone || ''} ${g.tableId || ''} ${g.note || ''}`.toLowerCase();
        const matchesQuery = full.includes(query) || (g.gid && g.gid.includes(query));
        if (!matchesQuery) return false;
      }

      // RSVP filter
      if (rsvpF !== 'all') {
        const isYes = g.rsvp === 'yes' || g.rsvp === 'YES';
        const isNo = g.rsvp === 'no' || g.rsvp === 'NO';
        const isPending = !g.rsvp || g.rsvp === 'pending' || g.rsvp === 'PENDING';

        if (rsvpF === 'yes' && !isYes) return false;
        if (rsvpF === 'no' && !isNo) return false;
        if (rsvpF === 'pending' && !isPending) return false;
      }

      // Side filter
      if (sideF !== 'all') {
        const sideVal = g.side || 'groom';
        if (sideF === 'groom' && sideVal !== 'groom') return false;
        if (sideF === 'bride' && sideVal !== 'bride') return false;
        if (sideF === 'mutual' && sideVal !== 'mutual' && sideVal !== 'both') return false;
      }

      // Delivery Status
      if (statusF !== 'all') {
        const isSent = g.is_invited === 'yes' || g.is_invited === true;
        if (statusF === 'sent' && !isSent) return false;
        if (statusF === 'unsent' && isSent) return false;
      }

      // Table Filter
      if (tableF !== 'all') {
        if (tableF === 'unassigned') {
          if (g.tableId && g.tableId.trim() !== '') return false;
        } else {
          if (g.tableId !== tableF) return false;
        }
      }

      return true;
    });

    // Sort result
    const sort = this.sortBy;
    result = [...result].sort((a, b) => {
      if (sort === 'id_asc') return (a.gid || '').localeCompare(b.gid || '', undefined, { numeric: true });
      if (sort === 'id_desc') return (b.gid || '').localeCompare(a.gid || '', undefined, { numeric: true });
      if (sort === 'name_asc') return (a.name || '').localeCompare(b.name || '');
      if (sort === 'pax_desc') return (Number(b.pax) || 1) - (Number(a.pax) || 1);
      return 0;
    });

    return result;
  });

  readonly totalPages = computed(() => {
    return Math.max(1, Math.ceil(this.filteredGuests().length / this.pageSize));
  });

  readonly pagedGuests = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredGuests().slice(start, start + this.pageSize);
  });

  readonly isAllSelected = computed(() => {
    const list = this.filteredGuests();
    if (list.length === 0) return false;
    return list.every(g => this.selectedGuests().has(g.gid));
  });

  readonly sortedPrintGuests = computed(() => {
    return [...this.guests()].sort((a, b) => {
      const tableA = a.tableId || 'ZZZ';
      const tableB = b.tableId || 'ZZZ';
      const tblComp = tableA.localeCompare(tableB);
      if (tblComp !== 0) return tblComp;
      return (a.name || '').localeCompare(b.name || '');
    });
  });

  get printDateString(): string {
    const d = new Date();
    return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()} ${d.getHours()}:${d.getMinutes().toString().padStart(2, '0')}`;
  }

  async ngOnInit(): Promise<void> {
    // If route contains id, ensure active plan is selected
    this.route.parent?.paramMap.subscribe(async params => {
      const id = params.get('id');
      if (id && id !== this.planService.activePlanId()) {
        this.planService.setActivePlan(id);
        await this.refreshGuests();
      }
    });

    await this.refreshGuests();
    await this.loadDefaultTemplate();
  }

  async refreshGuests(): Promise<void> {
    this.isLoading.set(true);
    try {
      const data = await this.gasApi.getAllGuests();
      const currentPlanId = this.activePlan().id;
      const planGuests = data.filter(g =>
        g.planId === currentPlanId || (!g.planId && currentPlanId === 'plan_hl_engagement_2026')
      );
      this.guests.set(planGuests);
      if (planGuests.length > 0) {
        const curr = this.currentGuest();
        if (!curr || !planGuests.some(g => g.gid === curr.gid)) {
          this.selectGuestForPreview(planGuests[0]);
        }
      } else {
        this.currentIndex.set(0);
      }
    } finally {
      this.isLoading.set(false);
    }
  }

  async loadDefaultTemplate(): Promise<void> {
    const defaultTpl = await this.gasApi.getDefaultMessage();
    if (defaultTpl && defaultTpl.trim()) {
      this.messageTemplate = defaultTpl;
    } else {
      this.messageTemplate = `សួស្តី {title} {name}!
សូមគោរពអញ្ជើញចូលរួមជាភ្ញៀវកិត្តិយសក្នុងពិធីសិរីមង្គលរបស់យើងខ្ញុំ 🥂💍
💌 តំណភ្ជាប់ធៀប & QR Code៖ {link}
តុអង្គុយ៖ {table}
ជួបគ្នាដោយក្ដីរីករាយ! 🙏🏻`;
    }
  }

  selectGuestForPreview(guest: Guest): void {
    const idx = this.guests().findIndex(g => g.gid === guest.gid);
    if (idx >= 0) {
      this.currentIndex.set(idx);
      this.renderPreviewQr(guest);
    }
  }

  async renderPreviewQr(guest: Guest): Promise<void> {
    try {
      const canvas = document.getElementById('previewQrCanvas') as HTMLCanvasElement;
      if (canvas) {
        const QRCode = (await import('qrcode')).default;
        const qrUrl = this.getGuestInvitationUrl(guest);
        await QRCode.toCanvas(canvas, qrUrl, {
          width: 90,
          margin: 0,
          errorCorrectionLevel: 'H'
        });
      }
    } catch (e) {
      console.warn('QR preview render error', e);
    }
  }

  getGuestInvitationUrl(guest: Guest): string {
    const plan = this.activePlan();
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://engagement.loemheng.com';
    if (plan && plan.id && plan.id !== 'plan_hl_engagement_2026') {
      return `${origin}/plans/${plan.id}/invitation?gid=${guest.gid}`;
    }
    if (guest.url) return guest.url;
    return `${origin}/?gid=${guest.gid}`;
  }

  toggleSelectAll(): void {
    const all = this.isAllSelected();
    const set = new Set(this.selectedGuests());
    if (all) {
      this.filteredGuests().forEach(g => set.delete(g.gid));
    } else {
      this.filteredGuests().forEach(g => set.add(g.gid));
    }
    this.selectedGuests.set(set);
  }

  toggleGuestSelect(gid: string): void {
    const set = new Set(this.selectedGuests());
    if (set.has(gid)) set.delete(gid);
    else set.add(gid);
    this.selectedGuests.set(set);
  }

  clearSelection(): void {
    this.selectedGuests.set(new Set());
  }

  onSearchChange(): void {
    this.currentPage.set(1);
  }

  onFilterChange(): void {
    this.currentPage.set(1);
  }

  onSortChange(): void {
    this.currentPage.set(1);
  }

  prevPage(): void {
    if (this.currentPage() > 1) {
      this.currentPage.update(p => p - 1);
    }
  }

  nextPage(): void {
    if (this.currentPage() < this.totalPages()) {
      this.currentPage.update(p => p + 1);
    }
  }

  async downloadCurrent(): Promise<void> {
    const g = this.currentGuest();
    if (!g) return;
    try {
      this.isDownloading.set(true);
      await this.qrService.downloadSingle(g);
      g.qr_generated = 'yes';
      g.generated = true;
      this.gasApi.updateGenerated(g.gid, true).catch(() => {});
    } finally {
      this.isDownloading.set(false);
    }
  }

  async downloadGuestDirectly(guest: Guest): Promise<void> {
    await this.qrService.downloadSingle(guest);
    guest.qr_generated = 'yes';
    guest.generated = true;
    this.gasApi.updateGenerated(guest.gid, true).catch(() => {});
  }

  async downloadAll(): Promise<void> {
    if (this.guests().length === 0) return;
    this.isDownloading.set(true);
    try {
      await this.qrService.downloadBatchZip(this.guests(), progress => {
        this.batchProgress.set(progress);
      });
      this.guests.update(list => list.map(g => ({ ...g, qr_generated: 'yes', generated: true })));
      const gids = this.guests().map(g => g.gid);
      this.gasApi.batchUpdateMessage(undefined, gids, false).catch(() => {});
    } catch (err: any) {
      alert('មានបញ្ហាក្នុងការទាញយក ZIP: ' + err.message);
    } finally {
      this.batchProgress.set(null);
      this.isDownloading.set(false);
    }
  }

  // --- Add Guest Modal ---
  openAddGuestModal(): void {
    const nextNum = (this.guests().length + 1).toString().padStart(3, '0');
    this.newGuestGid = nextNum;
    this.newGuestTitle = '';
    this.newGuestName = '';
    this.newGuestPhone = '';
    this.newGuestSide = 'groom';
    this.newGuestTable = '';
    this.newGuestPax = 1;
    this.newGuestRSVP = 'pending';
    this.newGuestMessage = '';
    this.isAddModalOpen.set(true);
  }

  closeAddGuestModal(): void {
    this.isAddModalOpen.set(false);
  }

  async submitAddGuest(event: Event): Promise<void> {
    event.preventDefault();
    if (!this.newGuestName.trim()) {
      alert('សូមបញ្ចូលឈ្មោះភ្ញៀវ!');
      return;
    }

    const gid = this.newGuestGid.trim() || (this.guests().length + 1).toString().padStart(3, '0');
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://engagement.loemheng.com';
    const planId = this.activePlan().id;
    const guestUrl = planId === 'plan_hl_engagement_2026'
      ? `${origin}/?gid=${gid}`
      : `${origin}/plans/${planId}/invitation?gid=${gid}`;

    const guestPayload = {
      gid,
      planId,
      title: this.newGuestTitle.trim(),
      name: this.newGuestName.trim(),
      phone: this.newGuestPhone.trim(),
      side: this.newGuestSide,
      tableId: this.newGuestTable.trim(),
      pax: this.newGuestPax,
      rsvp: this.newGuestRSVP,
      url: guestUrl,
      is_invited: 'no',
      message: this.newGuestMessage.trim()
    };

    await this.gasApi.addGuest(guestPayload);
    this.closeAddGuestModal();
    await this.refreshGuests();
  }

  // --- Edit Guest Modal ---
  openEditGuestModal(guest: Guest): void {
    this.editingGuest.set(guest);
    this.editTitle = guest.title || '';
    this.editName = guest.name || '';
    this.editPhone = guest.phone || '';
    this.editSide = guest.side || 'groom';
    this.editTable = guest.tableId || '';
    this.editPax = Number(guest.pax) || 1;
    this.editRSVP = guest.rsvp || 'pending';
    this.editIsInvited = guest.is_invited === 'yes' ? 'yes' : 'no';
    this.editUrl = guest.url || '';
  }

  closeEditGuestModal(): void {
    this.editingGuest.set(null);
  }

  async submitEditGuest(event: Event): Promise<void> {
    event.preventDefault();
    const current = this.editingGuest();
    if (!current || !this.editName.trim()) return;

    const updatedData: Partial<Guest> = {
      title: this.editTitle.trim(),
      name: this.editName.trim(),
      phone: this.editPhone.trim(),
      side: this.editSide,
      tableId: this.editTable.trim(),
      pax: this.editPax,
      rsvp: this.editRSVP,
      is_invited: this.editIsInvited,
      url: this.editUrl.trim()
    };

    await this.gasApi.updateGuest(current.gid, updatedData);
    this.guests.update(list => list.map(g => g.gid === current.gid ? { ...g, ...updatedData } : g));
    this.closeEditGuestModal();
  }

  async confirmDeleteGuest(guest: Guest): Promise<void> {
    const confirmMsg = `${this.translationService.t('dash.confirm_delete')}\n"${this.qrService.getFullName(guest)}" (#${guest.gid})`;
    if (!confirm(confirmMsg)) return;

    await this.gasApi.deleteGuest(guest.gid);
    this.guests.update(list => list.filter(g => g.gid !== guest.gid));
    const set = new Set(this.selectedGuests());
    set.delete(guest.gid);
    this.selectedGuests.set(set);

    if (this.currentGuest()?.gid === guest.gid) {
      const remaining = this.guests();
      if (remaining.length > 0) {
        this.selectGuestForPreview(remaining[0]);
      }
    }
  }

  async toggleInvited(guest: Guest): Promise<void> {
    const nextState = guest.is_invited !== 'yes';
    guest.is_invited = nextState ? 'yes' : 'no';
    await this.gasApi.updateInvited(guest.gid, nextState);
  }

  async quickToggleRSVP(guest: Guest): Promise<void> {
    let nextRSVP = 'pending';
    if (!guest.rsvp || guest.rsvp === 'pending') nextRSVP = 'yes';
    else if (guest.rsvp === 'yes') nextRSVP = 'no';
    else if (guest.rsvp === 'no') nextRSVP = 'pending';

    guest.rsvp = nextRSVP;
    await this.gasApi.updateGuestRSVP(guest.gid, nextRSVP);
  }

  // --- Batch Operations ---
  async batchMarkSent(sent: boolean): Promise<void> {
    const selectedIds = Array.from(this.selectedGuests());
    if (selectedIds.length === 0) return;

    await this.gasApi.batchUpdateInvited(selectedIds, sent);
    const flag = sent ? 'yes' : 'no';
    this.guests.update(list =>
      list.map(g => selectedIds.includes(g.gid) ? { ...g, is_invited: flag } : g)
    );
    this.clearSelection();
  }

  async promptBatchAssignTable(): Promise<void> {
    const selectedIds = Array.from(this.selectedGuests());
    if (selectedIds.length === 0) return;

    const table = prompt('សូមបញ្ចូលលេខតុ ឬឈ្មោះតុ (ឧ. តុ VIP 1, តុ 05)៖');
    if (table === null) return;

    await this.gasApi.batchAssignTable(selectedIds, table.trim());
    this.guests.update(list =>
      list.map(g => selectedIds.includes(g.gid) ? { ...g, tableId: table.trim() } : g)
    );
    this.clearSelection();
  }

  async promptBatchAssignSide(): Promise<void> {
    const selectedIds = Array.from(this.selectedGuests());
    if (selectedIds.length === 0) return;

    const side = prompt('កំណត់ភាគី៖\n1 = ខាងកូនកំលោះ (groom)\n2 = ខាងកូនក្រមុំ (bride)\n3 = ទាំងសងខាង (mutual)', '1');
    if (!side) return;

    let targetSide = 'groom';
    if (side === '2' || side.toLowerCase() === 'bride') targetSide = 'bride';
    if (side === '3' || side.toLowerCase() === 'mutual') targetSide = 'mutual';

    await this.gasApi.batchAssignSide(selectedIds, targetSide);
    this.guests.update(list =>
      list.map(g => selectedIds.includes(g.gid) ? { ...g, side: targetSide } : g)
    );
    this.clearSelection();
  }

  async confirmBatchDelete(): Promise<void> {
    const selectedIds = Array.from(this.selectedGuests());
    if (selectedIds.length === 0) return;

    const msg = this.translationService.t('dash.confirm_batch_delete').replace('{count}', selectedIds.length.toString());
    if (!confirm(msg)) return;

    await this.gasApi.batchDeleteGuests(selectedIds);
    this.guests.update(list => list.filter(g => !selectedIds.includes(g.gid)));
    this.clearSelection();

    const remaining = this.guests();
    if (remaining.length > 0) {
      this.selectGuestForPreview(remaining[0]);
    }
  }

  // --- Message Template Actions ---
  async syncMessagesToSheet(): Promise<void> {
    const selectedIds = Array.from(this.selectedGuests());
    if (selectedIds.length === 0) return;

    const success = await this.gasApi.copyMessageToGuests(this.messageTemplate, selectedIds);
    if (success) {
      alert(this.translationService.t('dash.alert_synced_messages').replace('{n}', String(selectedIds.length)));
    }
  }

  async copyMessageToSelected(): Promise<void> {
    const template = this.messageTemplate;
    const selectedIds = Array.from(this.selectedGuests());
    if (selectedIds.length === 0) return;

    let fullOutput = '';
    for (const gid of selectedIds) {
      const g = this.guests().find(item => item.gid === gid);
      if (g) {
        const text = template
          .replace(/\{title\}/g, g.title || '')
          .replace(/\{name\}/g, g.name || '')
          .replace(/\{gid\}/g, g.gid)
          .replace(/\{table\}/g, g.tableId || '—')
          .replace(/\{pax\}/g, (g.pax || 1).toString())
          .replace(/\{link\}/g, this.getGuestInvitationUrl(g));
        fullOutput += `=== ${this.qrService.getFullName(g)} ===\n${text}\n\n`;
      }
    }

    await navigator.clipboard.writeText(fullOutput);
    alert(this.translationService.t('dash.alert_copied_messages').replace('{n}', String(selectedIds.length)));
  }

  async saveTemplateToSheet(): Promise<void> {
    const success = await this.gasApi.updateDefaultMessage(this.messageTemplate);
    if (success) {
      alert(this.translationService.t('common.saved_success'));
    }
  }

  // --- Share Modal & Social Share ---
  openShareModal(guest: Guest): void {
    this.sharingGuest.set(guest);
  }

  closeShareModal(): void {
    this.sharingGuest.set(null);
  }

  generateGuestFullMessage(g: Guest): string {
    const full = this.qrService.getFullName(g);
    const rsvp = this.getRSVPText(g.rsvp);
    const pax = g.pax ? `${g.pax} នាក់` : '1 នាក់';
    const link = this.getGuestInvitationUrl(g);
    const plan = this.activePlan();
    const tableStr = g.tableId ? `\n• តុអង្គុយទទួល៖ ${g.tableId}` : '';

    return `សួស្តី ${full}! 

សូមគោរពអញ្ជើញ ចូលរួមជាភ្ញៀវកិត្តិយសក្នុង${plan.title} របស់យើងខ្ញុំ 🥂💍👰‍♀️🤵‍♂️

💌 សូមចុចតំណខាងក្រោមដើម្បីពិនិត្យធៀប និងបញ្ជាក់ការចូលរួម៖
${link}

📋 ព័ត៌មានលម្អិត៖
• ចំនួនភ្ញៀវចូលរួម៖ ${pax}
• ស្ថានភាព៖ ${rsvp}${tableStr}

🗓️ កាលបរិច្ឆេទ៖ ${plan.date} (ម៉ោង ${plan.time || '០៨:០០ ព្រឹក'})
📌 ទីតាំង៖ ${plan.location}
${plan.googleMapsUrl ? '📍 ផែនទី Google Map: ' + plan.googleMapsUrl : ''}

សូមអរគុណ និងរីករាយស្វាគមន៍វត្តមានដ៏ឧត្តុង្គឧត្តម! 🙏🏻`;
  }

  generateGuestShortMessage(g: Guest): string {
    const full = this.qrService.getFullName(g);
    const link = this.getGuestInvitationUrl(g);
    const plan = this.activePlan();

    return `សួស្តី ${full}! សូមគោរពអញ្ជើញចូលរួម ${plan.title} 🥂💍
💌 តំណភ្ជាប់ធៀប៖ ${link}
🗓️ ${plan.date} នៅ ${plan.location}។ ជួបគ្នាដោយក្ដីរីករាយ! 🙏🏻`;
  }

  shareViaTelegram(guest: Guest): void {
    const text = this.generateGuestFullMessage(guest);
    const url = this.getGuestInvitationUrl(guest);
    const tgUrl = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
    window.open(tgUrl, '_blank');
  }

  shareViaWhatsApp(guest: Guest): void {
    const text = this.generateGuestFullMessage(guest);
    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    window.open(waUrl, '_blank');
  }

  async copyInvitationLink(guest: Guest): Promise<void> {
    const link = this.getGuestInvitationUrl(guest);
    await navigator.clipboard.writeText(link);
    alert(this.translationService.t('dash.link_copied'));
  }

  async copyText(text: string): Promise<void> {
    await navigator.clipboard.writeText(text);
    alert(this.translationService.t('dash.copied'));
  }

  // --- CSV Import & Export ---
  openImportModal(): void {
    this.importRawText = '';
    this.importFileStatus.set(null);
    this.isImportModalOpen.set(true);
  }

  closeImportModal(): void {
    this.isImportModalOpen.set(false);
  }

  async onCsvFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    // Reset so picking the same file again still fires (change).
    input.value = '';
    if (file) await this.loadImportFile(file);
  }

  onImportDragOver(event: DragEvent): void {
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    this.isImportDragging.set(true);
  }

  async onImportDrop(event: DragEvent): Promise<void> {
    event.preventDefault();
    this.isImportDragging.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) await this.loadImportFile(file);
  }

  /** Excel template with the columns the importer recognises, plus two example rows. */
  downloadImportTemplate(): void {
    exportXlsx({
      filename: 'guest-import-template',
      sheetName: 'Guests',
      columns: [
        { header: 'គោរមងារ (Title)', width: 18 },
        { header: 'ឈ្មោះ (Name)', width: 28 },
        { header: 'ទូរស័ព្ទ (Phone)', width: 18 },
        { header: 'ភាគី (Side)', width: 16 },
        { header: 'តុ (Table)', width: 14 },
        { header: 'Pax', width: 8, numberFormat: 'integer' }
      ],
      rows: [
        ['ឯកឧត្តម', 'ជា សុផារ៉ា', '012 345 678', 'groom', 'តុ VIP 1', 2],
        ['កញ្ញា', 'សុខ គីមហុង', '', 'bride', 'តុ 02', 1]
      ]
    }).catch(err => console.error('Template download failed', err));
  }

  private async loadImportFile(file: File): Promise<void> {

    const isXlsx = /\.xlsx$/i.test(file.name) || file.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    if (/\.xls$/i.test(file.name)) {
      this.importFileStatus.set({ text: 'ឯកសារ .xls ចាស់មិនគាំទ្រទេ — សូម Save As ជា .xlsx', error: true });
      return;
    }

    try {
      if (isXlsx) {
        const rows = await readXlsxRows(await file.arrayBuffer());
        // Tab-separated so names containing commas survive; the preview stays editable.
        this.importRawText = rows
          .map(r => r.map(cell => cell.replace(/[\t\r\n]+/g, ' ')).join('\t'))
          .join('\n');
        this.importFileStatus.set({ text: `${file.name} — ${rows.length} ជួរ`, error: false });
      } else {
        this.importRawText = await file.text();
        this.importFileStatus.set({ text: file.name, error: false });
      }
    } catch (err) {
      console.error('Import file read failed', err);
      this.importFileStatus.set({ text: 'មិនអាចអានឯកសារនេះបានទេ', error: true });
    }
  }

  /** Maps header cells (English or Khmer) to guest fields; null when the row is not a usable header. */
  private detectImportHeader(cells: string[]): Record<'title' | 'name' | 'phone' | 'side' | 'table' | 'pax', number> | null {
    const lower = cells.map(c => c.toLowerCase());
    const find = (...keys: string[]) => lower.findIndex(c => keys.some(k => c.includes(k)));
    const name = find('name', 'ឈ្មោះ');
    if (name < 0) return null;
    return {
      title: find('title', 'គោរមងារ'),
      name,
      phone: find('phone', 'ទូរស័ព្ទ'),
      side: find('side', 'ភាគី', 'affiliation'),
      table: find('table', 'តុ'),
      pax: find('pax', 'ចំនួន')
    };
  }

  async processImport(): Promise<void> {
    const lines = this.importRawText.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length === 0) return;

    let addedCount = 0;
    const currentMaxNum = this.guests().length;
    // Excel/Sheets data is tab-separated; only fall back to comma/semicolon when there are no tabs.
    const splitLine = (line: string) => (line.includes('\t') ? line.split('\t') : line.split(/[,;]/)).map(p => p.trim());
    const header = this.detectImportHeader(splitLine(lines[0]));

    for (let i = header ? 1 : 0; i < lines.length; i++) {
      const parts = splitLine(lines[i]);
      if (parts.length === 0 || parts.every(p => !p)) continue;

      let title = '';
      let name = '';
      let phone = '';
      let side = 'groom';
      let table = '';
      let pax = 1;
      const parseSide = (v: string) => {
        const s = v.toLowerCase();
        if (s.includes('bride') || v.includes('ស្រី') || v.includes('ក្រមុំ')) return 'bride';
        if (s.includes('mutual') || v.includes('ទាំងសង')) return 'mutual';
        return 'groom';
      };

      if (header) {
        const at = (idx: number) => (idx >= 0 ? parts[idx] || '' : '');
        title = at(header.title);
        name = at(header.name);
        phone = at(header.phone);
        if (at(header.side)) side = parseSide(at(header.side));
        table = at(header.table);
        pax = parseInt(at(header.pax), 10) || 1;
        if (!name) continue;
      } else if (!parts[0]) {
        continue;
      } else if (parts.length === 1) {
        name = parts[0];
      } else if (parts.length === 2) {
        title = parts[0];
        name = parts[1];
      } else if (parts.length >= 3) {
        title = parts[0];
        name = parts[1];
        side = parseSide(parts[2]);
        if (parts[3]) table = parts[3];
        if (parts[4]) pax = parseInt(parts[4], 10) || 1;
      }

      const gid = (currentMaxNum + addedCount + 1).toString().padStart(3, '0');
      const origin = typeof window !== 'undefined' ? window.location.origin : 'https://engagement.loemheng.com';
      const planId = this.activePlan().id;
      const guestUrl = planId === 'plan_hl_engagement_2026'
        ? `${origin}/?gid=${gid}`
        : `${origin}/plans/${planId}/invitation?gid=${gid}`;

      const newGuest: Guest = {
        gid,
        planId,
        title,
        name,
        ...(phone ? { phone } : {}),
        side,
        tableId: table,
        pax,
        rsvp: 'pending',
        is_invited: 'no',
        qr_generated: 'no',
        generated: false,
        url: guestUrl
      };

      await this.gasApi.addGuest(newGuest as any);
      addedCount++;
    }

    this.closeImportModal();
    await this.refreshGuests();
    alert(this.translationService.t('dash.import_success') + ` (${addedCount} ${this.translationService.t('edash.kpi_guests_unit')})`);
  }

  exportExcel(): void {
    const rows = this.guests().map(g => [
      g.gid,
      g.title || '',
      g.name || '',
      g.phone || '',
      g.side || 'groom',
      g.tableId || '',
      Number(g.pax) || 1,
      g.rsvp || 'pending',
      g.is_invited === 'yes' ? 'Sent' : 'Not Sent',
      g.qr_generated === 'yes' || g.generated ? 'Yes' : 'No',
      this.getGuestInvitationUrl(g)
    ]);

    exportXlsx({
      filename: `guests_${this.activePlan().id}_${new Date().toISOString().slice(0, 10)}`,
      sheetName: 'Guests',
      columns: [
        { header: 'ID' },
        { header: 'Title' },
        { header: 'Name' },
        { header: 'Phone' },
        { header: 'Side' },
        { header: 'Table' },
        { header: 'Pax', numberFormat: 'integer' },
        { header: 'RSVP' },
        { header: 'Invitation Sent' },
        { header: 'QR Generated' },
        { header: 'URL', width: 50 }
      ],
      rows
    }).catch(err => console.error('Excel export failed', err));
  }

  printGuestList(): void {
    window.print();
  }

  // --- Helper Label Formats ---
  getSideLabel(side?: string): string {
    if (side === 'bride') return this.translationService.t('dash.side_bride');
    if (side === 'mutual' || side === 'both') return this.translationService.t('dash.side_mutual');
    return this.translationService.t('dash.side_groom');
  }

  getRSVPText(rsvp?: string): string {
    if (rsvp === 'yes' || rsvp === 'YES') return this.translationService.t('dash.rsvp_yes');
    if (rsvp === 'no' || rsvp === 'NO') return this.translationService.t('dash.rsvp_no');
    return this.translationService.t('dash.rsvp_pending');
  }

  getRSVPClass(rsvp?: string): string {
    if (rsvp === 'yes' || rsvp === 'YES') return 'badge-success';
    if (rsvp === 'no' || rsvp === 'NO') return 'badge-danger';
    return 'badge-warning';
  }

  getRSVPIcon(rsvp?: string): string {
    if (rsvp === 'yes' || rsvp === 'YES') return 'fa-circle-check';
    if (rsvp === 'no' || rsvp === 'NO') return 'fa-circle-xmark';
    return 'fa-clock';
  }
}
