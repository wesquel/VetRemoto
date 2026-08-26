-- ============================================================================
-- V7__Init_Consent_And_Lgpd.sql
-- VetRemoto — Domínio: Consentimento & Exercício de Direitos (LGPD)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- ENUMs
-- ----------------------------------------------------------------------------

-- Taxonomia de tipo de consentimento — cresce (novas bases legais/telas de
-- aceite podem surgir), mas um tipo já registrado historicamente nunca é
-- renomeado (quebraria a rastreabilidade jurídica do consentimento já
-- dado). ENUM é o encaixe certo por este critério.
CREATE TYPE consent_type AS ENUM ('terms_of_use', 'privacy_policy', 'video_recording', 'whatsapp_contact');

-- Tipos de solicitação de titular previstos pela LGPD — mesmo raciocínio:
-- cresce se a lei ganhar novas categorias, mas uma categoria já usada não
-- é renomeada.
CREATE TYPE dsr_request_type AS ENUM ('access', 'correction', 'portability', 'elimination');

-- ----------------------------------------------------------------------------
-- Tabela: consents
--
-- Nota de design: não há uma coluna "created_at" separada de
-- "accepted_at" — seriam semanticamente idênticas (o momento em que o
-- consentimento foi criado É o momento em que foi aceito). Manter as
-- duas seria redundância sem ganho; accepted_at cumpre o papel de
-- created_at aqui, com nome mais expressivo para o domínio.
-- ----------------------------------------------------------------------------

CREATE TABLE consents (
    id            UUID PRIMARY KEY,
    tenant_id     UUID NOT NULL REFERENCES tenants (id),
    user_id       UUID NOT NULL REFERENCES users (id),
    consent_type  consent_type NOT NULL,
    version       TEXT NOT NULL,
    accepted_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    ip_address    INET
);

CREATE INDEX idx_consents_tenant_id ON consents (tenant_id);
CREATE INDEX idx_consents_user_id ON consents (user_id, consent_type);

ALTER TABLE consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE consents FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_consents ON consents
    USING (tenant_id = current_setting('app.current_tenant_id')::uuid);

-- ----------------------------------------------------------------------------
-- Fechamento de referência pendente desde V5: consultations.consent_id
-- agora pode receber sua FK, já que consents existe a partir daqui.
-- ----------------------------------------------------------------------------

ALTER TABLE consultations
    ADD CONSTRAINT fk_consultations_consent_id FOREIGN KEY (consent_id) REFERENCES consents (id);

-- ----------------------------------------------------------------------------
-- Tabela: data_subject_requests
-- Fluxo de exercício de direitos do titular (acesso, correção,
-- portabilidade, eliminação).
-- ----------------------------------------------------------------------------

CREATE TABLE data_subject_requests (
    id            UUID PRIMARY KEY,
    tenant_id     UUID NOT NULL REFERENCES tenants (id),
    user_id       UUID NOT NULL REFERENCES users (id),
    request_type  dsr_request_type NOT NULL,
    status        VARCHAR(20) NOT NULL DEFAULT 'pending',
    sla_due_at    TIMESTAMPTZ,
    resolved_at   TIMESTAMPTZ,
    resolved_by   UUID REFERENCES users (id),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT ck_dsr_status CHECK (status IN ('pending', 'in_review', 'completed', 'rejected'))
);

COMMENT ON COLUMN data_subject_requests.status IS
    'VARCHAR+CHECK (não ENUM): fluxo de atendimento ao titular, com risco real de ganhar novos estados intermediários (ex. "aguardando validação de identidade") conforme o processo amadurece.';
COMMENT ON TABLE data_subject_requests IS
    'Uma solicitação de eliminação (elimination) aprovada e concluída é o gatilho de negócio que produz um evento hard_delete em audit_logs — nunca o inverso.';

CREATE INDEX idx_dsr_tenant_id ON data_subject_requests (tenant_id);
CREATE INDEX idx_dsr_user_id ON data_subject_requests (user_id);
CREATE INDEX idx_dsr_status ON data_subject_requests (status);

ALTER TABLE data_subject_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_subject_requests FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_dsr ON data_subject_requests
    USING (tenant_id = current_setting('app.current_tenant_id')::uuid);
