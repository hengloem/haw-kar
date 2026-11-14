import { Component, ElementRef, OnInit, OnDestroy, ViewChild, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { GasApiService } from '../../core/services/gas-api.service';
import { QrGeneratorService } from '../../core/services/qr-generator.service';
import { PlanService } from '../../core/services/plan.service';
import { TemplateService } from '../../core/services/template.service';
import { GuestWish } from '../../core/models/guest.model';
import { CeremonyAgendaItem, EventPlan } from '../../core/models/plan.model';
import { TranslatePipe, TranslationService } from '../../core/services/translation.service';

@Component({
  selector: 'app-invitation',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  template: `
    <div class="invitation-wrapper" [ngClass]="currentThemeClass()">
      <!-- Background Audio -->
      <audio #bgMusic preload="auto" loop [src]="plan().customization.musicUrl || 'assets/music/nisai.mp3'"></audio>

      <!-- Language Toggle Floating Button -->
      <button class="lang-floating-btn" (click)="translationService.toggleLanguage()" [attr.aria-label]="'Toggle language'">
        <span>{{ translationService.isKhmer() ? '🇬🇧 EN' : '🇰🇭 ខ្មែរ' }}</span>
      </button>

      <!-- Music Toggle Floating Button -->
      <button class="music-toggle-btn" (click)="toggleMusic()" aria-label="Toggle background music">
        <i class="fa-solid" [ngClass]="isMusicPlaying() ? 'fa-pause' : 'fa-music'"></i>
      </button>

      <!-- Floating Scroll Button -->
      <button class="scroll-floating-btn" (click)="handleScrollToggle()" aria-label="Scroll page">
        <i class="fa-solid" [ngClass]="isScrolledDown() ? 'fa-arrow-up' : 'fa-arrow-down'"></i>
      </button>

      <!-- Background Ambient Video -->
      <div class="bg-video-container">
        <video class="bg-video" autoplay muted loop playsinline webkit-playsinline>
          <source src="assets/videos/hl-engaged-bg.mp4" type="video/mp4" />
        </video>
        <div class="bg-overlay"></div>
      </div>

      <!-- Intro Video Modal if activated -->
      @if (showIntroVideo()) {
        <div class="intro-video-overlay">
          <button class="skip-btn" (click)="skipIntroVideo()">
            <i class="fa-solid fa-forward-step"></i> {{ 'inv.skip_video' | translate }}
          </button>
          <video #introVideoElement class="intro-video-player" playsinline webkit-playsinline (ended)="skipIntroVideo()">
            <source src="assets/videos/hl-intro.mp4" type="video/mp4" />
          </video>
        </div>
      }

      <div class="invitation-main-container">
        <!-- COVER SECTION -->
        @if (!isLetterOpen()) {
          <section class="cover-section">
            <div class="cover-header">
              <h1 class="ceremony-main-title">{{ plan().title }}</h1>
              <div class="ceremony-kbach">
                <img src="assets/images/underline-kbach-khmer-01.png" alt="ក្បាច់ខ្មែរ" loading="lazy" />
              </div>
              <div class="couple-art">
                @if (isCustomPlan()) {
                  <div class="couple-art-custom">
                    <span class="c-groom">{{ plan().groomName }}</span>
                    <span class="c-and">&amp;</span>
                    <span class="c-bride">{{ plan().brideName }}</span>
                  </div>
                } @else {
                  <img src="assets/images/hl-bride-and-groom-names.png" alt="លឹម ហេង & រី គឹមលី" class="couple-names-img" />
                }
              </div>
            </div>

            <div class="guest-invitation-box">
              <h2 class="invite-label">{{ 'inv.respect_invite' | translate }}</h2>
              <div class="guest-name-frame">
                <img src="assets/images/name-frame-kbach.png" alt="Frame" class="frame-decor" />
                <span class="guest-honor-name">{{ guestDisplayName() }}</span>
              </div>
            </div>

            <div class="open-letter-action">
              <button class="btn-open-letter" (click)="openInvitationLetter()">
                <i class="fa-solid fa-envelope-open-text"></i>
                <span>{{ 'inv.open_letter' | translate }}</span>
              </button>
            </div>
          </section>
        }

        <!-- LETTER / INVITATION BODY -->
        @if (isLetterOpen()) {
          <div class="letter-body">
            <!-- Header Ceremony Title -->
            <section class="section-card header-banner" id="home">
              <div class="ceremony-box">
                <h1 class="ceremony-main-title">{{ plan().title }}</h1>
                <div class="ceremony-kbach">
                  <img src="assets/images/underline-kbach-khmer-01.png" alt="ក្បាច់ខ្មែរ" />
                </div>
              </div>

              <!-- Parents Names -->
              <div class="parents-grid">
                <div class="parents-side groom-side">
                  <h3 class="parents-role">{{ 'inv.parents_groom' | translate }}</h3>
                  <p class="parent-name"><span class="title">{{ 'inv.mr' | translate }}</span> {{ plan().groomParents.father || 'អ៊ុំ លឹម' }}</p>
                  <p class="parent-name"><span class="title">{{ 'inv.mrs' | translate }}</span> {{ plan().groomParents.mother || 'ប៊ុត សំ' }}</p>
                </div>
                <div class="parents-side bride-side">
                  <h3 class="parents-role">{{ 'inv.parents_bride' | translate }}</h3>
                  <p class="parent-name"><span class="title">{{ 'inv.mr' | translate }}</span> {{ plan().brideParents.father || 'ស៊ូ រិទ្ធ' }}</p>
                  <p class="parent-name"><span class="title">{{ 'inv.mrs' | translate }}</span> {{ plan().brideParents.mother || 'ឆោម ហ៊ាក់' }}</p>
                </div>
              </div>

              <!-- Formal Invitation Phrase -->
              <div class="invite-phrase-box">
                <h2 class="invite-phrase-title">{{ 'inv.honor_invite_phrase' | translate }}</h2>
                <div class="kbach-divider">
                  <img src="assets/images/underline-kbach-khmer-02.png" alt="ក្បាច់ខ្មែរ" />
                </div>
                <p class="phrase-text">
                  <strong>{{ guestDisplayName() }}</strong><br />
                  {{ 'inv.guest_phrase_tail' | translate }} {{ plan().title }} {{ 'inv.guest_phrase_tail_2' | translate }}
                </p>
              </div>

              <!-- Groom & Bride Presentation -->
              <div class="couple-row">
                <div class="couple-person">
                  <span class="role-tag">{{ 'inv.groom_label' | translate }}</span>
                  <h2 class="person-name">{{ plan().groomName }}</h2>
                </div>
                <div class="rings-center">
                  <img src="assets/images/hl-rings.png" alt="ចិញ្ចៀនមង្គល" class="rings-img" />
                </div>
                <div class="couple-person">
                  <span class="role-tag">{{ 'inv.bride_label' | translate }}</span>
                  <h2 class="person-name">{{ plan().brideName }}</h2>
                </div>
              </div>

              <!-- Date Banner -->
              <div class="ceremony-date-banner">
                <div class="date-side-text">{{ getDayOfWeek(plan().date) }}</div>
                <div class="date-center-highlight">
                  <span class="month">{{ getMonthKm(plan().date) }}</span>
                  <span class="day">{{ getDayNum(plan().date) }}</span>
                  <span class="year">{{ getYearKm(plan().date) }}</span>
                </div>
                <div class="date-side-text">{{ 'common.time' | translate }} {{ plan().time || '៨ ព្រឹក' }}</div>
              </div>

              <div class="lunar-date-box">
                <p>
                  {{ plan().lunarDate || 'ត្រូវនឹងថ្ងៃមង្គលការ' }}
                  {{ 'inv.at_place' | translate }} {{ plan().location }} {{ 'inv.with_harmony' | translate }}
                </p>
              </div>

              <div class="calendar-btn-row">
                <button class="btn btn-calendar" (click)="addToGoogleCalendar()">
                  <i class="fa-regular fa-calendar-plus"></i> {{ 'inv.add_calendar' | translate }}
                </button>
              </div>
            </section>

            <!-- COUNTDOWN TIMER SECTION -->
            <section class="section-card countdown-section">
              <h2 class="section-heading">
                <i class="fa-solid fa-hourglass-half gold-icon"></i> {{ 'inv.countdown_heading' | translate }}
              </h2>
              <div class="countdown-grid">
                <div class="countdown-card">
                  <span class="countdown-number">{{ countdownDays() }}</span>
                  <span class="countdown-label">{{ 'inv.days' | translate }}</span>
                </div>
                <div class="countdown-card">
                  <span class="countdown-number">{{ countdownHours() }}</span>
                  <span class="countdown-label">{{ 'inv.hours' | translate }}</span>
                </div>
                <div class="countdown-card">
                  <span class="countdown-number">{{ countdownMinutes() }}</span>
                  <span class="countdown-label">{{ 'inv.minutes' | translate }}</span>
                </div>
                <div class="countdown-card">
                  <span class="countdown-number">{{ countdownSeconds() }}</span>
                  <span class="countdown-label">{{ 'inv.seconds' | translate }}</span>
                </div>
              </div>
            </section>

            <!-- AGENDA SECTION -->
            <section class="section-card" id="agenda">
              <div class="section-heading-box">
                <h2 class="section-heading">{{ 'inv.agenda_heading' | translate }}</h2>
                <div class="kbach-divider">
                  <img src="assets/images/underline-kbach-khmer-03.png" alt="ក្បាច់ខ្មែរ" />
                </div>
              </div>

              <div class="agenda-items-container">
                @for (item of agendaItems(); track $index) {
                  <div class="agenda-item">
                    <div class="agenda-time-icon">
                      <i class="fa-solid" [ngClass]="item.icon || 'fa-clock'"></i>
                    </div>
                    <div class="agenda-text">
                      <span class="agenda-time-label">{{ item.time }}</span>
                      <p class="agenda-desc"><strong>{{ item.titleKm }}</strong> - {{ item.descKm }}</p>
                    </div>
                  </div>
                }
              </div>
            </section>

            <!-- LOCATION SECTION -->
            <section class="section-card" id="location">
              <div class="section-heading-box">
                <h2 class="section-heading">{{ 'inv.location_heading' | translate }}</h2>
                <div class="kbach-divider">
                  <img src="assets/images/underline-kbach-khmer-03.png" alt="ក្បាច់ខ្មែរ" />
                </div>
              </div>

              <div class="location-details">
                <p class="location-text">
                  <i class="fa-solid fa-location-dot gold-icon"></i>
                  {{ plan().location }}
                </p>
                <div class="location-image-box">
                  <img src="assets/images/hl-event-maps.png" alt="ផែនទីទីតាំងពិធី" class="map-preview-img" />
                </div>
                @if (plan().googleMapsUrl) {
                  <div class="map-action-row">
                    <a [href]="plan().googleMapsUrl" target="_blank" rel="noopener noreferrer" class="btn btn-primary map-link-btn">
                      <i class="fa-solid fa-map-location-dot"></i> {{ 'inv.open_maps' | translate }}
                    </a>
                  </div>
                }
              </div>
            </section>

            <!-- KHQR DONATION SECTION -->
            <section class="section-card" id="khqr">
              <div class="section-heading-box">
                <h2 class="section-heading">{{ 'inv.khqr_heading' | translate }}</h2>
                <div class="kbach-divider">
                  <img src="assets/images/underline-kbach-khmer-03.png" alt="ក្បាច់ខ្មែរ" />
                </div>
              </div>

              <div class="khqr-container">
                <!-- Currency Toggle Switch -->
                <div class="khqr-currency-switch">
                  <button type="button" class="currency-btn" [class.active]="khqrCurrency() === 'usd'" (click)="setKhqrCurrency('usd')">
                    {{ 'inv.currency_usd' | translate }}
                  </button>
                  <button type="button" class="currency-btn" [class.active]="khqrCurrency() === 'khr'" (click)="setKhqrCurrency('khr')">
                    {{ 'inv.currency_khr' | translate }}
                  </button>
                </div>

                <div class="khqr-image-wrapper">
                  <img [src]="khqrCurrency() === 'usd' ? (plan().customization.khqrUsdImg || 'assets/images/usd.png') : (plan().customization.khqrKhrImg || 'assets/images/riel.png')" alt="KHQR Payment" class="khqr-scan-img" />
                </div>
                <p class="khqr-hint">{{ 'inv.khqr_scan_hint' | translate }}</p>
              </div>
            </section>

            <!-- RSVP SECTION -->
            <section class="section-card" id="rsvp">
              <div class="section-heading-box">
                <h2 class="section-heading">{{ 'inv.rsvp_heading' | translate }}</h2>
                <div class="kbach-divider">
                  <img src="assets/images/underline-kbach-khmer-03.png" alt="ក្បាច់ខ្មែរ" />
                </div>
              </div>

              @if (!rsvpSubmitted()) {
                <form class="rsvp-form" (submit)="onSubmitRSVP($event)">
                  <div class="form-group">
                    <label class="form-label">{{ 'inv.rsvp_will_attend' | translate }}</label>
                    <div class="rsvp-radio-options">
                      <label class="radio-card" [class.selected]="rsvpAttendance === 'yes'">
                        <input type="radio" name="attendance" value="yes" [(ngModel)]="rsvpAttendance" required />
                        <i class="fa-solid fa-circle-check text-green"></i>
                        <span>{{ 'inv.rsvp_attending' | translate }}</span>
                      </label>
                      <label class="radio-card" [class.selected]="rsvpAttendance === 'no'">
                        <input type="radio" name="attendance" value="no" [(ngModel)]="rsvpAttendance" />
                        <i class="fa-solid fa-circle-xmark text-red"></i>
                        <span>{{ 'inv.rsvp_not_attending' | translate }}</span>
                      </label>
                    </div>
                  </div>

                  @if (rsvpAttendance === 'yes') {
                    <div class="form-group">
                      <label class="form-label">{{ 'inv.rsvp_pax_label' | translate }}</label>
                      <select [(ngModel)]="rsvpPax" name="pax" class="form-control">
                        <option value="1">{{ 'inv.pax_1' | translate }}</option>
                        <option value="2">{{ 'inv.pax_2' | translate }}</option>
                        <option value="3">{{ 'inv.pax_3' | translate }}</option>
                        <option value="4">{{ 'inv.pax_4' | translate }}</option>
                        <option value="5">{{ 'inv.pax_5' | translate }}</option>
                      </select>
                    </div>
                  }

                  <div class="form-group">
                    <label class="form-label">{{ 'inv.rsvp_wishes_label' | translate }}</label>
                    <textarea [(ngModel)]="rsvpMessage" name="message" rows="3" class="form-control" [placeholder]="'inv.rsvp_wishes_ph' | translate"></textarea>
                  </div>

                  <div class="form-submit-row">
                    <button type="submit" class="btn btn-primary btn-submit-rsvp" [disabled]="isSubmittingRSVP()">
                      <i class="fa-solid fa-paper-plane"></i>
                      <span>{{ isSubmittingRSVP() ? ('inv.rsvp_submitting' | translate) : ('inv.rsvp_submit' | translate) }}</span>
                    </button>
                  </div>
                </form>
              } @else {
                <div class="rsvp-success-card">
                  <i class="fa-solid fa-circle-check success-icon"></i>
                  <h3>{{ 'inv.rsvp_thanks' | translate }}</h3>
                  <p>{{ 'inv.rsvp_success_msg' | translate }}</p>
                </div>
              }

              <!-- Live Wishes Showcase -->
              <div class="wishes-mini-board">
                <h3 class="wishes-board-title"><i class="fa-solid fa-heart text-red"></i> {{ 'inv.recent_wishes' | translate }}</h3>
                <div class="wishes-cards-stack">
                  @for (wish of recentWishes(); track $index) {
                    <div class="mini-wish-item">
                      <div class="m-top">
                        <strong class="m-guest">{{ wish.title ? wish.title + ' ' : '' }}{{ wish.name }}</strong>
                        <span class="m-status">{{ wish.rsvp === 'no' ? ('inv.rsvp_not_attending' | translate) : ('inv.rsvp_attending' | translate) }}</span>
                      </div>
                      <p class="m-note">"{{ wish.note || 'សូមជូនពរឱ្យមានសុភមង្គល!' }}"</p>
                    </div>
                  }
                </div>
              </div>
            </section>

            <!-- FOOTER -->
            <footer class="invitation-footer">
              <div class="footer-center">
                <p class="footer-credit">{{ 'inv.footer_credit' | translate }}</p>
                <div class="footer-logos">
                  <img src="assets/images/hl-logo.png" alt="HL Logo" class="brand-logo" />
                  <i class="fa-solid fa-xmark"></i>
                  <img src="assets/images/heng-logo.png" alt="Heng Logo" class="brand-logo" />
                </div>
                <div class="footer-social-links">
                  <a href="https://t.me/iamhengofficial" target="_blank" aria-label="Telegram"><i class="fa-brands fa-telegram"></i></a>
                  <a href="https://web.facebook.com/iamhengofficial" target="_blank" aria-label="Facebook"><i class="fa-brands fa-facebook-f"></i></a>
                  <a href="https://www.tiktok.com/@iamhengofficial" target="_blank" aria-label="TikTok"><i class="fa-brands fa-tiktok"></i></a>
                  <a href="https://www.instagram.com/iamhengofficial/" target="_blank" aria-label="Instagram"><i class="fa-brands fa-instagram"></i></a>
                </div>
                <div class="kbach-footer">
                  <img src="assets/images/underline-kbach-khmer-04.png" alt="ក្បាច់ខ្មែរ" />
                </div>
              </div>
            </footer>
          </div>
        }

        <!-- BOTTOM STICKY NAVIGATION (Mobile) -->
        @if (isLetterOpen()) {
          <div class="bottom-sticky-nav no-print">
            <a href="#home" class="b-nav-item">
              <i class="fa-solid fa-house"></i>
              <span>{{ 'inv.nav_home' | translate }}</span>
            </a>
            <a href="#agenda" class="b-nav-item">
              <i class="fa-regular fa-clock"></i>
              <span>{{ 'inv.nav_agenda' | translate }}</span>
            </a>
            <a href="#location" class="b-nav-item">
              <i class="fa-solid fa-map-location-dot"></i>
              <span>{{ 'inv.nav_location' | translate }}</span>
            </a>
            <a href="#khqr" class="b-nav-item">
              <i class="fa-solid fa-qrcode"></i>
              <span>{{ 'inv.nav_khqr' | translate }}</span>
            </a>
            <a href="#rsvp" class="b-nav-item">
              <i class="fa-solid fa-envelope-open-text"></i>
              <span>{{ 'inv.nav_rsvp' | translate }}</span>
            </a>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .invitation-wrapper {
      position: relative;
      min-height: 100vh;
      background: #1a080d;
      color: #f8fafc;
      overflow-x: hidden;
      padding-bottom: 60px;
    }

    /* Video Ambient Background */
    .bg-video-container {
      position: fixed;
      inset: 0;
      z-index: 0;
      overflow: hidden;
    }

    .bg-video {
      width: 100%;
      height: 100%;
      object-fit: cover;
      opacity: 0.35;
    }

    .bg-overlay {
      position: absolute;
      inset: 0;
      background: radial-gradient(circle at center, rgba(56, 7, 16, 0.45) 0%, rgba(18, 5, 8, 0.85) 100%);
    }

    /* Floating Buttons */
    .lang-floating-btn {
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 95;
      height: 38px;
      padding: 0 14px;
      border-radius: 999px;
      background: rgba(30, 10, 16, 0.88);
      border: 1px solid #f5b80f;
      color: #f5b80f;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.82rem;
      font-weight: 700;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4);
      cursor: pointer;
      transition: all 0.2s ease;
      backdrop-filter: blur(8px);
    }
    .lang-floating-btn:hover {
      transform: scale(1.05);
      background: rgba(245, 184, 15, 0.25);
    }

    .music-toggle-btn {
      position: fixed;
      top: 68px;
      right: 20px;
      z-index: 90;
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: rgba(245, 184, 15, 0.9);
      color: #380710;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.1rem;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4);
      transition: transform 0.2s ease;
    }
    .music-toggle-btn:hover { transform: scale(1.1); }

    .scroll-floating-btn {
      position: fixed;
      bottom: 80px;
      right: 20px;
      z-index: 90;
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: rgba(30, 10, 16, 0.85);
      border: 1px solid #f5b80f;
      color: #f5b80f;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.1rem;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4);
    }

    /* Intro Video Overlay */
    .intro-video-overlay {
      position: fixed;
      inset: 0;
      z-index: 200;
      background: #000000;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .skip-btn {
      position: absolute;
      top: 24px;
      right: 24px;
      z-index: 210;
      background: rgba(245, 184, 15, 0.9);
      color: #380710;
      padding: 8px 18px;
      border-radius: 999px;
      font-weight: 700;
      font-size: 0.9rem;
    }

    .intro-video-player {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }

    /* Main Container */
    .invitation-main-container {
      position: relative;
      z-index: 10;
      max-width: 640px;
      margin: 0 auto;
      padding: 20px 16px 100px;
    }

    /* Cover Section */
    .cover-section {
      min-height: 80vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      gap: 28px;
      padding: 40px 16px;
      animation: fadeIn 0.8s ease;
    }

    .ceremony-main-title {
      font-family: var(--font-muol);
      font-size: 1.85rem;
      color: #f5b80f;
      text-shadow: 0 2px 8px rgba(0, 0, 0, 0.8);
      line-height: 1.4;
    }

    .ceremony-kbach img {
      max-width: 220px;
      margin: 8px auto 14px;
      display: block;
    }

    .couple-names-img {
      max-width: 260px;
      filter: drop-shadow(0 4px 10px rgba(0,0,0,0.6));
    }

    .guest-invitation-box {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
    }

    .invite-label {
      font-family: var(--font-muol);
      font-size: 1.25rem;
      color: #fde68a;
    }

    .guest-name-frame {
      position: relative;
      padding: 18px 36px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    .frame-decor {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: fill;
      pointer-events: none;
    }

    .guest-honor-name {
      position: relative;
      z-index: 2;
      font-family: var(--font-muol);
      color: #f5b80f;
      font-size: 1.35rem;
      text-shadow: 0 1px 4px rgba(0,0,0,0.9);
    }

    .btn-open-letter {
      background: linear-gradient(135deg, #f5b80f 0%, #b45309 100%);
      color: #380710;
      font-weight: 700;
      font-size: 1.1rem;
      padding: 14px 32px;
      border-radius: 999px;
      box-shadow: 0 6px 24px rgba(245, 184, 15, 0.5);
      display: inline-flex;
      align-items: center;
      gap: 10px;
      transition: all 0.25s ease;
    }
    .btn-open-letter:hover {
      transform: translateY(-3px) scale(1.03);
      box-shadow: 0 10px 30px rgba(245, 184, 15, 0.7);
    }

    /* Section Cards */
    .section-card {
      background: rgba(38, 10, 18, 0.92);
      border: 1.5px solid rgba(245, 184, 15, 0.35);
      border-radius: var(--radius-lg);
      padding: 28px 22px;
      margin-bottom: 24px;
      box-shadow: 0 12px 36px rgba(0, 0, 0, 0.5);
      text-align: center;
    }

    .parents-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin: 24px 0 20px;
    }

    .parents-role {
      font-size: 0.85rem;
      color: #fde68a;
      margin-bottom: 6px;
    }

    .parent-name {
      font-size: 1.05rem;
      font-weight: 700;
      color: #ffffff;
      line-height: 1.5;
    }

    .parent-name .title {
      font-size: 0.85rem;
      color: #cbd5e1;
      font-weight: 400;
      margin-right: 4px;
    }

    .invite-phrase-box {
      margin: 20px 0;
    }

    .invite-phrase-title {
      font-family: var(--font-muol);
      color: #f5b80f;
      font-size: 1.15rem;
    }

    .phrase-text {
      font-size: 0.95rem;
      color: #f1f5f9;
      line-height: 1.8;
      margin-top: 8px;
    }

    .couple-row {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 16px;
      margin: 26px 0;
    }

    .role-tag {
      font-size: 0.8rem;
      color: #fde68a;
      display: block;
    }

    .person-name {
      font-family: var(--font-muol);
      font-size: 1.5rem;
      color: #f5b80f;
      text-shadow: 0 2px 4px rgba(0,0,0,0.6);
    }

    .rings-img {
      max-width: 90px;
    }

    /* Date Banner */
    .ceremony-date-banner {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 18px;
      margin: 20px 0;
      border-top: 1px solid rgba(245, 184, 15, 0.25);
      border-bottom: 1px solid rgba(245, 184, 15, 0.25);
      padding: 16px 0;
    }

    .date-side-text {
      font-family: var(--font-muol);
      color: #fde68a;
      font-size: 0.95rem;
    }

    .date-center-highlight {
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    .date-center-highlight .month, .date-center-highlight .year {
      font-size: 0.85rem;
      color: #fde68a;
      font-weight: 700;
    }

    .date-center-highlight .day {
      font-family: var(--font-muol);
      font-size: 2.2rem;
      color: #f5b80f;
      line-height: 1;
    }

    .lunar-date-box {
      font-size: 0.9rem;
      color: #e2e8f0;
      line-height: 1.7;
      margin-bottom: 20px;
    }

    .calendar-btn-row {
      display: flex;
      justify-content: center;
    }

    .btn-calendar {
      background: rgba(245, 184, 15, 0.15);
      border: 1.5px solid #f5b80f;
      color: #f5b80f;
      padding: 10px 24px;
      border-radius: 999px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }
    .btn-calendar:hover {
      background: rgba(245, 184, 15, 0.3);
    }

    /* Countdown */
    .countdown-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
      margin-top: 16px;
    }

    .countdown-card {
      background: rgba(0, 0, 0, 0.35);
      border: 1px solid rgba(245, 184, 15, 0.3);
      border-radius: 12px;
      padding: 12px 6px;
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    .countdown-number {
      font-family: var(--font-muol);
      font-size: 1.8rem;
      color: #f5b80f;
    }

    .countdown-label {
      font-size: 0.8rem;
      color: #cbd5e1;
    }

    /* Agenda */
    .agenda-items-container {
      display: flex;
      flex-direction: column;
      gap: 14px;
      text-align: left;
      margin-top: 16px;
    }

    .agenda-item {
      display: flex;
      align-items: center;
      gap: 16px;
      background: rgba(0, 0, 0, 0.25);
      border: 1px solid rgba(245, 184, 15, 0.2);
      padding: 12px 16px;
      border-radius: 12px;
    }

    .agenda-time-icon {
      width: 42px;
      height: 42px;
      border-radius: 50%;
      background: rgba(245, 184, 15, 0.2);
      color: #f5b80f;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.1rem;
      flex-shrink: 0;
    }

    .agenda-time-label {
      font-weight: 700;
      color: #fde68a;
      font-size: 0.95rem;
    }

    .agenda-desc {
      font-size: 0.88rem;
      color: #e2e8f0;
    }

    /* Location */
    .location-details {
      display: flex;
      flex-direction: column;
      gap: 14px;
      align-items: center;
    }

    .location-text {
      font-size: 0.95rem;
      color: #f1f5f9;
    }

    .location-image-box {
      width: 100%;
      border-radius: 12px;
      overflow: hidden;
      border: 1px solid rgba(245, 184, 15, 0.3);
    }

    .map-preview-img {
      width: 100%;
      height: auto;
      display: block;
    }

    .map-link-btn {
      padding: 12px 28px;
      border-radius: 999px;
      font-size: 1rem;
    }

    /* KHQR */
    .khqr-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
    }

    .khqr-currency-switch {
      display: flex;
      background: rgba(0, 0, 0, 0.4);
      padding: 4px;
      border-radius: 999px;
      border: 1px solid rgba(245, 184, 15, 0.3);
    }

    .currency-btn {
      padding: 8px 24px;
      border-radius: 999px;
      font-size: 0.95rem;
      font-weight: 700;
      color: #cbd5e1;
      transition: all 0.2s ease;
    }

    .currency-btn.active {
      background: var(--gold-gradient);
      color: #380710;
      box-shadow: 0 2px 10px rgba(245, 184, 15, 0.4);
    }

    .khqr-image-wrapper {
      background: #ffffff;
      padding: 12px;
      border-radius: 16px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
    }

    .khqr-scan-img {
      width: 200px;
      height: 200px;
      display: block;
    }

    .khqr-hint {
      font-size: 0.85rem;
      color: #cbd5e1;
    }

    /* RSVP Form */
    .rsvp-form {
      display: flex;
      flex-direction: column;
      gap: 16px;
      text-align: left;
    }

    .form-label {
      font-size: 0.9rem;
      font-weight: 600;
      color: #fde68a;
      margin-bottom: 6px;
      display: block;
    }

    .rsvp-radio-options {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }

    .radio-card {
      background: rgba(0, 0, 0, 0.3);
      border: 1px solid rgba(245, 184, 15, 0.25);
      border-radius: 10px;
      padding: 12px;
      display: flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
      font-size: 0.9rem;
    }

    .radio-card.selected {
      border-color: #f5b80f;
      background: rgba(245, 184, 15, 0.15);
    }

    .form-control {
      width: 100%;
      background: rgba(0, 0, 0, 0.35);
      border: 1px solid rgba(245, 184, 15, 0.3);
      color: #ffffff;
      padding: 10px 14px;
      border-radius: 8px;
      font-size: 0.9rem;
      outline: none;
    }

    .form-control:focus {
      border-color: #f5b80f;
      box-shadow: 0 0 0 3px rgba(245, 184, 15, 0.25);
    }

    .btn-submit-rsvp {
      width: 100%;
      padding: 14px;
      border-radius: 999px;
      font-size: 1.05rem;
    }

    .rsvp-success-card {
      text-align: center;
      padding: 24px;
    }

    .success-icon {
      font-size: 3rem;
      color: #22c55e;
      margin-bottom: 12px;
    }

    .wishes-mini-board {
      margin-top: 28px;
      border-top: 1px solid rgba(245, 184, 15, 0.25);
      padding-top: 20px;
      text-align: left;
    }

    .wishes-board-title {
      font-size: 1.05rem;
      color: #fde68a;
      margin-bottom: 12px;
    }

    .wishes-cards-stack {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .mini-wish-item {
      background: rgba(0, 0, 0, 0.25);
      border: 1px solid rgba(255, 255, 255, 0.1);
      padding: 10px 14px;
      border-radius: 8px;
    }

    .m-top {
      display: flex;
      justify-content: space-between;
      font-size: 0.85rem;
    }

    .m-guest {
      color: #f5b80f;
    }

    .m-status {
      font-size: 0.75rem;
      color: #94a3b8;
    }

    .m-note {
      font-size: 0.85rem;
      color: #e2e8f0;
      margin-top: 4px;
    }

    /* Footer */
    .invitation-footer {
      text-align: center;
      padding: 30px 16px 20px;
    }

    .footer-logos {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
      margin: 14px 0;
    }

    .brand-logo {
      height: 36px;
    }

    .footer-social-links {
      display: flex;
      justify-content: center;
      gap: 16px;
      font-size: 1.25rem;
      color: #f5b80f;
      margin: 16px 0;
    }

    .kbach-footer img {
      max-width: 140px;
    }

    /* Bottom Sticky Nav */
    .bottom-sticky-nav {
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      z-index: 95;
      background: rgba(30, 8, 14, 0.98);
      border-top: 1.5px solid rgba(245, 184, 15, 0.35);
      backdrop-filter: blur(10px);
      display: flex;
      justify-content: space-around;
      padding: 8px 4px 10px;
    }

    .b-nav-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      color: #cbd5e1;
      font-size: 0.72rem;
      text-decoration: none;
    }

    .b-nav-item i {
      font-size: 1rem;
      color: #f5b80f;
    }

    .b-nav-item:hover, .b-nav-item:active {
      color: #f5b80f;
    }

    .section-heading-box {
      margin-bottom: 20px;
    }

    .section-heading {
      font-family: var(--font-muol);
      color: #f5b80f;
      font-size: 1.35rem;
    }

    .kbach-divider img {
      max-width: 180px;
      margin: 6px auto 0;
      display: block;
    }

    /* Template Theme Overrides */
    .invitation-wrapper.theme-floral-romance {
      --primary-burgundy: #2e0817;
      --secondary-burgundy: #4a0f26;
      --gold-accent: #f472b6;
      --gold-light: #fbcfe8;
      --gold-gradient: linear-gradient(135deg, #f472b6 0%, #be185d 100%);
    }

    .invitation-wrapper.theme-modern-luxury {
      --primary-burgundy: #031c13;
      --secondary-burgundy: #063c29;
      --gold-accent: #34d399;
      --gold-light: #a7f3d0;
      --gold-gradient: linear-gradient(135deg, #34d399 0%, #059669 100%);
    }

    .invitation-wrapper.theme-angkor-celestial {
      --primary-burgundy: #261504;
      --secondary-burgundy: #422507;
      --gold-accent: #fbbf24;
      --gold-light: #fef3c7;
      --gold-gradient: linear-gradient(135deg, #f59e0b 0%, #b45309 100%);
    }

    .invitation-wrapper.theme-diamond-elegance {
      --primary-burgundy: #061c2d;
      --secondary-burgundy: #0a314f;
      --gold-accent: #38bdf8;
      --gold-light: #bae6fd;
      --gold-gradient: linear-gradient(135deg, #38bdf8 0%, #0284c7 100%);
    }

    .couple-art-custom {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 14px;
      font-family: var(--font-muol);
      font-size: 1.8rem;
      color: #ffffff;
      padding: 14px;
      text-shadow: 0 0 16px rgba(245, 184, 15, 0.6);
    }

    .couple-art-custom .c-and {
      color: #f5b80f;
      font-size: 1.5rem;
    }

    @media (max-width: 640px) {
      .invitation-main-container {
        padding: 14px 12px 90px;
      }
      .lang-floating-btn {
        top: 12px;
        right: 12px;
        padding: 5px 10px;
        font-size: 0.75rem;
      }
      .music-toggle-btn {
        top: 52px;
        right: 12px;
        width: 38px;
        height: 38px;
        font-size: 0.95rem;
      }
      .scroll-floating-btn {
        bottom: 68px;
        right: 12px;
        width: 38px;
        height: 38px;
        font-size: 0.95rem;
      }
      .section-card {
        padding: 22px 16px;
        border-radius: 14px;
        margin-bottom: 20px;
      }
      .ceremony-main-title {
        font-size: 1.45rem;
      }
      .couple-art-custom {
        font-size: 1.4rem;
        gap: 10px;
      }
      .couple-art-custom .c-and {
        font-size: 1.2rem;
      }
      .couple-names-img {
        max-width: 220px;
      }
      .guest-honor-name {
        font-size: 1.2rem;
      }
    }

    @media (max-width: 480px) {
      .parents-grid {
        grid-template-columns: 1fr;
        gap: 16px;
      }
      .couple-row {
        flex-direction: column;
        gap: 10px;
      }
      .rings-img {
        max-width: 60px;
      }
      .person-name {
        font-size: 1.3rem;
      }
      .ceremony-date-banner {
        gap: 10px;
        padding: 12px 0;
      }
      .date-side-text {
        font-size: 0.82rem;
      }
      .date-center-highlight .day {
        font-size: 1.8rem;
      }
      .countdown-grid {
        gap: 6px;
      }
      .countdown-card {
        padding: 8px 2px;
      }
      .countdown-number {
        font-size: 1.35rem;
      }
      .countdown-label {
        font-size: 0.7rem;
      }
      .rsvp-radio-options {
        grid-template-columns: 1fr;
      }
      .khqr-scan-img {
        width: 180px;
        height: 180px;
      }
      .btn-open-letter {
        padding: 12px 24px;
        font-size: 0.98rem;
      }
    }

    @media (max-width: 380px) {
      .ceremony-main-title {
        font-size: 1.25rem;
      }
      .guest-honor-name {
        font-size: 1.05rem;
      }
      .guest-name-frame {
        padding: 14px 24px;
      }
      .khqr-scan-img {
        width: 160px;
        height: 160px;
      }
    }
  `]
})
export class InvitationComponent implements OnInit, OnDestroy {
  @ViewChild('bgMusic') bgMusicRef?: ElementRef<HTMLAudioElement>;
  @ViewChild('introVideoElement') introVideoRef?: ElementRef<HTMLVideoElement>;

