import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

/**
 * Attaches the JWT to every outgoing request and converts API errors into
 * a friendly message. A 401 clears the session and returns to the login page.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const toast = inject(ToastService);

  const token = auth.getToken();
  const authReq = token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      let message = 'Something went wrong. Please try again.';

      if (error.status === 0) {
        message = 'Cannot reach the server. Is the API running?';
      } else if (error.error?.errors?.length) {
        message = error.error.errors.map((e: { message: string }) => e.message).join(' • ');
      } else if (error.error?.message) {
        message = error.error.message;
      }

      if (error.status === 401) {
        // Avoid a redirect loop on the login/register calls themselves.
        if (!req.url.includes('/auth/login') && !req.url.includes('/auth/register')) {
          auth.logout();
        }
      }

      if (error.status !== 401 || req.url.includes('/auth/')) {
        toast.error(message);
      }

      return throwError(() => ({ ...error, friendlyMessage: message }));
    })
  );
};
