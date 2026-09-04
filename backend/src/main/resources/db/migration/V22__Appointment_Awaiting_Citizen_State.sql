-- ============================================================================
-- V22__Appointment_Awaiting_Citizen_State.sql
--
-- Fila de atendimento em (quase) tempo real. Adiciona o estado intermediario
-- `awaiting_citizen` ("o veterinario chamou, aguardando o cidadao entrar no
-- video") entre `queued` e `in_progress`, e a coluna `called_at` que marca o
-- instante da chamada — base do countdown de 60s no front e do corte do
-- `QueueCallTimeoutSweeper` (que, apos o limite, transiciona para `no_show`).
--
-- Tambem troca a policy RLS de `appointments` pela versao DUPLA (tenant OU
-- escopo global), igual `consultations` (V21): sem isso o sweeper `@Scheduled`,
-- que roda em `TenantContext.runAsGlobalSystem` sem GUC de tenant, quebraria em
-- `current_setting('app.current_tenant_id')` antes de qualquer varredura.
-- ============================================================================

-- 1. Novo valor no CHECK de status (VARCHAR + CHECK, nao ENUM nativo — ver V2).
ALTER TABLE appointments DROP CONSTRAINT ck_appointments_status;
ALTER TABLE appointments ADD CONSTRAINT ck_appointments_status CHECK (
    status IN ('queued', 'awaiting_citizen', 'scheduled', 'in_progress', 'completed', 'cancelled', 'no_show')
);

-- 2. Instante em que o veterinario chamou o cidadao (NULL fora de awaiting_citizen).
ALTER TABLE appointments ADD COLUMN called_at TIMESTAMPTZ;
COMMENT ON COLUMN appointments.called_at IS 'Quando o vet chamou o cidadao (status=awaiting_citizen). Base do timeout de 60s.';

-- 3. Indice parcial pro sweeper varrer so as chamadas em aberto.
CREATE INDEX idx_appointments_awaiting_called_at
    ON appointments (called_at)
    WHERE status = 'awaiting_citizen';

-- 4. Policy RLS dupla (tenant OU escopo global) — mesmo racional/forma da V21.
DROP POLICY tenant_isolation_appointments ON appointments;

CREATE POLICY tenant_or_global_scope_appointments ON appointments
    USING (
        tenant_id = current_setting('app.current_tenant_id', true)::uuid
        OR current_setting('app.is_global_scope', true) = 'true'
    );
