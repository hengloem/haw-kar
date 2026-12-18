import { Component, HostListener, NgZone, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { PlanService } from '../../core/services/plan.service';
import { FirebaseApiService } from '../../core/services/firebase-api.service';
import { environment } from '../../../environments/environment';
import { EventPlan } from '../../core/models/plan.model';
import {
  GiftDisplayLink,
  GiftDisplayState,
  GiftThanksPayload,
  loadGiftDisplayState
} from '../../core/services/gift-display-link';

/**
 * Guest-facing gift screen, meant for a second monitor, TV or projector.
 * It is controlled from the Gifts Ledger (presenter) and shows the KHQR codes,
 * a welcome screen, and a thank-you for each guest as their gift is recorded.
 */
@Component({
  selector: 'app-gift-display',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="display-stage" [class.cursor-hidden]="!controlsVisible()">
      <div class="stage-glow" aria-hidden="true"></div>
      <div class="stage-frame" aria-hidden="true"></div>

      <header class="stage-header">
        <p class="stage-kicker">{{ plan().title || 'សិរីមង្គលអាពាហ៍ពិពាហ៍' }}</p>
        <h1 class="couple-names">
          <span>{{ plan().groomName || 'កូនកំលោះ' }}</span>
          <i class="fa-solid fa-heart couple-heart" aria-hidden="true"></i>
          <span>{{ plan().brideName || 'កូនក្រមុំ' }}</span>
        </h1>
      </header>

      @if (state().screen === 'welcome') {
        <main class="welcome-screen">
          <img class="ornament" src="assets/images/underline-kbach-khmer-01.png" alt="" />
          <h2 class="welcome-title">សូមស្វាគមន៍ភ្ញៀវកិត្តិយស</h2>
          <p class="welcome-sub">Welcome, honoured guests</p>
          @if (plan().date) {
            <p class="welcome-date"><i class="fa-regular fa-calendar"></i> {{ plan().date }}</p>
          }
        </main>
      } @else {
        <main class="qr-screen">
          <h2 class="qr-title">ចងដៃតាមរយៈ KHQR</h2>
          <p class="qr-sub">Scan with any Cambodian banking app</p>

          <div class="qr-cards" [class.single]="state().currency !== 'both'">
            @if (state().currency !== 'KHR') {
              <figure class="qr-card">
                <img [src]="plan().customization.khqrUsdImg || 'assets/images/usd.png'" alt="KHQR ដុល្លារ (USD)" />
                <figcaption><span class="cur-badge usd">$</span> ដុល្លារ · USD</figcaption>
              </figure>
            }
            @if (state().currency !== 'USD') {
              <figure class="qr-card">
                <img [src]="plan().customization.khqrKhrImg || 'assets/images/riel.png'" alt="KHQR រៀល (KHR)" />
                <figcaption><span class="cur-badge khr">៛</span> រៀល · KHR</figcaption>
              </figure>
            }
          </div>

          @if (plan().customization.accountName || plan().customization.bankNumber) {
            <div class="account-line">
              <i class="fa-solid fa-building-columns"></i>
              @if (plan().customization.accountName) {
                <strong>{{ plan().customization.accountName }}</strong>
              }
              @if (plan().customization.bankNumber) {
                <span class="acct-num">{{ plan().customization.bankNumber }}</span>
              }
            </div>
          }
        </main>
      }

      <!-- Thank-you moment, triggered from the ledger when a gift is recorded -->
      @if (thanks(); as t) {
        <div class="thanks-overlay" role="status" aria-live="polite">
          <div class="thanks-card">
            <i class="fa-solid fa-hands-praying thanks-icon" aria-hidden="true"></i>
            <h2 class="thanks-title">សូមអរគុណ</h2>
            <p class="thanks-name">{{ t.guestTitle ? t.guestTitle + ' ' : '' }}{{ t.guestName }}</p>
            @if (state().showAmount && t.amountText) {
              <p class="thanks-amount">{{ t.amountText }}</p>
            }
            <p class="thanks-blessing">សូមទទួលនូវការដឹងគុណដ៏ជ្រាលជ្រៅ ចំពោះការចូលរួម និងចំណងដៃដ៏ថ្លៃថ្លា</p>
          </div>
        </div>
      }

      <!-- Controls appear on mouse move, then hide so the screen stays clean -->
      <div class="stage-controls" [class.visible]="controlsVisible()">
        <button type="button" (click)="toggleFullscreen()">
          <i class="fa-solid" [ngClass]="isFullscreen() ? 'fa-compress' : 'fa-expand'"></i>
          {{ isFullscreen() ? 'ចាកចេញពេញអេក្រង់' : 'ពេញអេក្រង់' }}
        </button>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      position: fixed;
      inset: 0;
      font-family: 'Kantumruy Pro', 'Kantumruy Regular', sans-serif;
      color: #fdf3d4;
      background: #1a050b;
    }

    .display-stage {
      position: relative;
      width: 100%;
      height: 100%;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: clamp(20px, 4vh, 48px) clamp(16px, 4vw, 64px);
      box-sizing: border-box;
      background: radial-gradient(ellipse at 50% 0%, #5a1020 0%, #2a0711 55%, #14030a 100%);
    }

    .display-stage.cursor-hidden { cursor: none; }

    .stage-glow {
      position: absolute;
      inset: 0;
      background: radial-gradient(circle at 50% 45%, rgba(245, 184, 15, 0.14), transparent 60%);
      pointer-events: none;
    }

    .stage-frame {
      position: absolute;
      inset: clamp(10px, 2vh, 22px);
      border: 1.5px solid rgba(245, 184, 15, 0.45);
      border-radius: 18px;
      pointer-events: none;
    }

    .stage-header {
      position: relative;
      text-align: center;
      flex-shrink: 0;
    }

    .stage-kicker {
      margin: 0 0 4px;
      font-size: clamp(14px, 2vh, 20px);
      color: rgba(253, 243, 212, 0.75);
      letter-spacing: 0.5px;
    }

    .couple-names {
      margin: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-wrap: wrap;
      gap: 0.4em;
      font-family: 'Khmer OS Muol Light', serif;
      font-weight: 400;
      font-size: clamp(26px, 5.2vh, 56px);
      line-height: 1.6;
      color: #f5b80f;
      text-shadow: 0 2px 12px rgba(0, 0, 0, 0.5);
    }

    .couple-heart {
      font-size: 0.55em;
      color: #f87171;
    }

    /* ---------- QR screen ---------- */
    .qr-screen,
    .welcome-screen {
      position: relative;
      flex: 1;
      min-height: 0;
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      animation: stage-in 0.5s ease;
    }

    .qr-title {
      margin: 0;
      font-family: 'Khmer OS Muol Light', serif;
      font-weight: 400;
      font-size: clamp(20px, 3.6vh, 38px);
      line-height: 1.7;
      color: #fde68a;
    }

    .qr-sub {
      margin: 0 0 clamp(12px, 2.5vh, 28px);
      font-size: clamp(13px, 1.8vh, 18px);
      color: rgba(253, 243, 212, 0.7);
    }

    .qr-cards {
      display: flex;
      gap: clamp(16px, 4vw, 56px);
      justify-content: center;
      align-items: stretch;
      flex-wrap: wrap;
      max-height: 100%;
    }

    .qr-card {
      margin: 0;
      padding: clamp(10px, 1.6vh, 18px);
      background: #ffffff;
      border-radius: 20px;
      border: 3px solid #f5b80f;
      box-shadow: 0 18px 48px rgba(0, 0, 0, 0.45), 0 0 0 8px rgba(245, 184, 15, 0.15);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
    }

    .qr-card img {
      display: block;
      width: min(52vh, 38vw);
      height: auto;
      max-height: 52vh;
      object-fit: contain;
      border-radius: 12px;
    }

    .qr-cards.single .qr-card img {
      width: min(60vh, 70vw);
      max-height: 60vh;
    }

    .qr-card figcaption {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-weight: 700;
      font-size: clamp(15px, 2.2vh, 22px);
      color: #380710;
    }

    .cur-badge {
      width: 1.6em;
      height: 1.6em;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: #fff;
      font-size: 0.9em;
    }
    .cur-badge.usd { background: #15803d; }
    .cur-badge.khr { background: #b91c1c; }

    .account-line {
      margin-top: clamp(12px, 2.4vh, 26px);
      display: inline-flex;
      align-items: center;
      flex-wrap: wrap;
      justify-content: center;
      gap: 12px;
      padding: 10px 22px;
      border-radius: 999px;
      background: rgba(0, 0, 0, 0.3);
      border: 1px solid rgba(245, 184, 15, 0.5);
      font-size: clamp(15px, 2.2vh, 22px);
    }

    .account-line i { color: #f5b80f; }

    .acct-num {
      font-family: ui-monospace, Menlo, monospace;
      letter-spacing: 2px;
      color: #fde68a;
    }

    /* ---------- Welcome screen ---------- */
    .ornament {
      width: min(420px, 60vw);
      opacity: 0.9;
    }

    .welcome-title {
      margin: clamp(8px, 2vh, 20px) 0 0;
      font-family: 'Khmer OS Muol Light', serif;
      font-weight: 400;
      font-size: clamp(26px, 6vh, 64px);
      line-height: 1.7;
      color: #fde68a;
    }

    .welcome-sub {
      margin: 0;
      font-size: clamp(16px, 2.6vh, 26px);
      color: rgba(253, 243, 212, 0.75);
      letter-spacing: 1px;
    }

    .welcome-date {
      margin-top: clamp(12px, 2.4vh, 26px);
      font-size: clamp(15px, 2.2vh, 22px);
      color: #f5b80f;
    }

    /* ---------- Thank-you overlay ---------- */
    .thanks-overlay {
      position: absolute;
      inset: 0;
      z-index: 5;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      background: rgba(20, 3, 10, 0.78);
      backdrop-filter: blur(6px);
      animation: fade-in 0.35s ease;
    }

    .thanks-card {
      max-width: min(900px, 92vw);
      text-align: center;
      padding: clamp(24px, 5vh, 56px) clamp(24px, 5vw, 72px);
      border-radius: 28px;
      background: linear-gradient(160deg, rgba(90, 16, 32, 0.95), rgba(42, 7, 17, 0.95));
      border: 2px solid #f5b80f;
      box-shadow: 0 24px 80px rgba(0, 0, 0, 0.6), 0 0 60px rgba(245, 184, 15, 0.25);
      animation: card-pop 0.5s cubic-bezier(0.2, 0.9, 0.3, 1.2);
    }

    .thanks-icon {
      font-size: clamp(32px, 6vh, 64px);
      color: #f5b80f;
    }

    .thanks-title {
      margin: clamp(8px, 1.6vh, 16px) 0 0;
      font-family: 'Khmer OS Muol Light', serif;
      font-weight: 400;
      font-size: clamp(30px, 7vh, 76px);
      line-height: 1.6;
      color: #fde68a;
    }

    .thanks-name {
      margin: 4px 0 0;
      font-family: 'Khmer OS Muol Light', serif;
      font-size: clamp(22px, 4.6vh, 48px);
      line-height: 1.7;
      color: #ffffff;
    }

    .thanks-amount {
      margin: 6px 0 0;
      font-size: clamp(20px, 3.6vh, 36px);
      font-weight: 700;
      color: #f5b80f;
    }

    .thanks-blessing {
      margin: clamp(10px, 2vh, 20px) auto 0;
      max-width: 640px;
      font-size: clamp(14px, 2.1vh, 21px);
      line-height: 1.8;
      color: rgba(253, 243, 212, 0.85);
    }

    /* ---------- Controls ---------- */
    .stage-controls {
      position: absolute;
      right: 28px;
      bottom: 28px;
      z-index: 10;
      opacity: 0;
      transform: translateY(8px);
      transition: opacity 0.25s ease, transform 0.25s ease;
      pointer-events: none;
    }

    .stage-controls.visible {
      opacity: 1;
      transform: none;
      pointer-events: auto;
    }

    .stage-controls button {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 10px 16px;
      border-radius: 999px;
      border: 1px solid rgba(245, 184, 15, 0.6);
      background: rgba(0, 0, 0, 0.55);
      color: #fde68a;
      font: inherit;
      cursor: pointer;
    }

    @keyframes stage-in {
      from { opacity: 0; transform: translateY(12px); }
      to { opacity: 1; transform: none; }
    }

    @keyframes fade-in {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    @keyframes card-pop {
      from { opacity: 0; transform: scale(0.9); }
      to { opacity: 1; transform: none; }
    }

    @media (prefers-reduced-motion: reduce) {
      .qr-screen, .welcome-screen, .thanks-overlay, .thanks-card { animation: none; }
    }
  `]
})
export class GiftDisplayComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly planService = inject(PlanService);
  private readonly zone = inject(NgZone);
  private readonly firebaseApi = inject(FirebaseApiService);

  private readonly routePlanId = signal<string | null>(this.route.snapshot.paramMap.get('id'));

  readonly plan = computed<EventPlan>(() => {
    const id = this.routePlanId();
    return (id && this.planService.getPlanById(id)) || this.planService.activePlan();
  });

  /** The plan in the URL; on a fresh device the plan list may still be loading, so key the link on this. */
  private readonly linkPlanId = this.routePlanId() || this.plan().id;

  readonly state = signal<GiftDisplayState>(loadGiftDisplayState(this.linkPlanId));
  readonly thanks = signal<GiftThanksPayload | null>(null);
  readonly controlsVisible = signal<boolean>(true);
  readonly isFullscreen = signal<boolean>(false);

  private link: GiftDisplayLink | null = null;
  private heartbeat: ReturnType<typeof setInterval> | null = null;
  private thanksTimer: ReturnType<typeof setTimeout> | null = null;
  private controlsTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly onUnload = () => this.link?.sayBye();

  ngOnInit(): void {
    document.title = `KHQR · ${this.plan().groomName || ''} & ${this.plan().brideName || ''}`;

    // Firestore lets this screen run on another device (tablet, TV, phone); skipped on a Sheets-only backend.
    const remote = environment.dataBackend === 'sheets' ? null : this.firebaseApi;
    this.link = new GiftDisplayLink(this.linkPlanId, {
      onState: s => this.zone.run(() => this.state.set(s)),
      onThanks: g => this.zone.run(() => this.showThanks(g))
    }, remote);
    // Announce ourselves now and every few seconds, so the ledger shows "connected".
    this.link.sayHello();
    this.heartbeat = setInterval(() => this.link?.sayHello(), 3000);
    window.addEventListener('beforeunload', this.onUnload);
    this.bumpControls();
  }

  ngOnDestroy(): void {
    this.link?.sayBye();
    this.link?.close();
    if (this.heartbeat) clearInterval(this.heartbeat);
    if (this.thanksTimer) clearTimeout(this.thanksTimer);
    if (this.controlsTimer) clearTimeout(this.controlsTimer);
    window.removeEventListener('beforeunload', this.onUnload);
  }

  @HostListener('document:mousemove')
  @HostListener('document:touchstart')
  bumpControls(): void {
    this.controlsVisible.set(true);
    if (this.controlsTimer) clearTimeout(this.controlsTimer);
    this.controlsTimer = setTimeout(() => this.controlsVisible.set(false), 2500);
  }

  @HostListener('document:fullscreenchange')
  onFullscreenChange(): void {
    this.isFullscreen.set(!!document.fullscreenElement);
  }

  toggleFullscreen(): void {
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  }

  private showThanks(gift: GiftThanksPayload): void {
    this.thanks.set(gift);
    if (this.thanksTimer) clearTimeout(this.thanksTimer);
    this.thanksTimer = setTimeout(() => this.thanks.set(null), 8000);
  }
}
