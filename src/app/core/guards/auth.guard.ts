import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Management pages require a signed-in account. Visitors without one are sent to
 * /auth, with the page they asked for kept in `returnUrl` so login can bring them back.
 *
 * Guest invitation links (`/?gid=…`) are let through to the invitation instead.
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isAuthenticated()) {
    return true;
  }

  const tree = router.parseUrl(state.url);
  const isRoot = tree.root.children['primary'] === undefined;
  if (isRoot && tree.queryParams['gid']) {
    return router.createUrlTree(['/invitation'], { queryParams: tree.queryParams });
  }

  return router.createUrlTree(['/auth'], { queryParams: { returnUrl: state.url } });
};
