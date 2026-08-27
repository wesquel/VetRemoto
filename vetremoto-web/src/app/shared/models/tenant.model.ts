export type TenantStatus = 'onboarding' | 'active' | 'suspended' | 'terminated';

/**
 * GET /api/v1/tenants — só `platform_admin`. Endpoint novo (não fazia parte
 * do contrato original), adicionado pra alimentar o seletor de município nas
 * telas de billing da Fase 4D — não é o CRUD de tenant que o roadmap adia.
 */
export interface TenantSummaryResponse {
  id: string;
  name: string;
  slug: string;
  status: TenantStatus;
}
