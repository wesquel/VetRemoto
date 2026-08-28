-- ============================================================================
-- V14__Init_Consultation_Messages.sql
-- VetRemoto — Chat de texto durante a teleconsulta (tutor <-> veterinario)
-- ============================================================================

CREATE TABLE consultation_messages (
    id               UUID PRIMARY KEY,
    tenant_id        UUID NOT NULL REFERENCES tenants (id),
    consultation_id  UUID NOT NULL REFERENCES consultations (id),
    sender_user_id   UUID NOT NULL REFERENCES users (id),
    body             TEXT NOT NULL,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE consultation_messages IS 'Sem updated_at: mensagem enviada e imutavel — nao ha edicao, so novo envio.';

CREATE INDEX idx_consultation_messages_consultation_id ON consultation_messages (consultation_id, created_at ASC);
CREATE INDEX idx_consultation_messages_tenant_id ON consultation_messages (tenant_id);

ALTER TABLE consultation_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE consultation_messages FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_consultation_messages ON consultation_messages
    USING (tenant_id = current_setting('app.current_tenant_id')::uuid);
