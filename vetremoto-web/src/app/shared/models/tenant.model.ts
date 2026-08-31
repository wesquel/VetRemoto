export type TenantStatus = 'onboarding' | 'active' | 'suspended' | 'terminated';

/**
 * GET /api/v1/tenants (resumo) — só `platform_admin`. Alimenta o seletor de
 * município nas telas de billing.
 */
export interface TenantSummaryResponse {
  id: string;
  name: string;
  slug: string;
  status: TenantStatus;
}

/** GET /api/v1/tenants/{id}, resposta de POST/PATCH — visão completa do município. */
export interface TenantResponse {
  id: string;
  name: string;
  slug: string;
  cnpj?: string;
  status: TenantStatus;
  manager_name?: string;
  manager_email?: string;
  created_at: string;
}

/** POST /api/v1/tenants — `slug` só aqui, imutável depois de criado. */
export interface CreateTenantRequest {
  name: string;
  slug: string;
  cnpj?: string;
  manager_name?: string;
  manager_email?: string;
}

/** PATCH /api/v1/tenants/{id} — sem `slug` de propósito. */
export interface UpdateTenantRequest {
  name?: string;
  cnpj?: string;
  status?: TenantStatus;
  manager_name?: string;
  manager_email?: string;
}
