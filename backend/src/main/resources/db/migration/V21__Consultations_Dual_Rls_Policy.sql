-- ============================================================================
-- V21__Consultations_Dual_Rls_Policy.sql
-- `consultations` passa a ter a politica RLS DUPLA (tenant OU escopo global),
-- igual `user_roles`/`contracts`/`invoices`/`audit_logs`. Necessario para o job
-- `@Scheduled` StaleVideoMeetingSweeper (roda em `TenantContext.runAsGlobalSystem`,
-- sem contexto de tenant) poder varrer salas de video orfas de todos os tenants.
--
-- Alem do OR de escopo global, troca `current_setting('app.current_tenant_id')`
-- por `current_setting('app.current_tenant_id', true)` (missing_ok): sem o
-- segundo argumento, uma transacao de sistema que nunca seta essa GUC lanca
-- "unrecognized configuration parameter" antes de o OR ser avaliado.
--
-- Requisicao normal de cidadao/veterinario: inalterada — o
-- TenantTransactionInterceptor ja faz `SET LOCAL app.current_tenant_id` e o
-- primeiro termo resolve igual a antes; `app.is_global_scope` fica 'false'.
-- ============================================================================

DROP POLICY tenant_isolation_consultations ON consultations;

CREATE POLICY tenant_or_global_scope_consultations ON consultations
    USING (
        tenant_id = current_setting('app.current_tenant_id', true)::uuid
        OR current_setting('app.is_global_scope', true) = 'true'
    );
