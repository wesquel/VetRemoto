-- ============================================================================
-- V5__Init_Veterinarians_And_Consultations.sql
-- VetRemoto — Domínio: Veterinários & Telemedicina (consultas)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- ENUMs
-- ----------------------------------------------------------------------------

-- Taxonomia de canal de telemedicina — cresce (ex.: futuro 'phone'), não
-- é renomeada. ENUM é adequado por este critério.
CREATE TYPE consultation_channel AS ENUM ('video', 'chat', 'audio');

-- ----------------------------------------------------------------------------
-- Tabela: veterinarians
-- ----------------------------------------------------------------------------

CREATE TABLE veterinarians (
    id                    UUID PRIMARY KEY,
    tenant_id             UUID NOT NULL REFERENCES tenants (id),
    user_id               UUID NOT NULL REFERENCES users (id),
    crmv                  TEXT NOT NULL,
    specialties           TEXT[],
    availability_status   VARCHAR(10) NOT NULL DEFAULT 'away',
    created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT uq_veterinarians_user_id UNIQUE (user_id),
    CONSTRAINT ck_veterinarians_availability CHECK (availability_status IN ('available', 'away'))
);

COMMENT ON COLUMN veterinarians.availability_status IS
    'VARCHAR+CHECK (não ENUM): toggle operacional de alta frequência, alterado a cada login/logoff do veterinário — candidato natural a ganhar novos estados (ex. "busy") sem exigir recriação de tipo.';

CREATE INDEX idx_veterinarians_tenant_id ON veterinarians (tenant_id);

ALTER TABLE veterinarians ENABLE ROW LEVEL SECURITY;
ALTER TABLE veterinarians FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_veterinarians ON veterinarians
    USING (tenant_id = current_setting('app.current_tenant_id')::uuid);

-- ----------------------------------------------------------------------------
-- Fechamento de referência pendente desde V2: appointments.vet_id agora
-- pode receber sua FK, já que veterinarians existe a partir desta migration.
-- ----------------------------------------------------------------------------

ALTER TABLE appointments
    ADD CONSTRAINT fk_appointments_vet_id FOREIGN KEY (vet_id) REFERENCES veterinarians (id);

-- ----------------------------------------------------------------------------
-- Tabela: consultations
-- Sessão real de telemedicina vinculada 1:1 a um appointment.
--
-- Nota de design: tenant_id é DENORMALIZADO aqui (o modelo conceitual
-- original só o derivava via appointment_id -> appointments.tenant_id).
-- A denormalização é deliberada: permite RLS direto e index simples nesta
-- tabela, em vez de depender de JOIN para todo controle de acesso —
-- trade-off aceito de espaço mínimo por robustez e performance de leitura.
-- ----------------------------------------------------------------------------

CREATE TABLE consultations (
    id                          UUID PRIMARY KEY,
    tenant_id                   UUID NOT NULL REFERENCES tenants (id),
    appointment_id              UUID NOT NULL REFERENCES appointments (id),
    started_at                  TIMESTAMPTZ,
    ended_at                    TIMESTAMPTZ,
    channel                     consultation_channel NOT NULL DEFAULT 'video',
    connection_fallback_used    BOOLEAN NOT NULL DEFAULT false,
    consent_id                  UUID,  -- FK para consents.id adicionada em V7 (tabela ainda não existe neste ponto).
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT uq_consultations_appointment_id UNIQUE (appointment_id)
);

COMMENT ON COLUMN consultations.connection_fallback_used IS 'true quando o vídeo caiu e a sessão migrou para chat/áudio durante o atendimento.';

CREATE INDEX idx_consultations_tenant_id ON consultations (tenant_id);

ALTER TABLE consultations ENABLE ROW LEVEL SECURITY;
ALTER TABLE consultations FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_consultations ON consultations
    USING (tenant_id = current_setting('app.current_tenant_id')::uuid);
