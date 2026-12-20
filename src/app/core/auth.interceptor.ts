import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthStore } from '../store/auth.store';

const isPublic = (url: string) => /\/auth\/(login|refresh)$/.test(url);
const isLogout = (url: string) => /\/auth\/logout$/.test(url);

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthStore);
  if (isPublic(req.url)) return next(req);

  const attach = (token: string | null) =>
    token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(attach(auth.accessToken())).pipe(
    catchError((err: unknown) => {
      const expired =
        err instanceof HttpErrorResponse &&
        err.status === 401 &&
        !isLogout(req.url) &&
        !!auth.refreshToken();

      if (!expired) return throwError(() => err);

      return auth.refresh().pipe(
        catchError((e) => {
          auth.logout();
          return throwError(() => e);
        }),
        switchMap((token) => next(attach(token))),
      );
    }),
  );
};
