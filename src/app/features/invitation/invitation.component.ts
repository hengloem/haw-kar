import { Component, ElementRef, OnInit, AfterViewInit, OnDestroy, ViewChild, inject, signal, computed, input, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { GasApiService } from '../../core/services/gas-api.service';
import { QrGeneratorService } from '../../core/services/qr-generator.service';
import { PlanService } from '../../core/services/plan.service';
import { TemplateService } from '../../core/services/template.service';
import { GuestWish } from '../../core/models/guest.model';
import { CeremonyAgendaItem, EventPlan } from '../../core/models/plan.model';
import { SearchableSelectDirective } from '../../core/directives/searchable-select.directive';

@Component({
  selector: 'app-invitation',
  standalone: true,
  imports: [CommonModule, FormsModule, SearchableSelectDirective],
  template: `
    <div
      class="invitation-viewport"
      [ngClass]="activeTemplate().themeClass"
      [class.premium-sovereign]="isPremiumSovereign()"
      [class.embedded-mode]="embeddedMode()"
      [ngStyle]="dynamicThemeStyles()"
    >
      <!-- Skip Button (visible during Intro Video) -->
      @if (showIntroVideo()) {
        <button id="skipButton" class="skip-btn" (click)="skipIntro()" aria-label="Skip Intro Video">
          <i class="fas fa-fast-forward"></i>
        </button>
      }

      <!-- Scroll Toggle Button (visible when Letter is open) -->
      @if (isLetterOpen()) {
        <button id="scrollToggleBtn" class="scroll-btn" (click)="handleScrollToggle()" aria-label="Scroll">
          <i id="scrollIcon" class="fa-solid" [ngClass]="isScrollDown() ? 'fa-arrow-down' : 'fa-arrow-up'"></i>
        </button>

        <!-- Music Toggle Button -->
        <button id="musicToggle" class="musci-toggle-btn" (click)="toggleMusic()" aria-label="Toggle background music">
          <i class="fa-solid" [ngClass]="isMusicPlaying() ? 'fa-play' : 'fa-pause'"></i>
        </button>
      }

      <!-- Background Music -->
      <audio
        #bgMusic
        id="bgMusic"
        preload="auto"
        loop
        [src]="plan().customization.musicUrl || 'assets/music/nisai.mp3'"
      ></audio>

      <!-- Fixed Background Video (500px Phone Viewport) -->
      <div id="bg-video" class="bg-video" [style.display]="showIntroVideo() ? 'none' : 'flex'">
        <video
          #bgVideoElement
          class="video"
          [src]="plan().customization.backgroundVideoUrl || 'assets/videos/hl-engaged-bg.mp4'"
          [muted]="true"
          autoplay
          muted
          loop
          playsinline
          webkit-playsinline
        ></video>
      </div>

      <!-- Per-theme tint + ambient decoration (above the video, below content) -->
      <div class="bg-tint" aria-hidden="true" [style.display]="showIntroVideo() ? 'none' : 'block'"></div>
      @if (!showIntroVideo() && ambientParticles().length > 0) {
        <div class="ambient-layer" aria-hidden="true">
          @for (p of ambientParticles(); track $index) {
            <span
              class="ambient-particle"
              [style.left.%]="p.left"
              [style.animation-delay.s]="p.delay"
              [style.animation-duration.s]="p.duration"
              [style.--p-size]="p.size + 'px'"
            ></span>
          }
        </div>
      }

      <div #scrollContainer class="container" (scroll)="onContainerScroll()">

        <!-- Main Cover & Intro Video -->
        @if (!isLetterOpen()) {
          <div id="cover" class="cover" [class.intro-active]="showIntroVideo()">
            @if (!showIntroVideo()) {
              <section class="cover-section" id="cover-section">
                <div class="cover-title">
                  <div class="cover-title-box">
                    <h1 class="ceremony-title">{{ plan().title || 'សិរីមង្គលពិធីភ្ជាប់ពាក្យ' }}</h1>

                    <div class="ceremony-divider" aria-hidden="true">
                      <img
                        src="assets/images/underline-kbach-khmer-01.png"
                        alt="លំនាំខ្មែរ តុបតែងពិធីភ្ជាប់ពាក្យ"
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                  </div>

                  <div class="couple-name">
                    @if (useDynamicCalligraphy()) {
                      <div class="sovereign-couple-lockup">
                        <div class="sovereign-crest-seal">
                          <span class="crest-initial">{{ getPersonInitial(plan().groomName, 'ហ') }}</span>
                          <i class="fa-solid fa-ring crest-ring"></i>
                          <span class="crest-initial">{{ getPersonInitial(plan().brideName, 'ល') }}</span>
                        </div>
                        <div class="couple-name-custom">
                          <span class="groom-calligraphy">{{ plan().groomName || 'លឹម ហេង' }}</span>
                          <span class="couple-amp-ornament">❖ &amp; ❖</span>
                          <span class="bride-calligraphy">{{ plan().brideName || 'រី គឹមលី' }}</span>
                        </div>
                        @if (plan().customization.hashtag) {
                          <span class="sovereign-hashtag-pill">{{ plan().customization.hashtag }}</span>
                        }
                      </div>
                    } @else {
                      <img src="assets/images/hl-bride-and-groom-names.png" alt="Bride and Groom Names" />
                    }
                  </div>
                </div>

                <div class="cover-content">
                  <div class="guests-name">
                    <h2>សូមគោរពអញ្ជើញ</h2>

                    <div role="img" class="name-frame">
                      <span class="guest-text">
                        {{ guestDisplayName() }}
                      </span>
                    </div>
                  </div>

                  <div class="add-to-calendar">
                    <div role="img" aria-label="Open invitation button frame" class="btn-frame">
                      <button
                        type="button"
                        class="btn-text"
                        id="openInvitationLetter"
                        (click)="openInvitationLetter()"
                      >
                        សូមចុចដើម្បីបើកសំបុត្រ
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            }

            @if (showIntroVideo()) {
              <section class="intro-section" id="intro-section">
                <video
                  #introVideoElement
                  class="intro-video"
                  [src]="plan().customization.introVideoUrl || 'assets/videos/hl-intro.mp4'"
                  playsinline
                  webkit-playsinline
                  (ended)="goNext()"
                  (error)="goNext()"
                ></video>
              </section>
            }
          </div>
        }

        <!-- Main Letter Content -->
        @if (isLetterOpen()) {
          <div id="letter" class="content">
            <!-- Header Section -->
            <section class="header" id="home">
              <div>
                <div class="ceremony-box">
                  <h1 class="ceremony-title">{{ plan().title || 'សិរីមង្គលពិធីភ្ជាប់ពាក្យ' }}</h1>

                  <div class="ceremony-divider" aria-hidden="true">
                    <img
                      src="assets/images/underline-kbach-khmer-01.png"
                      alt="លំនាំខ្មែរ តុបតែងពិធីភ្ជាប់ពាក្យ"
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                </div>
              </div>

              <div class="parents-name">
                <div class="left">
                  <h2 class="parents-title">
                    <span class="subtitle">{{ plan().customization.groomFatherTitle || 'លោក' }}</span>
                    {{ plan().groomParents.father || 'អ៊ុំ លឹម' }}
                  </h2>
                  <h2 class="parents-title">
                    <span class="subtitle">{{ plan().customization.groomMotherTitle || 'អ្នកស្រី' }}</span>
                    {{ plan().groomParents.mother || 'ប៊ុត សំ' }}
                  </h2>
                </div>
                <div class="right">
                  <h2 class="parents-title">
                    <span class="subtitle">{{ plan().customization.brideFatherTitle || 'លោក' }}</span>
                    {{ plan().brideParents.father || 'ស៊ូ រិទ្ធ' }}
                  </h2>
                  <h2 class="parents-title">
                    <span class="subtitle">{{ plan().customization.brideMotherTitle || 'អ្នកស្រី' }}</span>
                    {{ plan().brideParents.mother || 'ឆោម ហ៊ាក់' }}
                  </h2>
                </div>
              </div>

              <div class="invite-phase">
                <h2 class="phase-title">
                  យើងខ្ញុំមានកិត្តិយសសូមគោរពអញ្ជើញ
                </h2>
                <div class="phase-divider">
                  <img
                    src="assets/images/underline-kbach-khmer-02.png"
                    alt="លំនាំខ្មែរ តុបតែងពិធីភ្ជាប់ពាក្យ"
                    loading="lazy"
                  />
                </div>

                <p class="phase-sentence">
                  {{
                    plan().customization.welcomeMessage ||
                      'លោក លោកស្រី អ្នកនាង កញ្ញា អញ្ជើញចូលរួមជាអធិបតី និងជាភ្ញៀវកិត្តិយស ដើម្បីប្រសិទ្ធិពរជ័យសិរីសួស្តី ជ័យមង្គល ក្នុងពិធីភ្ជាប់ពាក្យ កូនប្រុសស្រីរបស់យើងខ្ញុំទាំងពីរ។'
                  }}
                </p>
              </div>

              <div class="bride-groom">
                <div class="left">
                  <p class="bride-groom-title">កូនប្រុសនាម</p>
                  <h2 class="bride-groom-name">
                    {{ plan().groomName || 'លឹម ហេង' }}
                  </h2>
                </div>
                <div class="middle">
                  <img src="assets/images/hl-rings.png" width="130" alt="Rings" />
                </div>
                <div class="right">
                  <p class="bride-groom-title">កូនស្រីនាម</p>
                  <h2 class="bride-groom-name">
                    {{ plan().brideName || 'រី គឹមលី' }}
                  </h2>
                </div>
              </div>

              <div class="date-banner">
                <div class="line-group">
                  <span class="line"></span>
                  <span class="side-text">{{ getDayOfWeek(plan().date) }}</span>
                  <span class="line"></span>
                </div>

                <div class="center-text">
                  <div class="top-text">{{ getMonthKm(plan().date) }}</div>
                  <div class="main-text">{{ getDayNum(plan().date) }}</div>
                  <div class="bottom-text">{{ getYearKm(plan().date) }}</div>
                </div>

                <div class="line-group">
                  <span class="line"></span>
                  <span class="side-text">{{ formatBannerTimeKm(plan().time) }}</span>
                  <span class="line"></span>
                </div>
              </div>

              <div>
                <div class="date-box">
                  <p class="date">
                    {{ plan().lunarDate || 'ត្រូវនឹងថ្ងៃ ១៣កើត ខែផល្គុន ឆ្នាំម្សាញ់ សប្តស័ក ពុទ្ធសករាជ ២៥៦៩' }}
                    នៅ{{ plan().location || 'គេហដ្ឋានខាងស្រី ភូមិអន្លង់ពីរ ឃុំត្រពាំងធំ ស្រុកប្រាសាទបាគង ខេត្តសៀមរាប' }}
                    ដោយមេត្រីភាព។
                  </p>
                </div>

                <div class="add-to-calendar">
                  <div role="img" aria-label="Add to calendar button frame" class="btn-frame">
                    <button type="button" class="btn-text" id="addToCalendarBtn" (click)="addToGoogleCalendar()">
                      កត់ចូលក្នុងប្រតិទិនអ្នក
                    </button>
                  </div>
                </div>

                @if (isPremiumSovereign() && (plan().customization.dressCode || plan().customization.contactPhone)) {
                  <div class="sovereign-meta-badges">
                    @if (plan().customization.dressCode) {
                      <div class="sovereign-meta-pill">
                        <i class="fa-solid fa-shirt"></i>
                        <span>សម្លៀកបំពាក់៖ {{ plan().customization.dressCode }}</span>
                      </div>
                    }
                    @if (plan().customization.contactPhone) {
                      <div class="sovereign-meta-pill">
                        <i class="fa-solid fa-phone-volume"></i>
                        <span>ទំនាក់ទំនង៖ {{ plan().customization.contactPhone }}</span>
                      </div>
                    }
                  </div>
                }
              </div>
            </section>

            <!-- Event Countdown -->
            <section class="event-countdown">
              <div>
                @if (countdownFinished()) {
                <h2 style="margin-bottom: 10px;">ពិធីបានប្រព្រឹត្តទៅដោយជោគជ័យ</h2>
                <p class="countdown-finished-note">សូមអរគុណយ៉ាងជ្រាលជ្រៅ ចំពោះការអញ្ជើញចូលរួម និងពរជ័យដ៏ថ្លៃថ្លា!</p>
                } @else {
                <h2 style="margin-bottom: 15px;">ចំនួនថ្ងៃរាប់ថយក្រោយ</h2>

                <div class="countdown" id="countdown">
                  <div class="countdown-item">
                    <div class="countdown-value" id="days">{{ countdownDays() }}</div>
                    <div class="countdown-label">ថ្ងៃ</div>
                  </div>
                  <div class="countdown-item">
                    <div class="countdown-value" id="hours">{{ countdownHours() }}</div>
                    <div class="countdown-label">ម៉ោង</div>
                  </div>
                  <div class="countdown-item">
                    <div class="countdown-value" id="minutes">{{ countdownMinutes() }}</div>
                    <div class="countdown-label">នាទី</div>
                  </div>
                  <div class="countdown-item">
                    <div class="countdown-value" id="seconds">{{ countdownSeconds() }}</div>
                    <div class="countdown-label">វិនាទី</div>
                  </div>
                </div>
                }
              </div>
            </section>

            <!-- Agenda Section -->
            <section class="section" id="agenda">
              <div class="section-title">
                <h2>របៀបវារៈកម្មវិធី</h2>

                <div class="section-divider">
                  <img
                    src="assets/images/underline-kbach-khmer-03.png"
                    alt="លំនាំខ្មែរ តុបតែងពិធីភ្ជាប់ពាក្យ"
                    loading="lazy"
                  />
                </div>
              </div>

              <div class="agenda-item">
                <div class="agenda-content">
                  <h3 class="agenda-title">{{ getFullKhmerDateHeading(plan().date) }}</h3>
                </div>
              </div>

              @for (item of agendaItems(); track $index) {
                <div class="agenda-item">
                  <div class="agenda-time">
                    <i class="agenda-time-icon" [ngClass]="getAgendaIconClass(item.icon)"></i>
                  </div>
                  <div class="agenda-content">
                    <div class="agenda-title">{{ item.time }}</div>
                    <div class="agenda-desc">{{ item.descKm || item.titleKm }}</div>
                  </div>
                </div>
              }
            </section>

            <!-- Portrait Photo Gallery Section (Premium Sovereign Gold or Custom Gallery) -->
            @if (showGallerySection()) {
              <section class="section" id="gallery">
                <div class="section-title">
                  <h2>កម្រងរូបភាពអនុស្សាវរីយ៍</h2>

                  <div class="section-divider">
                    <img
                      src="assets/images/underline-kbach-khmer-03.png"
                      alt="លំនាំខ្មែរ តុបតែងពិធីភ្ជាប់ពាក្យ"
                      loading="lazy"
                    />
                  </div>
                </div>

                <div class="sovereign-gallery-card">
                  <div
                    class="gallery-featured-stage"
                    (touchstart)="onGalleryTouchStart($event)"
                    (touchend)="onGalleryTouchEnd($event)"
                  >
                    @for (idx of [activeGalleryIndex()]; track idx) {
                      <img
                        [src]="galleryPhotos()[idx]"
                        alt="រូបភាពអនុស្សាវរីយ៍"
                        class="gallery-featured-img"
                        (click)="openGalleryLightbox(idx)"
                      />
                    }
                    @if (galleryPhotos().length > 1) {
                      <button
                        type="button"
                        class="gallery-nav-btn prev"
                        (click)="prevGalleryPhoto()"
                        aria-label="Previous photo"
                      >
                        <i class="fa-solid fa-chevron-left"></i>
                      </button>
                      <button
                        type="button"
                        class="gallery-nav-btn next"
                        (click)="nextGalleryPhoto()"
                        aria-label="Next photo"
                      >
                        <i class="fa-solid fa-chevron-right"></i>
                      </button>
                    }
                    <div class="gallery-counter-pill">
                      {{ activeGalleryIndex() + 1 }} / {{ galleryPhotos().length }}
                    </div>
                  </div>

                  @if (galleryPhotos().length > 1) {
                    <div class="gallery-thumbs-row">
                      @for (photo of galleryPhotos(); track $index) {
                        <button
                          type="button"
                          class="gallery-thumb-btn"
                          [class.active]="activeGalleryIndex() === $index"
                          (click)="activeGalleryIndex.set($index)"
                        >
                          <img [src]="photo" alt="Thumbnail" loading="lazy" />
                        </button>
                      }
                    </div>
                  }
                </div>
              </section>
            }

            <!-- Location Section -->
            <section class="section" id="location">
              <div class="section-title">
                <h2>ទីតាំងកម្មវិធី</h2>

                <div class="section-divider">
                  <img
                    src="assets/images/underline-kbach-khmer-03.png"
                    alt="លំនាំខ្មែរ តុបតែងពិធីភ្ជាប់ពាក្យ"
                    loading="lazy"
                  />
                </div>
              </div>

              <div class="location-card">
                <div class="agenda-item">
                  <div class="agenda-content">
                    <h3 class="agenda-title">
                      ស្ថិតនៅ {{ plan().location || 'ភូមិអន្លង់ពីរ ឃុំត្រពាំងធំ ស្រុកប្រាសាទបាគង ខេត្តសៀមរាប' }}។
                    </h3>
                  </div>
                </div>

                <img
                  class="location-img"
                  loading="lazy"
                  width="600"
                  height="200"
                  decoding="async"
                  [src]="plan().customization.mapImageUrl || 'assets/images/hl-event-maps.png'"
                  alt="ផែនទីទីតាំងពិធីភ្ជាប់ពាក្យ លឹម ហេង និង រី គឹមលី ខេត្តសៀមរាប"
                />

                <div class="location-maps">
                  <div class="btn-frame">
                    <a
                      [href]="plan().googleMapsUrl || 'https://maps.app.goo.gl/voYdkLfwYWiSCGKD7'"
                      class="btn-text"
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="បើកទីតាំងក្នុង Google Maps"
                    >
                      មើលក្នុងផែនទី
                    </a>
                  </div>
                </div>
              </div>
            </section>

            <!-- KHQR Section -->
            <section class="section" id="khqr">
              <div class="section-title">
                <h2>ចងដៃតាមរយៈ KHQR</h2>

                <div class="section-divider">
                  <img
                    src="assets/images/underline-kbach-khmer-03.png"
                    alt="លំនាំខ្មែរ តុបតែងពិធីភ្ជាប់ពាក្យ"
                    loading="lazy"
                  />
                </div>
              </div>

              <div class="khqr-wrapper">
                <!-- Currency Toggle -->
                <div class="khqr-toggle" id="currencyToggle">
                  <div
                    class="khqr-indicator"
                    id="toggleIndicator"
                    [style.left]="khqrCurrency() === 'usd' ? '4px' : '50%'"
                  ></div>

                  <button
                    type="button"
                    class="khqr-btn"
                    [class.active]="khqrCurrency() === 'usd'"
                    (click)="setKhqrCurrency('usd')"
                  >
                    ដុល្លារ
                  </button>

                  <button
                    type="button"
                    class="khqr-btn"
                    [class.active]="khqrCurrency() === 'khr'"
                    (click)="setKhqrCurrency('khr')"
                  >
                    រៀល
                  </button>
                </div>

                <div class="khqr-group">
                  <img
                    id="khqrImage"
                    [src]="
                      khqrCurrency() === 'usd'
                        ? (plan().customization.khqrUsdImg || 'assets/images/usd.png')
                        : (plan().customization.khqrKhrImg || 'assets/images/riel.png')
                    "
                    alt="KHQR Payment"
                    width="200"
                    height="200"
                    class="khqr-image"
                    loading="lazy"
                  />
                </div>

                @if (isPremiumSovereign() && (plan().customization.accountName || plan().customization.bankNumber)) {
                  <div class="sovereign-bank-card">
                    <div class="bank-card-chip" aria-hidden="true"><i class="fa-solid fa-building-columns"></i></div>
                    <div class="bank-card-info">
                      @if (plan().customization.accountName) {
                        <div class="bank-account-name">{{ plan().customization.accountName }}</div>
                      }
                      @if (plan().customization.bankNumber) {
                        <div class="bank-account-num">{{ plan().customization.bankNumber }}</div>
                      }
                    </div>
                    @if (plan().customization.bankNumber) {
                      <button
                        type="button"
                        class="bank-copy-btn"
                        [class.copied]="bankNumberCopied()"
                        (click)="copyBankNumber()"
                        [attr.aria-label]="bankNumberCopied() ? 'បានចម្លង' : 'ចម្លងលេខគណនី'"
                      >
                        <i class="fa-solid" [ngClass]="bankNumberCopied() ? 'fa-check' : 'fa-copy'"></i>
                        <span>{{ bankNumberCopied() ? 'បានចម្លង' : 'ចម្លង' }}</span>
                      </button>
                    }
                  </div>
                }
              </div>
            </section>

            <!-- RSVP Section -->
            <section class="section" id="rsvp">
              <div class="section-title">
                <h2>សារជូនពរ</h2>

                <div class="section-divider">
                  <img
                    src="assets/images/underline-kbach-khmer-03.png"
                    alt="លំនាំខ្មែរ តុបតែងពិធីភ្ជាប់ពាក្យ"
                    loading="lazy"
                  />
                </div>
              </div>

              @if (!rsvpSubmitted()) {
                <form class="form" id="rsvpForm" (submit)="onSubmitRSVP($event)">
                  <div class="form-group">
                    <label class="form-label">តើអ្នកនឹងចូលរួមទេ? *</label>
                    <div class="radio-group">
                      <label class="radio-option">
                        <input
                          type="radio"
                          name="attendance"
                          value="yes"
                          [(ngModel)]="rsvpAttendance"
                          required
                        />
                        បានចូលរួម
                      </label>
                      <label class="radio-option">
                        <input
                          type="radio"
                          name="attendance"
                          value="no"
                          [(ngModel)]="rsvpAttendance"
                        />
                        មិនបានចូលរួម
                      </label>
                    </div>
                  </div>

                  @if (rsvpAttendance === 'yes') {
                    <div class="form-group" id="guestCountGroup">
                      <label class="form-label">ចំនួនភ្ញៀវចូលរួម *</label>
                      <select
                        class="form-control"
                        name="guestCount"
                        id="guestCount"
                        [(ngModel)]="rsvpPax"
                        required
                      >
                        <option value="1">១ នាក់</option>
                        <option value="2">២ នាក់</option>
                        <option value="3">៣ នាក់</option>
                        <option value="4">៤ នាក់</option>
                        <option value="5">៥ នាក់ ឬច្រើន</option>
                      </select>
                    </div>
                  }

                  <div class="form-group">
                    <label class="form-label">សារជូនពរ</label>
                    <textarea
                      class="form-control"
                      name="message"
                      rows="3"
                      style="resize: none;"
                      [(ngModel)]="rsvpMessage"
                      placeholder="ចែករំលែកពាក្យជូនពរ"
                    ></textarea>
                  </div>

                  <div class="submit-btn">
                    <div role="img" aria-label="Submit RSVP button frame" class="btn-frame">
                      <button type="submit" class="btn-text" [disabled]="isSubmittingRSVP()">
                        {{ isSubmittingRSVP() ? 'កំពុងផ្ញើ...' : 'ផ្ញើរសារ' }}
                      </button>
                    </div>
                  </div>
                </form>
              }

              <!-- All Messages -->
              <div id="messagesContainer">
                @if (recentWishes().length === 0) {
                  <div class="messages-header">
                    <p>មិនទាន់មានសារជូនពរនៅឡើយ</p>
                  </div>
                } @else {
                  <div class="messages-wrapper">
                    @for (wish of recentWishes(); track $index) {
                      <div class="message-card">
                        <div class="message-top">
                          <span class="message-name">{{ wish.title ? wish.title + ' ' : '' }}{{ wish.name }}</span>
                          <span class="message-status">{{ wish.rsvp === 'no' ? 'មិនបានចូលរួម' : 'បានចូលរួម' }}</span>
                        </div>
                        <div class="message-divider"></div>
                        <div class="message-body">
                          <p>"{{ wish.note || 'មិនមានសារ' }}"</p>
                        </div>
                        <div class="message-footer">
                          <span class="message-date">{{ formatWishDate(wish.timestamp) }}</span>
                        </div>
                      </div>
                    }
                  </div>
                  <div class="messages-count">
                    សារជូនពរសរុប {{ recentWishes().length }} សារ
                  </div>
                }
              </div>

              <!-- Success Message -->
              <div class="success-message" id="successMessage" [class.show]="rsvpSubmitted()">
                <i class="fas fa-check-circle"></i> សូមអរគុណ! សារជូនពររបស់អ្នកបានផ្ញើររួចរាល់។
              </div>
            </section>

            <footer class="site-footer">
              <div class="footer-bg">
                <span class="glow glow-top"></span>
                <span class="glow glow-bottom"></span>
              </div>

              <div class="footer-content">
                <div class="footer-center">
                  <p class="footer-text">រចនាធៀបឌីជិថលដោយ លឹម ហេង</p>

                  <a href="http://loemheng.com/" target="_blank" rel="noopener noreferrer" class="footer-brand">
                    <img src="assets/images/hl-logo.png" alt="Plan Essential" />
                    <i class="fa-solid fa-x"></i>
                    <img src="assets/images/heng-logo.png" alt="Focuz Solution" />
                  </a>

                  <p class="footer-social-text">តាមដានបណ្តាញសង្គមរបស់ខ្ញុំ</p>

                  <div class="footer-socials">
                    <a href="https://t.me/iamhengofficial" target="_blank" rel="noopener noreferrer" aria-label="Telegram">
                      <i class="fab fa-telegram-plane"></i>
                    </a>
                    <a href="https://web.facebook.com/iamhengofficial" target="_blank" rel="noopener noreferrer" aria-label="Facebook">
                      <i class="fab fa-facebook-f"></i>
                    </a>
                    <a href="https://www.tiktok.com/@iamhengofficial" target="_blank" rel="noopener noreferrer" aria-label="TikTok">
                      <i class="fab fa-tiktok"></i>
                    </a>
                    <a href="https://www.instagram.com/iamhengofficial/" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                      <i class="fab fa-instagram"></i>
                    </a>
                  </div>

                  <div class="footer-end">
                    <img
                      src="assets/images/underline-kbach-khmer-04.png"
                      alt="លំនាំខ្មែរ តុបតែងពិធីភ្ជាប់ពាក្យ"
                      loading="lazy"
                    />
                  </div>
                </div>
              </div>
            </footer>
          </div>

          <!-- Bottom Navigation (500px Phone Viewport) -->
          <div id="bottom-nav" class="bottom-nav">
            <a
              href="#home"
              class="nav-item"
              [class.active]="activeSectionId() === 'home'"
              (click)="scrollToSection($event, 'home')"
              aria-label="មើលទំព័រដើម"
            >
              <div class="nav-icon">
                <i class="fas fa-home"></i>
              </div>
              <span>ទំព័រដើម</span>
            </a>

            <a
              href="#agenda"
              class="nav-item"
              [class.active]="activeSectionId() === 'agenda'"
              (click)="scrollToSection($event, 'agenda')"
              aria-label="មើលរបៀបវារៈកម្មវិធី"
            >
              <div class="nav-icon">
                <i class="far fa-clock"></i>
              </div>
              <span>របៀបវារៈ</span>
            </a>

            @if (showGallerySection()) {
              <a
                href="#gallery"
                class="nav-item"
                [class.active]="activeSectionId() === 'gallery'"
                (click)="scrollToSection($event, 'gallery')"
                aria-label="មើលកម្រងរូបភាព"
              >
                <div class="nav-icon">
                  <i class="far fa-images"></i>
                </div>
                <span>រូបភាព</span>
              </a>
            }

            <a
              href="#location"
              class="nav-item"
              [class.active]="activeSectionId() === 'location'"
              (click)="scrollToSection($event, 'location')"
              aria-label="មើលរបៀបចូលផែនទី"
            >
              <div class="nav-icon">
                <i class="fas fa-map-marker-alt"></i>
              </div>
              <span>ទីតាំង</span>
            </a>

            <a
              href="#khqr"
              class="nav-item"
              [class.active]="activeSectionId() === 'khqr'"
              (click)="scrollToSection($event, 'khqr')"
              aria-label="មើលរបៀបចងដៃ"
            >
              <div class="nav-icon">
                <i class="far fa-envelope"></i>
              </div>
              <span>ចងដៃ</span>
            </a>

            <a
              href="#rsvp"
              class="nav-item"
              [class.active]="activeSectionId() === 'rsvp'"
              (click)="scrollToSection($event, 'rsvp')"
              aria-label="មើលរបៀបបង្កើតសារជូនពរ"
            >
              <div class="nav-icon">
                <i class="far fa-calendar-check"></i>
              </div>
              <span>សារជូនពរ</span>
            </a>
          </div>

          <!-- Gallery Lightbox Modal -->
          @if (lightboxPhotoUrl()) {
            <div class="gallery-lightbox-overlay" (click)="closeGalleryLightbox()">
              <button type="button" class="lightbox-close-btn" (click)="closeGalleryLightbox()">
                <i class="fa-solid fa-xmark"></i>
              </button>
              @if (galleryPhotos().length > 1) {
                <button
                  type="button"
                  class="lightbox-nav-btn prev"
                  (click)="$event.stopPropagation(); stepLightbox(-1)"
                  aria-label="Previous photo"
                >
                  <i class="fa-solid fa-chevron-left"></i>
                </button>
                <button
                  type="button"
                  class="lightbox-nav-btn next"
                  (click)="$event.stopPropagation(); stepLightbox(1)"
                  aria-label="Next photo"
                >
                  <i class="fa-solid fa-chevron-right"></i>
                </button>
              }
              <img
                [src]="lightboxPhotoUrl()!"
                alt="Full Photo"
                class="lightbox-full-img"
                (click)="$event.stopPropagation()"
                (touchstart)="onGalleryTouchStart($event)"
                (touchend)="onGalleryTouchEnd($event, true)"
              />
            </div>
          }
        }
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      font-family: "Kantumruy Regular", sans-serif;
      background: #ffffff;
      color: #1a2a4f;
      line-height: 1.6;
      overflow-x: hidden;
    }

    .invitation-viewport {
      width: 100%;
      min-height: 100vh;
      background: #ffffff;
      position: relative;
      overflow-x: hidden;
    }

    h1 {
      font-family: "Khmer OS Muol Light", serif;
      font-size: 2.2rem;
      color: var(--inv-primary, rgb(245, 184, 15));
      text-shadow: 0px 1px 0px rgba(0, 0, 0, 0.8);
      margin-bottom: 10px;
      line-height: 1;
    }

    h2 {
      font-family: "Khmer OS Muol Light", serif;
      color: var(--inv-primary, rgb(245, 184, 15));
      text-shadow: 0px 1px 0px rgba(0, 0, 0, 0.8);
      line-height: 1;
    }

    /* Strictly Phone View Mode (max-width: 500px) */
    .container {
      width: 100%;
      max-width: 500px;
      min-height: 100vh;
      position: relative;
      margin: 0 auto;
    }

    .bg-video {
      position: fixed;
      top: 0;
      left: 50%;
      transform: translateX(-50%);
      width: 100%;
      max-width: 500px;
      height: 100dvh;
      min-height: 100svh;
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 0;
      pointer-events: none;
      overflow: hidden;
    }

    .video,
    .intro-video {
      position: fixed;
      top: 50%;
      left: 50%;
      height: 100dvh;
      min-height: 100svh;
      width: 100%;
      max-width: 500px;
      transform: translate(-50%, -50%);
      object-fit: cover;
      object-position: center;
      z-index: 0;
      pointer-events: none;
    }

    .cover {
      margin-top: 170px;
    }

    .cover.intro-active {
      margin-top: 0;
      min-height: 100svh;
    }

    .cover,
    .content {
      position: relative;
      z-index: 1;
    }

    /* Floating Action Buttons (Anchored inside 500px Phone Frame) */
    .musci-toggle-btn {
      position: fixed;
      bottom: 90px;
      right: max(16px, calc(50vw - 250px + 16px));
      width: 30px;
      height: 30px;
      border-radius: 50%;
      border: none;
      background: rgba(255, 255, 255, 0.85);
      box-shadow: 0 6px 14px rgba(0, 0, 0, 0.18);
      z-index: 999;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 18px;
      color: #1a2a4f;
      transition: transform 0.2s ease, opacity 0.3s ease;
    }

    .musci-toggle-btn i {
      font-size: 12px;
    }

    .musci-toggle-btn:hover {
      transform: scale(1.08);
    }

    .scroll-btn {
      position: fixed;
      right: max(16px, calc(50vw - 250px + 16px));
      bottom: 130px;
      width: 30px;
      height: 30px;
      border-radius: 50%;
      border: none;
      background: rgba(255, 255, 255, 0.85);
      box-shadow: 0 6px 14px rgba(0, 0, 0, 0.18);
      z-index: 999;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 18px;
      color: #1a2a4f;
      transition: transform 0.2s ease, opacity 0.3s ease;
    }

    .scroll-btn i {
      font-size: 12px;
    }

    .scroll-btn:hover {
      transform: scale(1.08);
    }

    .skip-btn {
      position: fixed;
      top: 16px;
      right: max(16px, calc(50vw - 250px + 16px));
      width: 30px;
      height: 30px;
      border-radius: 50%;
      border: none;
      background: rgba(255, 255, 255, 0.85);
      box-shadow: 0 6px 14px rgba(0, 0, 0, 0.18);
      z-index: 999;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 18px;
      color: #1a2a4f;
      transition: transform 0.2s ease, opacity 0.3s ease;
    }

    .skip-btn i {
      font-size: 12px;
    }

    .skip-btn:hover {
      transform: scale(1.08);
    }

    /* Cover Section */
    .cover-section {
      padding: 40px 20px;
      text-align: center;
      position: relative;
      overflow: hidden;
    }

    /* Header Section */
    .header {
      display: flex;
      flex-direction: column;
      gap: 15px;
      min-height: 95vh;
      padding: 30px 20px;
      box-sizing: border-box;
      position: relative;
      margin-top: 30px;
    }

    .ceremony-box {
      text-align: center;
      margin-top: 2rem;
    }

    .cover-title-box {
      text-align: center;
      margin-bottom: 1.5rem;
    }

    .ceremony-title {
      font-size: clamp(1.6rem, 4vw, 2.2rem);
      font-weight: 600;
      /* Khmer stacks vowels above and subscripts below; line-height 1 makes wrapped lines collide */
      line-height: 1.7;
    }

    .countdown-finished-note {
      max-width: 320px;
      margin: 0 auto;
      padding: 12px 16px;
      line-height: 1.8;
      background: rgba(255, 255, 255, 0.92);
      border-radius: 15px;
      box-shadow: 1px 1px 1px rgba(0, 0, 0, 0.05);
      color: #5b4a1f;
    }

    .ceremony-divider img {
      max-width: 220px;
      margin: 0.5rem auto 0;
      display: block;
    }

    .parents-name {
      display: flex;
      flex-direction: row;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      padding: 0 12px;
      width: 100%;
      box-sizing: border-box;
    }

    .parents-name .left,
    .parents-name .right {
      flex: 1 1 0;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .parents-name .left {
      text-align: left;
    }

    .parents-name .right {
      text-align: right;
    }

    .left,
    .right {
      display: flex;
      flex-direction: column;
      gap: 15px;
    }

    .parents-title {
      font-size: clamp(0.88rem, 2.8vw, 1.125rem);
      line-height: 1.45;
      margin: 0;
      overflow-wrap: break-word;
    }

    .subtitle {
      font-family: "Kantumruy Regular", sans-serif;
      font-style: italic;
      font-size: clamp(0.72rem, 2.2vw, 0.8rem);
      color: var(--inv-secondary, #1a2a4f);
      text-shadow: 0px 1px 0px rgba(0, 0, 0, 0.8);
      margin-right: 3px;
    }

    .invite-phase {
      display: flex;
      flex-direction: column;
      text-align: center;
      position: relative;
      margin-top: 15px;
    }

    .phase-title {
      font-size: 1.125rem;
      line-height: 1.9;
    }

    .phase-sentence {
      font-family: "Khmer OS Muol Pali", serif;
      text-align: center;
      font-size: 0.85rem;
      line-height: 2rem;
      color: var(--inv-primary, rgb(245, 184, 15));
      max-width: 700px;
      text-shadow: 0px 1px 0px rgba(0, 0, 0, 0.5);
    }

    .phase-divider img {
      width: 200px;
      max-width: 70%;
      margin: 0 auto;
      display: block;
      transition: transform 0.3s ease;
    }

    .phase-divider img:hover {
      transform: scale(1.05);
    }

    .bride-groom {
      display: flex;
      flex-direction: row;
      justify-content: center;
      align-items: center;
    }

    .bride-groom-title {
      font-style: italic;
      text-align: center;
      color: #1a2a4f;
    }

    .bride-groom-name {
      font-family: "Khmer OS Muol Light", serif;
      text-align: center;
    }

    .date-banner {
      font-family: "Khmer OS Muol Light", serif;
      color: var(--inv-primary, rgb(245, 184, 15));
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .line-group {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 5px;
      min-width: 150px;
      flex: 1;
    }

    .line {
      height: 2px;
      width: calc(100% * 9 / 16);
      background-color: var(--inv-primary, rgb(245, 184, 15));
    }

    .side-text {
      font-size: 12px;
      text-shadow: 0px 1px 0px rgba(0, 0, 0, 0.5);
    }

    .center-text {
      text-align: center;
      line-height: 1.2;
      text-shadow: 0px 1px 0px rgba(0, 0, 0, 0.5);
      padding: 0 8px;
    }

    .top-text {
      font-size: 20px;
      letter-spacing: 2px;
      text-shadow: 0px 1px 0px rgba(0, 0, 0, 0.5);
    }

    .main-text {
      font-size: 50px;
      font-weight: 700;
      text-shadow: 0px 1px 0px rgba(0, 0, 0, 0.5);
    }

    .bottom-text {
      font-size: 15px;
      letter-spacing: 2px;
    }

    .cover-title {
      display: flex;
      flex-direction: column;
      margin-bottom: 70px;
    }

    .couple-name {
      width: 270px;
      max-width: 270px;
      display: flex;
      align-self: center;
      justify-content: center;
    }

    .couple-name img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .couple-name-custom {
      font-family: "Khmer OS Muol Light", serif;
      font-size: 1.6rem;
      color: var(--inv-primary, rgb(245, 184, 15));
      text-shadow: 0px 1px 0px rgba(0, 0, 0, 0.8);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      line-height: 1.3;
    }

    .couple-amp {
      font-size: 1.2rem;
    }

    .guests-name {
      text-align: center;
    }

    .guests-name h2 {
      font-size: 1.125rem;
    }

    .name-frame {
      font-family: "Khmer OS Muol Light", serif;
      background-image: url("/assets/images/name-frame-kbach.png");
      background-size: contain;
      background-repeat: no-repeat;
      background-position: center;
      aspect-ratio: 4 / 1;
      width: 100%;
      max-width: 400px;
      min-height: 80px;
      margin: 0 auto;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .guest-text {
      color: var(--inv-primary, rgb(245, 184, 15));
      font-size: 0.85rem;
      line-height: 1.4;
      padding: 0 12px;
      text-align: center;
      white-space: normal;
      letter-spacing: 0.5px;
      text-shadow: 0px 1px 0px rgba(0, 0, 0, 0.8);
    }

    .date-box {
      font-family: "Khmer OS Muol Pali", serif;
      color: var(--inv-primary, rgb(245, 184, 15));
      margin-bottom: 15px;
      text-align: center;
    }

    .date {
      font-size: 0.85rem;
      text-shadow: 0px 1px 0px rgba(0, 0, 0, 0.5);
      line-height: 2rem;
    }

    .add-to-calendar {
      display: flex;
      justify-content: center;
    }

    .btn-frame {
      background-image: url("/assets/images/name-frame-kbach-02.png");
      background-size: contain;
      background-repeat: no-repeat;
      background-position: center;
      width: 333px;
      max-width: 100%;
      min-height: 65px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .btn-text {
      font-family: "Khmer OS Muol Light", serif;
      font-size: 0.95rem;
      color: #fff;
      background: transparent;
      border: none;
      cursor: pointer;
      padding: 10px 18px;
      text-shadow: 1px 2px 2px rgba(0, 0, 0, 0.8);
      transition: transform 0.2s ease, opacity 0.2s ease;
      text-decoration: none;
    }

    .btn-text:hover {
      transform: translateY(-1px);
      opacity: 0.9;
    }

    .btn-text:active {
      transform: translateY(0);
      opacity: 0.8;
    }

    /* Countdown */
    .event-countdown {
      min-height: 500px;
      padding: 25px;
      position: relative;
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      align-items: center;
      margin-bottom: 30px;
      background-image: url("/assets/images/hl-engaged-countdown.gif");
      background-position: center;
      background-repeat: no-repeat;
      background-size: cover;
    }

    .event-countdown h2 {
      font-size: 1.125rem;
      text-align: center;
    }

    .countdown {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
      font-family: "Khmer OS Muol Pali", serif;
    }

    .countdown-item {
      min-width: 72px;
      background: white;
      border-radius: 15px;
      padding: 15px 10px;
      text-align: center;
      box-shadow: 1px 1px 1px rgba(0, 0, 0, 0.05);
    }

    .countdown-value {
      font-family: "Khmer OS Muol Light", serif;
      font-size: 1rem;
      font-weight: 700;
      color: var(--inv-primary, rgb(245, 184, 15));
      line-height: 1;
      margin-bottom: 5px;
    }

    .countdown-label {
      font-family: "Khmer OS Muol Pali", serif;
      font-size: 0.75rem;
      color: #7f8c8d;
      letter-spacing: 1px;
    }

    /* Sections */
    .section {
      min-height: 500px;
      padding: 25px;
      position: relative;
    }

    .section-title {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      margin-bottom: 15px;
    }

    .section-title h2 {
      margin-bottom: 8px;
      font-size: 1.125rem;
    }

    .section-divider img {
      width: 300px;
      max-width: 70%;
      margin: 0 auto;
      display: block;
      transition: transform 0.3s ease;
    }

    .section-divider img:hover {
      transform: scale(1.05);
    }

    /* Agenda */
    .agenda-item {
      display: flex;
      justify-content: center;
      margin-bottom: 28px;
      position: relative;
      font-family: "Khmer OS Muol Pali", serif;
    }

    .agenda-time {
      display: flex;
      align-items: flex-start;
      font-weight: 600;
      color: var(--inv-primary, rgb(245, 184, 15));
      position: relative;
    }

    .agenda-time-icon {
      font-size: 1.25rem;
      color: var(--inv-primary, rgb(245, 184, 15));
      text-shadow: 0px 1px 0px rgba(0, 0, 0, 0.5);
    }

    .agenda-content {
      flex: 1;
      padding-left: 20px;
    }

    .agenda-content h3 {
      text-align: center;
      font-size: 1rem;
      line-height: 2rem;
      text-shadow: 0px 1px 0px rgba(0, 0, 0, 0.5);
    }

    .agenda-title {
      font-weight: 600;
      color: var(--inv-primary, rgb(245, 184, 15));
      text-shadow: 0px 1px 0px rgba(0, 0, 0, 0.5);
    }

    .agenda-desc {
      color: var(--inv-primary, rgb(245, 184, 15));
      font-size: 0.85rem;
      line-height: 2rem;
      text-shadow: 0px 1px 0px rgba(0, 0, 0, 0.5);
    }

    /* Location */
    .location-img {
      border: 2px solid var(--inv-primary, rgb(245, 184, 15));
      padding: 3px;
      border-radius: 15px;
      width: 100%;
      height: auto;
      display: block;
      margin-bottom: 12px;
    }

    .location-maps {
      display: flex;
      justify-content: center;
    }

    /* KHQR wrapper */
    .khqr-wrapper {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
    }

    .khqr-toggle {
      max-height: 40px;
      position: relative;
      display: inline-flex;
      align-items: center;
      padding: 4px;
      margin-bottom: 16px;
      border-radius: 15px;
      background: rgba(165, 174, 121, 0.2);
    }

    .khqr-indicator {
      position: absolute;
      top: 4px;
      left: 4px;
      width: calc(50% - 4px);
      height: calc(100% - 8px);
      background: var(--inv-primary, rgb(245, 184, 15));
      border-radius: 15px;
      transition: left 0.3s ease;
    }

    .khqr-btn {
      font-family: "Kantumruy Regular", sans-serif;
      position: relative;
      z-index: 1;
      padding: 8px 18px;
      font-weight: bold;
      background: transparent;
      border: none;
      cursor: pointer;
      color: var(--inv-primary, rgb(245, 184, 15));
      transition: color 0.25s ease;
    }

    .khqr-btn.active {
      color: #ffffff;
      text-shadow: 0px 1px 0px rgba(0, 0, 0, 0.5);
    }

    .khqr-group {
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 18px;
      margin-top: 8px;
      border-radius: 15px;
      background: rgba(255, 255, 255, 0.08);
    }

    .khqr-image {
      width: 200px;
      max-width: 100%;
      height: auto;
      background: #ffffff;
      border-radius: 14px;
      box-shadow: 0 8px 20px rgba(0, 0, 0, 0.18);
      transition: transform 0.25s ease, box-shadow 0.25s ease;
    }

    .khqr-image:hover {
      transform: scale(1.03);
      box-shadow: 0 12px 28px rgba(0, 0, 0, 0.22);
    }

    /* RSVP Form */
    .form {
      border: 2px solid var(--inv-primary, rgb(245, 184, 15));
      border-radius: 15px;
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-bottom: 15px;
    }

    .form-label {
      display: block;
      margin-bottom: 8px;
      font-weight: 500;
      color: #1a2a4f;
    }

    .form-control {
      width: 100%;
      padding: 8px 10px;
      border: 1px solid #1a2a4f;
      border-radius: 15px;
      font-family: inherit;
      font-size: 1rem;
      background: rgba(255, 255, 255, 0.9);
      color: #1a2a4f;
      transition: border-color 0.3s;
    }

    .form-control:focus {
      outline: none;
      border-color: var(--inv-primary, rgb(245, 184, 15));
    }

    .radio-group {
      display: flex;
      gap: 20px;
      margin-top: 10px;
    }

    .radio-option {
      display: flex;
      align-items: center;
      color: #1a2a4f;
    }

    .radio-option input {
      margin-right: 8px;
    }

    .submit-btn {
      display: flex;
      justify-content: center;
    }

    .submit-btn:active {
      transform: scale(0.98);
    }

    /* Footer */
    .site-footer {
      position: relative;
      padding: 40px 20px 90px;
      overflow: hidden;
    }

    .footer-content {
      position: relative;
      text-align: center;
      z-index: 2;
    }

    .footer-bg {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
    }

    .glow {
      position: absolute;
      left: 50%;
      transform: translateX(-50%);
      width: 80%;
      height: 120px;
      background: radial-gradient(ellipse at center, rgba(165, 174, 121, 0.1) 0%, transparent 70%);
      filter: blur(20px);
    }

    .glow-top {
      top: -60px;
    }

    .glow-bottom {
      bottom: -60px;
    }

    .footer-text {
      font-size: 14px;
      color: #43652f;
      margin-bottom: 20px;
    }

    .footer-brand {
      display: inline-flex;
      align-items: center;
      gap: 30px;
      padding: 15px 30px;
      border-radius: 15px;
      border: 1px solid rgba(165, 174, 121, 0.2);
      text-decoration: none;
      transition: all 0.3s ease;
    }

    .footer-brand:hover {
      transform: translateY(-2px);
      border-color: rgba(165, 174, 121, 0.4);
      box-shadow: 0 5px 15px rgba(165, 174, 121, 0.1);
    }

    .footer-brand img {
      height: 100px;
      object-fit: contain;
      transition: transform 0.3s ease;
    }

    .footer-brand:hover img:first-child {
      transform: translateX(-2px) rotate(-2deg);
    }

    .footer-brand:hover img:last-child {
      transform: translateX(2px) rotate(2deg);
    }

    .footer-brand i {
      font-size: 1rem;
      color: var(--inv-primary, rgb(245, 184, 15));
      font-weight: 300;
    }

    .footer-social-text {
      margin: 20px 0;
      font-size: 14px;
      color: #43652f;
    }

    .footer-socials {
      display: flex;
      justify-content: center;
      gap: 16px;
      margin: 20px 0;
    }

    .footer-socials a {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: rgba(165, 174, 121, 0.15);
      color: #43652f;
      display: flex;
      align-items: center;
      justify-content: center;
      text-decoration: none;
      transition: all 0.25s ease;
    }

    .footer-socials a:hover {
      transform: scale(1.1);
      background: rgba(165, 174, 121, 0.35);
      color: #2c4a1f;
    }

    .footer-socials i {
      font-size: 18px;
    }

    .footer-end {
      margin-top: 30px;
      font-size: 14px;
      letter-spacing: 10px;
    }

    .footer-end img {
      max-width: 180px;
      margin: 0 auto;
      display: block;
    }

    /* Bottom Navigation (Constrained to 500px Phone Viewport) */
    .bottom-nav {
      position: fixed;
      bottom: 0;
      left: 50%;
      transform: translateX(-50%);
      width: 100%;
      max-width: 500px;
      background: white;
      display: flex;
      justify-content: space-around;
      padding: 10px 0px;
      box-shadow: 0 -5px 20px rgba(0, 0, 0, 0.08);
      z-index: 100;
      border-top-left-radius: 25px;
      border-top-right-radius: 25px;
    }

    .nav-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-decoration: none;
      color: #1a2a4f;
      font-size: 0.8rem;
      flex: 1;
      transition: color 0.2s ease, transform 0.2s ease;
    }

    .nav-item.active {
      color: var(--inv-primary, rgb(245, 184, 15));
      transform: translateY(-2px);
    }

    .nav-icon {
      font-size: 16px;
      margin-bottom: 5px;
    }

    /* Success Message */
    .success-message {
      font-family: "Kantumruy Regular", sans-serif;
      max-width: 500px;
      margin: 0 auto;
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      padding: 10px 16px;
      background: var(--inv-primary, rgb(245, 184, 15));
      color: #1a2a4f;
      text-align: center;
      z-index: 1000;
      transform: translateY(-100%);
      transition: transform 0.5s ease;
      font-weight: 500;
    }

    .success-message.show {
      transform: translateY(0);
    }

    /* Message List */
    #messagesContainer {
      max-width: 1200px;
      max-height: 420px;
      margin: 0 auto;
      padding: 16px 14px;
      box-sizing: border-box;
      overflow-y: auto;
      overflow-x: hidden;
      border: 2px solid rgba(245, 184, 15, 0.75);
      border-radius: 15px;
      background: rgba(255, 255, 255, 0.04);
      scroll-behavior: smooth;
    }

    .messages-header {
      text-align: center;
    }

    .messages-header p {
      font-size: 0.85rem;
      opacity: 0.5;
      color: #1a2a4f;
    }

    .messages-wrapper {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .message-card {
      width: 100%;
      box-sizing: border-box;
      padding: 20px;
      background: linear-gradient(135deg, rgba(165, 174, 121, 0.2), rgba(165, 174, 121, 0.05));
      border: 1px solid rgba(165, 174, 121, 0.25);
      border-radius: 15px;
      transition: transform 0.3s ease, box-shadow 0.3s ease;
    }

    .message-card:hover {
      transform: translateY(-4px);
      box-shadow: 0 18px 36px rgba(165, 174, 121, 0.15);
    }

    .message-top {
      overflow: hidden;
      margin-bottom: 12px;
    }

    .message-name {
      float: left;
      font-size: 0.85rem;
      font-weight: 600;
      max-width: 75%;
      color: #1a2a4f;
    }

    .message-status {
      float: right;
      font-size: 12px;
      padding: 4px 10px;
      border-radius: 20px;
      border: 1px solid rgba(165, 174, 121, 0.4);
      background: rgba(165, 174, 121, 0.2);
      color: #1a2a4f;
    }

    .message-divider {
      height: 1px;
      margin: 16px 0;
      background: linear-gradient(90deg, transparent, rgba(165, 174, 121, 0.5), transparent);
    }

    .message-body p {
      font-size: 16px;
      font-style: italic;
      line-height: 1.7;
      margin: 0;
      min-height: 60px;
      color: #1a2a4f;
    }

    .message-footer {
      text-align: right;
    }

    .message-date {
      font-size: 10px;
      letter-spacing: 0.04em;
      font-style: italic;
      color: #1a2a4f;
    }

    .messages-count {
      text-align: center;
      margin-top: 15px;
      font-size: 14px;
      opacity: 0.65;
      color: #1a2a4f;
    }

    /* ============================================================== */
    /* PREMIUM SOVEREIGN GOLD EDITION (500px Phone View Enhancements) */
    /* ============================================================== */
    .sovereign-couple-lockup {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      padding: 16px 20px;
      border-radius: 22px;
      background: linear-gradient(145deg, rgba(255, 255, 255, 0.35), rgba(255, 255, 255, 0.12));
      border: 1.5px solid rgba(245, 184, 15, 0.65);
      box-shadow: 0 12px 30px rgba(26, 42, 79, 0.12), inset 0 0 18px rgba(245, 184, 15, 0.15);
      backdrop-filter: blur(8px);
      width: 100%;
    }

    .sovereign-crest-seal {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 6px 16px;
      border-radius: 999px;
      background: linear-gradient(135deg, #1a2a4f, #273e74);
      border: 1.5px solid var(--inv-primary, #f5b80f);
      color: var(--inv-primary, #f5b80f);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
    }

    .crest-initial {
      font-family: "Khmer OS Muol Light", serif;
      font-size: 0.9rem;
      line-height: 1;
    }

    .crest-ring {
      font-size: 0.75rem;
      color: #fde68a;
    }

    .groom-calligraphy,
    .bride-calligraphy {
      font-family: "Khmer OS Muol Light", serif;
      font-size: 1.55rem;
      color: var(--inv-primary, #f5b80f);
      text-shadow: 0px 2px 3px rgba(0, 0, 0, 0.75);
      letter-spacing: 0.5px;
    }

    .couple-amp-ornament {
      font-size: 0.95rem;
      color: var(--inv-secondary, #1a2a4f);
      letter-spacing: 3px;
      font-weight: 700;
    }

    .sovereign-hashtag-pill {
      display: inline-block;
      padding: 3px 12px;
      border-radius: 999px;
      background: rgba(245, 184, 15, 0.18);
      border: 1px solid rgba(245, 184, 15, 0.5);
      color: var(--inv-secondary, #1a2a4f);
      font-size: 0.75rem;
      font-weight: 600;
    }

    .premium-sovereign .header,
    .premium-sovereign .section {
      margin: 18px 14px;
      padding: 26px 18px;
      border-radius: 22px;
      background: linear-gradient(160deg, rgba(255, 255, 255, 0.32), rgba(255, 255, 255, 0.12));
      border: 1.5px solid rgba(245, 184, 15, 0.55);
      box-shadow: 0 12px 32px rgba(26, 42, 79, 0.09);
      backdrop-filter: blur(6px);
    }

    .premium-sovereign .agenda-item {
      padding: 12px 14px;
      border-radius: 14px;
      background: rgba(255, 255, 255, 0.25);
      border: 1px solid rgba(245, 184, 15, 0.35);
      margin-bottom: 14px;
    }

    .sovereign-meta-badges {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      margin-top: 16px;
    }

    .sovereign-meta-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 6px 14px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.7);
      border: 1px solid rgba(245, 184, 15, 0.65);
      color: var(--inv-secondary, #1a2a4f);
      font-size: 0.8rem;
      font-weight: 600;
    }

    .sovereign-meta-pill i {
      color: var(--inv-primary, #f5b80f);
    }

    .sovereign-bank-card {
      display: flex;
      align-items: center;
      gap: 12px;
      width: 100%;
      max-width: 320px;
      box-sizing: border-box;
      padding: 12px 14px;
      border-radius: 16px;
      background: linear-gradient(135deg, #1a2a4f 0%, #24396b 55%, #1a2a4f 100%);
      border: 1px solid color-mix(in srgb, var(--inv-primary, #f5b80f) 70%, transparent);
      box-shadow: 0 10px 24px rgba(26, 42, 79, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.08);
      color: #fdf3d4;
      text-align: left;
    }

    .bank-card-chip {
      flex-shrink: 0;
      width: 38px;
      height: 38px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, #fde68a, var(--inv-primary, #f5b80f) 60%, #b8860b);
      color: #1a2a4f;
      font-size: 1rem;
    }

    .bank-card-info {
      flex: 1;
      min-width: 0;
    }

    .bank-account-num {
      font-family: ui-monospace, "SFMono-Regular", Menlo, monospace;
      letter-spacing: 1.5px;
      color: var(--inv-primary, #f5b80f);
    }

    .bank-copy-btn {
      flex-shrink: 0;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      border-radius: 999px;
      border: 1px solid color-mix(in srgb, var(--inv-primary, #f5b80f) 70%, transparent);
      background: rgba(255, 255, 255, 0.06);
      color: #fdf3d4;
      font-family: "Kantumruy Regular", sans-serif;
      font-size: 0.75rem;
      cursor: pointer;
      transition: background 0.2s ease, color 0.2s ease;
    }

    .bank-copy-btn:hover {
      background: rgba(255, 255, 255, 0.14);
    }

    .bank-copy-btn.copied {
      background: var(--inv-primary, #f5b80f);
      color: #1a2a4f;
    }

    .bank-account-name {
      font-weight: 700;
      font-size: 0.9rem;
      letter-spacing: 0.5px;
    }

    .bank-account-num {
      font-size: 0.8rem;
      opacity: 0.85;
    }

    /* Portrait Photo Gallery Card */
    .sovereign-gallery-card {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .gallery-featured-stage {
      position: relative;
      width: 100%;
      border-radius: 18px;
      overflow: hidden;
      border: 2px solid var(--inv-primary, rgb(245, 184, 15));
      padding: 4px;
      background: rgba(255, 255, 255, 0.35);
      box-shadow: 0 10px 26px rgba(0, 0, 0, 0.14);
    }

    .gallery-featured-img {
      width: 100%;
      aspect-ratio: 4 / 5;
      object-fit: cover;
      border-radius: 14px;
      display: block;
      cursor: pointer;
      transition: transform 0.35s ease;
    }

    .gallery-nav-btn {
      position: absolute;
      top: 50%;
      transform: translateY(-50%);
      width: 34px;
      height: 34px;
      border-radius: 50%;
      border: 1px solid rgba(245, 184, 15, 0.8);
      background: rgba(26, 42, 79, 0.75);
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      z-index: 2;
    }

    .gallery-nav-btn.prev {
      left: 12px;
    }

    .gallery-nav-btn.next {
      right: 12px;
    }

    .gallery-counter-pill {
      position: absolute;
      bottom: 12px;
      right: 14px;
      padding: 3px 10px;
      border-radius: 999px;
      background: rgba(26, 42, 79, 0.78);
      color: #fde68a;
      font-size: 0.75rem;
      font-weight: 600;
    }

    .gallery-thumbs-row {
      display: flex;
      gap: 8px;
      overflow-x: auto;
      padding: 4px 2px;
      justify-content: center;
    }

    .gallery-thumb-btn {
      width: 62px;
      height: 62px;
      border-radius: 12px;
      padding: 2px;
      border: 2px solid transparent;
      background: rgba(255, 255, 255, 0.5);
      cursor: pointer;
      flex-shrink: 0;
      overflow: hidden;
      transition: transform 0.2s ease, border-color 0.2s ease;
    }

    .gallery-thumb-btn.active {
      border-color: var(--inv-primary, rgb(245, 184, 15));
      transform: translateY(-2px);
    }

    .gallery-thumb-btn img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      border-radius: 8px;
    }

    .gallery-lightbox-overlay {
      position: fixed;
      inset: 0;
      background: rgba(10, 15, 30, 0.92);
      z-index: 2000;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }

    .lightbox-full-img {
      max-width: min(92vw, 460px);
      max-height: 85vh;
      border-radius: 16px;
      border: 2px solid var(--inv-primary, rgb(245, 184, 15));
      object-fit: contain;
    }

    .lightbox-nav-btn {
      position: fixed;
      top: 50%;
      transform: translateY(-50%);
      width: 40px;
      height: 40px;
      border-radius: 50%;
      border: 1px solid rgba(245, 184, 15, 0.7);
      background: rgba(26, 42, 79, 0.85);
      color: #ffffff;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 2001;
    }

    .lightbox-nav-btn.prev {
      left: max(12px, calc(50vw - 240px));
    }

    .lightbox-nav-btn.next {
      right: max(12px, calc(50vw - 240px));
    }

    .gallery-featured-img {
      animation: gallery-fade 0.45s ease;
    }

    @keyframes gallery-fade {
      from { opacity: 0; transform: scale(1.02); }
      to { opacity: 1; transform: scale(1); }
    }

    /* ============================================================== */
    /* THEME LAYER: tint over the background video + ambient particles */
    /* ============================================================== */
    .bg-tint {
      position: fixed;
      top: 0;
      left: 50%;
      transform: translateX(-50%);
      width: 100%;
      max-width: 500px;
      height: 100dvh;
      min-height: 100svh;
      z-index: 0;
      pointer-events: none;
      background: transparent;
    }

    .ambient-layer {
      position: fixed;
      top: 0;
      left: 50%;
      transform: translateX(-50%);
      width: 100%;
      max-width: 500px;
      height: 100dvh;
      z-index: 0;
      pointer-events: none;
      overflow: hidden;
    }

    .ambient-particle {
      position: absolute;
      top: -20px;
      width: var(--p-size, 6px);
      height: var(--p-size, 6px);
      opacity: 0;
      animation-name: particle-fall;
      animation-timing-function: linear;
      animation-iteration-count: infinite;
    }

    @keyframes particle-fall {
      0% { transform: translate3d(0, -5vh, 0) rotate(0deg); opacity: 0; }
      10% { opacity: 0.9; }
      90% { opacity: 0.8; }
      100% { transform: translate3d(40px, 105vh, 0) rotate(320deg); opacity: 0; }
    }

    @keyframes particle-twinkle {
      0%, 100% { opacity: 0; transform: scale(0.4); }
      50% { opacity: 1; transform: scale(1); }
    }

    /* ---------- VIP · Khmer Sovereign Gold ---------- */
    .theme-sovereign-gold .bg-tint {
      background:
        radial-gradient(ellipse at 50% 0%, rgba(253, 230, 138, 0.28), transparent 60%),
        linear-gradient(180deg, rgba(255, 250, 235, 0.18), rgba(255, 255, 255, 0) 40%, rgba(26, 42, 79, 0.12));
    }

    .theme-sovereign-gold .ambient-particle {
      top: auto;
      bottom: 0;
      border-radius: 50%;
      background: radial-gradient(circle, #fffbe8 0%, var(--inv-primary, #f5b80f) 45%, transparent 70%);
      box-shadow: 0 0 8px var(--inv-primary, #f5b80f);
      animation-name: sovereign-rise;
      animation-timing-function: ease-in-out;
    }

    @keyframes sovereign-rise {
      0% { transform: translate3d(0, 0, 0) scale(0.6); opacity: 0; }
      15% { opacity: 1; }
      50% { transform: translate3d(12px, -50vh, 0) scale(1); opacity: 0.9; }
      100% { transform: translate3d(-8px, -100vh, 0) scale(0.5); opacity: 0; }
    }

    /* Animated gold-foil lettering (follows a custom primary colour if set) */
    .premium-sovereign .ceremony-title,
    .premium-sovereign .groom-calligraphy,
    .premium-sovereign .bride-calligraphy,
    .premium-sovereign .bride-groom-name,
    .premium-sovereign .main-text,
    .premium-sovereign .section-title h2 {
      background: linear-gradient(
        110deg,
        color-mix(in srgb, var(--inv-primary, #f5b80f) 65%, #5c3d00) 0%,
        var(--inv-primary, #f5b80f) 28%,
        color-mix(in srgb, var(--inv-primary, #f5b80f) 30%, #ffffff) 42%,
        var(--inv-primary, #f5b80f) 56%,
        color-mix(in srgb, var(--inv-primary, #f5b80f) 65%, #5c3d00) 100%
      );
      background-size: 220% auto;
      -webkit-background-clip: text;
      background-clip: text;
      -webkit-text-fill-color: transparent;
      color: transparent;
      text-shadow: none;
      filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.55));
      animation: gold-foil 6s linear infinite;
    }

    @keyframes gold-foil {
      to { background-position: -220% center; }
    }

    /* Ornate corner brackets on every glass card */
    .premium-sovereign .header,
    .premium-sovereign .section {
      position: relative;
    }

    .premium-sovereign .header::before,
    .premium-sovereign .header::after,
    .premium-sovereign .section::before,
    .premium-sovereign .section::after {
      content: '';
      position: absolute;
      width: 34px;
      height: 34px;
      pointer-events: none;
      border: 2px solid var(--inv-primary, #f5b80f);
      filter: drop-shadow(0 0 3px color-mix(in srgb, var(--inv-primary, #f5b80f) 60%, transparent));
    }

    .premium-sovereign .header::before,
    .premium-sovereign .section::before {
      top: 8px;
      left: 8px;
      border-right: none;
      border-bottom: none;
      border-top-left-radius: 14px;
    }

    .premium-sovereign .header::after,
    .premium-sovereign .section::after {
      bottom: 8px;
      right: 8px;
      border-left: none;
      border-top: none;
      border-bottom-right-radius: 14px;
    }

    /* Royal countdown tiles */
    .premium-sovereign .countdown-item {
      background: linear-gradient(160deg, #1a2a4f, #24396b);
      border: 1.5px solid var(--inv-primary, #f5b80f);
      box-shadow: 0 8px 18px rgba(26, 42, 79, 0.3), inset 0 0 12px color-mix(in srgb, var(--inv-primary, #f5b80f) 18%, transparent);
    }

    .premium-sovereign .countdown-value {
      font-size: 1.35rem;
    }

    .premium-sovereign .countdown-label {
      color: #fdf3d4;
    }

    /* Navy-and-gold navigation */
    .premium-sovereign .bottom-nav {
      background: linear-gradient(180deg, rgba(26, 42, 79, 0.96), rgba(17, 28, 54, 0.98));
      border-top: 1.5px solid color-mix(in srgb, var(--inv-primary, #f5b80f) 70%, transparent);
      box-shadow: 0 -8px 24px rgba(26, 42, 79, 0.25);
    }

    .premium-sovereign .nav-item {
      color: rgba(253, 243, 212, 0.7);
    }

    .premium-sovereign .nav-item.active {
      color: var(--inv-primary, #f5b80f);
    }

    .premium-sovereign .nav-item.active .nav-icon {
      filter: drop-shadow(0 0 6px color-mix(in srgb, var(--inv-primary, #f5b80f) 70%, transparent));
    }

    .premium-sovereign .musci-toggle-btn,
    .premium-sovereign .scroll-btn {
      background: #1a2a4f;
      color: var(--inv-primary, #f5b80f);
      border: 1px solid var(--inv-primary, #f5b80f);
    }

    .premium-sovereign .gallery-featured-stage {
      border-width: 3px;
      box-shadow: 0 14px 32px rgba(26, 42, 79, 0.22), 0 0 0 6px color-mix(in srgb, var(--inv-primary, #f5b80f) 18%, transparent);
    }

    .premium-sovereign .message-card {
      background: linear-gradient(145deg, rgba(255, 255, 255, 0.55), rgba(255, 255, 255, 0.25));
      border: 1px solid color-mix(in srgb, var(--inv-primary, #f5b80f) 45%, transparent);
      border-left: 4px solid var(--inv-primary, #f5b80f);
    }

    /* Cards rise in as the guest scrolls (browsers with scroll-driven animations) */
    @supports (animation-timeline: view()) {
      .premium-sovereign .section,
      .premium-sovereign .event-countdown {
        animation: sovereign-reveal linear both;
        animation-timeline: view();
        animation-range: entry 0% entry 40%;
      }
    }

    @keyframes sovereign-reveal {
      from { opacity: 0; transform: translateY(36px) scale(0.97); }
      to { opacity: 1; transform: none; }
    }

    /* ---------- Free · Angkor Classic Gold (night temple) ---------- */
    .theme-angkor-celestial .bg-tint {
      background:
        radial-gradient(ellipse at 50% 8%, color-mix(in srgb, var(--inv-primary, #e9b949) 22%, transparent), transparent 55%),
        linear-gradient(180deg, rgba(7, 13, 30, 0.82) 0%, rgba(11, 20, 42, 0.66) 45%, rgba(7, 13, 30, 0.88) 100%);
    }

    .theme-angkor-celestial .ambient-particle {
      top: auto;
      border-radius: 50%;
      background: #fff7dc;
      box-shadow: 0 0 6px #fff7dc;
      animation-name: particle-twinkle;
      animation-timing-function: ease-in-out;
    }

    .theme-angkor-celestial .ambient-particle:nth-child(3n) { top: 6%; }
    .theme-angkor-celestial .ambient-particle:nth-child(3n + 1) { top: 18%; }
    .theme-angkor-celestial .ambient-particle:nth-child(3n + 2) { top: 32%; }
    .theme-angkor-celestial .ambient-particle:nth-child(4n) { top: 48%; }

    .theme-angkor-celestial .header,
    .theme-angkor-celestial .section {
      margin: 16px 12px;
      border-radius: 6px;
      background: linear-gradient(180deg, rgba(14, 24, 48, 0.55), rgba(9, 16, 34, 0.7));
      border: 1px solid color-mix(in srgb, var(--inv-primary, #e9b949) 55%, transparent);
      outline: 1px solid color-mix(in srgb, var(--inv-primary, #e9b949) 25%, transparent);
      outline-offset: 4px;
    }

    .theme-angkor-celestial .bride-groom-title,
    .theme-angkor-celestial .form-label,
    .theme-angkor-celestial .radio-option,
    .theme-angkor-celestial .messages-header p,
    .theme-angkor-celestial .message-name,
    .theme-angkor-celestial .message-status,
    .theme-angkor-celestial .message-body p,
    .theme-angkor-celestial .message-date,
    .theme-angkor-celestial .messages-count,
    .theme-angkor-celestial .footer-text,
    .theme-angkor-celestial .footer-social-text {
      color: #f1e4c3;
    }

    .theme-angkor-celestial .countdown-item {
      background: rgba(9, 16, 34, 0.85);
      border: 1px solid color-mix(in srgb, var(--inv-primary, #e9b949) 70%, transparent);
      border-radius: 6px;
    }

    .theme-angkor-celestial .countdown-label {
      color: #d9c99f;
    }

    .theme-angkor-celestial .form-control {
      background: rgba(255, 255, 255, 0.06);
      color: #f1e4c3;
      border-color: color-mix(in srgb, var(--inv-primary, #e9b949) 50%, transparent);
    }

    .theme-angkor-celestial .form-control option {
      color: #1a2a4f;
    }

    .theme-angkor-celestial .message-card {
      background: rgba(255, 255, 255, 0.05);
      border-color: color-mix(in srgb, var(--inv-primary, #e9b949) 35%, transparent);
    }

    .theme-angkor-celestial .footer-socials a {
      background: rgba(255, 255, 255, 0.08);
      color: var(--inv-primary, #e9b949);
    }

    .theme-angkor-celestial .bottom-nav {
      background: rgba(9, 16, 34, 0.96);
      border-top: 1px solid color-mix(in srgb, var(--inv-primary, #e9b949) 55%, transparent);
    }

    .theme-angkor-celestial .nav-item {
      color: rgba(241, 228, 195, 0.7);
    }

    .theme-angkor-celestial .nav-item.active {
      color: var(--inv-primary, #e9b949);
    }

    .theme-angkor-celestial .musci-toggle-btn,
    .theme-angkor-celestial .scroll-btn {
      background: rgba(9, 16, 34, 0.9);
      color: var(--inv-primary, #e9b949);
      border: 1px solid color-mix(in srgb, var(--inv-primary, #e9b949) 60%, transparent);
    }

    /* ---------- Free · Warm Rose Gold (blush & champagne) ---------- */
    .theme-floral-romance .bg-tint {
      background:
        radial-gradient(ellipse at 15% 10%, rgba(255, 214, 222, 0.55), transparent 55%),
        radial-gradient(ellipse at 90% 90%, rgba(247, 218, 190, 0.5), transparent 55%),
        linear-gradient(180deg, rgba(255, 240, 243, 0.55), rgba(255, 246, 240, 0.35) 50%, rgba(255, 238, 240, 0.6));
    }

    .theme-floral-romance .ambient-particle {
      border-radius: 150% 0 150% 0;
      background: linear-gradient(135deg, #ffd1dc, #f4a7b9);
      box-shadow: 0 1px 2px rgba(164, 80, 95, 0.2);
    }

    .theme-floral-romance h1,
    .theme-floral-romance h2,
    .theme-floral-romance .subtitle,
    .theme-floral-romance .phase-sentence,
    .theme-floral-romance .side-text,
    .theme-floral-romance .center-text,
    .theme-floral-romance .top-text,
    .theme-floral-romance .main-text,
    .theme-floral-romance .guest-text,
    .theme-floral-romance .date,
    .theme-floral-romance .agenda-content h3,
    .theme-floral-romance .agenda-title,
    .theme-floral-romance .agenda-desc,
    .theme-floral-romance .agenda-time-icon,
    .theme-floral-romance .couple-name-custom {
      text-shadow: 0 1px 0 rgba(255, 255, 255, 0.85), 0 2px 10px rgba(164, 80, 95, 0.18);
    }

    .theme-floral-romance .header,
    .theme-floral-romance .section {
      margin: 16px 12px;
      border-radius: 28px;
      background: rgba(255, 250, 251, 0.55);
      border: 1px solid color-mix(in srgb, var(--inv-primary, #a4505f) 25%, transparent);
      box-shadow: 0 10px 30px rgba(164, 80, 95, 0.08);
    }

    .theme-floral-romance .bride-groom-title,
    .theme-floral-romance .form-label,
    .theme-floral-romance .radio-option,
    .theme-floral-romance .message-name,
    .theme-floral-romance .message-body p,
    .theme-floral-romance .message-date,
    .theme-floral-romance .messages-count {
      color: var(--inv-secondary, #5a1f2b);
    }

    .theme-floral-romance .countdown-item {
      background: linear-gradient(160deg, #ffffff, #fff1f3);
      border: 1px solid color-mix(in srgb, var(--inv-primary, #a4505f) 30%, transparent);
      border-radius: 999px 999px 18px 18px;
    }

    .theme-floral-romance .countdown-label {
      color: color-mix(in srgb, var(--inv-secondary, #5a1f2b) 70%, #ffffff);
    }

    .theme-floral-romance .khqr-toggle {
      background: rgba(244, 167, 185, 0.2);
    }

    .theme-floral-romance #messagesContainer {
      border-color: color-mix(in srgb, var(--inv-primary, #a4505f) 45%, transparent);
    }

    .theme-floral-romance .message-card {
      background: linear-gradient(135deg, rgba(255, 228, 233, 0.7), rgba(255, 255, 255, 0.5));
      border-color: rgba(244, 167, 185, 0.45);
    }

    .theme-floral-romance .message-status {
      background: rgba(244, 167, 185, 0.25);
      border-color: rgba(244, 167, 185, 0.55);
      color: var(--inv-secondary, #5a1f2b);
    }

    .theme-floral-romance .footer-text,
    .theme-floral-romance .footer-social-text,
    .theme-floral-romance .footer-socials a {
      color: var(--inv-secondary, #5a1f2b);
    }

    .theme-floral-romance .footer-socials a {
      background: rgba(244, 167, 185, 0.22);
    }

    .theme-floral-romance .bottom-nav {
      background: rgba(255, 247, 248, 0.97);
      border-top: 1px solid rgba(244, 167, 185, 0.5);
    }

    .theme-floral-romance .nav-item {
      color: color-mix(in srgb, var(--inv-secondary, #5a1f2b) 75%, #ffffff);
    }

    .theme-floral-romance .musci-toggle-btn,
    .theme-floral-romance .scroll-btn {
      color: var(--inv-primary, #a4505f);
      border: 1px solid rgba(244, 167, 185, 0.6);
    }

    @media (prefers-reduced-motion: reduce) {
      .ambient-layer { display: none; }
      .premium-sovereign .ceremony-title,
      .premium-sovereign .groom-calligraphy,
      .premium-sovereign .bride-calligraphy,
      .premium-sovereign .bride-groom-name,
      .premium-sovereign .main-text,
      .premium-sovereign .section-title h2,
      .premium-sovereign .section,
      .premium-sovereign .event-countdown,
      .gallery-featured-img {
        animation: none;
      }
    }

    .lightbox-close-btn {
      position: fixed;
      top: 20px;
      right: max(20px, calc(50vw - 230px));
      width: 38px;
      height: 38px;
      border-radius: 50%;
      border: 1px solid rgba(245, 184, 15, 0.7);
      background: rgba(26, 42, 79, 0.85);
      color: #ffffff;
      font-size: 1.1rem;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    /* Embedded Phone Preview Mode (Inside Template Studio & Preview Modal) */
    .invitation-viewport.embedded-mode {
      width: 100%;
      height: 100%;
      min-height: 0;
      position: relative;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }

    .invitation-viewport.embedded-mode .bg-video {
      position: absolute;
      inset: 0;
      top: 0;
      left: 0;
      transform: none;
      width: 100%;
      max-width: 100%;
      height: 100%;
      min-height: 0;
    }

    .invitation-viewport.embedded-mode .bg-tint,
    .invitation-viewport.embedded-mode .ambient-layer {
      position: absolute;
      inset: 0;
      transform: none;
      width: 100%;
      max-width: 100%;
      height: 100%;
      min-height: 0;
    }

    .invitation-viewport.embedded-mode .video,
    .invitation-viewport.embedded-mode .intro-video {
      position: absolute;
      inset: 0;
      top: 0;
      left: 0;
      transform: none;
      width: 100%;
      max-width: 100%;
      height: 100%;
      min-height: 0;
      object-fit: cover;
    }

    .invitation-viewport.embedded-mode .container {
      width: 100%;
      max-width: 100%;
      height: 100%;
      min-height: 0;
      overflow-y: auto;
      overflow-x: hidden;
      position: relative;
      z-index: 1;
      scrollbar-width: none;
    }

    .invitation-viewport.embedded-mode .container::-webkit-scrollbar {
      display: none;
    }

    .invitation-viewport.embedded-mode .cover,
    .invitation-viewport.embedded-mode .content {
      width: 100%;
      max-width: 100%;
    }

    .invitation-viewport.embedded-mode .cover {
      margin-top: 0;
      min-height: 100%;
      display: flex;
      flex-direction: column;
      justify-content: center;
      box-sizing: border-box;
    }

    .invitation-viewport.embedded-mode .cover-section {
      padding: 28px 18px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 24px;
    }

    .invitation-viewport.embedded-mode .cover-title {
      margin-bottom: 16px;
    }

    .invitation-viewport.embedded-mode .header {
      min-height: auto;
      margin-top: 12px;
      padding: 24px 14px;
    }

    .invitation-viewport.embedded-mode .parents-name {
      padding: 0 4px;
      gap: 10px;
    }

    .invitation-viewport.embedded-mode .parents-title {
      font-size: 0.92rem;
      line-height: 1.4;
    }

    .invitation-viewport.embedded-mode .subtitle {
      font-size: 0.72rem;
    }

    .invitation-viewport.embedded-mode .cover.intro-active {
      margin-top: 0;
      min-height: 100%;
      height: 100%;
    }

    .invitation-viewport.embedded-mode .bottom-nav {
      position: sticky;
      bottom: 0;
      left: 0;
      transform: none;
      width: 100%;
      max-width: 100%;
    }

    .invitation-viewport.embedded-mode .musci-toggle-btn {
      position: absolute;
      right: 14px;
      bottom: 78px;
    }

    .invitation-viewport.embedded-mode .scroll-btn {
      position: absolute;
      right: 14px;
      bottom: 116px;
    }

    .invitation-viewport.embedded-mode .skip-btn {
      position: absolute;
      right: 14px;
      top: 14px;
    }

    /* Desktop Phone-Only Viewport Constraint (Matches legacy 9:16 max 500px) */
    @media (min-width: 768px) {
      .invitation-viewport:not(.embedded-mode) .container {
        width: calc(100svh * 9 / 16);
        max-width: 500px;
        margin: 0 auto;
      }

      .invitation-viewport:not(.embedded-mode) .cover,
      .invitation-viewport:not(.embedded-mode) .content {
        width: calc(100svh * 9 / 16);
        max-width: 500px;
      }

      .invitation-viewport:not(.embedded-mode) .bg-video,
      .invitation-viewport:not(.embedded-mode) .video,
      .invitation-viewport:not(.embedded-mode) .intro-video {
        width: calc(100svh * 9 / 16);
        max-width: 500px;
      }

      .footer-brand {
        padding: 15px 20px;
        gap: 15px;
      }

      .footer-brand img {
        height: 80px;
      }

      .footer-socials {
        gap: 12px;
      }

      .footer-socials a {
        width: 36px;
        height: 36px;
      }

      .invitation-viewport:not(.embedded-mode) .bottom-nav {
        width: calc(100svh * 9 / 16);
        max-width: 500px;
        left: 50%;
        transform: translateX(-50%);
      }

      .invitation-viewport:not(.embedded-mode) .musci-toggle-btn,
      .invitation-viewport:not(.embedded-mode) .scroll-btn,
      .invitation-viewport:not(.embedded-mode) .skip-btn {
        right: calc(50vw - min(250px, calc(100svh * 9 / 32)) + 16px);
      }
    }

    @media (max-width: 480px) {
      h1 {
        font-size: 1.7rem;
      }

      h2 {
        font-size: 1.3rem;
      }

      .parents-name {
        padding: 0 6px;
        gap: 10px;
      }

      .parents-title {
        font-size: 0.95rem;
      }

      .subtitle {
        font-size: 0.75rem;
      }

      .date {
        font-size: 0.75rem;
      }

      .btn-text {
        font-size: 0.85rem;
      }

      .cover {
        margin-top: 60px;
      }
    }
  `]
})
export class InvitationComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('bgMusic') bgMusicRef?: ElementRef<HTMLAudioElement>;
  @ViewChild('bgVideoElement') bgVideoRef?: ElementRef<HTMLVideoElement>;
  @ViewChild('introVideoElement') introVideoRef?: ElementRef<HTMLVideoElement>;
  @ViewChild('scrollContainer') scrollContainerRef?: ElementRef<HTMLElement>;

  readonly customPlan = input<EventPlan | null>(null);
  readonly customGuest = input<string | null>(null);
  readonly embeddedMode = input<boolean>(false);
  readonly initialViewMode = input<'cover' | 'letter' | null>(null);

  private readonly route = inject(ActivatedRoute);
  private readonly gasApi = inject(GasApiService);
  private readonly qrService = inject(QrGeneratorService);
  private readonly planService = inject(PlanService);
  private readonly templateService = inject(TemplateService);

  readonly routePlanId = signal<string | null>(null);

  constructor() {
    effect(() => {
      const mode = this.initialViewMode();
      if (mode === 'letter') {
        this.showIntroVideo.set(false);
        this.isLetterOpen.set(true);
      } else if (mode === 'cover') {
        this.showIntroVideo.set(false);
        this.isLetterOpen.set(false);
      }
    });

    // The site-wide title is HawKar's; a guest opening an invitation sees the couple in the tab instead.
    effect(() => {
      if (this.embeddedMode()) return; // preview inside Template Studio: leave the editor's title alone
      const p = this.plan();
      const couple = [p.groomName, p.brideName].filter(Boolean).join(' & ');
      // Many event titles already name the couple; only add the names when they're missing.
      const title = p.title || '';
      const parts = couple && !(p.groomName && title.includes(p.groomName)) ? [title, couple] : [title];
      document.title = parts.filter(Boolean).join(' · ') + ' | ហៅការ HawKar';
    });
  }

  readonly plan = computed<EventPlan>(() => {
    const custom = this.customPlan();
    if (custom) return custom;
    const id = this.routePlanId();
    if (id) {
      const found = this.planService.getPlanById(id);
      if (found) return found;
    }
    return this.planService.activePlan();
  });

  readonly activeTemplate = computed(() => {
    const p = this.plan();
    return this.templateService.getTemplateById(p.templateId) || this.templateService.templates[0];
  });

  readonly isCustomPlan = computed(() => {
    const p = this.plan();
    return p.id !== 'plan_hl_engagement_2026' && (p.groomName !== 'លឹម ហេង' || p.brideName !== 'រី គឹមលី');
  });

  readonly isPremiumSovereign = computed(() => {
    return this.plan().templateId === 'khmer-sovereign-gold';
  });

  readonly useDynamicCalligraphy = computed(() => {
    const p = this.plan();
    if (p.customization?.coupleNameDisplay === 'artwork') return false;
    if (p.customization?.coupleNameDisplay === 'calligraphy') return true;
    return this.isPremiumSovereign() || this.isCustomPlan();
  });

  readonly galleryPhotos = computed<string[]>(() => {
    const custom = this.plan().customization?.galleryPhotos?.filter(u => !!u?.trim());
    if (custom && custom.length > 0) {
      return custom;
    }
    if (this.isPremiumSovereign()) {
      return [
        'assets/images/hl-engaged-cover.png',
        'assets/images/og-cover.png',
        'assets/images/hl-engaged-countdown.png'
      ];
    }
    return [];
  });

  readonly showGallerySection = computed(() => {
    return this.galleryPhotos().length > 0;
  });

  readonly activeGalleryIndex = signal<number>(0);
  readonly lightboxPhotoUrl = signal<string | null>(null);
  readonly bankNumberCopied = signal<boolean>(false);
  private bankCopyTimer: ReturnType<typeof setTimeout> | null = null;
  private galleryTouchStartX: number | null = null;

  /** Decorative particles per theme: gold sparkles (VIP), lotus petals (Rose), star dust (Angkor). */
  readonly ambientParticles = computed<{ left: number; delay: number; duration: number; size: number }[]>(() => {
    const id = this.plan().templateId;
    let count = 0;
    let baseSize = 6;
    let baseDuration = 12;
    if (id === 'khmer-sovereign-gold') { count = 14; baseSize = 4; baseDuration = 5; }
    else if (id === 'floral-romance') { count = 10; baseSize = 12; baseDuration = 14; }
    else if (id === 'angkor-celestial') { count = 18; baseSize = 2; baseDuration = 4; }
    // Deterministic pseudo-random spread so the layout is stable between renders.
    return Array.from({ length: count }, (_, i) => {
      const r = (n: number) => ((Math.sin((i + 1) * n) + 1) / 2);
      return {
        left: Math.round(r(12.9898) * 96) + 2,
        delay: Math.round(r(78.233) * baseDuration * 10) / 10,
        duration: Math.round((baseDuration + r(37.719) * baseDuration * 0.8) * 10) / 10,
        size: Math.round((baseSize + r(4.581) * baseSize) * 10) / 10
      };
    });
  });

  readonly dynamicThemeStyles = computed(() => {
    const tmpl = this.activeTemplate();
    const cust = this.plan().customization;
    return {
      '--inv-primary': cust?.primaryColor || tmpl?.palette.primary || '#f5b80f',
      '--inv-secondary': cust?.secondaryColor || tmpl?.palette.secondary || '#1a2a4f'
    };
  });

  readonly agendaItems = computed<CeremonyAgendaItem[]>(() => {
    const p = this.plan();
    if (p.customization?.agendaItems && p.customization.agendaItems.length > 0) {
      return p.customization.agendaItems;
    }
    return [
      { time: '០៨:០០ នាទីព្រឹក', titleKm: '០៨:០០ នាទីព្រឹក', descKm: 'ជួបជុំភ្ញៀវកិត្តិយស និងញាតិមិត្តដើម្បីរៀបចំហែរជំនូន', icon: 'far fa-clock' },
      { time: '០៩:០០ នាទីព្រឹក', titleKm: '០៩:០០ នាទីព្រឹក', descKm: 'ពិធីភ្ជាប់ពាក្យ និងបំពាក់ចិញ្ចៀន', icon: 'fas fa-ring' },
      { time: '១០:០០ នាទីព្រឹក', titleKm: '១០:០០ នាទីព្រឹក', descKm: 'ពិធីសំពៈផ្ទឹម សែនចងដៃ', icon: 'fas fa-praying-hands' },
      { time: '១១:០០ ថ្ងៃត្រង់', titleKm: '១១:០០ ថ្ងៃត្រង់', descKm: 'ទទួលភ្ញៀវកិត្តិយសពិសាភោជនាហារ និងបញ្ចប់កម្មវិធី', icon: 'fas fa-utensils' }
    ];
  });

  readonly isLetterOpen = signal<boolean>(false);
  readonly showIntroVideo = signal<boolean>(false);
  readonly isMusicPlaying = signal<boolean>(false);
  readonly isScrollDown = signal<boolean>(true);
  readonly activeSectionId = signal<string>('home');
  readonly khqrCurrency = signal<'usd' | 'khr'>('usd');

  // Personalized Guest
  guestId = signal<string | null>(null);
  customGuestName = signal<string | null>(null);
  guestDisplayName = computed(() => this.customGuest() || this.customGuestName() || 'ភ្ញៀវកិត្តិយស');

  // Countdown Signals
  readonly countdownDays = signal<string>('០០');
  readonly countdownHours = signal<string>('០០');
  readonly countdownMinutes = signal<string>('០០');
  readonly countdownSeconds = signal<string>('០០');
  /** True once the ceremony start time has passed */
  readonly countdownFinished = signal<boolean>(false);
  private countdownInterval: any;
  private fadeInterval: any;

  // RSVP Form
  rsvpAttendance: 'yes' | 'no' = 'yes';
  rsvpPax = '1';
  rsvpMessage = '';
  isSubmittingRSVP = signal<boolean>(false);
  rsvpSubmitted = signal<boolean>(false);

  // All Wishes
  recentWishes = signal<GuestWish[]>([]);

  // Khmer Numerals Map
  private readonly khmerDigits = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];

  getDayOfWeek(dateStr?: string): string {
    if (!dateStr) return 'ថ្ងៃ អាទិត្យ';
    try {
      const daysKm = ['អាទិត្យ', 'ច័ន្ទ', 'អង្គារ', 'ពុធ', 'ព្រហស្បតិ៍', 'សុក្រ', 'សៅរ៍'];
      const d = new Date(dateStr);
      return 'ថ្ងៃ ' + daysKm[d.getDay()];
    } catch {
      return 'ថ្ងៃ អាទិត្យ';
    }
  }

  getMonthKm(dateStr?: string): string {
    if (!dateStr) return 'មីនា';
    try {
      const monthsKm = ['មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា', 'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ'];
      const d = new Date(dateStr);
      return monthsKm[d.getMonth()];
    } catch {
      return 'មីនា';
    }
  }

  getDayNum(dateStr?: string): string {
    if (!dateStr) return '០១';
    try {
      const d = new Date(dateStr);
      return this.toKhmerNum(d.getDate());
    } catch {
      return '០១';
    }
  }

  getYearKm(dateStr?: string): string {
    if (!dateStr) return '២០២៦';
    try {
      const d = new Date(dateStr);
      return d.getFullYear().toString().split('').map(c => this.khmerDigits[parseInt(c, 10)] || c).join('');
    } catch {
      return '២០២៦';
    }
  }

  formatBannerTimeKm(timeStr?: string): string {
    if (!timeStr) return 'ម៉ោង ៨ ព្រឹក';
    if (timeStr.includes('ព្រឹក') || timeStr.includes('រសៀល') || timeStr.includes('ល្ងាច')) {
      return timeStr.startsWith('ម៉ោង') ? timeStr : `ម៉ោង ${timeStr}`;
    }
    const parts = timeStr.split(':');
    const h = parseInt(parts[0], 10);
    if (isNaN(h)) return `ម៉ោង ${timeStr}`;
    const period = h >= 12 ? 'រសៀល' : 'ព្រឹក';
    const hour12 = h % 12 || 12;
    const khmerHour = hour12.toString().split('').map(c => this.khmerDigits[parseInt(c, 10)] || c).join('');
    return `ម៉ោង ${khmerHour} ${period}`;
  }

  getFullKhmerDateHeading(dateStr?: string): string {
    if (!dateStr) return 'កម្មវិធី ថ្ងៃអាទិត្យ ទី១ ខែមីនា ឆ្នាំ២០២៦';
    try {
      const daysKm = ['អាទិត្យ', 'ច័ន្ទ', 'អង្គារ', 'ពុធ', 'ព្រហស្បតិ៍', 'សុក្រ', 'សៅរ៍'];
      const monthsKm = ['មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា', 'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ'];
      const d = new Date(dateStr);
      const dayName = daysKm[d.getDay()];
      const dayDigits = d.getDate().toString().split('').map(c => this.khmerDigits[parseInt(c, 10)] || c).join('');
      const monthName = monthsKm[d.getMonth()];
      const yearDigits = d.getFullYear().toString().split('').map(c => this.khmerDigits[parseInt(c, 10)] || c).join('');
      return `កម្មវិធី ថ្ងៃ${dayName} ទី${dayDigits} ខែ${monthName} ឆ្នាំ${yearDigits}`;
    } catch {
      return 'កម្មវិធី ថ្ងៃអាទិត្យ ទី១ ខែមីនា ឆ្នាំ២០២៦';
    }
  }

  getAgendaIconClass(icon?: string): string {
    if (!icon) return 'far fa-clock';
    if (icon.includes('fa-solid') || icon.includes('fa-regular') || icon.includes('fas ') || icon.includes('far ')) {
      return icon;
    }
    if (icon === 'fa-clock') return 'far fa-clock';
    return `fas ${icon}`;
  }

  formatWishDate(timestamp?: string): string {
    if (!timestamp) return 'មិនមានកាលបរិច្ឆេទ';
    try {
      const d = new Date(timestamp);
      if (isNaN(d.getTime())) return timestamp;
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const year = d.getFullYear();
      let hours = d.getHours();
      const minutes = String(d.getMinutes()).padStart(2, '0');
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12 || 12;
      return `${day}-${month}-${year} | ${hours}:${minutes} ${ampm}`;
    } catch {
      return 'មិនមានកាលបរិច្ឆេទ';
    }
  }

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) this.routePlanId.set(id);
    });

    this.route.queryParams.subscribe(params => {
      const pid = params['planId'];
      if (pid) this.routePlanId.set(pid);

      const gid = params['gid'];
      if (gid) {
        this.guestId.set(gid);
        this.loadGuestInfo(gid);
        this.gasApi.trackOpen(gid);
      }
    });

    this.startCountdown();
    this.loadRecentWishes();

    if (typeof window !== 'undefined') {
      window.addEventListener('scroll', this.onWindowScroll, { passive: true });
    }
  }

  ngAfterViewInit(): void {
    this.ensureBgVideoPlaying();
  }

  private ensureBgVideoPlaying(): void {
    const video = this.bgVideoRef?.nativeElement;
    if (video) {
      video.muted = true;
      video.play().catch(() => {});
    }
  }

  ngOnDestroy(): void {
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
    }
    if (this.fadeInterval) {
      clearInterval(this.fadeInterval);
    }
    if (this.bankCopyTimer) {
      clearTimeout(this.bankCopyTimer);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('scroll', this.onWindowScroll);
    }
  }

  private onWindowScroll = () => {
    if (typeof window === 'undefined') return;
    const scrollTop = window.scrollY;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    this.isScrollDown.set(!(maxScroll > 0 && scrollTop > maxScroll * 0.4));

    const sectionIds = ['home', 'agenda', 'gallery', 'location', 'khqr', 'rsvp'];
    const viewportMiddle = window.innerHeight / 2;
    for (const id of sectionIds) {
      const el = document.getElementById(id);
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.top <= viewportMiddle && rect.bottom >= viewportMiddle) {
          this.activeSectionId.set(id);
          break;
        }
      }
    }
  };

  onContainerScroll(): void {
    if (!this.embeddedMode()) return;
    const container = this.scrollContainerRef?.nativeElement;
    if (!container) return;

    const scrollTop = container.scrollTop;
    const maxScroll = container.scrollHeight - container.clientHeight;
    this.isScrollDown.set(!(maxScroll > 0 && scrollTop > maxScroll * 0.4));

    const sectionIds = ['home', 'agenda', 'gallery', 'location', 'khqr', 'rsvp'];
    const containerRect = container.getBoundingClientRect();
    const viewportMiddle = containerRect.top + containerRect.height / 2;
    for (const id of sectionIds) {
      const el = container.querySelector('#' + id) as HTMLElement | null;
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.top <= viewportMiddle && rect.bottom >= viewportMiddle) {
          this.activeSectionId.set(id);
          break;
        }
      }
    }
  }

  scrollToSection(event: Event, sectionId: string): void {
    event.preventDefault();
    this.activeSectionId.set(sectionId);
    if (this.embeddedMode()) {
      const container = this.scrollContainerRef?.nativeElement;
      const target = container?.querySelector('#' + sectionId) as HTMLElement | null;
      if (container && target) {
        container.scrollTo({
          top: target.offsetTop - 16,
          behavior: 'smooth'
        });
      }
      return;
    }

    const targetSection = document.getElementById(sectionId);
    if (targetSection && typeof window !== 'undefined') {
      window.scrollTo({
        top: targetSection.offsetTop - 20,
        behavior: 'smooth'
      });
    }
  }

  async loadGuestInfo(gid: string): Promise<void> {
    const guest = await this.gasApi.getGuest(gid);
    if (guest) {
      this.customGuestName.set(this.qrService.getFullName(guest));
    }
  }

  async loadRecentWishes(): Promise<void> {
    const wishes = await this.gasApi.getAllMessages();
    const currentPlanId = this.plan().id;
    const planWishes = wishes.filter(w =>
      w.planId === currentPlanId || (!w.planId && currentPlanId === 'plan_hl_engagement_2026')
    );
    this.recentWishes.set(planWishes);
  }

  openInvitationLetter(): void {
    this.startMusicWithFade();
    this.showIntroVideo.set(true);

    setTimeout(() => {
      const introVideo = this.introVideoRef?.nativeElement;
      if (!introVideo) {
        this.goNext();
        return;
      }
      introVideo.currentTime = 0;
      introVideo.play().catch(() => {
        this.goNext();
      });
    }, 50);
  }

  skipIntro(): void {
    this.goNext();
  }

  goNext(): void {
    const introVideo = this.introVideoRef?.nativeElement;
    if (introVideo) {
      introVideo.pause();
      introVideo.currentTime = 0;
    }
    this.showIntroVideo.set(false);
    this.isLetterOpen.set(true);
    setTimeout(() => this.ensureBgVideoPlaying(), 50);
    if (this.embeddedMode()) {
      this.scrollContainerRef?.nativeElement?.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  private startMusicWithFade(): void {
    const music = this.bgMusicRef?.nativeElement;
    if (!music) return;

    music.volume = 0;
    music.muted = false;
    music.play().then(() => {
      this.isMusicPlaying.set(true);
      let volume = 0;
      const targetVolume = 0.25;
      if (this.fadeInterval) clearInterval(this.fadeInterval);
      this.fadeInterval = setInterval(() => {
        volume += 0.02;
        music.volume = Math.min(volume, targetVolume);
        if (volume >= targetVolume) {
          clearInterval(this.fadeInterval);
        }
      }, 100);
    }).catch(() => {});
  }

  toggleMusic(): void {
    const music = this.bgMusicRef?.nativeElement;
    if (!music) return;
    if (music.paused) {
      music.play().then(() => {
        this.isMusicPlaying.set(true);
      }).catch(() => {});
    } else {
      music.pause();
      this.isMusicPlaying.set(false);
    }
  }

  handleScrollToggle(): void {
    if (this.embeddedMode()) {
      const container = this.scrollContainerRef?.nativeElement;
      if (!container) return;
      if (this.isScrollDown()) {
        container.scrollBy({
          top: container.clientHeight * 0.85,
          behavior: 'smooth'
        });
      } else {
        container.scrollTo({
          top: 0,
          behavior: 'smooth'
        });
      }
      return;
    }

    if (typeof window === 'undefined') return;
    if (this.isScrollDown()) {
      window.scrollBy({
        top: window.innerHeight,
        behavior: 'smooth'
      });
    } else {
      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      });
    }
  }

  setKhqrCurrency(currency: 'usd' | 'khr'): void {
    this.khqrCurrency.set(currency);
  }

  getPersonInitial(fullName: string | undefined, fallback: string): string {
    if (!fullName || !fullName.trim()) return fallback;
    const parts = fullName.trim().split(/\s+/);
    const lastPart = parts[parts.length - 1];
    return Array.from(lastPart)[0] || fallback;
  }

  prevGalleryPhoto(): void {
    const total = this.galleryPhotos().length;
    if (total <= 1) return;
    this.activeGalleryIndex.update(i => (i - 1 + total) % total);
  }

  nextGalleryPhoto(): void {
    const total = this.galleryPhotos().length;
    if (total <= 1) return;
    this.activeGalleryIndex.update(i => (i + 1) % total);
  }

  openGalleryLightbox(idx: number): void {
    const url = this.galleryPhotos()[idx];
    if (url) this.lightboxPhotoUrl.set(url);
  }

  closeGalleryLightbox(): void {
    this.lightboxPhotoUrl.set(null);
  }

  stepLightbox(delta: number): void {
    if (delta < 0) this.prevGalleryPhoto(); else this.nextGalleryPhoto();
    this.lightboxPhotoUrl.set(this.galleryPhotos()[this.activeGalleryIndex()] || null);
  }

  onGalleryTouchStart(event: TouchEvent): void {
    this.galleryTouchStartX = event.changedTouches[0]?.clientX ?? null;
  }

  onGalleryTouchEnd(event: TouchEvent, inLightbox = false): void {
    if (this.galleryTouchStartX === null) return;
    const dx = (event.changedTouches[0]?.clientX ?? this.galleryTouchStartX) - this.galleryTouchStartX;
    this.galleryTouchStartX = null;
    if (Math.abs(dx) < 40) return;
    const delta = dx < 0 ? 1 : -1;
    if (inLightbox) this.stepLightbox(delta);
    else if (delta > 0) this.nextGalleryPhoto();
    else this.prevGalleryPhoto();
  }

  copyBankNumber(): void {
    const num = this.plan().customization.bankNumber;
    if (!num) return;
    const done = () => {
      this.bankNumberCopied.set(true);
      if (this.bankCopyTimer) clearTimeout(this.bankCopyTimer);
      this.bankCopyTimer = setTimeout(() => this.bankNumberCopied.set(false), 2000);
    };
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(num.replace(/\s+/g, '')).then(done).catch(() => {});
    }
  }

  addToGoogleCalendar(): void {
    const p = this.plan();
    const title = encodeURIComponent(p.title || 'សិរីមង្គលពិធីភ្ជាប់ពាក្យ លឹម ហេង & រី គឹមលី');
    const details = encodeURIComponent(
      `ពិធីសិរីមង្គលភ្ជាប់ពាក្យ\n\nទីតាំង៖ ${p.location || 'ភូមិអន្លង់ពីរ ឃុំត្រពាំងធំ ស្រុកប្រាសាទបាគង ខេត្តសៀមរាប'}`
    );
    const location = encodeURIComponent(
      p.location || 'ផ្ទះពុកក្មេក បាគង សៀមរាប, 825P+M7, Prasat Bakong, Cambodia'
    );
    const dateClean = (p.date || '2026-03-01').replace(/-/g, '');
    const start = `${dateClean}T010000Z`;
    const end = `${dateClean}T040000Z`;

    const url = `https://www.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}&location=${location}&dates=${start}/${end}`;
    window.open(url, '_blank');
  }

  async onSubmitRSVP(e: Event): Promise<void> {
    e.preventDefault();
    const gid = this.guestId() || 'GUEST';
    this.isSubmittingRSVP.set(true);

    try {
      await this.gasApi.submitRSVP({
        type: 'rsvp',
        gid,
        planId: this.plan().id,
        rsvp: this.rsvpAttendance,
        pax: this.rsvpAttendance === 'yes' ? this.rsvpPax : '0',
        note: this.rsvpMessage
      });
      this.rsvpSubmitted.set(true);
      await this.loadRecentWishes();
    } finally {
      this.isSubmittingRSVP.set(false);
    }
  }

  private toKhmerNum(num: number): string {
    return num
      .toString()
      .padStart(2, '0')
      .split('')
      .map(d => this.khmerDigits[parseInt(d, 10)] || d)
      .join('');
  }

  private startCountdown(): void {
    const p = this.plan();
    const datePart = p.date || '2026-03-01';
    const timePart = p.time || '08:00';
    const eventTime = new Date(`${datePart}T${timePart}:00+07:00`).getTime();

    const update = () => {
      const now = Date.now();
      const diff = eventTime - now;
      if (diff <= 0) {
        this.countdownDays.set(this.toKhmerNum(0));
        this.countdownHours.set(this.toKhmerNum(0));
        this.countdownMinutes.set(this.toKhmerNum(0));
        this.countdownSeconds.set(this.toKhmerNum(0));
        this.countdownFinished.set(true);
        if (this.countdownInterval) {
          clearInterval(this.countdownInterval);
          this.countdownInterval = null;
        }
        return;
      }
      const days = Math.floor(diff / 86400000);
      const hours = Math.floor((diff % 86400000) / 3600000);
      const minutes = Math.floor((diff % 3600000) / 60000);
      const seconds = Math.floor((diff % 60000) / 1000);

      this.countdownDays.set(this.toKhmerNum(days));
      this.countdownHours.set(this.toKhmerNum(hours));
      this.countdownMinutes.set(this.toKhmerNum(minutes));
      this.countdownSeconds.set(this.toKhmerNum(seconds));
    };

    update();
    this.countdownInterval = setInterval(update, 1000);
  }
}
