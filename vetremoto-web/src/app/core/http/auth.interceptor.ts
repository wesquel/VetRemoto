import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { TokenService } from '../auth/token.service';

/** Rotas de auth que nunca levam Authorization — ainda não há (ou não precisa de) token nelas. */
const PUBLIC_PATHS = ['/auth/login', '/auth/refresh', '/auth/mfa/verify'];

/** Injeta `Authorization: Bearer <token>` em toda requisição autenticada. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const tokenService = inject(TokenService);

  const isPublic = PUBLIC_PATHS.some((path) => req.url.includes(path));
  const accessToken = tokenService.getAccessToken();

  if (isPublic || !accessToken) {
    return next(req);
  }

  return next(
    req.clone({
      setHeaders: { Authorization: `Bearer ${accessToken}` },
    }),
  );
};
