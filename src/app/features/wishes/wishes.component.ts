import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { GasApiService } from '../../core/services/gas-api.service';
import { TranslatePipe } from '../../core/services/translation.service';
import { GuestWish } from '../../core/models/guest.model';

@Component({
  selector: 'app-wishes',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TranslatePipe],
  template: `
    <div class="wishes-page">
      <div class="wishes-hero">
        <div class="rings-decor">
          <i class="fa-solid fa-heart gold-icon"></i>
        </div>
        <h1 class="page-title">{{ 'wish.title' | translate }}</h1>
        <p class="page-subtitle">{{ 'wish.subtitle' | translate }}</p>
        <div class="cta-row">
          <a routerLink="/" fragment="rsvp" class="btn btn-primary">
            <i class="fa-solid fa-pen-fancy"></i> {{ 'wish.send_btn' | translate }}
          </a>
        </div>
      </div>

      <div class="wishes-container">
        <!-- Search & Count -->
        <div class="wishes-filter-bar">
          <div class="count-badge">
            <i class="fa-solid fa-envelope"></i>
            <span>{{ 'wish.total_label' | translate }} <strong>{{ wishes().length }}</strong> {{ 'wish.unit' | translate }}</span>
          </div>
          <div class="search-box">
            <i class="fa-solid fa-magnifying-glass"></i>
            <input type="text" [(ngModel)]="searchQuery" [placeholder]="'wish.search_ph' | translate" />
          </div>
        </div>

        <!-- Wishes Cards Grid -->
        <div class="wishes-grid">
          @for (wish of filteredWishes(); track $index) {
            <div class="wish-card glass-card">
              <div class="wish-top">
                <div class="avatar-circle">
                  <i class="fa-solid fa-user"></i>
                </div>
                <div class="guest-info">
                  <span class="guest-name">{{ wish.title ? wish.title + ' ' : '' }}{{ wish.name }}</span>
                  <span class="badge" [ngClass]="wish.rsvp === 'no' ? 'badge-danger' : 'badge-success'">
                    <i class="fa-solid" [ngClass]="wish.rsvp === 'no' ? 'fa-circle-xmark' : 'fa-circle-check'"></i>
                    {{ wish.rsvp === 'no' ? ('wish.not_attended' | translate) : ('wish.attended' | translate) }}
                  </span>
                </div>
              </div>

              <div class="wish-divider">
                <img src="assets/images/underline-kbach-khmer-02.png" alt="Khmer pattern divider" />
              </div>

              <div class="wish-message-body">
                <i class="fa-solid fa-quote-left quote-icon"></i>
                <p class="wish-quote">{{ wish.note }}</p>
              </div>

              <div class="wish-footer">
                <span class="wish-time">
                  <i class="fa-regular fa-clock"></i> {{ formatTimestamp(wish.timestamp) }}
                </span>
              </div>
            </div>
          } @empty {
            <div class="empty-wishes glass-card">
              <i class="fa-regular fa-comments"></i>
              <h3>{{ 'wish.empty_title' | translate }}</h3>
              <p>{{ 'wish.empty_desc' | translate }}</p>
              <a routerLink="/" fragment="rsvp" class="btn btn-primary">{{ 'wish.send_now' | translate }}</a>
            </div>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    .wishes-page {
      width: 100%;
      max-width: 1560px;
      margin: 0;
      padding: 24px 32px 64px;
    }

    .wishes-hero {
      text-align: center;
      margin-bottom: 36px;
      position: relative;
    }

    .rings-decor {
      font-size: 2.2rem;
      margin-bottom: 8px;
    }

    .page-title {
      font-size: 2.2rem;
      color: #380710;
      margin-bottom: 6px;
    }

    .page-subtitle {
      color: #64748b;
      font-size: 1rem;
      margin-bottom: 18px;
    }

    .cta-row {
      display: flex;
      justify-content: center;
    }

    .gold-icon {
      color: #f5b80f;
    }

    .wishes-container {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .wishes-filter-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 14px;
      background: #ffffff;
      padding: 14px 20px;
      border-radius: var(--radius-md);
      border: 1px solid #e2e8f0;
    }

    .count-badge {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 0.95rem;
      color: #334155;
    }

    .count-badge i {
      color: #f5b80f;
    }

    .search-box {
      display: flex;
      align-items: center;
      gap: 8px;
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 8px 14px;
      width: 100%;
      max-width: 340px;
    }

    .search-box input {
      border: none;
      background: transparent;
      outline: none;
      width: 100%;
      font-size: 0.9rem;
    }

    /* Grid */
    .wishes-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr));
      gap: 20px;
    }

    .wish-card {
      padding: 22px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      border-radius: var(--radius-md);
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }

    .wish-card:hover {
      transform: translateY(-3px);
      box-shadow: 0 12px 28px rgba(0, 0, 0, 0.09);
    }

    .wish-top {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .avatar-circle {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: rgba(245, 184, 15, 0.15);
      color: #b45309;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.1rem;
      flex-shrink: 0;
    }

    .guest-info {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .guest-name {
      font-size: 1.05rem;
      font-weight: 700;
      color: #0f172a;
    }

    .wish-divider {
      text-align: center;
      opacity: 0.7;
    }

    .wish-divider img {
      max-width: 120px;
      height: auto;
    }

    .wish-message-body {
      flex: 1;
      position: relative;
      padding: 6px 0;
    }

    .quote-icon {
      font-size: 1.2rem;
      color: rgba(245, 184, 15, 0.4);
      margin-bottom: 6px;
    }

    .wish-quote {
      font-size: 0.95rem;
      color: #334155;
      line-height: 1.6;
      font-style: italic;
    }

    .wish-footer {
      border-top: 1px solid #f1f5f9;
      padding-top: 10px;
      display: flex;
      justify-content: flex-end;
    }

    .wish-time {
      font-size: 0.75rem;
      color: #94a3b8;
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .empty-wishes {
      grid-column: 1 / -1;
      text-align: center;
      padding: 60px 20px;
      color: #64748b;
    }

    .empty-wishes i {
      font-size: 3rem;
      color: #cbd5e1;
      margin-bottom: 14px;
    }

    @media (max-width: 640px) {
      .wishes-page {
        padding: 20px 14px 60px;
      }
      .page-title {
        font-size: 1.6rem;
      }
      .wishes-filter-bar {
        flex-direction: column;
        align-items: stretch;
      }
      .search-box {
        max-width: 100%;
      }
    }
  `]
})
export class WishesComponent implements OnInit {
  private readonly gasApi = inject(GasApiService);

  readonly wishes = signal<GuestWish[]>([]);
  searchQuery = '';

  readonly filteredWishes = computed(() => {
    const list = this.wishes();
    const query = this.searchQuery.trim().toLowerCase();
    if (!query) return list;
    return list.filter(w =>
      w.name.toLowerCase().includes(query) ||
      (w.title && w.title.toLowerCase().includes(query)) ||
      (w.note && w.note.toLowerCase().includes(query))
    );
  });

  async ngOnInit(): Promise<void> {
    const data = await this.gasApi.getAllMessages();
    this.wishes.set(data);
  }

  formatTimestamp(ts?: string): string {
    if (!ts) return 'ថ្មីៗនេះ';
    try {
      const d = new Date(ts);
      return d.toLocaleDateString('km-KH', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return ts;
    }
  }
}
