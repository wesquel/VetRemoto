import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router } from '@angular/router';
import { TokenService } from '../auth/token.service';
import { UserRole } from '../../shared/models/auth.model';

/**
 * Lê `data.requiredRoles` da rota e compara com as roles do JWT. É só UX
 * (esconder telas que o usuário não deveria nem tentar abrir) — a autorização
 * real é sempre o `@PreAuthorize` do backend; este guard nunca é a última
 * linha de defesa.
 */
export const roleGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const tokenService = inject(TokenService);
  const router = inject(Router);

  const requiredRoles = route.data['requiredRoles'] as UserRole[] | undefined;
  if (!requiredRoles || requiredRoles.length === 0) {
    return true;
  }

  const userRoles = tokenService.getRoles();
  const hasRequiredRole = requiredRoles.some((role) => userRoles.includes(role));

  return hasRequiredRole || router.createUrlTree(['/acesso-negado']);
};
