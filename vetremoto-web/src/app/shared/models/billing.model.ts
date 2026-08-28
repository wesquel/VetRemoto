export type PlanVisibility = 'available' | 'legacy';
export type InvoiceStatus = 'pending' | 'paid' | 'overdue' | 'cancelled';
export type UsageSnapshotStatus = 'open' | 'closed';
export type ConsumptionReportStatus = 'pending' | 'sent' | 'failed';

/** GET/POST /api/v1/plans, PATCH /api/v1/plans/{id}.
 * GET: platform_admin vê tudo; municipal_admin/municipal_manager só visibility=available. */
export interface PlanResponse {
  id: string;
  name: string;
  min_lives: number;
  max_lives?: number;
  /** Limite opcional de pets (vidas) por tutor — ausente/undefined = sem limite. */
  max_lives_per_tutor?: number;
  base_price: number;
  visibility: PlanVisibility;
  internal_notes?: string;
  created_at: string;
}

export interface CreatePlanRequest {
  name: string;
  min_lives: number;
  max_lives?: number;
  max_lives_per_tutor?: number;
  base_price: number;
  internal_notes?: string;
}

export interface UpdatePlanRequest {
  max_lives?: number;
  max_lives_per_tutor?: number;
  base_price?: number;
  visibility?: PlanVisibility;
  internal_notes?: string;
}

/** GET/POST /api/v1/tenants/{tenantId}/contracts, PATCH .../contracts/current.
 * Trocar de plano é sempre um POST/PATCH novo — nunca edita um contrato existente. */
export interface ContractResponse {
  id: string;
  tenant_id: string;
  plan_id: string;
  contracted_lives: number;
  start_date: string;
  end_date?: string;
  is_current: boolean;
  created_at: string;
}

/** Requer header Idempotency-Key. */
export interface CreateContractRequest {
  plan_id: string;
  contracted_lives: number;
  start_date: string;
}

/**
 * GET /api/v1/tenants/{tenantId}/usage — pode dar 422 "Nenhum snapshot" em
 * ambiente recém-criado (o job diário @Scheduled ainda não rodou).
 */
export interface UsageSnapshotResponse {
  tenant_id: string;
  period: string;
  active_lives_count: number;
  contracted_lives: number;
  amount_due: number;
  status: UsageSnapshotStatus;
  closed_at?: string;
}

export interface InvoiceResponse {
  id: string;
  tenant_id: string;
  amount: number;
  due_date: string;
  status: InvoiceStatus;
  paid_at?: string;
  created_at: string;
}

export interface UpdateInvoiceStatusRequest {
  status: InvoiceStatus;
}

/** GET /api/v1/usage/global — só platform_admin. */
export interface GlobalUsageResponse {
  active_tenants_count: number;
  global_active_lives: number;
  estimated_mrr: number;
  /** Sempre array vazio na versão atual — sem série histórica implementada. Não desenhe gráfico de tendência. */
  history: never[];
}

/** POST /api/v1/tenants/{tenantId}/consumption-reports — síncrono, não é fila real. */
export interface CreateConsumptionReportRequest {
  /** É `LocalDate` no backend — data completa (YYYY-MM-DD), não "YYYY-MM". */
  period: string;
}

export interface ConsumptionReportResponse {
  id: string;
  batch_id: string;
  period: string;
  sent_to_email: string;
  status: ConsumptionReportStatus;
  created_at: string;
}
