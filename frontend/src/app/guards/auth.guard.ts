import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';
import { Role } from '../models/user.model';

/** Blocks routes for anonymous users. */
export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.hasValidToken() && auth.currentUser()) return true;

  return router.createUrlTree(['/login'], { queryParams: { redirect: state.url } });
};

/** Sends already-logged-in users away from login/register. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.hasValidToken()) return true;
  return router.createUrlTree(['/tasks']);
};

/** Restricts a route to specific roles. Usage: canActivate: [authGuard, roleGuard(['manager'])] */
export const roleGuard =
  (allowed: Role[]): CanActivateFn =>
  () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    const toast = inject(ToastService);

    const role = auth.role();
    if (role && allowed.includes(role)) return true;

    toast.error('You do not have permission to view that page');
    return router.createUrlTree(['/tasks']);
  };