  private readonly route = inject(ActivatedRoute);
  private readonly gasApi = inject(GasApiService);
  private readonly qrService = inject(QrGeneratorService);
  private readonly planService = inject(PlanService);
  private readonly templateService = inject(TemplateService);
  readonly translationService = inject(TranslationService);

  readonly routePlanId = signal<string | null>(null);

  readonly plan = computed<EventPlan>(() => {
    const id = this.routePlanId();
    if (id) {
      const found = this.planService.getPlanById(id);
      if (found) return found;
    }
    return this.planService.activePlan();
  });

  readonly isCustomPlan = computed(() => {
    return this.plan().id !== 'plan_hl_engagement_2026';
  });

  readonly currentThemeClass = computed(() => {
    const p = this.plan();
    return this.templateService.getTemplateById(p.templateId)?.themeClass || 'theme-royal-gold';
  });

  readonly agendaItems = computed<CeremonyAgendaItem[]>(() => {
    const p = this.plan();
    if (p.customization?.agendaItems && p.customization.agendaItems.length > 0) {
      return p.customization.agendaItems;
    }
    return [
      { time: '០៨:០០ ព្រឹក', titleKm: 'ជួបជុំភ្ញៀវកិត្តិយស', descKm: 'ជួបជុំហែរជំនូនផ្លែឈើ', icon: 'fa-users' },
      { time: '០៩:០០ ព្រឹក', titleKm: 'ពិធីភ្ជាប់ពាក្យ និងបំពាក់ចិញ្ចៀន', descKm: 'ពិធីផ្លូវការ និងបំពាក់ចិញ្ចៀនមង្គល', icon: 'fa-ring' },
      { time: '១០:០០ ព្រឹក', titleKm: 'ពិធីសំពះផ្ទឹម សែនចងដៃសិរីសួស្តី', descKm: 'ចងអំបោះក្រហម និងប្រសិទ្ធិពរជ័យ', icon: 'fa-hands-praying' },
      { time: '១១:០០ ថ្ងៃត្រង់', titleKm: 'ទទួលភ្ញៀវកិត្តិយសពិសាភោជនាហារ', descKm: 'ពិសារអាហារថ្ងៃត្រង់ និងបញ្ចប់កម្មវិធី', icon: 'fa-utensils' }
    ];
  });

