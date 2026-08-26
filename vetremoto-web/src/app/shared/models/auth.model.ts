/** Papéis reais do seed `V11__Seed_Roles_And_Permissions.sql`. `coordinator`/`receptionist`
 * existem no banco mas sem nenhum endpoint no backend ainda — ver roadmap-frontend.md. */
export type UserRole =
  | 'citizen'
  | 'veterinarian'
  | 'coordinator'
  | 'receptionist'
  | 'municipal_admin'
  | 'municipal_manager'
  | 'platform_admin'
  | 'support'
  | 'auditor';

/** POST /api/v1/auth/login */
export interface LoginRequest {
  email: string;
  password: string;
  /** Omitido para staff de escopo global (platform_admin, support). */
  tenant_slug?: string;
}

/** Resposta 200 (sem MFA) ou 202 (com MFA — nunca acontece no MVP: todo user semeado tem mfa_enabled=false). */
export interface LoginResponse {
  access_token?: string;
  refresh_token?: string;
  token_type?: string;
  expires_in?: number;
  mfa_challenge_id?: string;
  mfa_required?: boolean;
}

/** POST /api/v1/auth/mfa/verify — sempre retorna 422 no MVP atual (MFA não implementado no backend). */
export interface MfaVerifyRequest {
  mfa_challenge_id: string;
  otp_code: string;
}

/** POST /api/v1/auth/refresh e /auth/logout. */
export interface RefreshTokenRequest {
  refresh_token: string;
}

/** GET /api/v1/auth/me */
export interface UserProfileDto {
  id: string;
  full_name: string;
  email: string;
  tenant_id?: string;
  tenant_slug?: string;
  roles: string[];
  mfa_enabled: boolean;
  last_login_at?: string;
}

/** Claims decodificadas do JWT (payload lido sem verificar assinatura — só para UX/roteamento). */
export interface JwtPayload {
  sub: string;
  tenant_id?: string;
  roles?: string[];
  'cognito:groups'?: string[];
  is_global_scope?: boolean;
  exp: number;
  iat: number;
  iss: string;
}
