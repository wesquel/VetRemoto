import { UserRole } from '../../shared/models/auth.model';

/** Rótulos em pt-BR para cada papel — usado no rodapé do sidenav (`AppLayout`/`UserMenu`) e em `Profile`. */
export const ROLE_LABELS: Record<UserRole, string> = {
  citizen: 'Cidadão',
  veterinarian: 'Veterinário',
  coordinator: 'Coordenador',
  receptionist: 'Recepcionista',
  municipal_admin: 'Administrador Municipal',
  municipal_manager: 'Gestor Municipal',
  platform_admin: 'Administrador da Plataforma',
  support: 'Suporte',
  auditor: 'Auditor',
};

export function roleLabel(role: string): string {
  return ROLE_LABELS[role as UserRole] ?? role;
}
