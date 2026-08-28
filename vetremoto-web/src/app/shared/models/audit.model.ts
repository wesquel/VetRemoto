export type AuditAction =
  | 'read_sensitive'
  | 'write'
  | 'soft_delete'
  | 'hard_delete'
  | 'export'
  | 'break_glass';

/** GET /api/v1/audit-logs — só auditor/platform_admin. PAGINAÇÃO POR CURSOR, não page/size.
 * Query params: tenant_id, actor_id, action, resource_type, resource_id, date_from, date_to, cursor. */
export interface AuditLogSummary {
  id: string;
  tenant_id?: string;
  actor_id: string;
  actor_email: string;
  action: AuditAction;
  resource_type: string;
  resource_id: string;
  created_at: string;
}

export interface AuditLogCursorPage {
  data: AuditLogSummary[];
  next_cursor?: string;
}

/** GET /api/v1/audit-logs/{id} */
export interface AuditLogDetailResponse extends AuditLogSummary {
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  justification?: string;
  ip_address?: string;
}

export interface CreateAuditExportRequest {
  tenant_id?: string;
  actor_id?: string;
  action?: AuditAction;
  resource_type?: string;
  date_from?: string;
  date_to?: string;
  format?: 'csv' | 'pdf';
}

/**
 * POST /api/v1/audit-logs/exports devolve 202 com status "pending" na hora —
 * o CSV é gerado em background. GET /api/v1/audit-logs/exports/{id} consulta
 * o progresso (`pending -> processing -> ready|failed`); `file_url` só vem
 * preenchida quando `ready`, `error_message` só quando `failed`.
 */
export interface AuditExportResponse {
  id: string;
  status: 'pending' | 'processing' | 'ready' | 'failed';
  file_url?: string;
  error_message?: string;
  expires_at?: string;
}
