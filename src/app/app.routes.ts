import { Routes } from '@angular/router';
import { InvitationComponent } from './features/invitation/invitation.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { BudgetComponent } from './features/budget/budget.component';
import { PlanningComponent } from './features/planning/planning.component';
import { WishesComponent } from './features/wishes/wishes.component';
import { AuthComponent } from './features/auth/auth.component';
import { ProfileComponent } from './features/profile/profile.component';
import { PlansComponent } from './features/plans/plans.component';
import { EventShellComponent } from './features/event-shell/event-shell.component';
import { EventDashboardComponent } from './features/event-dashboard/event-dashboard.component';
import { GiftsComponent } from './features/gifts/gifts.component';
import { GiftDisplayComponent } from './features/gifts/gift-display.component';
import { TemplateEditorComponent } from './features/templates/template-editor.component';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  // 1. Open to everyone: sign-in, and the guest-facing screens invitees open without an account
  { path: 'auth', component: AuthComponent },
  { path: 'reset-password', component: AuthComponent, data: { mode: 'forgot' } },
  // Dedicated Public Invitation for specific plan
  { path: 'plans/:id/invitation', component: InvitationComponent },
  { path: 'invitation', component: InvitationComponent },
  // Guest-facing KHQR screen for a second monitor / projector, controlled from the Gifts Ledger
  { path: 'plans/:id/gift-display', component: GiftDisplayComponent },
  { path: 'gift-display', component: GiftDisplayComponent },

  // 2. Everything else needs a signed-in account (authGuard sends visitors to /auth)
  {
    path: '',
    canActivateChild: [authGuard],
    children: [
      { path: 'profile', component: ProfileComponent },

      // Multi-Event Management Hub (Quota 3 Free Events)
      { path: 'plans', component: PlansComponent },

      // Per-Event Dedicated Shell & Sub-Pages
      {
        path: 'plans/:id',
        component: EventShellComponent,
        children: [
          { path: '', component: EventDashboardComponent },
          { path: 'guests', component: DashboardComponent },
          { path: 'budget', component: BudgetComponent },
          { path: 'gifts', component: GiftsComponent },
          { path: 'planning', component: PlanningComponent },
          { path: 'template', component: TemplateEditorComponent },
          { path: 'wishes', component: WishesComponent }
        ]
      },

      // Backward-Compatible Shortcuts for active plan
      { path: 'dashboard', component: DashboardComponent },
      { path: 'budget', component: BudgetComponent },
      { path: 'gifts', component: GiftsComponent },
      { path: 'planning', component: PlanningComponent },
      { path: 'template', component: TemplateEditorComponent },
      { path: 'wishes', component: WishesComponent },

      // Root entry (defaults to Plans hub; a guest's /?gid=... goes to /invitation, even signed out)
      { path: '', component: PlansComponent, pathMatch: 'full' }
    ]
  },
  { path: '**', redirectTo: '' }
];
