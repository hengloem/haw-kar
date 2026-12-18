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

export const routes: Routes = [
  // 1. User Authentication & Profile
  { path: 'auth', component: AuthComponent },
  { path: 'profile', component: ProfileComponent },

  // 2. Multi-Event Management Hub (Quota 3 Free Events)
  { path: 'plans', component: PlansComponent },

  // 3. Per-Event Dedicated Shell & Sub-Pages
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
  // Dedicated Public Invitation for specific plan
  { path: 'plans/:id/invitation', component: InvitationComponent },
  // Guest-facing KHQR screen for a second monitor / projector, controlled from the Gifts Ledger
  { path: 'plans/:id/gift-display', component: GiftDisplayComponent },
  { path: 'gift-display', component: GiftDisplayComponent },

  // 4. Backward-Compatible Shortcuts for active plan
  { path: 'invitation', component: InvitationComponent },
  { path: 'dashboard', component: DashboardComponent },
  { path: 'budget', component: BudgetComponent },
  { path: 'gifts', component: GiftsComponent },
  { path: 'planning', component: PlanningComponent },
  { path: 'template', component: TemplateEditorComponent },
  { path: 'wishes', component: WishesComponent },

  // Root entry (defaults to Plans hub, or redirects to /invitation if ?gid=... is present)
  { path: '', component: PlansComponent },
  { path: '**', redirectTo: '' }
];
