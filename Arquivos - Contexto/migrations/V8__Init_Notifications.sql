-- ============================================================================
-- V8__Init_Notifications.sql
-- VetRemoto — Domínio: Notificações
-- ============================================================================

-- ----------------------------------------------------------------------------
-- ENUMs
-- ----------------------------------------------------------------------------

-- Taxonomia de canal — só cresce (ex.: futuro push notification), nunca
-- renomeia um canal já existente. ENUM adequado.
CREATE TYPE notification_channel AS ENUM ('app', 'sms', 'whatsapp', 'email');

-- ----------------------------------------------------------------------------
-- Tabela: notifications
-- ----------------------------------------------------------------------------

CREATE TABLE notifications (
    id             UUID PRIMARY KEY,
    tenant_id      UUID NOT NULL REFERENCES tenants (id),
    user_id        UUID NOT NULL REFERENCES users (id),
    channel        notification_channel NOT NULL,
    template_code  TEXT NOT NULL,
    payload        JSONB NOT NULL DEFAULT '{}',
    status         VARCHAR(20) NOT NULL DEFAULT 'queued',
    sent_at        TIMESTAMPTZ,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT ck_notifications_status CHECK (status IN ('queued', 'sent', 'failed', 'read'))
);

COMMENT ON COLUMN notifications.status IS
    'VARCHAR+CHECK (não ENUM): status de entrega, tipicamente o campo mais volátil de toda a tabela — muda a cada tentativa de envio/reenvio.';

CREATE INDEX idx_notifications_tenant_id ON notifications (tenant_id);
CREATE INDEX idx_notifications_user_status ON notifications (user_id, status);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_notifications ON notifications
    USING (tenant_id = current_setting('app.current_tenant_id')::uuid);
