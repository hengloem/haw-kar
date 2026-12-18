import { Component, OnInit, OnDestroy, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { PlanService } from '../../core/services/plan.service';
import { TemplateService } from '../../core/services/template.service';
import { AuthService } from '../../core/services/auth.service';
import { CeremonyAgendaItem, EventPlan, EventType } from '../../core/models/plan.model';
import { InvitationTemplate } from '../../core/models/template.model';
import { TranslatePipe } from '../../core/services/translation.service';
import { InvitationComponent } from '../invitation/invitation.component';
import { SearchableSelectDirective } from '../../core/directives/searchable-select.directive';

@Component({
  selector: 'app-template-editor',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TranslatePipe, InvitationComponent, SearchableSelectDirective],
  template: `
    <div class="template-editor-page">
      <!-- 1. Top Hero Action Bar -->
      <div class="editor-header glass-card">
        <div class="header-left">
          <div class="header-title-row">
            <h1>
              <i class="fa-solid fa-wand-magic-sparkles gold-icon"></i>
              {{ 'tmpl.title' | translate }}
            </h1>
            <span class="event-type-chip" [ngClass]="formEventType">
              <i class="fa-solid" [ngClass]="getEventTypeIcon(formEventType)"></i>
              {{ ('plans.type_' + formEventType) | translate }}
            </span>
          </div>
          <p class="subtitle">
            {{ 'tmpl.subtitle' | translate }}
            <strong>{{ formTitle || activePlan().title }}</strong>
          </p>

          <!-- Completeness Meter -->
          <div class="setup-progress-row">
            <div class="progress-bar-track">
              <div class="progress-bar-fill" [style.width.%]="setupCompleteness()"></div>
            </div>
            <span class="progress-text">
              <i class="fa-solid fa-circle-check text-gold"></i>
              {{ setupCompleteness() }}% {{ 'edash.setup_complete' | translate }}
            </span>
          </div>
        </div>

        <div class="header-actions">
          @if (saveSuccessMessage()) {
            <span class="save-toast">
              <i class="fa-solid fa-circle-check"></i> {{ saveSuccessMessage() }}
            </span>
          }
          @if (hasUnsavedChanges()) {
            <span class="unsaved-badge" [title]="'tmpl.unsaved_changes' | translate">
              <i class="fa-solid fa-circle-exclamation"></i> {{ 'tmpl.unsaved_changes' | translate }}
            </span>
            <button type="button" class="btn btn-outline btn-sm" (click)="resetForm()">
              <i class="fa-solid fa-rotate-left"></i> {{ 'tmpl.reset_btn' | translate }}
            </button>
          }

          <a
            [routerLink]="['/plans', planId(), 'invitation']"
            target="_blank"
            class="btn btn-secondary"
            (click)="saveBeforeFullPreview()"
          >
            <i class="fa-solid fa-arrow-up-right-from-square"></i> {{ 'tmpl.full_preview' | translate }}
          </a>

          <button class="btn btn-primary save-btn" (click)="saveAllChanges()">
            <i class="fa-solid fa-floppy-disk"></i> {{ 'tmpl.save_changes' | translate }}
          </button>
        </div>
      </div>

      <!-- 2. Main Navigation Tabs: 1. Browse Templates | 2. Edit Event Details & Live Studio -->
      <div class="editor-nav-tabs">
        <button
          type="button"
          class="editor-tab-btn"
          [class.active]="activeEditorTab() === 'info'"
          (click)="activeEditorTab.set('info')"
        >
          <i class="fa-solid fa-sliders"></i>
          <span>{{ 'tmpl.tab_info' | translate }}</span>
          @if (hasUnsavedChanges()) {
            <span class="tab-dot"></span>
          }
        </button>

        <button
          type="button"
          class="editor-tab-btn"
          [class.active]="activeEditorTab() === 'templates'"
          (click)="activeEditorTab.set('templates')"
        >
          <i class="fa-solid fa-layer-group"></i>
          <span>{{ 'tmpl.tab_templates' | translate }}</span>
          <span class="count-badge">{{ templateService.templates.length }}</span>
        </button>
      </div>

      <!-- ======================================================== -->
      <!-- TAB 1: EDIT EVENT DETAILS & HIGH-FIDELITY LIVE STUDIO   -->
      <!-- ======================================================== -->
      @if (activeEditorTab() === 'info') {
        <div class="editor-split-view">
          <!-- Left Column: Form Controls with Category Stepper -->
          <div class="editor-form-col">
            <!-- Section Quick Navigation Bar -->
            <div class="section-quick-nav glass-card">
              <button
                type="button"
                class="sec-nav-btn"
                [class.active]="activeSection() === 'basics'"
                (click)="scrollToSection('sec-basics', 'basics')"
              >
                <i class="fa-solid fa-tag"></i>
                <span>{{ 'tmpl.section_nav_basics' | translate }}</span>
              </button>
              <button
                type="button"
                class="sec-nav-btn"
                [class.active]="activeSection() === 'couple'"
                (click)="scrollToSection('sec-couple', 'couple')"
              >
                <i class="fa-solid fa-heart"></i>
                <span>{{ 'tmpl.section_nav_couple' | translate }}</span>
              </button>
              <button
                type="button"
                class="sec-nav-btn"
                [class.active]="activeSection() === 'venue'"
                (click)="scrollToSection('sec-venue', 'venue')"
              >
                <i class="fa-solid fa-calendar-day"></i>
                <span>{{ 'tmpl.section_nav_venue' | translate }}</span>
              </button>
              <button
                type="button"
                class="sec-nav-btn"
                [class.active]="activeSection() === 'agenda'"
                (click)="scrollToSection('sec-agenda', 'agenda')"
              >
                <i class="fa-solid fa-clock"></i>
                <span>{{ 'tmpl.section_nav_agenda' | translate }}</span>
              </button>
              <button
                type="button"
                class="sec-nav-btn"
                [class.active]="activeSection() === 'style'"
                (click)="scrollToSection('sec-style', 'style')"
              >
                <i class="fa-solid fa-palette"></i>
                <span>{{ 'tmpl.section_nav_style' | translate }}</span>
              </button>
              <button
                type="button"
                class="sec-nav-btn"
                [class.active]="activeSection() === 'gifts'"
                (click)="scrollToSection('sec-gifts', 'gifts')"
              >
                <i class="fa-solid fa-qrcode"></i>
                <span>{{ 'tmpl.section_nav_gifts' | translate }}</span>
              </button>
            </div>

            <!-- Section 1: Event Classification & Title -->
            <div id="sec-basics" class="custom-card glass-card">
              <div class="section-title">
                <i class="fa-solid fa-tag gold-icon"></i>
                <h3>{{ 'tmpl.event_type_label' | translate }}</h3>
              </div>

              <!-- Event Type Picker Buttons -->
              <div class="event-type-picker">
                <button
                  type="button"
                  class="type-choice-btn"
                  [class.active]="formEventType === 'engagement'"
                  (click)="setEventType('engagement')"
                >
                  <i class="fa-solid fa-ring"></i>
                  <span>{{ 'plans.type_engagement' | translate }}</span>
                </button>
                <button
                  type="button"
                  class="type-choice-btn"
                  [class.active]="formEventType === 'wedding'"
                  (click)="setEventType('wedding')"
                >
                  <i class="fa-solid fa-heart"></i>
                  <span>{{ 'plans.type_wedding' | translate }}</span>
                </button>
                <button
                  type="button"
                  class="type-choice-btn"
                  [class.active]="formEventType === 'anniversary'"
                  (click)="setEventType('anniversary')"
                >
                  <i class="fa-solid fa-champagne-glasses"></i>
                  <span>{{ 'plans.type_anniversary' | translate }}</span>
                </button>
                <button
                  type="button"
                  class="type-choice-btn"
                  [class.active]="formEventType === 'ceremony'"
                  (click)="setEventType('ceremony')"
                >
                  <i class="fa-solid fa-hands-praying"></i>
                  <span>{{ 'plans.type_ceremony' | translate }}</span>
                </button>
              </div>

              <div class="form-group">
                <div class="label-with-action">
                  <label>{{ 'tmpl.event_title' | translate }}</label>
                  <button type="button" class="btn-text-magic" (click)="autoGenerateTitle()">
                    <i class="fa-solid fa-wand-magic-sparkles"></i> {{ 'tmpl.auto_gen_title' | translate }}
                  </button>
                </div>
                <input
                  type="text"
                  [(ngModel)]="formTitle"
                  placeholder="សិរីមង្គលពិធីភ្ជាប់ពាក្យ លឹម ហេង & រី គឹមលី"
                  (input)="markTouched()"
                />
              </div>

              <div class="form-grid-2">
                <div class="form-group">
                  <label>{{ 'tmpl.event_hashtag' | translate }}</label>
                  <input
                    type="text"
                    [(ngModel)]="formHashtag"
                    placeholder="#HengKimly2026"
                    (input)="markTouched()"
                  />
                </div>
                <div class="form-group">
                  <label>{{ 'tmpl.contact_phone' | translate }}</label>
                  <input
                    type="text"
                    [(ngModel)]="formContactPhone"
                    placeholder="012 345 678 / 098 765 432"
                    (input)="markTouched()"
                  />
                </div>
              </div>
            </div>

            <!-- Section 2: Couple Names & Parents -->
            <div id="sec-couple" class="custom-card glass-card">
              <div class="section-title">
                <i class="fa-solid fa-heart gold-icon"></i>
                <h3>{{ 'tmpl.section1' | translate }}</h3>
              </div>

              <div class="form-grid-2">
                <div class="form-group">
                  <label>{{ 'tmpl.groom_name' | translate }}</label>
                  <input type="text" [(ngModel)]="formGroomName" placeholder="លឹម ហេង" (input)="markTouched()" />
                </div>
                <div class="form-group">
                  <label>{{ 'tmpl.bride_name' | translate }}</label>
                  <input type="text" [(ngModel)]="formBrideName" placeholder="រី គឹមលី" (input)="markTouched()" />
                </div>
              </div>

              <div class="form-grid-2">
                <div class="form-group">
                  <label>{{ 'tmpl.short_names' | translate }} ({{ 'dash.side_groom' | translate }})</label>
                  <input type="text" [(ngModel)]="formGroomShort" placeholder="ហេង" (input)="markTouched()" />
                </div>
                <div class="form-group">
                  <label>{{ 'tmpl.short_names' | translate }} ({{ 'dash.side_bride' | translate }})</label>
                  <input type="text" [(ngModel)]="formBrideShort" placeholder="លី" (input)="markTouched()" />
                </div>
              </div>

              <!-- Cover Couple Name Display Mode (Legacy Artwork vs Dynamic Gold Calligraphy) -->
              <div class="form-group">
                <label>{{ 'tmpl.cover_name_style' | translate }}</label>
                <select [(ngModel)]="formCoupleNameDisplay" (change)="markTouched()">
                  <option value="artwork">រូបស្លាកឈ្មោះគូស្នេហ៍ដើម (Legacy Artwork PNG)</option>
                  <option value="calligraphy">អក្សរមូលមាសខ្មែរ Dynamic + ស្លាកឈ្មោះ (Premium Sovereign Gold Lockup)</option>
                </select>
              </div>

              <div class="parents-divider">
                <span>{{ 'tmpl.parents_groom' | translate }}</span>
              </div>
              <div class="form-grid-2">
                <div class="form-group">
                  <label>{{ 'tmpl.groom_father' | translate }}</label>
                  <div class="honorific-input-row">
                    <input type="text" class="honorific-input" [(ngModel)]="formGroomFatherTitle" placeholder="លោក" (input)="markTouched()" />
                    <input type="text" [(ngModel)]="formGroomFather" placeholder="អ៊ុំ លឹម" (input)="markTouched()" />
                  </div>
                </div>
                <div class="form-group">
                  <label>{{ 'tmpl.groom_mother' | translate }}</label>
                  <div class="honorific-input-row">
                    <input type="text" class="honorific-input" [(ngModel)]="formGroomMotherTitle" placeholder="អ្នកស្រី" (input)="markTouched()" />
                    <input type="text" [(ngModel)]="formGroomMother" placeholder="ប៊ុត សំ" (input)="markTouched()" />
                  </div>
                </div>
              </div>

              <div class="parents-divider">
                <span>{{ 'tmpl.parents_bride' | translate }}</span>
              </div>
              <div class="form-grid-2">
                <div class="form-group">
                  <label>{{ 'tmpl.bride_father' | translate }}</label>
                  <div class="honorific-input-row">
                    <input type="text" class="honorific-input" [(ngModel)]="formBrideFatherTitle" placeholder="លោក" (input)="markTouched()" />
                    <input type="text" [(ngModel)]="formBrideFather" placeholder="ស៊ូ រិទ្ធ" (input)="markTouched()" />
                  </div>
                </div>
                <div class="form-group">
                  <label>{{ 'tmpl.bride_mother' | translate }}</label>
                  <div class="honorific-input-row">
                    <input type="text" class="honorific-input" [(ngModel)]="formBrideMotherTitle" placeholder="អ្នកស្រី" (input)="markTouched()" />
                    <input type="text" [(ngModel)]="formBrideMother" placeholder="ឆោម ហ៊ាក់" (input)="markTouched()" />
                  </div>
                </div>
              </div>
            </div>

            <!-- Section 3: Date, Time & Venue -->
            <div id="sec-venue" class="custom-card glass-card">
              <div class="section-title">
                <i class="fa-solid fa-calendar-day gold-icon"></i>
                <h3>{{ 'tmpl.section2' | translate }}</h3>
              </div>

              <div class="form-grid-3">
                <div class="form-group">
                  <label>{{ 'tmpl.event_date' | translate }}</label>
                  <input type="date" [(ngModel)]="formDate" (input)="markTouched()" />
                </div>
                <div class="form-group">
                  <label>{{ 'tmpl.start_time' | translate }}</label>
                  <input type="time" [(ngModel)]="formTime" (input)="markTouched()" />
                </div>
                <div class="form-group">
                  <label>{{ 'tmpl.banquet_time' | translate }}</label>
                  <input type="time" [(ngModel)]="formBanquetTime" (input)="markTouched()" />
                </div>
              </div>

              <div class="form-group">
                <div class="label-with-action">
                  <label>{{ 'tmpl.lunar_date' | translate }}</label>
                  <button type="button" class="btn-text-magic" (click)="suggestLunarDate()">
                    <i class="fa-solid fa-moon"></i> {{ 'tmpl.preset_engagement' | translate }}
                  </button>
                </div>
                <input
                  type="text"
                  [(ngModel)]="formLunarDate"
                  placeholder="ឧ. ត្រូវនឹងថ្ងៃ ១៣កើត ខែផល្គុន ឆ្នាំម្សាញ់ សប្តស័ក ព.ស.២៥៦៩"
                  (input)="markTouched()"
                />
              </div>

              <div class="form-group">
                <label>{{ 'tmpl.venue_address' | translate }}</label>
                <textarea
                  [(ngModel)]="formLocation"
                  rows="2"
                  placeholder="ឧ. គេហដ្ឋានខាងស្រី ភូមិអន្លង់ពីរ ឃុំត្រពាំងធំ ស្រុកប្រាសាទបាគង ខេត្តសៀមរាប"
                  (input)="markTouched()"
                ></textarea>
              </div>

              <div class="form-group">
                <div class="label-with-action">
                  <label>{{ 'tmpl.map_url' | translate }}</label>
                  @if (formGoogleMapsUrl) {
                    <a [href]="formGoogleMapsUrl" target="_blank" rel="noopener noreferrer" class="test-map-link">
                      <i class="fa-solid fa-map-location-dot"></i> {{ 'tmpl.test_map' | translate }}
                    </a>
                  }
                </div>
                <input
                  type="url"
                  [(ngModel)]="formGoogleMapsUrl"
                  placeholder="https://maps.app.goo.gl/..."
                  (input)="markTouched()"
                />
              </div>
            </div>

            <!-- Section 4: Ceremony Timeline / Agenda Builder -->
            <div id="sec-agenda" class="custom-card glass-card">
              <div class="section-title-between">
                <div class="section-title">
                  <i class="fa-solid fa-clock gold-icon"></i>
                  <h3>{{ 'tmpl.section3' | translate }}</h3>
                </div>
                <div class="agenda-header-actions">
                  <button type="button" class="btn btn-sm btn-outline" (click)="applyAgendaPreset('engagement')" title="គំរូភ្ជាប់ពាក្យ">
                    {{ 'tmpl.preset_engagement' | translate }}
                  </button>
                  <button type="button" class="btn btn-sm btn-outline" (click)="applyAgendaPreset('wedding')" title="គំរូមង្គលការ">
                    {{ 'tmpl.preset_wedding' | translate }}
                  </button>
                  <button type="button" class="btn btn-sm btn-secondary" (click)="addAgendaItem()">
                    <i class="fa-solid fa-plus"></i> {{ 'tmpl.add_agenda' | translate }}
                  </button>
                </div>
              </div>

              <div class="agenda-items-list">
                @for (item of formAgenda; track $index; let idx = $index) {
                  <div class="agenda-editor-row">
                    <div class="agenda-order-tools">
                      <button
                        type="button"
                        class="order-btn"
                        [disabled]="idx === 0"
                        (click)="moveAgendaItem(idx, 'up')"
                        [title]="'tmpl.move_up' | translate"
                      >
                        <i class="fa-solid fa-chevron-up"></i>
                      </button>
                      <button
                        type="button"
                        class="order-btn"
                        [disabled]="idx === formAgenda.length - 1"
                        (click)="moveAgendaItem(idx, 'down')"
                        [title]="'tmpl.move_down' | translate"
                      >
                        <i class="fa-solid fa-chevron-down"></i>
                      </button>
                    </div>

                    <!-- Icon Picker Dropdown -->
                    <div class="agenda-icon-select">
                      <select [(ngModel)]="item.icon" (change)="markTouched()">
                        <option value="fa-users">👥 ជួបជុំ</option>
                        <option value="fa-ring">💍 បំពាក់ចិញ្ចៀន</option>
                        <option value="fa-hands-praying">🙏 សំពះផ្ទឹម</option>
                        <option value="fa-utensils">🍽️ ពិសារអាហារ</option>
                        <option value="fa-heart">❤️ កាត់សក់</option>
                        <option value="fa-champagne-glasses">🥂 ជប់លៀង</option>
                        <option value="fa-gift">🎁 ចងដៃ</option>
                        <option value="fa-camera">📷 ថតរូប</option>
                        <option value="fa-music">🎵 តន្ត្រី</option>
                        <option value="fa-clock">⏰ ពេលវេលា</option>
                      </select>
                    </div>

                    <div class="agenda-time-input">
                      <input type="text" [(ngModel)]="item.time" placeholder="០៨:០០ ព្រឹក" (input)="markTouched()" />
                    </div>

                    <div class="agenda-text-inputs">
                      <input type="text" [(ngModel)]="item.titleKm" [placeholder]="'tmpl.agenda_title_ph' | translate" (input)="markTouched()" />
                      <input type="text" [(ngModel)]="item.descKm" [placeholder]="'tmpl.agenda_desc_ph' | translate" (input)="markTouched()" />
                    </div>

                    <button type="button" class="remove-agenda-btn" (click)="removeAgendaItem(idx)" [title]="'common.delete' | translate">
                      <i class="fa-solid fa-trash-can"></i>
                    </button>
                  </div>
                }
              </div>
            </div>

            <!-- Section 5: Styling, Custom Colors & Media -->
            <div id="sec-style" class="custom-card glass-card">
              <div class="section-title">
                <i class="fa-solid fa-palette gold-icon"></i>
                <h3>{{ 'tmpl.section_nav_style' | translate }}</h3>
              </div>

              <!-- Active Theme Selector -->
              <div class="form-group">
                <label>{{ 'tmpl.active_template_banner' | translate }}</label>
                <div class="theme-picker-row">
                  <select [(ngModel)]="formTemplateId" (change)="onTemplateThemeChange()">
                    @for (t of templateService.templates; track t.id) {
                      <option [value]="t.id">
                        {{ t.nameKm }} ({{ t.tier === 'free' ? ('common.free' | translate) : 'VIP' }})
                      </option>
                    }
                  </select>
                  <button type="button" class="btn btn-sm btn-outline" (click)="activeEditorTab.set('templates')">
                    <i class="fa-solid fa-images"></i> {{ 'tmpl.tab_templates' | translate }}
                  </button>
                </div>
              </div>

              <!-- Custom Color Controls -->
              <div class="colors-editor-box">
                <div class="colors-header">
                  <span class="colors-title"><i class="fa-solid fa-droplet gold-icon"></i> {{ 'tmpl.palette_title' | translate }}</span>
                  <div class="palette-quick-chips">
                    <button type="button" class="color-chip-btn gold" (click)="applyPalettePreset('#f5b80f', '#1a2a4f')" title="Legacy Royal Gold & Navy"></button>
                    <button type="button" class="color-chip-btn amber" (click)="applyPalettePreset('#eab308', '#1e293b')" title="Angkor Classic Gold"></button>
                    <button type="button" class="color-chip-btn rose" (click)="applyPalettePreset('#f59e0b', '#380710')" title="Warm Rose Gold"></button>
                  </div>
                </div>

                <div class="form-grid-2">
                  <div class="form-group">
                    <label>{{ 'tmpl.primary_color' | translate }}</label>
                    <div class="color-picker-input">
                      <input type="color" [(ngModel)]="formPrimaryColor" (input)="markTouched()" />
                      <input type="text" [(ngModel)]="formPrimaryColor" (input)="markTouched()" placeholder="#f5b80f" />
                    </div>
                  </div>
                  <div class="form-group">
                    <label>{{ 'tmpl.secondary_color' | translate }}</label>
                    <div class="color-picker-input">
                      <input type="color" [(ngModel)]="formSecondaryColor" (input)="markTouched()" />
                      <input type="text" [(ngModel)]="formSecondaryColor" (input)="markTouched()" placeholder="#7a1523" />
                    </div>
                  </div>
                </div>
              </div>

              <!-- Music & Audio Tester -->
              <div class="form-group">
                <div class="label-with-action">
                  <label>{{ 'tmpl.music_bg' | translate }}</label>
                  <button
                    type="button"
                    class="btn-audio-preview"
                    [class.playing]="isPreviewAudioPlaying()"
                    (click)="togglePreviewAudio()"
                  >
                    <i class="fa-solid" [ngClass]="isPreviewAudioPlaying() ? 'fa-pause' : 'fa-play'"></i>
                    {{ isPreviewAudioPlaying() ? ('tmpl.stop_preview' | translate) : ('tmpl.play_preview' | translate) }}
                  </button>
                </div>
                <select [(ngModel)]="formMusicUrl" (change)="onMusicPresetChange()">
                  <option value="assets/music/nisai.mp3">បទ៖ និស្ស័យស្នេហ៍ (Nisai - Pre-installed)</option>
                  <option value="assets/music/khmer-classical.mp3">បទ៖ ភ្លេងការប្រពៃណីខ្មែរ (Khmer Traditional)</option>
                  <option value="assets/music/romantic-piano.mp3">បទ៖ ព្យាណូរ៉ូមែនទិក (Acoustic Piano)</option>
                </select>
              </div>

              <div class="form-grid-2">
                <div class="form-group">
                  <label>{{ 'tmpl.music_title' | translate }}</label>
                  <input type="text" [(ngModel)]="formMusicTitle" placeholder="និស្ស័យស្នេហ៍" (input)="markTouched()" />
                </div>
                <div class="form-group">
                  <label>Background Ambient Video</label>
                  <input type="text" [(ngModel)]="formBackgroundVideoUrl" placeholder="assets/videos/hl-engaged-bg.mp4" (input)="markTouched()" />
                </div>
              </div>

              <!-- Dress Code & Welcome Message -->
              <div class="form-group">
                <label>{{ 'tmpl.dress_code' | translate }}</label>
                <input
                  type="text"
                  [(ngModel)]="formDressCode"
                  placeholder="ឧ. សម្លៀកបំពាក់ប្រពៃណីខ្មែរ ឬ ឈុតពណ៌មាស-ឈាមជ្រូក (Royal Gold & Burgundy)"
                  (input)="markTouched()"
                />
              </div>

              <div class="form-group">
                <label>{{ 'tmpl.welcome_note' | translate }}</label>
                <textarea
                  [(ngModel)]="formWelcomeMessage"
                  rows="2"
                  placeholder="ឧ. លោក លោកស្រី អ្នកនាង កញ្ញា អញ្ជើញចូលរួមជាអធិបតី និងជាភ្ញៀវកិត្តិយស..."
                  (input)="markTouched()"
                ></textarea>
              </div>

              <!-- Portrait Photo Gallery Manager (Premium Feature) -->
              <div class="parents-divider">
                <span>{{ 'tmpl.gallery_title' | translate }}</span>
              </div>
              <div class="gallery-editor-box">
                <div class="gallery-editor-actions">
                  <button type="button" class="btn btn-sm btn-outline" (click)="loadSampleGalleryPhotos()">
                    <i class="fa-solid fa-wand-magic-sparkles"></i> {{ 'tmpl.gallery_samples' | translate }}
                  </button>
                  <button type="button" class="btn btn-sm btn-secondary" (click)="addGalleryPhoto()">
                    <i class="fa-solid fa-plus"></i> {{ 'tmpl.gallery_add' | translate }}
                  </button>
                </div>

                @if (formGalleryPhotos.length > 0) {
                  <div class="gallery-inputs-list">
                    @for (photoUrl of formGalleryPhotos; track $index; let gIdx = $index) {
                      <div class="gallery-input-row">
                        @if (formGalleryPhotos[gIdx]) {
                          <img [src]="formGalleryPhotos[gIdx]" alt="Gallery" class="qr-preview-mini" />
                        }
                        <input
                          type="text"
                          [(ngModel)]="formGalleryPhotos[gIdx]"
                          placeholder="assets/images/hl-engaged-cover.png"
                          (input)="markTouched()"
                        />
                        <button type="button" class="remove-agenda-btn" (click)="removeGalleryPhoto(gIdx)">
                          <i class="fa-solid fa-trash-can"></i>
                        </button>
                      </div>
                    }
                  </div>
                }
              </div>
            </div>

            <!-- Section 6: KHQR Digital Blessings -->
            <div id="sec-gifts" class="custom-card glass-card">
              <div class="section-title">
                <i class="fa-solid fa-qrcode gold-icon"></i>
                <h3>{{ 'tmpl.section5' | translate }}</h3>
              </div>

              <div class="form-grid-2">
                <div class="form-group">
                  <label>{{ 'tmpl.qr_usd' | translate }}</label>
                  <div class="qr-input-row">
                    <input type="text" [(ngModel)]="formKhqrUsd" placeholder="assets/images/usd.png" (input)="markTouched()" />
                    @if (formKhqrUsd) {
                      <img [src]="formKhqrUsd" alt="USD QR" class="qr-preview-mini" />
                    }
                  </div>
                </div>
                <div class="form-group">
                  <label>{{ 'tmpl.qr_khr' | translate }}</label>
                  <div class="qr-input-row">
                    <input type="text" [(ngModel)]="formKhqrKhr" placeholder="assets/images/riel.png" (input)="markTouched()" />
                    @if (formKhqrKhr) {
                      <img [src]="formKhqrKhr" alt="KHR QR" class="qr-preview-mini" />
                    }
                  </div>
                </div>
              </div>

              <div class="parents-divider">
                <span>{{ 'tmpl.section_bank_info' | translate }}</span>
              </div>

              <div class="form-grid-2">
                <div class="form-group">
                  <label>{{ 'tmpl.bakong_name' | translate }}</label>
                  <input type="text" [(ngModel)]="formAccountName" placeholder="LIM HENG" (input)="markTouched()" />
                </div>
                <div class="form-group">
                  <label>{{ 'tmpl.bakong_number' | translate }}</label>
                  <input type="text" [(ngModel)]="formBankNumber" placeholder="001 234 567 (ABA Bank)" (input)="markTouched()" />
                </div>
              </div>
            </div>
          </div>

          <!-- Right Column: High-Fidelity Interactive Smartphone Mockup -->
          <div class="editor-preview-col">
            <div class="preview-panel glass-card">
              <!-- Mockup Studio Control Toolbar -->
              <div class="preview-header">
                <div class="preview-modes-switch">
                  <button
                    type="button"
                    class="mode-switch-btn"
                    [class.active]="mockupViewMode() === 'cover'"
                    (click)="mockupViewMode.set('cover')"
                  >
                    <i class="fa-solid fa-envelope"></i>
                    <span>{{ 'tmpl.view_envelope' | translate }}</span>
                  </button>
                  <button
                    type="button"
                    class="mode-switch-btn"
                    [class.active]="mockupViewMode() === 'letter'"
                    (click)="mockupViewMode.set('letter')"
                  >
                    <i class="fa-solid fa-scroll"></i>
                    <span>{{ 'tmpl.view_letter' | translate }}</span>
                  </button>
                </div>

                <!-- Phone Preview Height Controls -->
                <div class="preview-height-controls" title="Adjust phone preview height">
                  <button
                    type="button"
                    class="height-step-btn"
                    [disabled]="phonePreviewHeight() <= 580"
                    (click)="adjustPhoneHeight(-60)"
                    title="Decrease height"
                  >
                    <i class="fa-solid fa-minus"></i>
                  </button>
                  <span class="height-readout" (click)="resetPhoneHeight()" title="Click to reset height">
                    <i class="fa-solid fa-arrows-up-down"></i> {{ phonePreviewHeight() }}px
                  </span>
                  <button
                    type="button"
                    class="height-step-btn"
                    [disabled]="phonePreviewHeight() >= 920"
                    (click)="adjustPhoneHeight(60)"
                    title="Increase height"
                  >
                    <i class="fa-solid fa-plus"></i>
                  </button>
                </div>
              </div>

              <!-- Guest Name Simulation Input -->
              <div class="guest-sim-strip">
                <span class="sim-label"><i class="fa-solid fa-user-tag text-gold"></i> {{ 'tmpl.guest_simulation' | translate }}:</span>
                <input
                  type="text"
                  [ngModel]="simulatedGuestName()"
                  (ngModelChange)="simulatedGuestName.set($event)"
                  placeholder="ភ្ញៀវកិត្តិយស"
                  class="guest-sim-input"
                />
              </div>

              <!-- Smartphone Shell Chassis (Strictly Phone View) -->
              <div class="phone-frame-chassis mobile" [style.height.px]="phonePreviewHeight()">
                <!-- Dynamic Island Top Notch -->
                <div class="phone-dynamic-notch">
                  <span class="notch-time">09:41</span>
                  <div class="notch-island-pill" [class.island-active]="isPreviewAudioPlaying()">
                    <div class="island-camera"></div>
                    @if (isPreviewAudioPlaying()) {
                      <div class="island-audio-waves">
                        <span class="wave-bar"></span>
                        <span class="wave-bar"></span>
                        <span class="wave-bar"></span>
                      </div>
                    }
                  </div>
                  <div class="notch-status-icons">
                    <i class="fa-solid fa-signal"></i>
                    <i class="fa-solid fa-wifi"></i>
                    <i class="fa-solid fa-battery-full"></i>
                  </div>
                </div>

                <!-- Full Real Invitation Embedded inside 500px Phone Screen Viewport -->
                <div class="phone-screen-canvas legacy-phone-canvas">
                  <app-invitation
                    [customPlan]="buildPreviewPlan()"
                    [customGuest]="simulatedGuestName()"
                    [embeddedMode]="true"
                    [initialViewMode]="mockupViewMode()"
                  ></app-invitation>
                </div>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- ========================================== -->
      <!-- TAB 2: BROWSE & CHOOSE TEMPLATES CATALOG -->
      <!-- ========================================== -->
      @if (activeEditorTab() === 'templates') {
        <div class="templates-catalog-view">
          <!-- Active Template Hero Spotlight -->
          @if (activeTemplate()) {
            <div class="active-spotlight-card glass-card">
              <div class="spotlight-thumb">
                <img [src]="activeTemplate()!.previewImg" [alt]="activeTemplate()!.nameKm" />
                <span class="spotlight-badge">
                  <i class="fa-solid fa-circle-check"></i> {{ 'tmpl.active_badge' | translate }}
                </span>
              </div>
              <div class="spotlight-info">
                <div class="spotlight-top">
                  <span class="tier-pill" [ngClass]="activeTemplate()!.tier">
                    <i class="fa-solid" [ngClass]="activeTemplate()!.tier === 'free' ? 'fa-gift' : 'fa-crown'"></i>
                    {{ activeTemplate()!.tier === 'free' ? ('tmpl.free_badge' | translate) : ('VIP $' + activeTemplate()!.priceUSD) }}
                  </span>
                  <span class="spotlight-label">{{ 'tmpl.active_template_banner' | translate }}</span>
                </div>
                <h2 class="spotlight-title">{{ activeTemplate()!.nameKm }}</h2>
                <p class="spotlight-subtitle">{{ activeTemplate()!.nameEn }}</p>
                <p class="spotlight-desc">{{ activeTemplate()!.descriptionKm }}</p>

                <!-- Color Palette Showcase -->
                <div class="palette-row">
                  <span class="palette-label"><i class="fa-solid fa-droplet"></i> {{ 'tmpl.palette_title' | translate }}:</span>
                  <div class="palette-swatches">
                    <span class="color-dot" [style.background-color]="activeTemplate()!.palette.primary" title="Primary"></span>
                    <span class="color-dot" [style.background-color]="activeTemplate()!.palette.secondary" title="Secondary"></span>
                    <span class="color-dot" [style.background-color]="activeTemplate()!.palette.cardBg" title="Card Bg"></span>
                    <span class="color-dot" [style.background-color]="activeTemplate()!.palette.accent" title="Accent"></span>
                  </div>
                </div>
              </div>

              <div class="spotlight-actions">
                <button type="button" class="btn btn-secondary btn-sm" (click)="openQuickPreview(activeTemplate()!)">
                  <i class="fa-solid fa-eye"></i> {{ 'tmpl.preview_template' | translate }}
                </button>
                <button type="button" class="btn btn-primary btn-sm" (click)="activeEditorTab.set('info')">
                  <i class="fa-solid fa-pen-to-square"></i> {{ 'tmpl.tab_info' | translate }}
                </button>
              </div>
            </div>
          }

          <!-- Filter & Search Toolbar -->
          <div class="catalog-toolbar glass-card">
            <div class="filter-pills">
              <button
                type="button"
                class="filter-pill-btn"
                [class.active]="templateFilter() === 'all'"
                (click)="templateFilter.set('all')"
              >
                <i class="fa-solid fa-border-all"></i>
                <span>{{ 'tmpl.filter_all' | translate }}</span>
                <span class="pill-count">({{ templateService.templates.length }})</span>
              </button>

              <button
                type="button"
                class="filter-pill-btn"
                [class.active]="templateFilter() === 'free'"
                (click)="templateFilter.set('free')"
              >
                <i class="fa-solid fa-gift text-green"></i>
                <span>{{ 'tmpl.filter_free' | translate }}</span>
                <span class="pill-count">({{ freeTemplatesCount() }})</span>
              </button>

              <button
                type="button"
                class="filter-pill-btn"
                [class.active]="templateFilter() === 'premium'"
                (click)="templateFilter.set('premium')"
              >
                <i class="fa-solid fa-crown text-amber"></i>
                <span>{{ 'tmpl.filter_vip' | translate }}</span>
                <span class="pill-count">({{ vipTemplatesCount() }})</span>
              </button>
            </div>

            <div class="search-box">
              <i class="fa-solid fa-magnifying-glass search-icon"></i>
              <input
                type="text"
                [placeholder]="'tmpl.search_placeholder' | translate"
                [ngModel]="templateSearch()"
                (ngModelChange)="templateSearch.set($event)"
              />
              @if (templateSearch()) {
                <button type="button" class="clear-search-btn" (click)="templateSearch.set('')">
                  <i class="fa-solid fa-xmark"></i>
                </button>
              }
            </div>
          </div>

          <!-- Templates Grid -->
          <div class="templates-grid">
            @for (tmpl of filteredTemplates(); track tmpl.id) {
              <div
                class="tmpl-card glass-card"
                [class.active-template]="formTemplateId === tmpl.id"
              >
                <!-- Thumbnail Cover -->
                <div class="tmpl-cover-box">
                  <img [src]="tmpl.previewImg" [alt]="tmpl.nameKm" class="tmpl-img" loading="lazy" />
                  
                  <!-- Tier Tag -->
                  <div class="tier-tag" [ngClass]="tmpl.tier">
                    <i class="fa-solid" [ngClass]="tmpl.tier === 'free' ? 'fa-gift' : 'fa-crown'"></i>
                    {{ tmpl.tier === 'free' ? ('tmpl.free_badge' | translate) : ('VIP $' + tmpl.priceUSD) }}
                  </div>

                  <!-- In Use Overlay -->
                  @if (formTemplateId === tmpl.id) {
                    <div class="selected-overlay">
                      <span class="sel-tag"><i class="fa-solid fa-circle-check"></i> {{ 'tmpl.in_use_badge' | translate }}</span>
                    </div>
                  }

                  <!-- Quick Eye Overlay Button -->
                  <button
                    type="button"
                    class="quick-look-btn"
                    (click)="openQuickPreview(tmpl)"
                    [title]="'tmpl.preview_template' | translate"
                  >
                    <i class="fa-solid fa-eye"></i>
                  </button>
                </div>

                <!-- Card Body -->
                <div class="tmpl-body">
                  <div class="tmpl-title-row">
                    <h3 class="tmpl-name">{{ tmpl.nameKm }}</h3>
                  </div>
                  <p class="tmpl-en">{{ tmpl.nameEn }}</p>
                  <p class="tmpl-desc">{{ tmpl.descriptionKm }}</p>

                  <!-- Palette Swatches Row -->
                  <div class="palette-swatches-inline">
                    <span class="swatch-label">{{ 'tmpl.palette_title' | translate }}:</span>
                    <div class="swatches-dots">
                      <span class="dot-sm" [style.background-color]="tmpl.palette.primary" title="Primary"></span>
                      <span class="dot-sm" [style.background-color]="tmpl.palette.secondary" title="Secondary"></span>
                      <span class="dot-sm" [style.background-color]="tmpl.palette.cardBg" title="Card Bg"></span>
                      <span class="dot-sm" [style.background-color]="tmpl.palette.accent" title="Accent"></span>
                    </div>
                  </div>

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
                    <button
                      type="button"
                      class="btn btn-sm btn-outline preview-btn"
                      (click)="openQuickPreview(tmpl)"
                    >
                      <i class="fa-solid fa-eye"></i> {{ 'tmpl.preview_template' | translate }}
                    </button>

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
    </div>

    <!-- Full Live Invitation Preview Modal for Any Template -->
    @if (previewingTemplateModal()) {
      <div class="modal-overlay" (click)="previewingTemplateModal.set(null)">
        <div class="modal-card modal-lg" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>
              <i class="fa-solid fa-eye gold-icon"></i>
              {{ previewingTemplateModal()!.nameKm }}
            </h3>
            <div class="modal-header-controls">
              <div class="preview-modes-switch">
                <button
                  type="button"
                  class="mode-switch-btn"
                  [class.active]="modalViewMode() === 'cover'"
                  (click)="modalViewMode.set('cover')"
                >
                  <i class="fa-solid fa-envelope"></i>
                  <span>{{ 'tmpl.view_envelope' | translate }}</span>
                </button>
                <button
                  type="button"
                  class="mode-switch-btn"
                  [class.active]="modalViewMode() === 'letter'"
                  (click)="modalViewMode.set('letter')"
                >
                  <i class="fa-solid fa-scroll"></i>
                  <span>{{ 'tmpl.view_letter' | translate }}</span>
                </button>
              </div>
              <button class="close-btn" (click)="previewingTemplateModal.set(null)">
                <i class="fa-solid fa-xmark"></i>
              </button>
            </div>
          </div>
          <div class="modal-body modal-live-preview-body">
            <div class="preview-modal-viewport">
              <app-invitation
                [customPlan]="buildPreviewPlan(previewingTemplateModal()!.id)"
                [customGuest]="simulatedGuestName()"
                [embeddedMode]="true"
                [initialViewMode]="modalViewMode()"
              ></app-invitation>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline" (click)="previewingTemplateModal.set(null)">{{ 'common.close' | translate }}</button>
            @if (templateService.isTemplateAvailable(previewingTemplateModal()!.id)) {
              <button
                class="btn btn-primary"
                (click)="selectTemplate(previewingTemplateModal()!.id); previewingTemplateModal.set(null)"
              >
                <i class="fa-solid fa-check"></i> {{ 'tmpl.use_template' | translate }}
              </button>
            } @else {
              <button
                class="btn btn-gold"
                (click)="openPurchaseModal(previewingTemplateModal()!); previewingTemplateModal.set(null)"
              >
                <i class="fa-solid fa-lock-open"></i> {{ 'tmpl.unlock_vip' | translate }} (\${{ previewingTemplateModal()!.priceUSD }})
              </button>
            }
          </div>
        </div>
      </div>
    }

    <!-- VIP Template Purchase Modal -->
    @if (purchasingTemplate()) {
      <div class="modal-overlay" (click)="purchasingTemplate.set(null)">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>
              <i class="fa-solid fa-crown text-amber"></i>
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
              <span class="p-label">{{ 'tmpl.purchase_price_label' | translate }}</span>
              <strong class="p-price">\${{ purchasingTemplate()!.priceUSD }}</strong>
            </div>
            <div class="p-features">
              <strong>{{ 'tmpl.features_included' | translate }}</strong>
              <ul>
                @for (feat of purchasingTemplate()!.features; track feat) {
                  <li><i class="fa-solid fa-check text-green"></i> {{ feat }}</li>
                }
              </ul>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline" (click)="purchasingTemplate.set(null)">{{ 'common.cancel' | translate }}</button>
            <button class="btn btn-gold" (click)="confirmUnlockTemplate()">
              <i class="fa-solid fa-unlock"></i> {{ 'tmpl.confirm_unlock' | translate }}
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

    .template-editor-page {
      padding: 24px 28px 80px;
      max-width: 1600px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 24px;
    }

    /* 1. Top Hero Action Header */
    .editor-header {
      padding: 22px 28px;
      border-radius: 18px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 20px;
      background: linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(254, 249, 235, 0.9) 100%);
      border: 1px solid rgba(245, 184, 15, 0.35);
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.05);
    }

    .header-left {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .header-title-row {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }

    .header-title-row h1 {
      font-size: var(--fs-xl);
      font-weight: 800;
      color: #380710;
      margin: 0;
      display: flex;
      align-items: center;
      gap: 10px;
      font-family: var(--font-muol);
    }

    .event-type-chip {
      font-size: var(--fs-sm);
      font-weight: 700;
      padding: 4px 12px;
      border-radius: 999px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: rgba(245, 184, 15, 0.15);
      color: #b45309;
      border: 1px solid rgba(245, 184, 15, 0.3);
    }

    .subtitle {
      font-size: var(--fs-sm);
      color: #64748b;
      margin: 0;
    }

    .subtitle strong {
      color: #380710;
    }

    .setup-progress-row {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-top: 4px;
    }

    .progress-bar-track {
      width: 140px;
      height: 7px;
      border-radius: 999px;
      background: #e2e8f0;
      overflow: hidden;
    }

    .progress-bar-fill {
      height: 100%;
      background: linear-gradient(90deg, #f5b80f 0%, #10b981 100%);
      border-radius: 999px;
      transition: width 0.4s ease;
    }

    .progress-text {
      font-size: var(--fs-sm);
      font-weight: 700;
      color: #334155;
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .header-actions {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .save-toast {
      background: #dcfce7;
      color: #166534;
      border: 1px solid #86efac;
      padding: 7px 14px;
      border-radius: 8px;
      font-size: var(--fs-sm);
      font-weight: 600;
      animation: fadeIn 0.3s ease;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .unsaved-badge {
      background: #fef3c7;
      color: #92400e;
      border: 1px solid #fde68a;
      padding: 7px 12px;
      border-radius: 8px;
      font-size: var(--fs-sm);
      font-weight: 600;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    /* 2. Main Navigation Tabs */
    .editor-nav-tabs {
      display: flex;
      gap: 10px;
      border-bottom: 2px solid rgba(226, 232, 240, 0.8);
      padding-bottom: 2px;
    }

    .editor-tab-btn {
      background: none;
      border: none;
      padding: 12px 20px;
      font-size: var(--fs-base);
      font-weight: 700;
      color: #64748b;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 9px;
      position: relative;
      border-radius: 10px 10px 0 0;
      transition: all 0.2s ease;
    }

    .editor-tab-btn:hover {
      color: #380710;
      background: rgba(245, 184, 15, 0.08);
    }

    .editor-tab-btn.active {
      color: #380710;
      background: #ffffff;
      border-bottom: 3px solid #f5b80f;
    }

    .tab-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #f59e0b;
    }

    .count-badge {
      background: #f1f5f9;
      color: #475569;
      padding: 2px 7px;
      border-radius: 999px;
      font-size: var(--fs-xs);
      font-weight: 700;
    }

    /* ======================================= */
    /* SPLIT VIEW: EDITOR & LIVE PHONE MOCKUP  */
    /* ======================================= */
    .editor-split-view {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 440px;
      gap: 28px;
      align-items: start;
    }

    @media (max-width: 1200px) {
      .editor-split-view {
        grid-template-columns: minmax(0, 1fr) 390px;
        gap: 20px;
      }
    }

    @media (max-width: 992px) {
      .editor-split-view {
        /* minmax(0, 1fr): never let wide content push the single column past the screen */
        grid-template-columns: minmax(0, 1fr);
        gap: 24px;
      }
      .editor-preview-col {
        position: static !important;
      }
    }

    /* Left Form Column */
    .editor-form-col {
      display: flex;
      flex-direction: column;
      gap: 20px;
      min-width: 0;
    }

    /* Section Quick Nav Pills */
    .section-quick-nav {
      position: sticky;
      top: 16px;
      z-index: 10;
      padding: 8px;
      border-radius: 12px;
      display: flex;
      gap: 6px;
      overflow-x: auto;
      background: rgba(255, 255, 255, 0.95);
      backdrop-filter: blur(8px);
      border: 1px solid rgba(226, 232, 240, 0.8);
      box-shadow: 0 4px 15px rgba(0, 0, 0, 0.05);
      scrollbar-width: none;
    }

    /* On desktop show every section tab (wrap) instead of a hidden-scrollbar strip */
    @media (min-width: 769px) {
      .section-quick-nav {
        flex-wrap: wrap;
        overflow-x: visible;
      }
    }
    .section-quick-nav::-webkit-scrollbar { display: none; }

    .sec-nav-btn {
      background: none;
      border: none;
      padding: 6px 12px;
      border-radius: 8px;
      font-size: var(--fs-sm);
      font-weight: 600;
      color: #64748b;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 6px;
      white-space: nowrap;
      transition: all 0.2s ease;
    }

    .sec-nav-btn:hover {
      color: #380710;
      background: rgba(245, 184, 15, 0.1);
    }

    .sec-nav-btn.active {
      background: #380710;
      color: #f5b80f;
    }

    .custom-card {
      padding: 24px;
      border-radius: 16px;
      display: flex;
      flex-direction: column;
      gap: 18px;
      background: #ffffff;
      border: 1px solid rgba(226, 232, 240, 0.85);
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.03);
    }

    .section-title {
      display: flex;
      align-items: center;
      gap: 10px;
      border-bottom: 1px solid #f1f5f9;
      padding-bottom: 12px;
    }

    .section-title h3 {
      font-size: var(--fs-md);
      font-weight: 700;
      color: #380710;
      margin: 0;
      font-family: var(--font-muol);
    }

    .section-title-between {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
      border-bottom: 1px solid #f1f5f9;
      padding-bottom: 12px;
    }

    .section-title-between .section-title {
      border-bottom: none;
      padding-bottom: 0;
    }

    /* Event Type Picker */
    .event-type-picker {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
    }

    .type-choice-btn {
      padding: 12px 8px;
      border-radius: 10px;
      border: 2px solid #e2e8f0;
      background: #ffffff;
      color: #475569;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      font-size: var(--fs-sm);
      font-weight: 700;
      transition: all 0.2s ease;
    }

    .type-choice-btn i {
      font-size: var(--fs-lg);
      color: #94a3b8;
      transition: color 0.2s ease;
    }

    .type-choice-btn:hover {
      border-color: #f5b80f;
      color: #380710;
    }

    .type-choice-btn.active {
      border-color: #f5b80f;
      background: #fffdf5;
      color: #380710;
      box-shadow: 0 4px 14px rgba(245, 184, 15, 0.2);
    }

    .type-choice-btn.active i {
      color: #f5b80f;
    }

    /* Form Fields */
    .form-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
      min-width: 0;
    }

    .label-with-action {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
    }

    .form-group label {
      font-size: var(--fs-sm);
      font-weight: 700;
      color: #334155;
    }

    .form-group input,
    .form-group textarea,
    .form-group select {
      width: 100%;
      min-width: 0;
      box-sizing: border-box;
      padding: 10px 14px;
      border-radius: 9px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #1e293b;
      font-size: var(--fs-sm);
      font-family: inherit;
      outline: none;
      transition: border-color 0.2s, box-shadow 0.2s;
    }

    .form-group input:focus,
    .form-group textarea:focus,
    .form-group select:focus {
      border-color: #f5b80f;
      box-shadow: 0 0 0 3px rgba(245, 184, 15, 0.2);
    }

    .btn-text-magic {
      background: none;
      border: none;
      color: #b45309;
      font-size: var(--fs-sm);
      font-weight: 700;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 5px;
      padding: 2px 6px;
      border-radius: 4px;
    }

    .btn-text-magic:hover {
      background: #fef3c7;
    }

    .test-map-link {
      font-size: var(--fs-sm);
      color: #0284c7;
      text-decoration: none;
      font-weight: 600;
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .form-grid-2 {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
    }

    .form-grid-3 {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 14px;
    }

    .parents-divider {
      position: relative;
      text-align: center;
      margin: 6px 0;
    }

    .parents-divider::before {
      content: '';
      position: absolute;
      top: 50%;
      left: 0;
      right: 0;
      height: 1px;
      background: #e2e8f0;
      z-index: 1;
    }

    .parents-divider span {
      position: relative;
      z-index: 2;
      background: #ffffff;
      padding: 0 12px;
      font-size: var(--fs-sm);
      font-weight: 700;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    /* Agenda Timeline Builder */
    .agenda-header-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .agenda-items-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .agenda-editor-row {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 12px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      transition: background 0.2s ease;
    }

    .agenda-editor-row:hover {
      background: #f1f5f9;
    }

    .agenda-order-tools {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .order-btn {
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 4px;
      width: 22px;
      height: 20px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--fs-xs);
      color: #64748b;
      cursor: pointer;
    }

    .order-btn:disabled {
      opacity: 0.3;
      cursor: not-allowed;
    }

    .agenda-icon-select select {
      padding: 6px 8px;
      font-size: var(--fs-sm);
      border-radius: 6px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
    }

    .agenda-time-input input {
      width: 105px;
      padding: 6px 8px;
      font-size: var(--fs-sm);
      border-radius: 6px;
      border: 1px solid #cbd5e1;
    }

    .agenda-text-inputs {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    /* Phones: let the agenda row wrap so the title/description inputs get a full line */
    @media (max-width: 600px) {
      .agenda-editor-row {
        flex-wrap: wrap;
      }
      .agenda-text-inputs {
        order: 5;
        flex-basis: 100%;
      }
      .agenda-time-input {
        flex: 1;
      }
      .agenda-time-input input {
        width: 100%;
      }
    }

    .agenda-text-inputs input {
      padding: 5px 8px;
      font-size: var(--fs-sm);
      border-radius: 6px;
      border: 1px solid #cbd5e1;
    }

    .remove-agenda-btn {
      background: none;
      border: none;
      color: #ef4444;
      font-size: var(--fs-base);
      cursor: pointer;
      padding: 6px;
      border-radius: 6px;
    }

    .remove-agenda-btn:hover {
      background: #fee2e2;
    }

    /* Style & Custom Colors Section */
    .theme-picker-row {
      display: flex;
      gap: 10px;
      align-items: center;
    }

    .theme-picker-row select {
      flex: 1;
    }

    .colors-editor-box {
      background: #fffdf5;
      border: 1px solid rgba(245, 184, 15, 0.4);
      border-radius: 12px;
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .colors-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
    }

    .colors-title {
      font-size: var(--fs-sm);
      font-weight: 700;
      color: #380710;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .palette-quick-chips {
      display: flex;
      gap: 6px;
    }

    .color-chip-btn {
      width: 22px;
      height: 22px;
      border-radius: 50%;
      border: 2px solid #ffffff;
      box-shadow: 0 2px 5px rgba(0, 0, 0, 0.15);
      cursor: pointer;
      transition: transform 0.2s;
    }
    .color-chip-btn:hover { transform: scale(1.15); }
    .color-chip-btn.gold { background: linear-gradient(135deg, #f5b80f, #7a1523); }
    .color-chip-btn.rose { background: linear-gradient(135deg, #e11d48, #fda4af); }
    .color-chip-btn.emerald { background: linear-gradient(135deg, #10b981, #064e3b); }
    .color-chip-btn.amber { background: linear-gradient(135deg, #fbbf24, #92400e); }
    .color-chip-btn.blue { background: linear-gradient(135deg, #0284c7, #0f172a); }

    .color-picker-input {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .color-picker-input input[type="color"] {
      width: 38px;
      height: 38px;
      padding: 2px;
      border-radius: 8px;
      border: 1px solid #cbd5e1;
      cursor: pointer;
    }

    .color-picker-input input[type="text"] {
      flex: 1;
      padding: 8px 10px;
      font-size: var(--fs-sm);
      font-family: monospace;
    }

    .btn-audio-preview {
      background: rgba(245, 184, 15, 0.12);
      border: 1px solid rgba(245, 184, 15, 0.4);
      color: #b45309;
      font-size: var(--fs-sm);
      font-weight: 700;
      padding: 3px 10px;
      border-radius: 6px;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 5px;
    }

    .btn-audio-preview.playing {
      background: #f5b80f;
      color: #380710;
    }

    .qr-input-row {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .qr-input-row input {
      flex: 1;
    }

    .qr-preview-mini {
      width: 38px;
      height: 38px;
      border-radius: 6px;
      object-fit: contain;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      padding: 2px;
    }

    /* ======================================= */
    /* RIGHT STICKY PREVIEW COLUMN & PHONE     */
    /* ======================================= */
    .editor-preview-col {
      position: sticky;
      top: 20px;
      align-self: start;
      z-index: 20;
    }

    .preview-panel {
      padding: 16px;
      border-radius: 20px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      background: #ffffff;
      border: 1px solid rgba(226, 232, 240, 0.9);
      box-shadow: 0 16px 36px rgba(0, 0, 0, 0.08);
    }

    .preview-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
    }

    .preview-modes-switch {
      display: flex;
      background: #f1f5f9;
      padding: 3px;
      border-radius: 10px;
      gap: 2px;
    }

    .mode-switch-btn {
      background: none;
      border: none;
      padding: 6px 12px;
      border-radius: 8px;
      font-size: var(--fs-sm);
      font-weight: 700;
      color: #64748b;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 6px;
      transition: all 0.2s ease;
    }

    .mode-switch-btn.active {
      background: #380710;
      color: #f5b80f;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1);
    }

    .preview-height-controls {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      background: #f1f5f9;
      padding: 3px 6px;
      border-radius: 10px;
      border: 1px solid #e2e8f0;
    }

    .height-step-btn {
      width: 24px;
      height: 24px;
      border-radius: 6px;
      border: none;
      background: #ffffff;
      color: #380710;
      font-size: var(--fs-xs);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
      transition: all 0.2s ease;
    }

    .height-step-btn:hover:not(:disabled) {
      background: #380710;
      color: #f5b80f;
    }

    .height-step-btn:disabled {
      opacity: 0.35;
      cursor: not-allowed;
    }

    .height-readout {
      font-size: var(--fs-xs);
      font-weight: 700;
      color: #475569;
      padding: 0 4px;
      cursor: pointer;
      user-select: none;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      white-space: nowrap;
    }

    .height-readout:hover {
      color: #380710;
    }

    .device-toggles {
      display: flex;
      gap: 4px;
    }

    .device-phone-badge {
      padding: 5px 10px;
      border-radius: 8px;
      background: #380710;
      color: #f5b80f;
      font-size: var(--fs-xs);
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .guest-sim-strip {
      display: flex;
      align-items: center;
      gap: 8px;
      background: #f8fafc;
      padding: 6px 10px;
      border-radius: 8px;
      border: 1px solid #e2e8f0;
      font-size: var(--fs-xs);
    }

    .sim-label {
      font-weight: 700;
      color: #475569;
      white-space: nowrap;
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .guest-sim-input {
      flex: 1;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 4px 8px;
      font-size: var(--fs-sm);
      background: #ffffff;
      color: #1e293b;
      outline: none;
    }
    .guest-sim-input:focus { border-color: #f5b80f; }

    /* SMARTPHONE CHASSIS (Strictly Phone View) */
    .phone-frame-chassis {
      position: relative;
      margin: 0 auto;
      border-radius: 42px;
      border: 10px solid #1e293b;
      background: #ffffff;
      box-shadow: 0 25px 60px -15px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.15), inset 0 0 0 2px #334155;
      overflow: hidden;
      transition: height 0.25s ease;
    }

    .phone-frame-chassis.mobile {
      width: 375px;
      max-width: 100%;
      height: 760px;
      min-height: 580px;
    }

    /* Dynamic Island Top Notch */
    .phone-dynamic-notch {
      background: #1e293b;
      padding: 6px 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      color: #cbd5e1;
      font-size: var(--fs-xs);
      font-weight: 600;
      user-select: none;
      position: relative;
      z-index: 10;
    }

    .notch-island-pill {
      background: #090d16;
      border-radius: 999px;
      padding: 3px 10px;
      display: flex;
      align-items: center;
      gap: 6px;
      border: 1px solid rgba(255, 255, 255, 0.1);
      transition: all 0.3s ease;
    }

    .notch-island-pill.island-active {
      padding: 3px 12px;
      background: #111827;
      border-color: rgba(245, 184, 15, 0.4);
    }

    .island-camera {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #1e293b;
      border: 1px solid #334155;
    }

    .island-audio-waves {
      display: flex;
      align-items: center;
      gap: 2px;
      height: 10px;
    }

    .wave-bar {
      width: 2px;
      height: 100%;
      background: #f5b80f;
      border-radius: 1px;
      animation: audioPulse 0.8s infinite alternate ease-in-out;
    }
    .wave-bar:nth-child(2) { animation-delay: 0.2s; height: 60%; }
    .wave-bar:nth-child(3) { animation-delay: 0.4s; height: 80%; }

    @keyframes audioPulse {
      from { height: 30%; }
      to { height: 100%; }
    }

    .notch-status-icons {
      display: flex;
      align-items: center;
      gap: 5px;
      font-size: var(--fs-xs);
    }

    /* Phone Screen Viewport Canvas (Full Real Invitation Embedded) */
    .phone-screen-canvas.legacy-phone-canvas {
      height: calc(100% - 30px);
      overflow: hidden;
      background: #ffffff;
      position: relative;
      z-index: 1;
      padding: 0;
      display: flex;
      flex-direction: column;
    }

    .phone-screen-canvas.legacy-phone-canvas app-invitation {
      display: block;
      width: 100%;
      height: 100%;
    }

    .mockup-bg-video {
      position: absolute;
      top: 30px;
      left: 0;
      right: 0;
      bottom: 0;
      width: 100%;
      height: calc(100% - 30px);
      object-fit: cover;
      pointer-events: none;
      z-index: 0;
    }

    /* MOCKUP VIEW 1: LEGACY COVER */
    .mockup-cover-view {
      position: relative;
      z-index: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 16px;
      padding: 60px 8px 20px;
      animation: fadeIn 0.3s ease;
    }

    .m-cover-hero {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
    }

    .m-cover-title {
      font-family: "Khmer OS Muol Light", serif;
      font-size: 1.15rem;
      line-height: 1.3;
      color: var(--mockup-primary, #f5b80f);
      text-shadow: 0px 1px 0px rgba(0, 0, 0, 0.8);
      margin: 0;
    }

    .m-kbach-art img {
      max-width: 160px;
      height: auto;
      display: block;
      margin: 4px auto 0;
    }

    .m-kbach-art.sm img {
      max-width: 130px;
    }

    .m-couple-art-wrap {
      width: 200px;
      max-width: 100%;
      margin: 10px auto 24px;
    }

    .m-couple-names-img {
      width: 100%;
      height: auto;
      display: block;
    }

    /* Guest Name Frame on Cover */
    .m-guest-invitation-card {
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
    }

    .m-invite-label {
      font-family: "Khmer OS Muol Light", serif;
      font-size: 0.9rem;
      color: var(--mockup-primary, #f5b80f);
      text-shadow: 0px 1px 0px rgba(0, 0, 0, 0.8);
      margin: 0;
    }

    .m-guest-name-frame {
      background-image: url("/assets/images/name-frame-kbach.png");
      background-size: contain;
      background-repeat: no-repeat;
      background-position: center;
      width: 100%;
      max-width: 260px;
      min-height: 58px;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 6px 16px;
    }

    .m-guest-honorific {
      font-family: "Khmer OS Muol Light", serif;
      font-size: 0.78rem;
      color: var(--mockup-primary, #f5b80f);
      text-shadow: 0px 1px 0px rgba(0, 0, 0, 0.8);
    }

    .m-open-action {
      width: 100%;
      display: flex;
      justify-content: center;
    }

    .m-btn-frame {
      background-image: url("/assets/images/name-frame-kbach-02.png");
      background-size: contain;
      background-repeat: no-repeat;
      background-position: center;
      width: 240px;
      min-height: 48px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }

    .m-btn-frame.sm {
      width: 210px;
      min-height: 44px;
      margin: 6px auto 0;
    }

    .m-btn-text {
      font-family: "Khmer OS Muol Light", serif;
      font-size: 0.75rem;
      color: #ffffff;
      background: transparent;
      border: none;
      cursor: pointer;
      text-shadow: 1px 2px 2px rgba(0, 0, 0, 0.8);
      text-decoration: none;
    }

    /* MOCKUP VIEW 2: LEGACY CEREMONY LETTER */
    .mockup-letter-view {
      position: relative;
      z-index: 1;
      display: flex;
      flex-direction: column;
      gap: 16px;
      padding-top: 20px;
      animation: fadeIn 0.3s ease;
    }

    .m-letter-header {
      text-align: center;
    }

    .m-letter-title {
      font-family: "Khmer OS Muol Light", serif;
      font-size: 1.05rem;
      line-height: 1.3;
      color: var(--mockup-primary, #f5b80f);
      text-shadow: 0px 1px 0px rgba(0, 0, 0, 0.8);
      margin: 0;
    }

    .m-parents-legacy-row {
      display: flex;
      justify-content: space-between;
      padding: 0 8px;
    }

    .m-parents-col {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .m-p-name {
      font-family: "Khmer OS Muol Light", serif;
      font-size: 0.78rem;
      margin: 0;
      color: var(--mockup-primary, #f5b80f);
      text-shadow: 0px 1px 0px rgba(0, 0, 0, 0.8);
    }

    .m-p-name .m-sub {
      font-family: "Kantumruy Regular", sans-serif;
      font-style: italic;
      font-size: 0.65rem;
      color: #1a2a4f;
      margin-right: 3px;
    }

    .m-formal-phrase {
      text-align: center;
      padding: 4px 6px;
    }

    .m-phase-title {
      font-family: "Khmer OS Muol Light", serif;
      font-size: 0.82rem;
      color: var(--mockup-primary, #f5b80f);
      text-shadow: 0px 1px 0px rgba(0, 0, 0, 0.8);
      margin: 0 0 4px;
    }

    .m-phase-sentence {
      font-family: "Khmer OS Muol Pali", serif;
      font-size: 0.68rem;
      line-height: 1.65;
      color: var(--mockup-primary, #f5b80f);
      text-shadow: 0px 1px 0px rgba(0, 0, 0, 0.5);
      margin: 6px 0 0;
    }

    .m-letter-couple-row {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
    }

    .m-c-person {
      text-align: center;
    }

    .m-c-person small {
      font-style: italic;
      font-size: 0.65rem;
      color: #1a2a4f;
      display: block;
    }

    .m-c-person h4 {
      font-family: "Khmer OS Muol Light", serif;
      font-size: 0.9rem;
      color: var(--mockup-primary, #f5b80f);
      text-shadow: 0px 1px 0px rgba(0, 0, 0, 0.8);
      margin: 2px 0 0;
    }

    .m-c-rings img {
      width: 64px;
      height: auto;
    }

    .m-date-banner-card {
      text-align: center;
    }

    .m-lunar-sub {
      font-family: "Khmer OS Muol Pali", serif;
      font-size: 0.68rem;
      line-height: 1.65;
      color: var(--mockup-primary, #f5b80f);
      text-shadow: 0px 1px 0px rgba(0, 0, 0, 0.5);
      margin: 0;
    }

    /* Countdown Display with Legacy GIF */
    .m-countdown-legacy {
      min-height: 220px;
      padding: 14px 10px;
      border-radius: 12px;
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      align-items: center;
      background-image: url("/assets/images/hl-engaged-countdown.gif");
      background-position: center;
      background-repeat: no-repeat;
      background-size: cover;
    }

    .m-section-h {
      font-family: "Khmer OS Muol Light", serif;
      font-size: 0.85rem;
      color: var(--mockup-primary, #f5b80f);
      text-shadow: 0px 1px 0px rgba(0, 0, 0, 0.8);
      margin: 0 0 8px;
      text-align: center;
    }

    .m-sec-head {
      text-align: center;
      margin-bottom: 10px;
    }

    .m-sec-div {
      max-width: 150px;
      display: block;
      margin: 0 auto;
    }

    .m-countdown-box {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 6px;
      width: 100%;
    }

    .m-timer-unit {
      background: #ffffff;
      border-radius: 10px;
      padding: 8px 4px;
      display: flex;
      flex-direction: column;
      align-items: center;
      box-shadow: 1px 1px 1px rgba(0, 0, 0, 0.05);
    }

    .t-num {
      font-family: "Khmer OS Muol Light", serif;
      font-size: 0.82rem;
      color: var(--mockup-primary, #f5b80f);
      line-height: 1.1;
    }

    .t-lbl {
      font-family: "Khmer OS Muol Pali", serif;
      font-size: 0.58rem;
      color: #7f8c8d;
    }

    /* Agenda Timeline in Letter */
    .m-agenda-timeline {
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding-left: 6px;
      font-family: "Khmer OS Muol Pali", serif;
    }

    .m-timeline-item {
      display: flex;
      align-items: flex-start;
      gap: 10px;
    }

    .m-timeline-dot {
      color: var(--mockup-primary, #f5b80f);
      font-size: 0.85rem;
      text-shadow: 0px 1px 0px rgba(0, 0, 0, 0.5);
    }

    .m-timeline-body {
      display: flex;
      flex-direction: column;
      font-size: 0.7rem;
    }

    .m-t-time {
      font-size: 0.72rem;
      font-weight: 600;
      color: var(--mockup-primary, #f5b80f);
      text-shadow: 0px 1px 0px rgba(0, 0, 0, 0.5);
    }

    .m-t-desc {
      color: var(--mockup-primary, #f5b80f);
      font-size: 0.65rem;
      text-shadow: 0px 1px 0px rgba(0, 0, 0, 0.5);
    }

    .m-venue-block {
      text-align: center;
    }

    .m-venue-text {
      font-family: "Khmer OS Muol Pali", serif;
      font-size: 0.7rem;
      line-height: 1.5;
      color: var(--mockup-primary, #f5b80f);
      text-shadow: 0px 1px 0px rgba(0, 0, 0, 0.5);
      margin: 0 0 8px;
    }

    .m-map-img {
      border: 2px solid var(--mockup-primary, #f5b80f);
      padding: 2px;
      border-radius: 12px;
      width: 100%;
      height: auto;
      display: block;
    }

    /* KHQR Card in Letter */
    .m-khqr-card {
      text-align: center;
      padding-bottom: 16px;
    }

    .m-currency-toggle {
      display: inline-flex;
      background: rgba(165, 174, 121, 0.2);
      padding: 3px;
      border-radius: 12px;
      margin-bottom: 10px;
    }

    .m-cur-btn {
      background: transparent;
      border: none;
      color: var(--mockup-primary, #f5b80f);
      padding: 4px 12px;
      border-radius: 10px;
      font-size: 0.68rem;
      font-weight: 700;
      cursor: pointer;
    }

    .m-cur-btn.active {
      background: var(--mockup-primary, #f5b80f);
      color: #ffffff;
      text-shadow: 0px 1px 0px rgba(0, 0, 0, 0.5);
    }

    .m-qr-code-frame {
      display: flex;
      justify-content: center;
      padding: 10px;
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.08);
    }

    .m-real-qr-img {
      width: 130px;
      height: 130px;
      border-radius: 10px;
      background: #ffffff;
      box-shadow: 0 6px 14px rgba(0, 0, 0, 0.18);
      object-fit: contain;
    }

    /* Sovereign Gold & Dynamic Calligraphy Mockup Styles */
    .honorific-input-row {
      display: grid;
      grid-template-columns: 86px minmax(0, 1fr);
      gap: 8px;
      width: 100%;
      min-width: 0;
    }

    .honorific-input-row .honorific-input {
      padding: 10px 8px;
      text-align: center;
    }

    .gallery-editor-box {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .gallery-editor-actions {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }

    .gallery-inputs-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .gallery-input-row {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .gallery-input-row input {
      flex: 1;
    }

    .m-sovereign-lockup {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      padding: 12px 14px;
      border-radius: 16px;
      background: linear-gradient(145deg, rgba(255, 255, 255, 0.4), rgba(255, 255, 255, 0.15));
      border: 1.5px solid rgba(245, 184, 15, 0.7);
      box-shadow: 0 8px 20px rgba(26, 42, 79, 0.12);
      backdrop-filter: blur(6px);
      width: 100%;
    }

    .m-sovereign-crest {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 12px;
      border-radius: 999px;
      background: #1a2a4f;
      border: 1px solid var(--mockup-primary, #f5b80f);
      color: var(--mockup-primary, #f5b80f);
      font-family: "Khmer OS Muol Light", serif;
      font-size: 0.72rem;
    }

    .m-sovereign-names {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
      font-family: "Khmer OS Muol Light", serif;
      font-size: 1.05rem;
      color: var(--mockup-primary, #f5b80f);
      text-shadow: 0px 1px 2px rgba(0, 0, 0, 0.8);
    }

    .m-sovereign-names small {
      font-size: 0.7rem;
      color: #1a2a4f;
      letter-spacing: 2px;
    }

    .m-sovereign-tag {
      padding: 2px 10px;
      border-radius: 999px;
      background: rgba(245, 184, 15, 0.2);
      border: 1px solid rgba(245, 184, 15, 0.55);
      color: #1a2a4f;
      font-size: 0.65rem;
      font-weight: 700;
    }

    .mockup-sovereign .m-letter-header,
    .mockup-sovereign .m-agenda-block,
    .mockup-sovereign .m-gallery-block,
    .mockup-sovereign .m-venue-block,
    .mockup-sovereign .m-khqr-card {
      padding: 12px 10px;
      border-radius: 14px;
      background: rgba(255, 255, 255, 0.28);
      border: 1px solid rgba(245, 184, 15, 0.5);
      backdrop-filter: blur(4px);
    }

    .m-gallery-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 8px;
    }

    .m-gallery-photo {
      width: 100%;
      aspect-ratio: 4 / 5;
      object-fit: cover;
      border-radius: 10px;
      border: 1.5px solid var(--mockup-primary, #f5b80f);
    }

    /* TAB 2: TEMPLATES CATALOG STYLING */
    .templates-catalog-view {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .active-spotlight-card {
      padding: 20px;
      border-radius: 16px;
      display: flex;
      align-items: center;
      gap: 24px;
      background: linear-gradient(135deg, rgba(255, 255, 255, 0.95), rgba(254, 243, 199, 0.4));
      border: 2px solid #f5b80f;
    }

    .spotlight-thumb {
      position: relative;
      width: 140px;
      height: 100px;
      border-radius: 12px;
      overflow: hidden;
      flex-shrink: 0;
    }
    .spotlight-thumb img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .spotlight-badge {
      position: absolute;
      bottom: 4px;
      left: 4px;
      right: 4px;
      background: rgba(16, 185, 129, 0.9);
      color: #ffffff;
      font-size: var(--fs-xs);
      font-weight: 700;
      text-align: center;
      padding: 2px;
      border-radius: 4px;
    }

    .spotlight-info {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .spotlight-top {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .tier-pill {
      font-size: var(--fs-xs);
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 999px;
    }
    .tier-pill.free { background: #dcfce7; color: #166534; }
    .tier-pill.premium { background: #fef3c7; color: #b45309; }

    .spotlight-label {
      font-size: var(--fs-xs);
      font-weight: 600;
      color: #94a3b8;
    }

    .spotlight-title {
      font-size: var(--fs-lg);
      color: #380710;
      margin: 0;
      font-family: var(--font-muol);
    }

    .spotlight-subtitle {
      font-size: var(--fs-sm);
      color: #64748b;
      margin: 0;
    }

    .spotlight-desc {
      font-size: var(--fs-sm);
      color: #475569;
      margin: 0;
    }

    .palette-row {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-top: 4px;
      font-size: var(--fs-sm);
    }

    .palette-swatches {
      display: flex;
      gap: 5px;
    }

    .color-dot {
      width: 16px;
      height: 16px;
      border-radius: 50%;
      border: 1px solid rgba(0, 0, 0, 0.1);
    }

    .spotlight-actions {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    /* Catalog Toolbar */
    .catalog-toolbar {
      padding: 14px 20px;
      border-radius: 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
      background: #ffffff;
      border: 1px solid rgba(226, 232, 240, 0.8);
    }

    .filter-pills {
      display: flex;
      gap: 8px;
    }

    .filter-pill-btn {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      padding: 7px 14px;
      border-radius: 8px;
      font-size: var(--fs-sm);
      font-weight: 600;
      color: #475569;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .filter-pill-btn.active {
      background: #380710;
      color: #f5b80f;
      border-color: #380710;
    }

    .search-box {
      position: relative;
      min-width: 260px;
    }

    .search-box input {
      width: 100%;
      padding: 8px 32px 8px 34px;
      border-radius: 8px;
      border: 1px solid #cbd5e1;
      font-size: var(--fs-sm);
      outline: none;
    }
    .search-box input:focus { border-color: #f5b80f; }

    .search-icon {
      position: absolute;
      left: 10px;
      top: 50%;
      transform: translateY(-50%);
      color: #94a3b8;
      font-size: var(--fs-sm);
    }

    .clear-search-btn {
      position: absolute;
      right: 8px;
      top: 50%;
      transform: translateY(-50%);
      background: none;
      border: none;
      color: #94a3b8;
      cursor: pointer;
    }

    /* Templates Grid */
    .templates-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
      gap: 20px;
    }

    .tmpl-card {
      border-radius: 16px;
      overflow: hidden;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      box-shadow: 0 4px 15px rgba(0, 0, 0, 0.04);
      display: flex;
      flex-direction: column;
      transition: all 0.25s ease;
    }

    .tmpl-card:hover {
      transform: translateY(-4px);
      box-shadow: 0 12px 28px rgba(0, 0, 0, 0.1);
      border-color: rgba(245, 184, 15, 0.5);
    }

    .tmpl-card.active-template {
      border: 2px solid #f5b80f;
      box-shadow: 0 8px 24px rgba(245, 184, 15, 0.2);
    }

    .tmpl-cover-box {
      position: relative;
      height: 180px;
      background: #0f172a;
      overflow: hidden;
    }

    .tmpl-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.4s ease;
    }
    .tmpl-card:hover .tmpl-img { transform: scale(1.05); }

    .tier-tag {
      position: absolute;
      top: 10px;
      left: 10px;
      padding: 3px 10px;
      border-radius: 999px;
      font-size: var(--fs-xs);
      font-weight: 700;
      z-index: 2;
    }
    .tier-tag.free { background: rgba(16, 185, 129, 0.95); color: #ffffff; }
    .tier-tag.premium { background: rgba(217, 119, 6, 0.95); color: #ffffff; }

    .selected-overlay {
      position: absolute;
      top: 10px;
      right: 10px;
      z-index: 2;
    }

    .sel-tag {
      background: #f5b80f;
      color: #380710;
      font-size: var(--fs-xs);
      font-weight: 800;
      padding: 3px 10px;
      border-radius: 999px;
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .quick-look-btn {
      position: absolute;
      bottom: 10px;
      right: 10px;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: rgba(0, 0, 0, 0.6);
      border: 1px solid rgba(255, 255, 255, 0.3);
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      opacity: 0;
      transition: opacity 0.2s, transform 0.2s;
    }
    .tmpl-card:hover .quick-look-btn { opacity: 1; }
    .quick-look-btn:hover { transform: scale(1.1); background: #380710; color: #f5b80f; }

    .tmpl-body {
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      flex: 1;
    }

    .tmpl-name {
      font-size: var(--fs-base);
      font-weight: 700;
      color: #380710;
      margin: 0;
      font-family: var(--font-muol);
    }

    .tmpl-en {
      font-size: var(--fs-sm);
      color: #64748b;
      margin: 0;
    }

    .tmpl-desc {
      font-size: var(--fs-sm);
      color: #475569;
      line-height: 1.4;
      margin: 0;
    }

    .palette-swatches-inline {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: var(--fs-xs);
      color: #64748b;
    }

    .swatches-dots {
      display: flex;
      gap: 4px;
    }

    .dot-sm {
      width: 14px;
      height: 14px;
      border-radius: 50%;
      border: 1px solid rgba(0, 0, 0, 0.1);
    }

    .tmpl-features {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
      margin-top: 4px;
    }

    .feat-pill {
      font-size: var(--fs-xs);
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      padding: 2px 7px;
      border-radius: 4px;
      color: #475569;
    }

    .tmpl-actions {
      display: flex;
      gap: 8px;
      margin-top: auto;
      padding-top: 10px;
    }

    .tmpl-actions .btn {
      flex: 1;
      justify-content: center;
      font-size: var(--fs-sm);
    }

    /* Modals */
    .modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.6);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      padding: 20px;
      animation: fadeIn 0.2s ease;
    }

    .modal-card {
      background: #ffffff;
      border-radius: 16px;
      width: 100%;
      max-width: 480px;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.25);
      overflow: hidden;
      animation: scaleUp 0.2s ease;
    }
    .modal-card.modal-lg { max-width: 500px; }

    .modal-header {
      padding: 14px 18px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      border-bottom: 1px solid #e2e8f0;
    }
    .modal-header h3 {
      font-size: var(--fs-base);
      color: #380710;
      margin: 0;
      display: flex;
      align-items: center;
      gap: 8px;
      font-family: var(--font-muol);
    }

    .modal-header-controls {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .close-btn {
      background: none;
      border: none;
      font-size: var(--fs-md);
      color: #94a3b8;
      cursor: pointer;
    }

    .modal-body {
      padding: 20px;
      max-height: 75vh;
      overflow-y: auto;
    }

    .modal-body.modal-live-preview-body {
      padding: 12px;
      background: #0f172a;
      max-height: 82vh;
      overflow: hidden;
      display: flex;
      justify-content: center;
    }

    .preview-modal-viewport {
      border-radius: 26px;
      overflow: hidden;
      border: 6px solid #1e293b;
      width: 100%;
      max-width: 400px;
      height: 76vh;
      min-height: 620px;
      background: #ffffff;
      box-shadow: 0 20px 45px rgba(0, 0, 0, 0.45);
    }

    .preview-modal-viewport app-invitation {
      display: block;
      width: 100%;
      height: 100%;
    }

    .invitation-mockup-modal {
      padding: 20px 16px;
      height: 100%;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 14px;
      color: #fef3c7;
    }

    .modal-footer {
      padding: 14px 20px;
      border-top: 1px solid #e2e8f0;
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      background: #f8fafc;
    }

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
      font-size: var(--fs-lg);
      color: #380710;
      margin: 0;
      font-family: var(--font-muol);
    }

    .p-desc {
      font-size: var(--fs-sm);
      color: #64748b;
      margin: 0;
    }

    .p-price-box {
      background: #fef3c7;
      padding: 10px;
      border-radius: 8px;
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 10px;
      font-size: var(--fs-base);
    }

    .p-price {
      font-size: var(--fs-xl);
      color: #b45309;
    }

    .p-features {
      text-align: left;
      background: #f8fafc;
      padding: 12px;
      border-radius: 8px;
      font-size: var(--fs-sm);
    }
    .p-features ul {
      margin-top: 6px;
      padding-left: 20px;
      list-style: none;
    }
    .p-features li {
      margin-bottom: 4px;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    /* Utility Colors & Animations */
    .gold-icon { color: #f5b80f; }
    .text-gold { color: #f5b80f; }
    .text-green { color: #10b981; }
    .text-amber { color: #f59e0b; }

    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    @keyframes scaleUp {
      from { transform: scale(0.96); opacity: 0; }
      to { transform: scale(1); opacity: 1; }
    }

    /* Common Buttons */
    .btn {
      padding: 8px 16px;
      border-radius: 8px;
      font-size: var(--fs-sm);
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      border: 1px solid transparent;
      text-decoration: none;
      transition: all 0.2s ease;
    }

    .btn-sm { padding: 6px 12px; font-size: var(--fs-sm); }

    .btn-primary {
      background: #380710;
      color: #f5b80f;
      border-color: #380710;
    }
    .btn-primary:hover {
      background: #590d1a;
      box-shadow: 0 4px 12px rgba(56, 7, 16, 0.25);
    }

    .btn-secondary {
      background: #f1f5f9;
      color: #334155;
      border-color: #cbd5e1;
    }
    .btn-secondary:hover {
      background: #e2e8f0;
      color: #0f172a;
    }

    .btn-outline {
      background: transparent;
      border-color: #cbd5e1;
      color: #64748b;
    }
    .btn-outline:hover {
      background: #f8fafc;
      color: #1e293b;
    }

    .btn-gold {
      background: linear-gradient(135deg, #f5b80f 0%, #b45309 100%);
      color: #ffffff;
    }
    .btn-gold:hover {
      box-shadow: 0 4px 14px rgba(245, 184, 15, 0.4);
    }

    @media (max-width: 1280px) and (min-width: 993px) {
      #sec-couple .form-grid-2 {
        grid-template-columns: 1fr;
      }
      .form-grid-3 {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 768px) {
      .template-editor-page { padding: 14px 14px 60px; }
      .editor-header { flex-direction: column; align-items: stretch; }
      .header-actions { width: 100%; }
      .header-actions .btn { flex: 1 1 calc(50% - 6px); justify-content: center; }
      .form-grid-2, .form-grid-3, .event-type-picker { grid-template-columns: 1fr; }
      .phone-frame-chassis.mobile, .phone-frame-chassis.tablet { width: 100%; }
    }

    @media (max-width: 420px) {
      .honorific-input-row {
        grid-template-columns: 74px minmax(0, 1fr);
        gap: 6px;
      }
    }
  `]
})
export class TemplateEditorComponent implements OnInit, OnDestroy {
  readonly planService = inject(PlanService);
  readonly templateService = inject(TemplateService);
  readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);

  readonly activePlan = this.planService.activePlan;
  readonly planId = computed(() => this.activePlan()?.id || 'plan_hl_engagement_2026');

  // Main Tabs: 'info' (editor & live studio) | 'templates' (catalog)
  activeEditorTab = signal<'templates' | 'info'>('info');

  // Active section for navigation
  activeSection = signal<string>('basics');

  // High-Fidelity Mockup State
  mockupViewMode = signal<'cover' | 'letter'>('cover');
  modalViewMode = signal<'cover' | 'letter'>('letter');
  mockupKhqrCurrency = signal<'usd' | 'khr'>('usd');
  simulatedGuestName = signal<string>('ឯកឧត្តម ជា សុផារ៉ា');
  previewDevice = signal<'mobile' | 'tablet'>('mobile');
  phonePreviewHeight = signal<number>(760);

  adjustPhoneHeight(delta: number): void {
    const next = Math.min(920, Math.max(580, this.phonePreviewHeight() + delta));
    this.phonePreviewHeight.set(next);
  }

  resetPhoneHeight(): void {
    this.phonePreviewHeight.set(760);
  }

  // Template Filter & Search Signals
  templateFilter = signal<'all' | 'free' | 'premium'>('all');
  templateSearch = signal<string>('');

  // Modals
  previewingTemplateModal = signal<InvitationTemplate | null>(null);
  purchasingTemplate = signal<InvitationTemplate | null>(null);

  // Feedback Toast & Touched state
  saveSuccessMessage = signal<string | null>(null);
  hasUnsavedChanges = signal<boolean>(false);

  // Audio Preview Element
  isPreviewAudioPlaying = signal<boolean>(false);
  private previewAudio: HTMLAudioElement | null = null;

  // Form Fields Bound to active plan
  formTemplateId = 'khmer-royal-gold';
  formEventType: EventType = 'engagement';
  formTitle = '';
  formHashtag = '';
  formGroomName = '';
  formBrideName = '';
  formGroomShort = '';
  formBrideShort = '';
  formContactPhone = '';
  formCoupleNameDisplay: 'artwork' | 'calligraphy' = 'artwork';
  formGroomFatherTitle = 'លោក';
  formGroomMotherTitle = 'អ្នកស្រី';
  formBrideFatherTitle = 'លោក';
  formBrideMotherTitle = 'អ្នកស្រី';
  formGroomFather = '';
  formGroomMother = '';
  formBrideFather = '';
  formBrideMother = '';
  formGalleryPhotos: string[] = [];
  formDate = '2026-03-01';
  formTime = '08:00';
  formBanquetTime = '11:00';
  formLunarDate = '';
  formLocation = '';
  formGoogleMapsUrl = '';
  formDressCode = '';
  formWelcomeMessage = '';
  formMusicUrl = 'assets/music/nisai.mp3';
  formMusicTitle = 'និស្ស័យស្នេហ៍';
  formIntroVideoUrl = '';
  formBackgroundVideoUrl = 'assets/videos/hl-engaged-bg.mp4';
  formKhqrUsd = 'assets/images/usd.png';
  formKhqrKhr = 'assets/images/riel.png';
  formAccountName = '';
  formBankNumber = '';
  formPrimaryColor = '#f5b80f';
  formSecondaryColor = '#7a1523';
  formAgenda: CeremonyAgendaItem[] = [];

  readonly activeTemplate = computed(() => {
    return this.templateService.getTemplateById(this.formTemplateId);
  });

  readonly selectedTemplate = computed(() => {
    return this.templateService.getTemplateById(this.formTemplateId);
  });

  readonly freeTemplatesCount = computed(() => {
    return this.templateService.templates.filter(t => t.tier === 'free').length;
  });

  readonly vipTemplatesCount = computed(() => {
    return this.templateService.templates.filter(t => t.tier === 'premium').length;
  });

  readonly filteredTemplates = computed(() => {
    let list = this.templateService.templates;
    const filter = this.templateFilter();
    const query = this.templateSearch().trim().toLowerCase();

    if (filter === 'free') {
      list = list.filter(t => t.tier === 'free');
    } else if (filter === 'premium') {
      list = list.filter(t => t.tier === 'premium');
    }

    if (query) {
      list = list.filter(t =>
        t.nameKm.toLowerCase().includes(query) ||
        t.nameEn.toLowerCase().includes(query) ||
        t.descriptionKm.toLowerCase().includes(query) ||
        t.features.some(f => f.toLowerCase().includes(query))
      );
    }

    return list;
  });

  // Setup completeness score
  readonly setupCompleteness = computed(() => {
    let score = 0;
    if (this.formTitle) score += 15;
    if (this.formGroomName && this.formBrideName) score += 20;
    if (this.formGroomFather || this.formBrideFather) score += 15;
    if (this.formDate && this.formLocation) score += 20;
    if (this.formAgenda && this.formAgenda.length > 0) score += 15;
    if (this.formKhqrUsd || this.formAccountName) score += 15;
    return Math.min(100, score);
  });

  // Dynamic CSS variables for high-fidelity live preview
  readonly mockupDynamicStyles = computed(() => {
    const tmpl = this.selectedTemplate();
    const primary = this.formPrimaryColor || tmpl?.palette.primary || '#f5b80f';
    const secondary = this.formSecondaryColor || tmpl?.palette.secondary || '#7a1523';
    return {
      '--mockup-primary': primary,
      '--mockup-secondary': secondary,
      '--mockup-bg': tmpl?.palette.background || '#1a080d',
      '--mockup-card': tmpl?.palette.cardBg || 'rgba(38, 10, 18, 0.95)',
      '--mockup-text': tmpl?.palette.text || '#f8fafc',
      '--mockup-accent': tmpl?.palette.accent || '#fde68a'
    };
  });

  // Live Khmer countdown signals for mockup
  readonly countdownDays = computed(() => {
    if (!this.formDate) return '០០';
    const target = new Date(`${this.formDate}T${this.formTime || '08:00'}:00`).getTime();
    const diff = Math.max(0, target - Date.now());
    const d = Math.floor(diff / (1000 * 60 * 60 * 24));
    return this.toKhmerNum(d < 10 ? `0${d}` : d);
  });

  readonly countdownHours = computed(() => {
    if (!this.formDate) return '០០';
    const target = new Date(`${this.formDate}T${this.formTime || '08:00'}:00`).getTime();
    const diff = Math.max(0, target - Date.now());
    const h = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    return this.toKhmerNum(h < 10 ? `0${h}` : h);
  });

  readonly countdownMinutes = computed(() => {
    if (!this.formDate) return '០០';
    const target = new Date(`${this.formDate}T${this.formTime || '08:00'}:00`).getTime();
    const diff = Math.max(0, target - Date.now());
    const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return this.toKhmerNum(m < 10 ? `0${m}` : m);
  });

  readonly countdownSeconds = computed(() => {
    if (!this.formDate) return '០០';
    const target = new Date(`${this.formDate}T${this.formTime || '08:00'}:00`).getTime();
    const diff = Math.max(0, target - Date.now());
    const s = Math.floor((diff % (1000 * 60)) / 1000);
    return this.toKhmerNum(s < 10 ? `0${s}` : s);
  });

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.planService.setActivePlan(id);
      }
      this.populateFormFields();
    });

    this.route.queryParamMap.subscribe(q => {
      const tab = q.get('tab');
      if (tab === 'info' || tab === 'templates') {
        this.activeEditorTab.set(tab);
      }
    });
  }

  ngOnDestroy(): void {
    this.stopPreviewAudio();
  }

  toKhmerNum(num: number | string): string {
    const digits = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];
    return String(num).replace(/\d/g, d => digits[+d]);
  }

  formatDisplayDate(dateStr?: string): string {
    if (!dateStr) return 'ថ្ងៃ អាទិត្យ ទី០១ ខែមីនា ឆ្នាំ២០២៦';
    try {
      const d = new Date(dateStr);
      const days = ['អាទិត្យ', 'ច័ន្ទ', 'អង្គារ', 'ពុធ', 'ព្រហស្បតិ៍', 'សុក្រ', 'សៅរ៍'];
      const months = ['មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា', 'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ'];
      const dayKm = days[d.getDay()];
      const dayNumKm = this.toKhmerNum(d.getDate() < 10 ? `0${d.getDate()}` : d.getDate());
      const monthKm = months[d.getMonth()];
      const yearKm = this.toKhmerNum(d.getFullYear());
      return `ថ្ងៃ ${dayKm} ទី${dayNumKm} ខែ${monthKm} ឆ្នាំ${yearKm}`;
    } catch {
      return dateStr;
    }
  }

  scrollToSection(elementId: string, sectionName: string): void {
    this.activeSection.set(sectionName);
    const elem = document.getElementById(elementId);
    if (elem) {
      elem.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  markTouched(): void {
    this.hasUnsavedChanges.set(true);
  }

  populateFormFields(): void {
    const plan = this.activePlan();
    if (!plan) return;

    this.formTemplateId = plan.templateId || 'khmer-royal-gold';
    this.formEventType = plan.eventType || 'engagement';
    this.formTitle = plan.title || '';
    this.formHashtag = plan.customization?.hashtag || '';
    this.formGroomName = plan.groomName || '';
    this.formBrideName = plan.brideName || '';
    this.formGroomShort = this.formGroomName.split(' ').pop() || '';
    this.formBrideShort = this.formBrideName.split(' ').pop() || '';
    this.formContactPhone = plan.customization?.contactPhone || '';
    this.formCoupleNameDisplay = plan.customization?.coupleNameDisplay || (this.formTemplateId === 'khmer-sovereign-gold' ? 'calligraphy' : 'artwork');
    this.formGroomFatherTitle = plan.customization?.groomFatherTitle || 'លោក';
    this.formGroomMotherTitle = plan.customization?.groomMotherTitle || 'អ្នកស្រី';
    this.formBrideFatherTitle = plan.customization?.brideFatherTitle || 'លោក';
    this.formBrideMotherTitle = plan.customization?.brideMotherTitle || 'អ្នកស្រី';
    this.formGroomFather = plan.groomParents?.father || '';
    this.formGroomMother = plan.groomParents?.mother || '';
    this.formBrideFather = plan.brideParents?.father || '';
    this.formBrideMother = plan.brideParents?.mother || '';
    this.formGalleryPhotos = plan.customization?.galleryPhotos ? [...plan.customization.galleryPhotos] : [];
    this.formDate = plan.date || '2026-03-01';
    this.formTime = plan.time || '08:00';
    this.formBanquetTime = plan.customization?.banquetTime || '11:00';
    this.formLunarDate = plan.lunarDate || '';
    this.formLocation = plan.location || '';
    this.formGoogleMapsUrl = plan.googleMapsUrl || '';
    this.formDressCode = plan.customization?.dressCode || '';
    this.formWelcomeMessage = plan.customization?.welcomeMessage || '';
    this.formMusicUrl = plan.customization?.musicUrl || 'assets/music/nisai.mp3';
    this.formMusicTitle = plan.customization?.musicTitle || 'និស្ស័យស្នេហ៍';
    this.formIntroVideoUrl = plan.customization?.introVideoUrl || '';
    this.formBackgroundVideoUrl = plan.customization?.backgroundVideoUrl || 'assets/videos/hl-engaged-bg.mp4';
    this.formKhqrUsd = plan.customization?.khqrUsdImg || 'assets/images/usd.png';
    this.formKhqrKhr = plan.customization?.khqrKhrImg || 'assets/images/riel.png';
    this.formAccountName = plan.customization?.accountName || 'LIM HENG';
    this.formBankNumber = plan.customization?.bankNumber || '001 234 567 (ABA Bank)';
    this.formPrimaryColor = plan.customization?.primaryColor || '#f5b80f';
    this.formSecondaryColor = plan.customization?.secondaryColor || '#7a1523';

    if (plan.customization?.agendaItems && plan.customization.agendaItems.length > 0) {
      this.formAgenda = JSON.parse(JSON.stringify(plan.customization.agendaItems));
    } else {
      this.formAgenda = [
        { time: '០៨:០០ ព្រឹក', titleKm: 'ជួបជុំភ្ញៀវកិត្តិយស', descKm: 'ជួបជុំហែរជំនូនផ្លែឈើ', icon: 'fa-users' },
        { time: '០៩:០០ ព្រឹក', titleKm: 'ពិធីបំពាក់ចិញ្ចៀន', descKm: 'ពិធីផ្លូវការ និងបំពាក់ចិញ្ចៀនមង្គល', icon: 'fa-ring' },
        { time: '១០:០០ ព្រឹក', titleKm: 'ពិធីសំពះផ្ទឹម សែនចងដៃ', descKm: 'ចងអំបោះក្រហម និងប្រសិទ្ធិពរជ័យ', icon: 'fa-hands-praying' },
        { time: '១១:០០ ថ្ងៃត្រង់', titleKm: 'ទទួលទានអាហារ', descKm: 'ពិសាភោជនាហារថ្ងៃត្រង់', icon: 'fa-utensils' }
      ];
    }

    this.hasUnsavedChanges.set(false);
  }

  resetForm(): void {
    this.populateFormFields();
  }

  setEventType(type: EventType): void {
    this.formEventType = type;
    this.markTouched();
  }

  getEventTypeIcon(type: EventType): string {
    switch (type) {
      case 'engagement': return 'fa-ring';
      case 'wedding': return 'fa-heart';
      case 'anniversary': return 'fa-champagne-glasses';
      case 'ceremony': return 'fa-hands-praying';
      default: return 'fa-calendar-check';
    }
  }

  autoGenerateTitle(): void {
    const groom = this.formGroomName.trim() || 'កូនកំលោះ';
    const bride = this.formBrideName.trim() || 'កូនក្រមុំ';

    switch (this.formEventType) {
      case 'engagement':
        this.formTitle = `សិរីមង្គលពិធីភ្ជាប់ពាក្យ ${groom} & ${bride}`;
        break;
      case 'wedding':
        this.formTitle = `សិរីសួស្តីជ័យមង្គលអាពាហ៍ពិពាហ៍ ${groom} & ${bride}`;
        break;
      case 'anniversary':
        this.formTitle = `ខួបអនុស្សាវរីយ៍អាពាហ៍ពិពាហ៍ ${groom} & ${bride}`;
        break;
      case 'ceremony':
        this.formTitle = `ពិធីសូត្រមន្តឡើងគេហដ្ឋានថ្មី & សិរីសួស្តី ${groom} & ${bride}`;
        break;
    }
    this.markTouched();
  }

  suggestLunarDate(): void {
    this.formLunarDate = 'ត្រូវនឹងថ្ងៃ ១៣កើត ខែផល្គុន ឆ្នាំម្សាញ់ សប្តស័ក ពុទ្ធសករាជ ២៥៦៩';
    this.markTouched();
  }

  applyPalettePreset(primary: string, secondary: string): void {
    this.formPrimaryColor = primary;
    this.formSecondaryColor = secondary;
    this.markTouched();
  }

  onTemplateThemeChange(): void {
    this.markTouched();
    const tmpl = this.selectedTemplate();
    if (tmpl) {
      this.formPrimaryColor = tmpl.palette.primary;
      this.formSecondaryColor = tmpl.palette.secondary;
    }
  }

  selectTemplate(templateId: string): void {
    this.formTemplateId = templateId;
    const tmpl = this.templateService.getTemplateById(templateId);
    if (tmpl) {
      this.formPrimaryColor = tmpl.palette.primary;
      this.formSecondaryColor = tmpl.palette.secondary;
    }
    if (templateId === 'khmer-sovereign-gold') {
      this.formCoupleNameDisplay = 'calligraphy';
      if (this.formGalleryPhotos.length === 0) {
        this.loadSampleGalleryPhotos();
      }
    }
    this.markTouched();
    const tmplName = tmpl?.nameKm || templateId;
    this.saveSuccessMessage.set('បានប្តូរគំរូធៀបទៅជា៖ ' + tmplName);
    setTimeout(() => this.saveSuccessMessage.set(null), 3000);
    this.saveAllChanges();
  }

  addGalleryPhoto(): void {
    this.formGalleryPhotos.push('assets/images/hl-engaged-cover.png');
    this.markTouched();
  }

  removeGalleryPhoto(index: number): void {
    this.formGalleryPhotos.splice(index, 1);
    this.markTouched();
  }

  loadSampleGalleryPhotos(): void {
    this.formGalleryPhotos = [
      'assets/images/hl-engaged-cover.png',
      'assets/images/og-cover.png',
      'assets/images/hl-engaged-countdown.png'
    ];
    this.markTouched();
  }

  openQuickPreview(tmpl: InvitationTemplate): void {
    this.modalViewMode.set('letter');
    this.previewingTemplateModal.set(tmpl);
  }

  saveBeforeFullPreview(): void {
    if (this.hasUnsavedChanges()) {
      this.saveAllChanges();
    }
  }

  buildPreviewPlan(overrideTemplateId?: string): EventPlan {
    const current = this.activePlan() || this.planService.defaultPlan;
    const tid = overrideTemplateId || this.formTemplateId || 'khmer-royal-gold';
    const tmpl = this.templateService.getTemplateById(tid);
    const primaryColor = overrideTemplateId
      ? (tmpl?.palette.primary || this.formPrimaryColor || '#f5b80f')
      : (this.formPrimaryColor || tmpl?.palette.primary || '#f5b80f');
    const secondaryColor = overrideTemplateId
      ? (tmpl?.palette.secondary || this.formSecondaryColor || '#1a2a4f')
      : (this.formSecondaryColor || tmpl?.palette.secondary || '#1a2a4f');

    return {
      ...current,
      title: this.formTitle.trim() || current.title,
      eventType: this.formEventType,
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
      date: this.formDate || current.date,
      time: this.formTime || current.time,
      lunarDate: this.formLunarDate.trim() || current.lunarDate,
      location: this.formLocation.trim() || current.location,
      googleMapsUrl: this.formGoogleMapsUrl.trim() || current.googleMapsUrl,
      templateId: tid,
      customization: {
        ...current.customization,
        primaryColor,
        secondaryColor,
        musicUrl: this.formMusicUrl,
        musicTitle: this.formMusicTitle,
        introVideoUrl: this.formIntroVideoUrl,
        backgroundVideoUrl: this.formBackgroundVideoUrl,
        khqrUsdImg: this.formKhqrUsd,
        khqrKhrImg: this.formKhqrKhr,
        agendaItems: this.formAgenda,
        dressCode: this.formDressCode.trim(),
        contactPhone: this.formContactPhone.trim(),
        accountName: this.formAccountName.trim(),
        bankNumber: this.formBankNumber.trim(),
        welcomeMessage: this.formWelcomeMessage.trim(),
        banquetTime: this.formBanquetTime,
        hashtag: this.formHashtag.trim(),
        coupleNameDisplay: tid === 'khmer-sovereign-gold' ? 'calligraphy' : this.formCoupleNameDisplay,
        groomFatherTitle: this.formGroomFatherTitle.trim() || 'លោក',
        groomMotherTitle: this.formGroomMotherTitle.trim() || 'អ្នកស្រី',
        brideFatherTitle: this.formBrideFatherTitle.trim() || 'លោក',
        brideMotherTitle: this.formBrideMotherTitle.trim() || 'អ្នកស្រី',
        galleryPhotos: this.formGalleryPhotos.filter(u => !!u?.trim())
      }
    };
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

  // Agenda Timeline Management
  addAgendaItem(): void {
    this.formAgenda.push({
      time: '១០:០០ ព្រឹក',
      titleKm: 'កម្មវិធីថ្មី',
      descKm: 'ការពិពណ៌នាអំពីពិធី',
      icon: 'fa-calendar-check'
    });
    this.markTouched();
  }

  removeAgendaItem(index: number): void {
    this.formAgenda.splice(index, 1);
    this.markTouched();
  }

  moveAgendaItem(index: number, direction: 'up' | 'down'): void {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= this.formAgenda.length) return;

    const temp = this.formAgenda[index];
    this.formAgenda[index] = this.formAgenda[targetIdx];
    this.formAgenda[targetIdx] = temp;
    this.markTouched();
  }

  applyAgendaPreset(preset: 'engagement' | 'wedding'): void {
    if (preset === 'engagement') {
      this.formAgenda = [
        { time: '០៨:០០ ព្រឹក', titleKm: 'ជួបជុំភ្ញៀវកិត្តិយស និងញាតិមិត្ត', descKm: 'ជួបជុំហែរជំនូនផ្លែឈើ', icon: 'fa-users' },
        { time: '០៩:០០ ព្រឹក', titleKm: 'ពិធីភ្ជាប់ពាក្យ និងបំពាក់ចិញ្ចៀន', descKm: 'ពិធីផ្លូវការ និងបំពាក់ចិញ្ចៀនមង្គល', icon: 'fa-ring' },
        { time: '១០:០០ ព្រឹក', titleKm: 'ពិធីសំពះផ្ទឹម សែនចងដៃសិរីសួស្តី', descKm: 'ចងអំបោះក្រហម និងប្រសិទ្ធិពរជ័យ', icon: 'fa-hands-praying' },
        { time: '១១:០០ ថ្ងៃត្រង់', titleKm: 'ទទួលភ្ញៀវកិត្តិយសពិសាភោជនាហារ', descKm: 'ពិសារអាហារថ្ងៃត្រង់ និងបញ្ចប់កម្មវិធី', icon: 'fa-utensils' }
      ];
    } else {
      this.formAgenda = [
        { time: '០៧:០០ ព្រឹក', titleKm: 'ពិធីហែជំនូនចូលគេហដ្ឋាន', descKm: 'ជួបជុំមាតាបិតា និងញាតិមិត្តទាំងសងខាង', icon: 'fa-users' },
        { time: '០៨:៣០ ព្រឹក', titleKm: 'ពិធីកាត់សក់បង្កក់សិរី', descKm: 'ប្រសិទ្ធិពរជ័យ និងកាត់សក់សិរីសួស្តី', icon: 'fa-heart' },
        { time: '១០:០០ ព្រឹក', titleKm: 'ពិធីសំពះផ្ទឹម បង្វិលពពិល', descKm: 'ពិធីបំពាក់ចិញ្ចៀន និងចងដៃ', icon: 'fa-ring' },
        { time: '១១:៣០ ថ្ងៃត្រង់', titleKm: 'ពិសាភោជនាហារថ្ងៃត្រង់', descKm: 'ទទួលទានអាហារជួបជុំមង្គល', icon: 'fa-utensils' },
        { time: '០៥:០០ ល្ងាច', titleKm: 'ពិធីទទួលភ្ញៀវកិត្តិយស និងពិសារភោជនាហារ', descKm: 'ជប់លៀងមង្គលការពេលល្ងាច', icon: 'fa-champagne-glasses' }
      ];
    }
    this.markTouched();
  }

  // Audio Testing
  onMusicPresetChange(): void {
    this.markTouched();
    if (this.formMusicUrl === 'assets/music/nisai.mp3') {
      this.formMusicTitle = 'និស្ស័យស្នេហ៍';
    } else if (this.formMusicUrl === 'assets/music/khmer-classical.mp3') {
      this.formMusicTitle = 'ភ្លេងការប្រពៃណីខ្មែរ';
    } else if (this.formMusicUrl === 'assets/music/romantic-piano.mp3') {
      this.formMusicTitle = 'ព្យាណូរ៉ូមែនទិក';
    }

    if (this.isPreviewAudioPlaying()) {
      this.stopPreviewAudio();
      this.togglePreviewAudio();
    }
  }

  togglePreviewAudio(): void {
    if (this.isPreviewAudioPlaying()) {
      this.stopPreviewAudio();
    } else {
      if (!this.previewAudio) {
        this.previewAudio = new Audio();
      }
      this.previewAudio.src = this.formMusicUrl;
      this.previewAudio.play().then(() => {
        this.isPreviewAudioPlaying.set(true);
      }).catch(err => {
        console.warn('Playback error:', err);
        this.isPreviewAudioPlaying.set(false);
      });

      this.previewAudio.onended = () => {
        this.isPreviewAudioPlaying.set(false);
      };
    }
  }

  stopPreviewAudio(): void {
    if (this.previewAudio) {
      this.previewAudio.pause();
      this.previewAudio.currentTime = 0;
    }
    this.isPreviewAudioPlaying.set(false);
  }

  saveAllChanges(): void {
    const current = this.activePlan();
    if (!current) return;

    const updated: EventPlan = {
      ...current,
      title: this.formTitle.trim() || current.title,
      eventType: this.formEventType,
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
        primaryColor: this.formPrimaryColor,
        secondaryColor: this.formSecondaryColor,
        musicUrl: this.formMusicUrl,
        musicTitle: this.formMusicTitle,
        introVideoUrl: this.formIntroVideoUrl,
        backgroundVideoUrl: this.formBackgroundVideoUrl,
        khqrUsdImg: this.formKhqrUsd,
        khqrKhrImg: this.formKhqrKhr,
        agendaItems: this.formAgenda,
        dressCode: this.formDressCode.trim(),
        contactPhone: this.formContactPhone.trim(),
        accountName: this.formAccountName.trim(),
        bankNumber: this.formBankNumber.trim(),
        welcomeMessage: this.formWelcomeMessage.trim(),
        banquetTime: this.formBanquetTime,
        hashtag: this.formHashtag.trim(),
        coupleNameDisplay: this.formCoupleNameDisplay,
        groomFatherTitle: this.formGroomFatherTitle.trim() || 'លោក',
        groomMotherTitle: this.formGroomMotherTitle.trim() || 'អ្នកស្រី',
        brideFatherTitle: this.formBrideFatherTitle.trim() || 'លោក',
        brideMotherTitle: this.formBrideMotherTitle.trim() || 'អ្នកស្រី',
        galleryPhotos: this.formGalleryPhotos.filter(u => !!u?.trim())
      }
    };

    this.planService.updatePlan(updated);
    this.hasUnsavedChanges.set(false);
    this.saveSuccessMessage.set('បានរក្សាទុកព័ត៌មាន និងការរចនាដោយជោគជ័យ!');
    setTimeout(() => this.saveSuccessMessage.set(null), 3000);
  }
}
