import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { TokenService } from '../auth/token.service';

/** Bloqueia rotas autenticadas quando não há token válido. */
export const authGuard: CanActivateFn = () => {
  const tokenService = inject(TokenService);
  const router = inject(Router);

  if (tokenService.getAccessToken() && !tokenService.isTokenExpired()) {
    return true;
  }

  return router.createUrlTree(['/auth/login']);
};
