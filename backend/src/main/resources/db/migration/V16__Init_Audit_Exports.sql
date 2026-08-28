-- ============================================================================
-- V16__Init_Audit_Exports.sql
-- VetRemoto — Rastreamento de exportacoes assincronas de auditoria
--
-- Antes, POST /audit-logs/exports gerava o CSV inteiro na propria thread da
-- requisicao e sempre devolvia status=ready na hora. Esta tabela guarda o
-- estado da exportacao (pending -> processing -> ready|failed), atualizado
-- por um worker @Async rodando em background — a requisicao so grava a linha
-- inicial e devolve 202 na hora.
-- ============================================================================

CREATE TABLE audit_exports (
    id             UUID PRIMARY KEY,
    tenant_id      UUID REFERENCES tenants (id),  -- NULL = exportacao cross-tenant (platform_admin)
    requested_by   UUID NOT NULL REFERENCES users (id),
    status         TEXT NOT NULL DEFAULT 'pending',
    file_url       TEXT,
    error_message  TEXT,
    completed_at   TIMESTAMPTZ,
    expires_at     TIMESTAMPTZ,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT ck_audit_exports_status CHECK (status IN ('pending', 'processing', 'ready', 'failed'))
);

COMMENT ON TABLE audit_exports IS 'Rastreamento de exportacoes assincronas — status evolui pending -> processing -> ready|failed via worker @Async (ver AuditExportWorker).';

CREATE INDEX idx_audit_exports_tenant_id ON audit_exports (tenant_id);
CREATE INDEX idx_audit_exports_requested_by ON audit_exports (requested_by);

-- Mesma politica dupla (tenant da sessao OU escopo global) de audit_logs —
-- o worker @Async roda via TenantContext.runAsGlobalSystem (sem tenant de
-- requisicao), e platform_admin/auditor podem exportar cross-tenant.
ALTER TABLE audit_exports ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_exports FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_or_global_scope_audit_exports ON audit_exports
    USING (
        tenant_id = current_setting('app.current_tenant_id', true)::uuid
        OR current_setting('app.is_global_scope', true) = 'true'
    );