  readonly isLetterOpen = signal<boolean>(false);
  readonly isMusicPlaying = signal<boolean>(false);
  readonly showIntroVideo = signal<boolean>(false);
  readonly isScrolledDown = signal<boolean>(false);
  readonly khqrCurrency = signal<'usd' | 'khr'>('usd');

  // Personalized Guest
  guestId = signal<string | null>(null);
  customGuestName = signal<string | null>(null);
  guestDisplayName = computed(() => this.customGuestName() || this.translationService.t('inv.guest_placeholder'));

  // Countdown Signals
  readonly countdownDays = signal<string>('០០');
  readonly countdownHours = signal<string>('០០');
  readonly countdownMinutes = signal<string>('០០');
  readonly countdownSeconds = signal<string>('០០');
  private countdownInterval: any;

  // RSVP Form
  rsvpAttendance: 'yes' | 'no' = 'yes';
  rsvpPax = '2';
  rsvpMessage = '';
  isSubmittingRSVP = signal<boolean>(false);
  rsvpSubmitted = signal<boolean>(false);

  // Recent Wishes
  recentWishes = signal<GuestWish[]>([]);

  // Khmer Numerals Map
  private readonly khmerDigits = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];

  getDayOfWeek(dateStr?: string): string {
    if (!dateStr) return this.translationService.isKhmer() ? 'ថ្ងៃ អាទិត្យ' : 'Sunday';
    try {
      const daysKm = ['អាទិត្យ', 'ច័ន្ទ', 'អង្គារ', 'ពុធ', 'ព្រហស្បតិ៍', 'សុក្រ', 'សៅរ៍'];
      const daysEn = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const d = new Date(dateStr);
      return this.translationService.isKhmer() ? ('ថ្ងៃ ' + daysKm[d.getDay()]) : daysEn[d.getDay()];
    } catch {
      return this.translationService.isKhmer() ? 'ថ្ងៃ អាទិត្យ' : 'Sunday';
    }
  }

  getMonthKm(dateStr?: string): string {
    if (!dateStr) return this.translationService.isKhmer() ? 'មីនា' : 'March';
    try {
      const monthsKm = ['មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា', 'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ'];
      const monthsEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const d = new Date(dateStr);
      return this.translationService.isKhmer() ? monthsKm[d.getMonth()] : monthsEn[d.getMonth()];
    } catch {
      return this.translationService.isKhmer() ? 'មីនា' : 'March';
    }
  }

  getDayNum(dateStr?: string): string {
    if (!dateStr) return this.translationService.isKhmer() ? '០១' : '01';
    try {
      const d = new Date(dateStr);
      const day = d.getDate();
      return this.translationService.isKhmer() ? this.toKhmerNum(day) : day.toString().padStart(2, '0');
    } catch {
      return this.translationService.isKhmer() ? '០១' : '01';
    }
  }

  getYearKm(dateStr?: string): string {
    if (!dateStr) return this.translationService.isKhmer() ? '២០២៦' : '2026';
    try {
      const d = new Date(dateStr);
      const year = d.getFullYear().toString();
      return this.translationService.isKhmer()
        ? year.split('').map(c => this.khmerDigits[parseInt(c, 10)] || c).join('')
        : year;
    } catch {
      return this.translationService.isKhmer() ? '២០២៦' : '2026';
    }
  }

  ngOnInit(): void {
    // Detect route params :id
    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) this.routePlanId.set(id);
    });

    // Detect ?planId=... and ?gid=...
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

    // 2. Start Countdown
    this.startCountdown();

    // 3. Load Recent Wishes
    this.loadRecentWishes();

    // 4. Scroll tracking
    if (typeof window !== 'undefined') {
      window.addEventListener('scroll', this.onWindowScroll);
    }
  }

  ngOnDestroy(): void {
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('scroll', this.onWindowScroll);
    }
  }

  private onWindowScroll = () => {
    if (typeof window !== 'undefined') {
      this.isScrolledDown.set(window.scrollY > 400);
    }
  };

  async loadGuestInfo(gid: string): Promise<void> {
    const guest = await this.gasApi.getGuest(gid);
    if (guest) {
      this.customGuestName.set(this.qrService.getFullName(guest));
    }
  }

  async loadRecentWishes(): Promise<void> {
    const wishes = await this.gasApi.getAllMessages();
    this.recentWishes.set(wishes.slice(0, 5));
  }

  openInvitationLetter(): void {
    this.isLetterOpen.set(true);
    this.playMusic();
  }

  toggleMusic(): void {
    const audio = this.bgMusicRef?.nativeElement;
    if (!audio) return;
    if (audio.paused) {
      this.playMusic();
    } else {
      audio.pause();
      this.isMusicPlaying.set(false);
    }
  }

  playMusic(): void {
    const audio = this.bgMusicRef?.nativeElement;
    if (audio) {
      audio.play().then(() => {
        this.isMusicPlaying.set(true);
      }).catch(e => console.log('Audio autoplay prevented', e));
    }
  }

  skipIntroVideo(): void {
    this.showIntroVideo.set(false);
    this.isLetterOpen.set(true);
    this.playMusic();
  }

  handleScrollToggle(): void {
    if (typeof window !== 'undefined') {
      if (this.isScrolledDown()) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        window.scrollBy({ top: window.innerHeight * 0.8, behavior: 'smooth' });
      }
    }
  }

  setKhqrCurrency(currency: 'usd' | 'khr'): void {
    this.khqrCurrency.set(currency);
  }

  addToGoogleCalendar(): void {
    const title = encodeURIComponent('សិរីមង្គលពិធីភ្ជាប់ពាក្យ លឹម ហេង & រី គឹមលី');
    const details = encodeURIComponent(
      'ពិធីសិរីមង្គលភ្ជាប់ពាក្យ លឹម ហេង & រី គឹមលី\n\n' +
      'ទីតាំង៖ ភូមិអន្លង់ពីរ ឃុំត្រពាំងធំ ស្រុកប្រាសាទបាគង ខេត្តសៀមរាប'
    );
    const location = encodeURIComponent('ផ្ទះពុកក្មេក បាគង សៀមរាប, Prasat Bakong, Cambodia');
    const start = '20260301T010000Z'; // 08:00 AM UTC+7
    const end = '20260301T050000Z';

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
        rsvp: this.rsvpAttendance,
        pax: this.rsvpAttendance === 'yes' ? this.rsvpPax : '0',
        note: this.rsvpMessage
      });
      this.rsvpSubmitted.set(true);
      // Reload recent wishes
      await this.loadRecentWishes();
    } finally {
      this.isSubmittingRSVP.set(false);
    }
  }

  private toDisplayNum(num: number): string {
    if (this.translationService.isKhmer()) {
      return this.toKhmerNum(num);
    }
    return num.toString().padStart(2, '0');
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
        this.countdownDays.set(this.toDisplayNum(0));
        this.countdownHours.set(this.toDisplayNum(0));
        this.countdownMinutes.set(this.toDisplayNum(0));
        this.countdownSeconds.set(this.toDisplayNum(0));
        return;
      }
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      this.countdownDays.set(this.toDisplayNum(days));
      this.countdownHours.set(this.toDisplayNum(hours));
      this.countdownMinutes.set(this.toDisplayNum(minutes));
      this.countdownSeconds.set(this.toDisplayNum(seconds));
    };

    update();
    this.countdownInterval = setInterval(update, 1000);
  }
}
