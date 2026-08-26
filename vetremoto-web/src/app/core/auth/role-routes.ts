import { UserRole } from '../../shared/models/auth.model';

/**
 * Home de cada papel após login. `coordinator`/`receptionist` não têm tela
 * real ainda (sem backend por trás) — mandados para acesso-negado de propósito.
 */
export const ROLE_ROUTES: Record<UserRole, string> = {
  citizen: '/cidadao/dashboard',
  veterinarian: '/veterinario/dashboard',
  municipal_admin: '/admin/dashboard',
  municipal_manager: '/admin/dashboard',
  platform_admin: '/plataforma/dashboard',
  support: '/plataforma/dashboard',
  auditor: '/plataforma/dashboard',
  coordinator: '/acesso-negado',
  receptionist: '/acesso-negado',
};

/** Primeiro papel da lista que tenha uma rota real define o destino. */
export function resolveRoleHomeRoute(roles: UserRole[]): string {
  const firstKnownRole = roles.find((role) => ROLE_ROUTES[role]);
  return firstKnownRole ? ROLE_ROUTES[firstKnownRole] : '/acesso-negado';
}
