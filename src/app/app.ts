import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterOutlet, NavigationEnd, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { filter } from 'rxjs/operators';
import { SidebarComponent } from './components/sidebar/sidebar.component';
import { PlanService } from './core/services/plan.service';
import { TranslationService } from './core/services/translation.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterModule, RouterOutlet, SidebarComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected title = 'haw-kar';

  private readonly router = inject(Router);
  readonly planService = inject(PlanService);
  readonly translationService = inject(TranslationService);

  readonly activePlan = this.planService.activePlan;
  readonly planId = computed(() => this.activePlan()?.id || 'plan_hl_engagement_2026');

  readonly isInvitationPage = signal<boolean>(false);
  readonly isSidebarMobileOpen = signal<boolean>(false);
  readonly isSidebarCollapsed = signal<boolean>(false);

  constructor() {
    this.updateRouteState(this.router.url);
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event: NavigationEnd) => {
        this.updateRouteState(event.urlAfterRedirects || event.url);
        this.isSidebarMobileOpen.set(false);
      });
  }

  private updateRouteState(url: string): void {
    // Guest-facing screens and the sign-in page render full-screen, without the management sidebar.
    this.isInvitationPage.set(
      url.includes('/invitation') || url.includes('/gift-display') || url.startsWith('/auth') || url.startsWith('/reset-password')
    );
  }

  toggleSidebarMobile(): void {
    this.isSidebarMobileOpen.update(v => !v);
  }

  closeSidebarMobile(): void {
    this.isSidebarMobileOpen.set(false);
  }

  toggleSidebarCollapse(): void {
    this.isSidebarCollapsed.update(v => !v);
  }
}
