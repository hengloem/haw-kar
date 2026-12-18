import { Routes } from '@angular/router';
import { InvitationComponent } from './features/invitation/invitation.component';

/**
 * Public-only routes for the live guest site (build with `npm run build:public`).
 * Swapped in for app.routes.ts by the "public" build configuration in angular.json,
 * so management pages (guests, budget, gifts, planning, profile…) are not shipped.
 *
 * `/` and `/?gid=…` redirect to `/invitation` (query params are kept), so the app
 * shell renders the invitation full-screen.
 */
export const routes: Routes = [
  { path: 'invitation', component: InvitationComponent },
  { path: 'plans/:id/invitation', component: InvitationComponent },
  { path: '', redirectTo: 'invitation', pathMatch: 'full' },
  { path: '**', redirectTo: 'invitation' }
];
