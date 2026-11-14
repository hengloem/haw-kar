import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { PlanService } from '../../core/services/plan.service';
import { TemplateService } from '../../core/services/template.service';
import { AuthService } from '../../core/services/auth.service';
import { CeremonyAgendaItem, EventPlan } from '../../core/models/plan.model';
import { InvitationTemplate } from '../../core/models/template.model';
import { TranslatePipe } from '../../core/services/translation.service';

@Component({
  selector: 'app-template-editor',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TranslatePipe],
  template: `
    <div class="template-editor-page">
      <!-- Top Action Bar -->
      <div class="editor-header">
        <div class="header-left">
          <h1>
            <i class="fa-solid fa-palette gold-icon"></i>
            {{ 'tmpl.title' | translate }}
          </h1>
          <p class="subtitle">
            {{ 'tmpl.subtitle' | translate }}
            <strong>{{ activePlan().title }}</strong>
          </p>
        </div>

        <div class="header-actions">
          @if (saveSuccessMessage()) {
            <span class="save-toast">
              <i class="fa-solid fa-circle-check"></i> {{ saveSuccessMessage() }}
            </span>
          }
          <a [routerLink]="['/plans', planId(), 'invitation']" target="_blank" class="btn btn-secondary">
            <i class="fa-solid fa-arrow-up-right-from-square"></i> {{ 'tmpl.full_preview' | translate }}
          </a>
          <button class="btn btn-primary" (click)="saveAllChanges()">
            <i class="fa-solid fa-floppy-disk"></i> {{ 'tmpl.save_changes' | translate }}
          </button>
        </div>
      </div>

      <!-- Top Nav Tabs: 1. Browse Templates | 2. Edit Information -->
      <div class="editor-nav-tabs">
        <button
          class="editor-tab-btn"
          [class.active]="activeEditorTab() === 'templates'"
          (click)="activeEditorTab.set('templates')"
        >
          <i class="fa-solid fa-images"></i>
          <span>{{ 'tmpl.tab_templates' | translate }}</span>
          <span class="count-badge">{{ templateService.templates.length }}</span>
        </button>
        <button
          class="editor-tab-btn"
          [class.active]="activeEditorTab() === 'info'"
          (click)="activeEditorTab.set('info')"
        >
          <i class="fa-solid fa-sliders"></i>
          <span>{{ 'tmpl.tab_info' | translate }}</span>
        </button>
      </div>

      <!-- TAB 1: BROWSE TEMPLATES CATALOG -->
      @if (activeEditorTab() === 'templates') {
        <div class="templates-catalog-view">
          <div class="catalog-intro">
            <p>{{ 'tmpl.catalog_intro' | translate }}</p>
          </div>

          <div class="templates-grid">
            @for (tmpl of templateService.templates; track tmpl.id) {
              <div
                class="tmpl-card glass-card"
                [class.active-template]="formTemplateId === tmpl.id"
              >
                <!-- Thumbnail Cover -->
                <div class="tmpl-cover-box">
                  <img [src]="tmpl.previewImg" [alt]="tmpl.nameKm" class="tmpl-img" />
                  <div class="tier-tag" [ngClass]="tmpl.tier">
                    <i class="fa-solid" [ngClass]="tmpl.tier === 'free' ? 'fa-gift' : 'fa-crown'"></i>
                    {{ tmpl.tier === 'free' ? ('tmpl.free_badge' | translate) : ('VIP $' + tmpl.priceUSD) }}
                  </div>

                  @if (formTemplateId === tmpl.id) {
                    <div class="selected-overlay">
                      <span class="sel-tag"><i class="fa-solid fa-circle-check"></i> {{ 'tmpl.in_use_badge' | translate }}</span>
                    </div>
                  }
                </div>

                <!-- Card Body -->
                <div class="tmpl-body">
                  <h3 class="tmpl-name">{{ tmpl.nameKm }}</h3>
                  <p class="tmpl-en">{{ tmpl.nameEn }}</p>
                  <p class="tmpl-desc">{{ tmpl.descriptionKm }}</p>

                  <!-- Features List -->
                  <div class="tmpl-features">
                    @for (feat of tmpl.features; track feat) {
                      <span class="feat-pill">
                        <i class="fa-solid fa-check gold-icon"></i> {{ feat }}
                      </span>
                    }
                  </div>

                  <!-- Action Buttons -->
                  <div class="tmpl-actions">
                    @if (templateService.isTemplateAvailable(tmpl.id)) {
                      <button
                        type="button"
                        class="btn btn-sm"
                        [ngClass]="formTemplateId === tmpl.id ? 'btn-secondary' : 'btn-primary'"
                        (click)="selectTemplate(tmpl.id)"
                      >
                        <i class="fa-solid" [ngClass]="formTemplateId === tmpl.id ? 'fa-check' : 'fa-circle-dot'"></i>
                        {{ formTemplateId === tmpl.id ? ('tmpl.in_use' | translate) : ('tmpl.use_template' | translate) }}
                      </button>
                    } @else {
                      <button
                        type="button"
                        class="btn btn-sm btn-gold"
                        (click)="openPurchaseModal(tmpl)"
                      >
                        <i class="fa-solid fa-lock-open"></i> {{ 'tmpl.unlock_vip' | translate }} (\${{ tmpl.priceUSD }})
                      </button>
                    }
                  </div>
                </div>
              </div>
            }
          </div>
        </div>
      }

      <!-- TAB 2: EDIT INFORMATION & LIVE PREVIEW (SPLIT VIEW) -->
      @if (activeEditorTab() === 'info') {
        <div class="editor-split-view">
          <!-- Left Column: Form Controls (Collapsible Sections) -->
          <div class="editor-form-col">
            <!-- Section 1: Couple Names & Parents -->
            <div class="custom-card glass-card">
              <div class="section-title">
                <i class="fa-solid fa-heart gold-icon"></i>
                <h3>{{ 'tmpl.section1' | translate }}</h3>
              </div>

              <div class="form-grid-2">
                <div class="form-group">
                  <label>{{ 'tmpl.groom_name' | translate }}</label>
                  <input type="text" [(ngModel)]="formGroomName" placeholder="លឹម ហេង" />
                </div>
                <div class="form-group">
                  <label>{{ 'tmpl.bride_name' | translate }}</label>
                  <input type="text" [(ngModel)]="formBrideName" placeholder="រី គឹមលី" />
                </div>
              </div>

              <div class="parents-divider">
                <span>{{ 'tmpl.parents_groom' | translate }}</span>
              </div>
              <div class="form-grid-2">
                <div class="form-group">
                  <label>{{ 'tmpl.groom_father' | translate }}</label>
                  <input type="text" [(ngModel)]="formGroomFather" placeholder="លោក អ៊ុំ លឹម" />
                </div>
                <div class="form-group">
                  <label>{{ 'tmpl.groom_mother' | translate }}</label>
                  <input type="text" [(ngModel)]="formGroomMother" placeholder="អ្នកស្រី ប៊ុត សំ" />
                </div>
              </div>

              <div class="parents-divider">
                <span>{{ 'tmpl.parents_bride' | translate }}</span>
              </div>
              <div class="form-grid-2">
                <div class="form-group">
                  <label>{{ 'tmpl.bride_father' | translate }}</label>
                  <input type="text" [(ngModel)]="formBrideFather" placeholder="លោក ស៊ូ រិទ្ធ" />
                </div>
                <div class="form-group">
                  <label>{{ 'tmpl.bride_mother' | translate }}</label>
                  <input type="text" [(ngModel)]="formBrideMother" placeholder="អ្នកស្រី ឆោម ហ៊ាក់" />
                </div>
              </div>
            </div>

            <!-- Section 2: Date, Time & Venue -->
            <div class="custom-card glass-card">
              <div class="section-title">
                <i class="fa-solid fa-calendar-day gold-icon"></i>
                <h3>{{ 'tmpl.section2' | translate }}</h3>
              </div>

              <div class="form-group">
                <label>{{ 'tmpl.event_title' | translate }}</label>
                <input type="text" [(ngModel)]="formTitle" placeholder="សិរីមង្គលពិធីភ្ជាប់ពាក្យ លឹម ហេង & រី គឹមលី" />
              </div>

              <div class="form-grid-2">
                <div class="form-group">
                  <label>{{ 'tmpl.event_date' | translate }}</label>
                  <input type="date" [(ngModel)]="formDate" />
                </div>
                <div class="form-group">
                  <label>{{ 'tmpl.start_time' | translate }}</label>
                  <input type="time" [(ngModel)]="formTime" />
                </div>
              </div>

              <div class="form-group">
                <label>{{ 'tmpl.lunar_date' | translate }}</label>
                <input
                  type="text"
                  [(ngModel)]="formLunarDate"
                  placeholder="ឧ. ត្រូវនឹងថ្ងៃ ១៣កើត ខែផល្គុន ឆ្នាំម្សាញ់ សប្តស័ក ព.ស.២៥៦៩"
                />
              </div>

              <div class="form-group">
                <label>{{ 'tmpl.venue_address' | translate }}</label>
                <textarea
                  [(ngModel)]="formLocation"
                  rows="2"
                  placeholder="ឧ. គេហដ្ឋានខាងស្រី ភូមិអន្លង់ពីរ ឃុំត្រពាំងធំ ស្រុកប្រាសាទបាគង ខេត្តសៀមរាប"
                ></textarea>
              </div>

              <div class="form-group">
                <label>{{ 'tmpl.map_url' | translate }}</label>
                <input
                  type="url"
                  [(ngModel)]="formGoogleMapsUrl"
                  placeholder="https://maps.app.goo.gl/..."
                />
              </div>
            </div>

            <!-- Section 3: Ceremony Timeline / Agenda -->
            <div class="custom-card glass-card">
              <div class="section-title-between">
                <div class="section-title">
                  <i class="fa-solid fa-clock gold-icon"></i>
                  <h3>{{ 'tmpl.section3' | translate }}</h3>
                </div>
                <button type="button" class="btn btn-sm btn-secondary" (click)="addAgendaItem()">
                  <i class="fa-solid fa-plus"></i> {{ 'tmpl.add_agenda' | translate }}
                </button>
              </div>

              <div class="agenda-items-list">
                @for (item of formAgenda; track $index; let idx = $index) {
                  <div class="agenda-editor-row">
                    <div class="agenda-time-input">
                      <input type="text" [(ngModel)]="item.time" placeholder="០៨:០០ ព្រឹក" />
                    </div>
                    <div class="agenda-text-inputs">
                      <input type="text" [(ngModel)]="item.titleKm" [placeholder]="'tmpl.agenda_title_ph' | translate" />
                      <input type="text" [(ngModel)]="item.descKm" [placeholder]="'tmpl.agenda_desc_ph' | translate" />
                    </div>
                    <button type="button" class="remove-agenda-btn" (click)="removeAgendaItem(idx)" [title]="'common.delete' | translate">
                      <i class="fa-solid fa-trash-can"></i>
                    </button>
                  </div>
                }
              </div>
            </div>

            <!-- Section 4: Music & Media -->
            <div class="custom-card glass-card">
              <div class="section-title">
                <i class="fa-solid fa-music gold-icon"></i>
                <h3>{{ 'tmpl.section4' | translate }}</h3>
              </div>

              <div class="form-group">
                <label>{{ 'tmpl.music_bg' | translate }}</label>
                <select [(ngModel)]="formMusicUrl">
                  <option value="assets/music/nisai.mp3">បទ៖ និស្ស័យស្នេហ៍ (Nisai - Pre-installed)</option>
                  <option value="assets/music/khmer-classical.mp3">បទ៖ ភ្លេងការប្រពៃណីខ្មែរ (Khmer Traditional)</option>
                  <option value="assets/music/romantic-piano.mp3">បទ៖ ព្យាណូរ៉ូមែនទិក (Acoustic Piano)</option>
                </select>
              </div>

              <div class="form-group">
                <label>{{ 'tmpl.music_title' | translate }}</label>
                <input type="text" [(ngModel)]="formMusicTitle" placeholder="និស្ស័យស្នេហ៍" />
              </div>
            </div>

            <!-- Section 5: KHQR Images -->
            <div class="custom-card glass-card">
              <div class="section-title">
                <i class="fa-solid fa-qrcode gold-icon"></i>
                <h3>{{ 'tmpl.section5' | translate }}</h3>
              </div>

              <div class="form-grid-2">
                <div class="form-group">
                  <label>{{ 'tmpl.qr_usd' | translate }}</label>
                  <input type="text" [(ngModel)]="formKhqrUsd" placeholder="assets/images/usd.png" />
                </div>
                <div class="form-group">
                  <label>{{ 'tmpl.qr_khr' | translate }}</label>
                  <input type="text" [(ngModel)]="formKhqrKhr" placeholder="assets/images/riel.png" />
                </div>
              </div>
            </div>
          </div>

          <!-- Right Column: Live Responsive Preview -->
          <div class="editor-preview-col">
            <div class="preview-panel glass-card">
              <div class="preview-header">
                <div class="preview-title">
                  <i class="fa-solid fa-mobile-screen-button gold-icon"></i>
                  <span>{{ 'tmpl.live_preview' | translate }}</span>
                </div>
                <div class="device-toggles">
                  <button
                    class="device-btn"
                    [class.active]="previewDevice() === 'mobile'"
                    (click)="previewDevice.set('mobile')"
                    title="ទូរស័ព្ទដៃ"
                  >
                    <i class="fa-solid fa-mobile-screen"></i>
                  </button>
                  <button
                    class="device-btn"
                    [class.active]="previewDevice() === 'tablet'"
                    (click)="previewDevice.set('tablet')"
                    title="ថេប្លេត"
                  >
                    <i class="fa-solid fa-tablet-screen-button"></i>
                  </button>
                </div>
              </div>

              <!-- Interactive Mockup Screen -->
              <div class="preview-viewport-box" [ngClass]="previewDevice()">
                <div class="invitation-mockup" [ngClass]="selectedTemplate()?.themeClass || 'theme-royal-gold'">
                  <!-- Mockup Top Bar -->
                  <div class="mockup-top-notch">
                    <span class="notch-time">09:41</span>
                    <div class="notch-icons">
                      <i class="fa-solid fa-signal"></i>
                      <i class="fa-solid fa-wifi"></i>
                      <i class="fa-solid fa-battery-full"></i>
                    </div>
                  </div>

                  <!-- Mockup Content Canvas -->
                  <div class="mockup-canvas">
                    <!-- Header -->
                    <div class="m-ceremony-banner">
                      <div class="m-kbach-top">❖ ❖ ❖</div>
                      <h4 class="m-title">{{ formTitle || 'សិរីមង្គលពិធីមង្គលការ' }}</h4>
                      <p class="m-lunar">{{ formLunarDate }}</p>
                    </div>

                    <!-- Couple Highlight -->
                    <div class="m-couple-box">
                      <div class="m-groom">{{ formGroomName || 'កូនកំលោះ' }}</div>
                      <div class="m-heart">&amp;</div>
                      <div class="m-bride">{{ formBrideName || 'កូនក្រមុំ' }}</div>
                    </div>

                    <!-- Parents Box -->
                    <div class="m-parents-box">
                      <div class="m-p-side">
                        <small>មាតាបិតាខាងកូនប្រុស</small>
                        <p>{{ formGroomFather || 'ឪពុក' }} - {{ formGroomMother || 'ម្តាយ' }}</p>
                      </div>
                      <div class="m-p-side">
                        <small>មាតាបិតាខាងកូនស្រី</small>
                        <p>{{ formBrideFather || 'ឪពុក' }} - {{ formBrideMother || 'ម្តាយ' }}</p>
                      </div>
                    </div>

                    <!-- Date & Venue -->
                    <div class="m-meta-card">
                      <p><i class="fa-regular fa-calendar-check"></i> <strong>{{ formDate }}</strong> (ម៉ោង {{ formTime }})</p>
                      <p><i class="fa-solid fa-location-dot"></i> {{ formLocation }}</p>
                    </div>

                    <!-- Agenda Preview -->
                    <div class="m-agenda-section">
                      <h5 class="m-section-label">កាលវិភាគពិធី</h5>
                      @for (item of formAgenda; track $index) {
                        <div class="m-agenda-item">
                          <span class="m-a-time">{{ item.time }}</span>
                          <div class="m-a-desc">
                            <strong>{{ item.titleKm }}</strong>
                            <small>{{ item.descKm }}</small>
                          </div>
                        </div>
                      }
                    </div>

                    <!-- KHQR Preview -->
                    <div class="m-qr-section">
                      <h5 class="m-section-label">ជូនពរ &amp; ចងដៃតាម KHQR</h5>
                      <div class="m-qr-box">
                        <i class="fa-solid fa-qrcode"></i>
                        <span>Scan to Bless with KHQR</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      }
    </div>

    <!-- Purchase Premium Template Modal -->
    @if (purchasingTemplate()) {
      <div class="modal-overlay" (click)="purchasingTemplate.set(null)">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>
              <i class="fa-solid fa-crown gold-icon"></i>
              {{ 'tmpl.purchase_title' | translate }}
            </h3>
            <button class="close-btn" (click)="purchasingTemplate.set(null)">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>

          <div class="modal-body purchase-body">
            <img [src]="purchasingTemplate()!.previewImg" [alt]="purchasingTemplate()!.nameKm" class="purchase-preview-img" />
            <h4 class="p-title">{{ purchasingTemplate()!.nameKm }}</h4>
            <p class="p-desc">{{ purchasingTemplate()!.descriptionKm }}</p>

            <div class="p-price-box">
              <span>{{ 'tmpl.purchase_price_label' | translate }}</span>
              <strong class="p-price">\${{ purchasingTemplate()!.priceUSD }}</strong>
            </div>

            <div class="p-features">
              <h5>{{ 'tmpl.features_included' | translate }}</h5>
              <ul>
                @for (f of purchasingTemplate()!.features; track f) {
                  <li><i class="fa-solid fa-check text-green"></i> {{ f }}</li>
                }
              </ul>
            </div>

            <div class="modal-footer">
              <button class="btn btn-secondary" (click)="purchasingTemplate.set(null)">{{ 'common.cancel' | translate }}</button>
              <button class="btn btn-primary" (click)="confirmUnlockTemplate()">
                <i class="fa-solid fa-lock-open"></i> {{ 'tmpl.confirm_unlock' | translate }} (\${{ purchasingTemplate()!.priceUSD }})
              </button>
            </div>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .template-editor-page {
      width: 100%;
      max-width: 1560px;
      margin: 0;
      padding: 24px 32px 64px;
    }

    .editor-header {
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

    .header-actions {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }

    .save-toast {
      background: #dcfce7;
      color: #15803d;
      padding: 6px 12px;
      border-radius: 6px;
      font-size: 0.85rem;
      font-weight: 600;
      display: flex;
      align-items: center;
      gap: 6px;
      animation: fadeIn 0.2s ease;
    }

    /* Editor Tabs */
    .editor-nav-tabs {
      display: flex;
      gap: 10px;
      margin-bottom: 24px;
      border-bottom: 2px solid #e2e8f0;
      padding-bottom: 2px;
    }

    .editor-tab-btn {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 10px 18px;
      font-size: 0.92rem;
      font-weight: 600;
      color: #64748b;
      border-bottom: 3px solid transparent;
      transition: all 0.2s ease;
      cursor: pointer;
    }

    .editor-tab-btn.active {
      color: #b45309;
      border-bottom-color: #f5b80f;
    }

    .count-badge {
      background: #f1f5f9;
      color: #475569;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 0.75rem;
    }

    /* TAB 1: CATALOG */
    .catalog-intro {
      background: #fffbeb;
      border: 1px solid #fde68a;
      border-radius: 8px;
      padding: 12px 16px;
      color: #92400e;
      font-size: 0.9rem;
      margin-bottom: 24px;
    }

    .templates-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr));
      gap: 24px;
    }

    .tmpl-card {
      padding: 0;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      border: 1.5px solid #e2e8f0;
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }

    .tmpl-card:hover {
      transform: translateY(-4px);
      box-shadow: 0 12px 28px rgba(0, 0, 0, 0.1);
    }

    .tmpl-card.active-template {
      border: 2.5px solid #f5b80f;
      box-shadow: 0 0 24px rgba(245, 184, 15, 0.3);
    }

    .tmpl-cover-box {
      position: relative;
      height: 200px;
      background: #000000;
      overflow: hidden;
    }

    .tmpl-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      opacity: 0.9;
      transition: transform 0.3s ease;
    }

    .tmpl-card:hover .tmpl-img {
      transform: scale(1.05);
    }

    .tier-tag {
      position: absolute;
      top: 12px;
      left: 12px;
      padding: 4px 10px;
      border-radius: 6px;
      font-size: 0.75rem;
      font-weight: 700;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .tier-tag.free { background: #10b981; color: #ffffff; }
    .tier-tag.premium { background: linear-gradient(135deg, #f5b80f, #d97706); color: #380710; }

    .selected-overlay {
      position: absolute;
      bottom: 12px;
      right: 12px;
      background: rgba(56, 7, 16, 0.85);
      border: 1px solid #f5b80f;
      color: #f5b80f;
      padding: 4px 10px;
      border-radius: 6px;
      font-size: 0.78rem;
      font-weight: 700;
    }

    .tmpl-body {
      padding: 20px;
      display: flex;
      flex-direction: column;
      flex: 1;
      gap: 10px;
    }

    .tmpl-name {
      font-size: 1.1rem;
      color: #0f172a;
      margin: 0;
    }

    .tmpl-en {
      font-size: 0.8rem;
      color: #64748b;
      margin-top: -4px;
    }

    .tmpl-desc {
      font-size: 0.85rem;
      color: #475569;
      line-height: 1.4;
    }

    .tmpl-features {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin: 8px 0;
    }

    .feat-pill {
      font-size: 0.8rem;
      color: #334155;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .tmpl-actions {
      margin-top: auto;
      padding-top: 12px;
      border-top: 1px solid #f1f5f9;
    }

    .btn-gold {
      background: linear-gradient(135deg, #f5b80f, #b45309);
      color: #ffffff;
      font-weight: 700;
      border: none;
    }

    /* TAB 2: SPLIT VIEW */
    .editor-split-view {
      display: grid;
      grid-template-columns: 1fr 440px;
      gap: 24px;
      align-items: start;
    }

    @media (max-width: 1024px) {
      .editor-split-view {
        grid-template-columns: 1fr;
      }
    }

    .editor-form-col {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .custom-card {
      padding: 24px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .section-title {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .section-title h3 {
      font-size: 1.1rem;
      color: #0f172a;
    }

    .section-title-between {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .form-grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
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

    .parents-divider {
      position: relative;
      text-align: center;
      margin: 8px 0;
    }
    .parents-divider::before {
      content: '';
      position: absolute;
      left: 0;
      top: 50%;
      width: 100%;
      height: 1px;
      background: #e2e8f0;
    }
    .parents-divider span {
      position: relative;
      background: #ffffff;
      padding: 0 12px;
      font-size: 0.8rem;
      font-weight: 700;
      color: #b45309;
    }

    /* Agenda Editor */
    .agenda-items-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .agenda-editor-row {
      display: flex;
      gap: 10px;
      align-items: center;
      background: #f8fafc;
      padding: 10px;
      border-radius: 8px;
      border: 1px solid #e2e8f0;
    }

    .agenda-time-input input {
      width: 110px;
      padding: 8px;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      font-size: 0.85rem;
    }

    .agenda-text-inputs {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .agenda-text-inputs input {
      padding: 6px 10px;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      font-size: 0.85rem;
    }

    .remove-agenda-btn {
      width: 32px;
      height: 32px;
      border-radius: 6px;
      background: #fee2e2;
      color: #dc2626;
      border: none;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }

    /* Right Preview Panel */
    .editor-preview-col {
      position: sticky;
      top: 80px;
    }

    .preview-panel {
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .preview-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .preview-title {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 0.9rem;
      font-weight: 700;
      color: #334155;
    }

    .device-toggles {
      display: flex;
      gap: 4px;
    }

    .device-btn {
      width: 30px;
      height: 30px;
      border-radius: 6px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #64748b;
      cursor: pointer;
    }

    .device-btn.active {
      background: #380710;
      color: #f5b80f;
      border-color: #380710;
    }

    .preview-viewport-box {
      border-radius: 24px;
      border: 6px solid #1e293b;
      background: #0f172a;
      overflow: hidden;
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.25);
      margin: 0 auto;
      transition: width 0.3s ease;
    }

    .preview-viewport-box.mobile {
      width: 340px;
      height: 600px;
    }

    .preview-viewport-box.tablet {
      width: 400px;
      height: 600px;
    }

    .mockup-top-notch {
      background: #1e293b;
      color: #cbd5e1;
      font-size: 0.72rem;
      padding: 4px 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .notch-icons {
      display: flex;
      gap: 6px;
    }

    .invitation-mockup {
      height: calc(100% - 24px);
      overflow-y: auto;
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      color: #ffffff;
    }

    /* Template Color Themes for Mockup */
    .invitation-mockup.theme-royal-gold {
      background: linear-gradient(180deg, #2a0812 0%, #150308 100%);
      color: #fef3c7;
    }
    .invitation-mockup.theme-floral-romance {
      background: linear-gradient(180deg, #3f0e21 0%, #1c050e 100%);
      color: #fff1f2;
    }
    .invitation-mockup.theme-modern-luxury {
      background: linear-gradient(180deg, #052e16 0%, #02120b 100%);
      color: #ecfdf5;
    }
    .invitation-mockup.theme-angkor-celestial {
      background: linear-gradient(180deg, #381f08 0%, #1a0d03 100%);
      color: #fffbeb;
    }
    .invitation-mockup.theme-diamond-elegance {
      background: linear-gradient(180deg, #082f49 0%, #03131e 100%);
      color: #f0f9ff;
    }

    .m-ceremony-banner {
      text-align: center;
      padding-bottom: 8px;
      border-bottom: 1px solid rgba(245, 184, 15, 0.3);
    }

    .m-kbach-top {
      color: #f5b80f;
      font-size: 0.75rem;
      letter-spacing: 4px;
    }

    .m-title {
      font-family: var(--font-muol);
      font-size: 0.92rem;
      color: #f5b80f;
      margin: 4px 0;
    }

    .m-lunar {
      font-size: 0.68rem;
      color: #cbd5e1;
    }

    .m-couple-box {
      text-align: center;
      padding: 10px;
      background: rgba(255, 255, 255, 0.05);
      border-radius: 10px;
      border: 1px solid rgba(245, 184, 15, 0.2);
    }

    .m-groom, .m-bride {
      font-family: var(--font-muol);
      font-size: 1rem;
      color: #ffffff;
    }

    .m-heart {
      color: #f5b80f;
      font-size: 0.9rem;
      margin: 2px 0;
    }

    .m-parents-box {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      background: rgba(0, 0, 0, 0.2);
      border-radius: 8px;
      padding: 8px;
      font-size: 0.68rem;
      text-align: center;
    }

    .m-parents-box small { color: #f5b80f; font-weight: 700; }
    .m-parents-box p { margin-top: 2px; }

    .m-meta-card {
      background: rgba(255, 255, 255, 0.06);
      border-radius: 8px;
      padding: 8px;
      font-size: 0.72rem;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .m-meta-card i { color: #f5b80f; width: 14px; }

    .m-section-label {
      font-size: 0.75rem;
      font-weight: 700;
      color: #f5b80f;
      margin-bottom: 6px;
      border-bottom: 1px solid rgba(245, 184, 15, 0.2);
      padding-bottom: 2px;
    }

    .m-agenda-item {
      display: flex;
      gap: 6px;
      font-size: 0.7rem;
      margin-bottom: 4px;
    }
    .m-a-time {
      color: #f5b80f;
      font-weight: 700;
      white-space: nowrap;
    }
    .m-a-desc {
      display: flex;
      flex-direction: column;
    }
    .m-a-desc small { color: #cbd5e1; }

    .m-qr-section {
      text-align: center;
      margin-top: 4px;
    }

    .m-qr-box {
      background: rgba(255, 255, 255, 0.1);
      border: 1px dashed rgba(245, 184, 15, 0.5);
      border-radius: 8px;
      padding: 12px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      font-size: 0.7rem;
      color: #f5b80f;
    }
    .m-qr-box i { font-size: 1.8rem; }

    /* Purchase Modal */
    .purchase-body {
      display: flex;
      flex-direction: column;
      gap: 12px;
      text-align: center;
    }

    .purchase-preview-img {
      width: 100%;
      height: 180px;
      object-fit: cover;
      border-radius: 10px;
    }

    .p-title {
      font-size: 1.2rem;
      color: #380710;
    }

    .p-desc {
      font-size: 0.88rem;
      color: #64748b;
    }

    .p-price-box {
      background: #fef3c7;
      padding: 10px;
      border-radius: 8px;
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 10px;
      font-size: 1rem;
    }

    .p-price {
      font-size: 1.5rem;
      color: #b45309;
    }

    .p-features {
      text-align: left;
      background: #f8fafc;
      padding: 12px;
      border-radius: 8px;
      font-size: 0.85rem;
    }
    .p-features ul {
      margin-top: 6px;
      padding-left: 20px;
    }

    @media (max-width: 768px) {
      .template-editor-page {
        padding: 20px 14px 60px;
      }
      .editor-header {
        flex-direction: column;
        align-items: stretch;
        gap: 14px;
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
        font-size: 0.85rem;
      }
      .save-toast {
        width: 100%;
        justify-content: center;
      }
      .editor-nav-tabs {
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
      }
      .custom-card {
        padding: 18px 14px;
      }
      .preview-panel {
        padding: 14px;
      }
    }

    @media (max-width: 600px) {
      .form-grid-2 {
        grid-template-columns: 1fr;
      }
      .agenda-editor-row {
        flex-direction: column;
        align-items: stretch;
      }
      .agenda-time-input input {
        width: 100%;
      }
      .remove-agenda-btn {
        align-self: flex-end;
      }
      .preview-viewport-box.mobile,
      .preview-viewport-box.tablet {
        width: 100%;
        max-width: 320px;
      }
    }
  `]
})
export class TemplateEditorComponent implements OnInit {
  readonly planService = inject(PlanService);
  readonly templateService = inject(TemplateService);
  readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);

  readonly activePlan = this.planService.activePlan;
  readonly planId = computed(() => this.activePlan()?.id || 'plan_hl_engagement_2026');

  // Nav tabs
  activeEditorTab = signal<'templates' | 'info'>('info');

  // Preview device state
  previewDevice = signal<'mobile' | 'tablet'>('mobile');

  // Feedback Toast
  saveSuccessMessage = signal<string | null>(null);

  // Purchasing Template
  purchasingTemplate = signal<InvitationTemplate | null>(null);

  // Form Fields Bound to active plan
  formTemplateId = 'khmer-royal-gold';
  formTitle = '';
  formGroomName = '';
  formBrideName = '';
  formGroomFather = '';
  formGroomMother = '';
  formBrideFather = '';
  formBrideMother = '';
  formDate = '2026-03-01';
  formTime = '08:00';
  formLunarDate = '';
  formLocation = '';
  formGoogleMapsUrl = '';
  formMusicUrl = 'assets/music/nisai.mp3';
  formMusicTitle = 'និស្ស័យស្នេហ៍';
  formKhqrUsd = 'assets/images/usd.png';
  formKhqrKhr = 'assets/images/riel.png';
  formAgenda: CeremonyAgendaItem[] = [];

  readonly selectedTemplate = computed(() => {
    return this.templateService.getTemplateById(this.formTemplateId);
  });

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.planService.setActivePlan(id);
      }
      this.populateFormFields();
    });
  }

  private populateFormFields(): void {
    const plan = this.activePlan();
    if (!plan) return;

    this.formTemplateId = plan.templateId || 'khmer-royal-gold';
    this.formTitle = plan.title || '';
    this.formGroomName = plan.groomName || '';
    this.formBrideName = plan.brideName || '';
    this.formGroomFather = plan.groomParents?.father || '';
    this.formGroomMother = plan.groomParents?.mother || '';
    this.formBrideFather = plan.brideParents?.father || '';
    this.formBrideMother = plan.brideParents?.mother || '';
    this.formDate = plan.date || '2026-03-01';
    this.formTime = plan.time || '08:00';
    this.formLunarDate = plan.lunarDate || '';
    this.formLocation = plan.location || '';
    this.formGoogleMapsUrl = plan.googleMapsUrl || '';
    this.formMusicUrl = plan.customization?.musicUrl || 'assets/music/nisai.mp3';
    this.formMusicTitle = plan.customization?.musicTitle || 'និស្ស័យស្នេហ៍';
    this.formKhqrUsd = plan.customization?.khqrUsdImg || 'assets/images/usd.png';
    this.formKhqrKhr = plan.customization?.khqrKhrImg || 'assets/images/riel.png';

    if (plan.customization?.agendaItems && plan.customization.agendaItems.length > 0) {
      this.formAgenda = JSON.parse(JSON.stringify(plan.customization.agendaItems));
    } else {
      this.formAgenda = [
        { time: '០៨:០០ ព្រឹក', titleKm: 'ជួបជុំភ្ញៀវកិត្តិយស', descKm: 'ជួបជុំហែរជំនូនផ្លែឈើ', icon: 'fa-users' },
        { time: '០៩:០០ ព្រឹក', titleKm: 'ពិធីបំពាក់ចិញ្ចៀន', descKm: 'ពិធីផ្លូវការ និងបំពាក់ចិញ្ចៀនមង្គល', icon: 'fa-ring' },
        { time: '១១:០០ ថ្ងៃត្រង់', titleKm: 'ទទួលទានអាហារ', descKm: 'ពិសាភោជនាហារថ្ងៃត្រង់', icon: 'fa-utensils' }
      ];
    }
  }

  selectTemplate(templateId: string): void {
    this.formTemplateId = templateId;
    this.saveSuccessMessage.set('បានប្តូរគំរូធៀបទៅជា៖ ' + (this.templateService.getTemplateById(templateId)?.nameKm || templateId));
    setTimeout(() => this.saveSuccessMessage.set(null), 3000);
    this.saveAllChanges();
  }

  addAgendaItem(): void {
    this.formAgenda.push({
      time: '១០:០០ ព្រឹក',
      titleKm: 'ពិធីថ្មី',
      descKm: 'ការពិពណ៌នាអំពីពិធី',
      icon: 'fa-calendar-check'
    });
  }

  removeAgendaItem(index: number): void {
    this.formAgenda.splice(index, 1);
  }

  openPurchaseModal(tmpl: InvitationTemplate): void {
    this.purchasingTemplate.set(tmpl);
  }

  confirmUnlockTemplate(): void {
    const tmpl = this.purchasingTemplate();
    if (!tmpl) return;

    this.templateService.unlockTemplate(tmpl.id);
    this.formTemplateId = tmpl.id;
    this.purchasingTemplate.set(null);
    this.saveSuccessMessage.set(`បានទិញដោះសោរគំរូ VIP "${tmpl.nameKm}" ដោយជោគជ័យ!`);
    setTimeout(() => this.saveSuccessMessage.set(null), 3500);
    this.saveAllChanges();
  }

  saveAllChanges(): void {
    const current = this.activePlan();
    if (!current) return;

    const updated: EventPlan = {
      ...current,
      title: this.formTitle.trim() || current.title,
      groomName: this.formGroomName.trim() || current.groomName,
      brideName: this.formBrideName.trim() || current.brideName,
      groomParents: {
        father: this.formGroomFather.trim(),
        mother: this.formGroomMother.trim()
      },
      brideParents: {
        father: this.formBrideFather.trim(),
        mother: this.formBrideMother.trim()
      },
      date: this.formDate,
      time: this.formTime,
      lunarDate: this.formLunarDate.trim(),
      location: this.formLocation.trim(),
      googleMapsUrl: this.formGoogleMapsUrl.trim(),
      templateId: this.formTemplateId,
      customization: {
        ...current.customization,
        musicUrl: this.formMusicUrl,
        musicTitle: this.formMusicTitle,
        khqrUsdImg: this.formKhqrUsd,
        khqrKhrImg: this.formKhqrKhr,
        agendaItems: this.formAgenda
      }
    };

    this.planService.updatePlan(updated);
    this.saveSuccessMessage.set('បានរក្សាទុកព័ត៌មាន និងការរចនាដោយជោគជ័យ!');
    setTimeout(() => this.saveSuccessMessage.set(null), 3000);
  }
}
