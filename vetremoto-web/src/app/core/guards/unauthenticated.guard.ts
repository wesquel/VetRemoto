import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { TokenService } from '../auth/token.service';
import { resolveRoleHomeRoute } from '../auth/role-routes';

/** Redireciona usuários já logados para fora de `/auth` (não faz sentido ver a tela de login de novo). */
export const unauthenticatedGuard: CanActivateFn = () => {
  const tokenService = inject(TokenService);
  const router = inject(Router);

  if (!tokenService.getAccessToken() || tokenService.isTokenExpired()) {
    return true;
  }

  return router.createUrlTree([resolveRoleHomeRoute(tokenService.getRoles())]);
};
