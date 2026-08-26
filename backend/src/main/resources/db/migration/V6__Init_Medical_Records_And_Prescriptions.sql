-- ============================================================================
-- V6__Init_Medical_Records_And_Prescriptions.sql
-- VetRemoto — Domínio: Prontuário, Prescrições & Documentos
-- ============================================================================

-- ----------------------------------------------------------------------------
-- ENUMs
-- ----------------------------------------------------------------------------

-- Taxonomia de "dono" de arquivo — só cresce (novos tipos de entidade que
-- passam a ter anexo), nunca renomeia. ENUM adequado.
CREATE TYPE file_owner_type AS ENUM ('pet', 'medical_record', 'prescription', 'consultation', 'consumption_report');

-- ----------------------------------------------------------------------------
-- Tabela: medical_records
-- ----------------------------------------------------------------------------

CREATE TABLE medical_records (
    id                UUID PRIMARY KEY,
    tenant_id         UUID NOT NULL REFERENCES tenants (id),
    pet_id            UUID NOT NULL REFERENCES pets (id),
    consultation_id   UUID NOT NULL REFERENCES consultations (id),
    vet_id            UUID NOT NULL REFERENCES veterinarians (id),
    queixa            TEXT,
    anamnese          TEXT,
    avaliacao         TEXT,
    diagnostico       TEXT,
    conduta           TEXT,
    created_by        UUID NOT NULL REFERENCES users (id),
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT uq_medical_records_consultation_id UNIQUE (consultation_id)
);

COMMENT ON TABLE medical_records IS 'Campos de texto livre (queixa/anamnese/avaliacao/diagnostico/conduta) tratados como dado sensível por precaução — todo SELECT nesta tabela deve gerar audit_logs.action = read_sensitive na camada de aplicação.';

-- Índice que alimenta diretamente a timeline de "Histórico de Pacientes"
-- (mais recente primeiro, por pet).
CREATE INDEX idx_medical_records_pet_created_at ON medical_records (pet_id, created_at DESC);
CREATE INDEX idx_medical_records_tenant_id ON medical_records (tenant_id);
CREATE INDEX idx_medical_records_vet_id ON medical_records (vet_id);

ALTER TABLE medical_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE medical_records FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_medical_records ON medical_records
    USING (tenant_id = current_setting('app.current_tenant_id')::uuid);

-- ----------------------------------------------------------------------------
-- Tabela: files
-- Metadados de qualquer arquivo — o objeto binário fica no S3; aqui só a
-- referência + auditoria de quem subiu.
-- ----------------------------------------------------------------------------

CREATE TABLE files (
    id           UUID PRIMARY KEY,
    tenant_id    UUID NOT NULL REFERENCES tenants (id),
    owner_type   file_owner_type NOT NULL,
    owner_id     UUID NOT NULL,  -- Polimórfico por design: sem FK direta (múltiplos tipos de dono). Integridade garantida na aplicação, não no banco.
    s3_key       TEXT NOT NULL,
    mime_type    TEXT NOT NULL,
    checksum     TEXT NOT NULL,
    uploaded_by  UUID REFERENCES users (id),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE files IS 'Sem updated_at: um arquivo, uma vez enviado, é imutável — nova versão é um novo registro, não um UPDATE.';
COMMENT ON COLUMN files.owner_id IS 'Referência polimórfica (junto com owner_type) — não possui FK de banco, validada na camada de aplicação.';

CREATE INDEX idx_files_tenant_id ON files (tenant_id);
CREATE INDEX idx_files_owner ON files (owner_type, owner_id);

ALTER TABLE files ENABLE ROW LEVEL SECURITY;
ALTER TABLE files FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_files ON files
    USING (tenant_id = current_setting('app.current_tenant_id')::uuid);

-- ----------------------------------------------------------------------------
-- Tabela: prescriptions
--
-- Nota de design: tenant_id é DENORMALIZADO aqui também (mesmo raciocínio
-- de consultations em V5) para permitir RLS direto sem depender de JOIN
-- até medical_records para resolver o tenant.
-- ----------------------------------------------------------------------------

CREATE TABLE prescriptions (
    id                  UUID PRIMARY KEY,
    tenant_id           UUID NOT NULL REFERENCES tenants (id),
    medical_record_id   UUID NOT NULL REFERENCES medical_records (id),
    issued_by           UUID NOT NULL REFERENCES users (id),
    pdf_file_id         UUID REFERENCES files (id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE prescriptions IS 'Sem updated_at: uma prescrição emitida não é editada — reemissão gera um novo registro, preservando o histórico clínico original.';

CREATE INDEX idx_prescriptions_tenant_id ON prescriptions (tenant_id);
CREATE INDEX idx_prescriptions_medical_record_id ON prescriptions (medical_record_id);

ALTER TABLE prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE prescriptions FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_prescriptions ON prescriptions
    USING (tenant_id = current_setting('app.current_tenant_id')::uuid);

-- ----------------------------------------------------------------------------
-- Tabela: prescription_items
--
-- SEM tenant_id e SEM política RLS própria: é uma tabela de linhas de
-- detalhe (medicamento/dosagem/frequência/duração), sempre acessada em
-- conjunto com sua prescription_id pai — que já tem RLS. Adicionar
-- tenant_id aqui só para RLS direto foi avaliado e descartado por não
-- agregar isolamento real (o acesso nunca ocorre sem passar pela
-- prescription pai) e por evitar duplicar uma FK que já existe uma
-- referência acima na cadeia.
-- ----------------------------------------------------------------------------

CREATE TABLE prescription_items (
    id               UUID PRIMARY KEY,
    prescription_id  UUID NOT NULL REFERENCES prescriptions (id) ON DELETE CASCADE,
    medication       TEXT NOT NULL,
    dosage           TEXT,
    frequency        TEXT,
    duration         TEXT,
    sort_order       SMALLINT NOT NULL DEFAULT 0
);

COMMENT ON TABLE prescription_items IS 'Sem created_at/updated_at nem RLS própria: linha de detalhe protegida transitivamente pela RLS de prescriptions via prescription_id.';

CREATE INDEX idx_prescription_items_prescription_id ON prescription_items (prescription_id);
