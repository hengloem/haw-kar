import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GasApiService } from '../../core/services/gas-api.service';
import { QrGeneratorService, BatchProgress } from '../../core/services/qr-generator.service';
import { TranslationService, TranslatePipe } from '../../core/services/translation.service';
import { Guest } from '../../core/models/guest.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  template: `
    <div class="dashboard-page">
      <!-- Dashboard Header -->
      <div class="dash-header">
        <div class="header-left">
          <h1><i class="fa-solid fa-qrcode gold-icon"></i> {{ 'dash.title' | translate }}</h1>
          <p class="subtitle">{{ 'dash.subtitle' | translate }}</p>
        </div>
        <div class="header-stats">
          <div class="stat-pill">
            <i class="fa-solid fa-users"></i>
            <div>
              <span class="pill-number">{{ guests().length }}</span>
              <span class="pill-label">{{ 'dash.total_guests' | translate }}</span>
            </div>
          </div>
          <div class="stat-pill">
            <i class="fa-solid fa-circle-check text-green"></i>
            <div>
              <span class="pill-number">{{ processedCount() }}</span>
              <span class="pill-label">{{ 'dash.qr_generated' | translate }}</span>
            </div>
          </div>
          <div class="stat-pill">
            <i class="fa-solid fa-clock text-amber"></i>
            <div>
              <span class="pill-number">{{ pendingCount() }}</span>
              <span class="pill-label">{{ 'dash.qr_pending' | translate }}</span>
            </div>
          </div>
          <div class="stat-pill">
            <i class="fa-solid fa-envelope text-blue"></i>
            <div>
              <span class="pill-number">{{ messageCount() }}</span>
              <span class="pill-label">{{ 'dash.has_message' | translate }}</span>
            </div>
          </div>
          <div class="stat-pill">
            <i class="fa-solid fa-heart text-red"></i>
            <div>
              <span class="pill-number">{{ wishCount() }}</span>
              <span class="pill-label">{{ 'dash.wishes_count' | translate }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Main Split Content -->
      <div class="split-layout">
        <!-- LEFT PANEL: Preview & Batch Controls -->
        <div class="left-panel">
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
                <span class="badge" [ngClass]="getRSVPClass(currentGuest() ? currentGuest()!.rsvp : '')">
                  {{ getRSVPText(currentGuest() ? currentGuest()!.rsvp : '') }}
                </span>
              </div>
              <div class="meta-item">
                <span class="meta-label">{{ 'dash.order_label' | translate }}</span>
                <span class="meta-val">{{ currentIndex() + 1 }} / {{ guests().length }}</span>
              </div>
            </div>

            <!-- Action Buttons -->
            <div class="panel-actions-row">
              <button class="btn btn-primary" (click)="downloadCurrent()" [disabled]="isDownloading() || !currentGuest()">
                <i class="fa-solid fa-download"></i> {{ 'dash.download_png' | translate }}
              </button>
              <button class="btn btn-secondary" (click)="downloadAll()" [disabled]="isDownloading() || guests().length === 0">
                <i class="fa-solid fa-file-zipper"></i> {{ 'dash.download_zip' | translate }}
              </button>
            </div>
          </div>

          <!-- Message Template Editor -->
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
              <textarea [(ngModel)]="messageTemplate" rows="6" class="template-textarea" [placeholder]="'dash.template_ph' | translate"></textarea>
              <div class="template-footer">
                <small class="hint-text">
                  <i class="fa-solid fa-circle-info"></i> {{ 'dash.template_hint' | translate }} <code>{{ '{title}' }}</code>, <code>{{ '{name}' }}</code>, <code>{{ '{gid}' }}</code>
                </small>
                <button class="btn btn-sm btn-primary" (click)="saveTemplateToSheet()">
                  <i class="fa-solid fa-floppy-disk"></i> {{ 'common.save' | translate }}
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- RIGHT PANEL: Guest Table & Management -->
        <div class="right-panel">
          <div class="guest-card glass-card">
            <div class="table-top-bar">
              <div class="search-input-wrapper">
                <i class="fa-solid fa-magnifying-glass"></i>
                <input type="text" [(ngModel)]="searchTerm" [placeholder]="'dash.search_ph' | translate" (keyup)="onSearchChange()" />
              </div>
              <div class="top-controls">
                <button class="btn btn-sm btn-primary" (click)="openAddGuestModal()">
                  <i class="fa-solid fa-user-plus"></i> {{ 'dash.add_guest' | translate }}
                </button>
                <button class="btn btn-sm btn-outline" (click)="refreshGuests()">
                  <i class="fa-solid fa-arrows-rotate"></i> {{ 'dash.refresh' | translate }}
                </button>
              </div>
            </div>

            <!-- Table -->
            <div class="table-responsive">
              <table class="guest-table">
                <thead>
                  <tr>
                    <th class="col-check">
                      <input type="checkbox" [checked]="isAllSelected()" (change)="toggleSelectAll()" />
                    </th>
                    <th class="col-num">#</th>
                    <th>{{ 'dash.th_name' | translate }}</th>
                    <th>{{ 'dash.th_qr' | translate }}</th>
                    <th>{{ 'dash.th_rsvp' | translate }}</th>
                    <th>{{ 'dash.th_actions' | translate }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (guest of pagedGuests(); track guest.gid; let i = $index) {
                    <tr [class.selected]="selectedGuests().has(guest.gid)" [class.active-preview]="currentGuest() && currentGuest()!.gid === guest.gid" (click)="selectGuestForPreview(guest)">
                      <td class="col-check" (click)="$event.stopPropagation()">
                        <input type="checkbox" [checked]="selectedGuests().has(guest.gid)" (change)="toggleGuestSelect(guest.gid)" />
                      </td>
                      <td class="col-num">#{{ guest.gid }}</td>
                      <td>
                        <div class="guest-name-cell">
                          <strong class="g-name">{{ qrService.getFullName(guest) }}</strong>
                          <div class="guest-tags-row">
                            @if (guest.opened_at) {
                              <small class="g-opened text-green"><i class="fa-regular fa-envelope-open"></i> {{ 'dash.opened_inv' | translate }}</small>
                            }
                            @if (guest.is_invited === 'yes') {
                              <span class="badge badge-invited" (click)="toggleInvited(guest)" title="toggle"><i class="fa-solid fa-paper-plane"></i> {{ 'dash.sent' | translate }}</span>
                            } @else {
                              <span class="badge badge-not-invited" (click)="toggleInvited(guest)" title="toggle">{{ 'dash.not_sent' | translate }}</span>
                            }
                          </div>
                          @if (guest.note) {
                            <small class="g-wish"><i class="fa-solid fa-heart text-red"></i> "{{ guest.note }}"</small>
                          }
                        </div>
                      </td>
                      <td>
                        <span class="badge" [ngClass]="guest.qr_generated === 'yes' || guest.generated ? 'badge-success' : 'badge-warning'">
                          <i class="fa-solid" [ngClass]="guest.qr_generated === 'yes' || guest.generated ? 'fa-circle-check' : 'fa-clock'"></i>
                          {{ (guest.qr_generated === 'yes' || guest.generated) ? ('dash.qr_generated' | translate) : ('dash.qr_pending' | translate) }}
                        </span>
                      </td>
                      <td>
                        <span class="badge" [ngClass]="getRSVPClass(guest.rsvp)">
                          <i class="fa-solid" [ngClass]="getRSVPIcon(guest.rsvp)"></i>
                          {{ getRSVPText(guest.rsvp) }}
                          @if (guest.pax) {
                            ({{ guest.pax }})
                          }
                        </span>
                      </td>
                      <td (click)="$event.stopPropagation()">
                        <div class="actions-group">
                          <button class="btn-action copy" [title]="'dash.template_title' | translate" (click)="openMessageGenerator(guest)">
                            <i class="fa-solid fa-paper-plane"></i>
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
                      <td colspan="6" class="empty-state">
                        <i class="fa-solid fa-users-slash"></i>
                        <p>{{ 'dash.empty_guests' | translate }}</p>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            <!-- Table Pagination -->
            <div class="table-pagination">
              <span class="page-info">
                {{ pagedGuests().length }} / {{ filteredGuests().length }}
              </span>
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
        </div>
      </div>
    </div>

    <!-- Message Generator Modal -->
    @if (selectedGuestForMsg()) {
      <div class="modal-overlay" (click)="closeMessageGenerator()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3><i class="fa-solid fa-paper-plane gold-icon"></i> សារអញ្ជើញសម្រាប់ {{ qrService.getFullName(selectedGuestForMsg()!) }}</h3>
            <button class="close-btn" (click)="closeMessageGenerator()"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <div class="modal-body">
            <div class="form-group">
              <label><i class="fa-solid fa-file-lines"></i> សារពេញលេញ (Full Message):</label>
              <textarea [value]="generatedFullMessage()" rows="7" readonly class="generated-textarea"></textarea>
              <div class="modal-action-row">
                <button class="btn btn-sm btn-primary" (click)="copyText(generatedFullMessage())">
                  <i class="fa-solid fa-copy"></i> ចម្លងសារពេញ
                </button>
              </div>
            </div>
            <div class="form-group">
              <label><i class="fa-brands fa-telegram"></i> សារខ្លីសម្រាប់បណ្តាញសង្គម (Short Message):</label>
              <textarea [value]="generatedShortMessage()" rows="4" readonly class="generated-textarea"></textarea>
              <div class="modal-action-row">
                <button class="btn btn-sm btn-secondary" (click)="copyText(generatedShortMessage())">
                  <i class="fa-solid fa-copy"></i> ចម្លងសារខ្លី
                </button>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="closeMessageGenerator()">បិទ</button>
          </div>
        </div>
      </div>
    }

    <!-- Add Guest Modal -->
    @if (isAddModalOpen()) {
      <div class="modal-overlay" (click)="closeAddGuestModal()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3><i class="fa-solid fa-user-plus gold-icon"></i> {{ 'dash.modal_add_title' | translate }}</h3>
            <button class="close-btn" (click)="closeAddGuestModal()"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <form (submit)="submitAddGuest($event)" class="modal-body">
            <div class="form-row">
              <div class="form-group">
                <label>{{ 'dash.guest_id' | translate }} *</label>
                <input type="text" [(ngModel)]="newGuestGid" name="newGid" required />
              </div>
              <div class="form-group">
                <label>{{ 'dash.field_title' | translate }}</label>
                <input type="text" [(ngModel)]="newGuestTitle" name="newTitle" placeholder="ឧ. លោក, អ្នកស្រី, ឯកឧត្តម..." />
              </div>
            </div>
            <div class="form-group">
              <label>{{ 'dash.field_name' | translate }}</label>
              <input type="text" [(ngModel)]="newGuestName" name="newName" required placeholder="ឧ. ជា សុផារ៉ា" />
            </div>
            <div class="form-group">
              <label>URL</label>
              <input type="text" [(ngModel)]="newGuestUrl" name="newUrl" placeholder="https://engagement.loemheng.com/?gid=..." />
            </div>
            <div class="form-group">
              <label>{{ 'dash.template_title' | translate }}</label>
              <textarea [(ngModel)]="newGuestMessage" name="newMsg" rows="3" [placeholder]="'dash.template_ph' | translate"></textarea>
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

    <!-- Edit Guest Modal -->
    @if (editingGuest()) {
      <div class="modal-overlay" (click)="closeEditGuestModal()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3><i class="fa-solid fa-pen-to-square gold-icon"></i> {{ 'dash.modal_edit_title' | translate }} (#{{ editingGuest()!.gid }})</h3>
            <button class="close-btn" (click)="closeEditGuestModal()"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <form (submit)="submitEditGuest($event)" class="modal-body">
            <div class="form-group">
              <label>{{ 'dash.field_title' | translate }}</label>
              <input type="text" [(ngModel)]="editTitle" name="editTitle" placeholder="ឧ. លោក, អ្នកស្រី..." />
            </div>
            <div class="form-group">
              <label>{{ 'dash.field_name' | translate }}</label>
              <input type="text" [(ngModel)]="editName" name="editName" required />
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

    <!-- Batch Download Progress Modal -->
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
      max-width: 1560px;
      margin: 0;
      padding: 24px 32px 64px;
    }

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
      font-size: 0.95rem;
      margin-top: 4px;
    }

    .gold-icon {
      color: #f5b80f;
    }

    .header-stats {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
    }

    .stat-pill {
      background: #ffffff;
      border: 1px solid rgba(245, 184, 15, 0.3);
      padding: 8px 14px;
      border-radius: var(--radius-sm);
      display: flex;
      align-items: center;
      gap: 10px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
    }

    .stat-pill i {
      font-size: 1.2rem;
    }

    .pill-number {
      display: block;
      font-size: 1.15rem;
      font-weight: 700;
      color: #1e293b;
      line-height: 1.1;
    }

    .pill-label {
      font-size: 0.72rem;
      color: #64748b;
    }

    /* Split Layout */
    .split-layout {
      display: grid;
      grid-template-columns: 460px 1fr;
      gap: 24px;
    }

    /* Left Panel */
    .left-panel {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .panel-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 20px;
      border-bottom: 1px solid #e2e8f0;
    }

    .panel-header h2 {
      font-size: 1.1rem;
      color: #1e293b;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .dim-badge {
      background: #f1f5f9;
      color: #64748b;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 0.75rem;
    }

    /* Preview Card */
    .preview-card {
      overflow: hidden;
    }

    .preview-frame-wrapper {
      padding: 16px 20px;
      background: #0f172a;
      display: flex;
      justify-content: center;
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
      font-family: var(--font-muol);
      color: rgb(245, 184, 15);
      font-size: 0.85rem;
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
      gap: 10px;
      padding: 16px 20px;
      background: #fafaf9;
      border-bottom: 1px solid #e2e8f0;
      font-size: 0.85rem;
    }

    .meta-label {
      color: #64748b;
      display: block;
    }

    .meta-val {
      color: #0f172a;
    }

    .panel-actions-row {
      display: flex;
      gap: 10px;
      padding: 16px 20px;
    }

    .panel-actions-row .btn {
      flex: 1;
    }

    /* Template Card */
    .template-body {
      padding: 16px 20px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .template-toolbar {
      display: flex;
      justify-content: space-between;
      gap: 8px;
    }

    .template-textarea {
      width: 100%;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 10px;
      font-size: 0.85rem;
      outline: none;
      resize: vertical;
    }

    .template-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .hint-text {
      color: #64748b;
      font-size: 0.75rem;
    }

    /* Right Panel: Guest Table */
    .guest-card {
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .table-top-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
    }

    .search-input-wrapper {
      display: flex;
      align-items: center;
      gap: 8px;
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      padding: 8px 14px;
      border-radius: 8px;
      width: 100%;
      max-width: 360px;
    }

    .search-input-wrapper input {
      border: none;
      background: transparent;
      outline: none;
      width: 100%;
      font-size: 0.9rem;
    }

    .guest-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.9rem;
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

    .guest-name-cell {
      display: flex;
      flex-direction: column;
    }

    .g-name {
      color: #0f172a;
    }

    .g-wish {
      color: #92400e;
      font-size: 0.8rem;
    }

    .actions-group {
      display: flex;
      gap: 6px;
    }

    .btn-action {
      width: 32px;
      height: 32px;
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.85rem;
      transition: all 0.15s ease;
    }

    .btn-action.copy {
      background: #e0f2fe;
      color: #0284c7;
    }
    .btn-action.copy:hover { background: #bae6fd; }

    .btn-action.download {
      background: #fef3c7;
      color: #b45309;
    }
    .btn-action.download:hover { background: #fde68a; }

    .btn-action.edit {
      background: #f3e8ff;
      color: #7e22ce;
    }
    .btn-action.edit:hover { background: #e9d5ff; }

    .btn-action.delete {
      background: #fee2e2;
      color: #dc2626;
    }
    .btn-action.delete:hover { background: #fecaca; }

    .guest-tags-row {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-top: 3px;
      flex-wrap: wrap;
    }

    .g-opened {
      font-size: 0.72rem;
      color: #16a34a;
      display: inline-flex;
      align-items: center;
      gap: 3px;
    }

    .badge-invited {
      background: #dcfce7;
      color: #15803d;
      cursor: pointer;
      font-size: 0.7rem;
      padding: 2px 6px;
      border-radius: 4px;
      display: inline-flex;
      align-items: center;
      gap: 3px;
      transition: all 0.2s;
    }
    .badge-invited:hover {
      background: #bbf7d0;
    }

    .badge-not-invited {
      background: #f1f5f9;
      color: #64748b;
      cursor: pointer;
      font-size: 0.7rem;
      padding: 2px 6px;
      border-radius: 4px;
      display: inline-flex;
      align-items: center;
      gap: 3px;
      transition: all 0.2s;
    }
    .badge-not-invited:hover {
      background: #e2e8f0;
      color: #334155;
    }

    .modal-header {
      padding: 16px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid #e2e8f0;
      background: #fafaf9;
    }

    .modal-header h3 {
      font-size: 1.1rem;
      color: #1e293b;
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0;
    }

    .close-btn {
      font-size: 1.2rem;
      color: #64748b;
      background: none;
      border: none;
      cursor: pointer;
      padding: 4px;
    }
    .close-btn:hover {
      color: #0f172a;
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
      font-family: inherit;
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

    .table-pagination {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-top: 10px;
      border-top: 1px solid #e2e8f0;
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
      display: flex;
      align-items: center;
      justify-content: center;
      background: #f1f5f9;
      color: #334155;
    }

    .btn-page:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }

    .generated-textarea {
      width: 100%;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 10px;
      font-size: 0.85rem;
      outline: none;
    }

    .modal-action-row {
      margin-top: 6px;
      display: flex;
      gap: 8px;
    }

    .progress-modal-card {
      text-align: center;
      padding: 30px;
      max-width: 440px;
    }

    .progress-modal-header i {
      font-size: 2.5rem;
      margin-bottom: 12px;
    }

    .progress-status-text {
      font-size: 0.9rem;
      color: #475569;
      margin: 12px 0;
    }

    .progress-stats-row {
      display: flex;
      justify-content: space-between;
      font-size: 0.85rem;
      color: #64748b;
    }

    @media (max-width: 1024px) {
      .split-layout {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 768px) {
      .dashboard-page {
        padding: 16px 12px 60px;
      }
      .dash-header {
        flex-direction: column;
        align-items: stretch;
        gap: 14px;
      }
      .header-stats {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        width: 100%;
      }
      .stat-pill {
        flex: 1 1 calc(50% - 8px);
        padding: 8px 10px;
      }
      .panel-actions-row {
        flex-direction: column;
      }
      .current-meta-grid {
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }
      .table-top-bar {
        flex-direction: column;
        align-items: stretch;
      }
      .search-input-wrapper {
        max-width: 100%;
      }
    }

    @media (max-width: 480px) {
      .stat-pill {
        flex: 1 1 100%;
      }
      .current-meta-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class DashboardComponent implements OnInit {
  readonly gasApi = inject(GasApiService);
  readonly qrService = inject(QrGeneratorService);
  readonly translationService = inject(TranslationService);

  readonly guests = signal<Guest[]>([]);
  readonly selectedGuests = signal<Set<string>>(new Set());
  readonly currentIndex = signal<number>(0);
  readonly isDownloading = signal<boolean>(false);
  readonly batchProgress = signal<BatchProgress | null>(null);

  searchTerm = '';
  currentPage = signal<number>(1);
  pageSize = 10;
  messageTemplate = '';

  selectedGuestForMsg = signal<Guest | null>(null);

  // Add Guest Modal state
  readonly isAddModalOpen = signal<boolean>(false);
  newGuestGid = '';
  newGuestTitle = '';
  newGuestName = '';
  newGuestUrl = '';
  newGuestMessage = '';

  // Edit Guest Modal state
  readonly editingGuest = signal<Guest | null>(null);
  editTitle = '';
  editName = '';
  editUrl = '';

  // Stats
  readonly processedCount = computed(() =>
    this.guests().filter(g => g.qr_generated === 'yes' || g.generated).length
  );
  readonly pendingCount = computed(() =>
    this.guests().length - this.processedCount()
  );
  readonly messageCount = computed(() =>
    this.guests().filter(g => !!g.message && g.message.trim() !== '').length
  );
  readonly wishCount = computed(() =>
    this.guests().filter(g => !!g.note && g.note.trim() !== '').length
  );

  readonly currentGuest = computed(() => {
    const list = this.guests();
    const idx = this.currentIndex();
    return list[idx] || null;
  });

  readonly currentGuestName = computed(() => {
    const g = this.currentGuest();
    return g ? this.qrService.getFullName(g) : 'សាកល្បង';
  });

  readonly filteredGuests = computed(() => {
    const query = this.searchTerm.trim().toLowerCase();
    if (!query) return this.guests();
    return this.guests().filter(g => {
      const full = `${g.title || ''} ${g.name || ''}`.toLowerCase();
      return full.includes(query) || (g.gid && g.gid.includes(query));
    });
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

  async ngOnInit(): Promise<void> {
    await this.refreshGuests();
    await this.loadDefaultTemplate();
  }

  async refreshGuests(): Promise<void> {
    const data = await this.gasApi.getAllGuests();
    this.guests.set(data);
    if (data.length > 0) {
      this.selectGuestForPreview(data[0]);
    }
  }

  async loadDefaultTemplate(): Promise<void> {
    this.messageTemplate = await this.gasApi.getDefaultMessage();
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
        const qrUrl = guest.url || `https://engagement.loemheng.com/?gid=${guest.gid}`;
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

  onSearchChange(): void {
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
      // Mark as generated
      g.qr_generated = 'yes';
      g.generated = true;
      this.gasApi.updateGenerated(g.gid, true).catch(err => console.warn('Sync generated err', err));
    } finally {
      this.isDownloading.set(false);
    }
  }

  async downloadGuestDirectly(guest: Guest): Promise<void> {
    await this.qrService.downloadSingle(guest);
    guest.qr_generated = 'yes';
    guest.generated = true;
    this.gasApi.updateGenerated(guest.gid, true).catch(err => console.warn('Sync generated err', err));
  }

  async downloadAll(): Promise<void> {
    if (this.guests().length === 0) return;
    this.isDownloading.set(true);
    try {
      await this.qrService.downloadBatchZip(this.guests(), progress => {
        this.batchProgress.set(progress);
      });
      // Mark all generated
      this.guests.update(list => list.map(g => ({ ...g, qr_generated: 'yes', generated: true })));
      // Sync generated status to Google Sheets in background
      const gids = this.guests().map(g => g.gid);
      this.gasApi.batchUpdateMessage(undefined, gids, false).catch(err => console.warn('Sync batch generated err', err));
    } catch (err: any) {
      alert('មានបញ្ហាក្នុងការទាញយក ZIP: ' + err.message);
    } finally {
      this.batchProgress.set(null);
      this.isDownloading.set(false);
    }
  }

  openAddGuestModal(): void {
    const nextNum = (this.guests().length + 1).toString().padStart(3, '0');
    this.newGuestGid = nextNum;
    this.newGuestTitle = '';
    this.newGuestName = '';
    this.newGuestUrl = '';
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
    const guestPayload = {
      gid,
      title: this.newGuestTitle.trim(),
      name: this.newGuestName.trim(),
      url: this.newGuestUrl.trim() || `https://engagement.loemheng.com/?gid=${gid}`,
      is_invited: 'no',
      message: this.newGuestMessage.trim()
    };

    await this.gasApi.addGuest(guestPayload);
    this.closeAddGuestModal();
    await this.refreshGuests();
    alert(`បានបន្ថែមភ្ញៀវ "${guestPayload.name}" (#${gid}) ដោយជោគជ័យ!`);
  }

  openEditGuestModal(guest: Guest): void {
    this.editingGuest.set(guest);
    this.editTitle = guest.title || '';
    this.editName = guest.name || '';
    this.editUrl = guest.url || '';
  }

  closeEditGuestModal(): void {
    this.editingGuest.set(null);
  }

  async submitEditGuest(event: Event): Promise<void> {
    event.preventDefault();
    const current = this.editingGuest();
    if (!current || !this.editName.trim()) return;

    const updatedData = {
      title: this.editTitle.trim(),
      name: this.editName.trim(),
      url: this.editUrl.trim()
    };

    await this.gasApi.updateGuest(current.gid, updatedData);
    this.guests.update(list => list.map(g => g.gid === current.gid ? { ...g, ...updatedData } : g));
    this.closeEditGuestModal();
  }

  async confirmDeleteGuest(guest: Guest): Promise<void> {
    const confirmMsg = `តើអ្នកពិតជាចង់លុបភ្ញៀវ "${this.qrService.getFullName(guest)}" (#${guest.gid}) ចេញពីតារាង និង Google Sheet មែនទេ?`;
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

  async syncMessagesToSheet(): Promise<void> {
    const selectedIds = Array.from(this.selectedGuests());
    if (selectedIds.length === 0) {
      alert('សូមជ្រើសរើសភ្ញៀវយ៉ាងហោចណាស់ម្នាក់!');
      return;
    }

    const success = await this.gasApi.copyMessageToGuests(this.messageTemplate, selectedIds);
    if (success) {
      alert(`បានធ្វើសមកាលកម្មទម្រង់សារទៅភ្ញៀវ ${selectedIds.length} នាក់ក្នុង Google Sheet រួចរាល់!`);
    } else {
      alert('មានបញ្ហាក្នុងការផ្ញើទិន្នន័យទៅ Google Sheet');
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
          .replace(/\{gid\}/g, g.gid);
        fullOutput += `=== ${this.qrService.getFullName(g)} ===\n${text}\n\n`;
      }
    }

    await navigator.clipboard.writeText(fullOutput);
    alert(`បានចម្លងសារសម្រាប់ភ្ញៀវ ${selectedIds.length} នាក់រួចរាល់!`);
  }

  async saveTemplateToSheet(): Promise<void> {
    const success = await this.gasApi.updateDefaultMessage(this.messageTemplate);
    if (success) {
      alert('បានរក្សាទុកទម្រង់សារក្នុង Google Sheet ដោយជោគជ័យ!');
    }
  }

  openMessageGenerator(guest: Guest): void {
    this.selectedGuestForMsg.set(guest);
  }

  closeMessageGenerator(): void {
    this.selectedGuestForMsg.set(null);
  }

  generatedFullMessage = computed(() => {
    const g = this.selectedGuestForMsg();
    if (!g) return '';
    const full = this.qrService.getFullName(g);
    const rsvp = this.getRSVPText(g.rsvp);
    const pax = g.pax ? `${g.pax} នាក់` : '—';
    const link = g.url || `https://engagement.loemheng.com/?gid=${g.gid}`;

    return `សួស្តី ${full}! 

សូមគោរពអញ្ជើញ ចូលរួមជាភ្ញៀវកិត្តិយសក្នុងពិធីសិរីមង្គលភ្ជាប់ពាក្យ របស់យើងខ្ញុំ 🥂💍👰‍♀️🤵‍♂️

💌 សូមចុចតំណខាងក្រោមដើម្បីបញ្ជាក់ការចូលរួម៖
${link}

📋 ព័ត៌មានបញ្ជាក់៖
• ចំនួនភ្ញៀវចូលរួម៖ ${pax}
• ស្ថានភាព៖ ${rsvp}

🗓️ ថ្ងៃអាទិត្យ ទី១ ខែមីនា ឆ្នាំ២០២៦
⏰ ម៉ោង ៨:០០ ព្រឹក
📌 ទីតាំង៖ គេហដ្ឋានខាងស្រី ភូមិអន្លង់ពីរ ឃុំត្រពាំងធំ ស្រុកប្រាសាទបាគង ខេត្តសៀមរាប
📍 Google Map: https://maps.app.goo.gl/voYdkLfwYWiSCGKD7

ជួបគ្នាថ្ងៃអាទិត្យ សូមអរគុណ! 🙏🏻`;
  });

  generatedShortMessage = computed(() => {
    const g = this.selectedGuestForMsg();
    if (!g) return '';
    const full = this.qrService.getFullName(g);
    const link = g.url || `https://engagement.loemheng.com/?gid=${g.gid}`;

    return `សួស្តី ${full}! សូមគោរពអញ្ជើញចូលរួមពិធីភ្ជាប់ពាក្យរបស់យើងខ្ញុំ 🥂💍
💌 តំណភ្ជាប់៖ ${link}
🗓️ ថ្ងៃទី១ មីនា ២០២៦ ម៉ោង ៨:០០ ព្រឹក នៅសៀមរាប។ ជួបគ្នាថ្ងៃអាទិត្យ! 🙏🏻`;
  });

  async copyText(text: string): Promise<void> {
    await navigator.clipboard.writeText(text);
    alert('បានចម្លងទៅ Clipboard រួចរាល់!');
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
