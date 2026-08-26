import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, catchError, filter, switchMap, take, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';

const REFRESH_URL_FRAGMENT = '/auth/refresh';

// Estado de módulo (compartilhado por todas as chamadas do interceptor, que é
// um singleton por app): garante que N requisições que levam 401 ao mesmo
// tempo disparem UM único POST /auth/refresh, não N — as demais esperam o
// resultado e reenfileiram com o token novo.
let isRefreshing = false;
const refreshedToken$ = new BehaviorSubject<string | null>(null);

/**
 * Captura `401`, chama `POST /auth/refresh` (token rotativo — o backend
 * invalida o antigo no uso), reenfileira a requisição original com o token
 * novo. Se o próprio refresh falhar (refresh token também expirado/revogado),
 * limpa a sessão e navega para `/auth/login`.
 */
export const refreshInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((error: unknown) => {
      const isAuthError = error instanceof HttpErrorResponse && error.status === 401;
      const isRefreshCallItself = req.url.includes(REFRESH_URL_FRAGMENT);

      // Nunca tenta "refrescar o refresh" — evita loop infinito quando o
      // próprio refresh token já está morto.
      if (!isAuthError || isRefreshCallItself) {
        return throwError(() => error);
      }

      if (!isRefreshing) {
        isRefreshing = true;
        refreshedToken$.next(null);

        return authService.refresh().pipe(
          switchMap((data) => {
            isRefreshing = false;
            refreshedToken$.next(data.access_token ?? null);
            return next(cloneWithToken(req, data.access_token));
          }),
          catchError((refreshError: unknown) => {
            isRefreshing = false;
            authService.clearLocalSession();
            router.navigate(['/auth/login']);
            return throwError(() => refreshError);
          }),
        );
      }

      // Já há um refresh em andamento — espera o token novo e reenfileira.
      return refreshedToken$.pipe(
        filter((token): token is string => token !== null),
        take(1),
        switchMap((token) => next(cloneWithToken(req, token))),
      );
    }),
  );
};

function cloneWithToken(req: HttpRequest<unknown>, token?: string): HttpRequest<unknown> {
  return token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
}
