-- ============================================================================
-- V2__Init_Pets_And_Appointments.sql
-- VetRemoto — Domínio: Tutores, Pets & Agendamento
-- ============================================================================

-- ----------------------------------------------------------------------------
-- ENUMs
-- ----------------------------------------------------------------------------

CREATE TYPE pet_species AS ENUM ('dog', 'cat');

CREATE TYPE pet_status AS ENUM ('active', 'inactive');

CREATE TYPE appointment_type AS ENUM ('on_demand', 'scheduled');

CREATE TYPE triage_classification AS ENUM ('routine', 'attention', 'emergency_redirect');

-- ----------------------------------------------------------------------------
-- Tabela: tutors
-- Cidadão tutor de pet(s), vinculado a um registro em users e a um tenant.
-- ----------------------------------------------------------------------------

CREATE TABLE tutors (
    id                 UUID PRIMARY KEY,
    tenant_id          UUID NOT NULL REFERENCES tenants (id),
    user_id            UUID NOT NULL REFERENCES users (id),
    cpf                TEXT,
    phone              TEXT,
    address            TEXT,
    consent_version    TEXT,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT uq_tutors_user_id UNIQUE (user_id)
);

COMMENT ON TABLE tutors IS 'Perfil de tutor de pet, vinculado a um usuário e a um município (tenant).';
COMMENT ON COLUMN tutors.cpf IS 'Coleta opcional/parametrizável por tenant (minimização de dados, LGPD).';

-- ----------------------------------------------------------------------------
-- Tabela: pets
-- ----------------------------------------------------------------------------

CREATE TABLE pets (
    id                    UUID PRIMARY KEY,
    tenant_id             UUID NOT NULL REFERENCES tenants (id),
    tutor_id              UUID NOT NULL REFERENCES tutors (id),
    name                  TEXT NOT NULL,
    species               pet_species NOT NULL,
    breed                 TEXT,
    sex                   TEXT,
    birth_date_approx     DATE,
    weight_kg             NUMERIC(5, 2),
    size                  TEXT,
    microchip             TEXT,
    status                pet_status NOT NULL DEFAULT 'active',
    photo_s3_key          TEXT,
    deduplication_key     TEXT NOT NULL,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE pets IS 'Pets cadastrados por tutores. "Vida ativa" (billing) é calculada a partir de usage_events, não armazenada aqui.';
COMMENT ON COLUMN pets.microchip IS 'Identificador físico único do animal — único GLOBALMENTE (índice abaixo não é escopado por tenant).';
COMMENT ON COLUMN pets.deduplication_key IS 'Hash(tutor_id + nome + espécie + data_nasc_aproximada), usado no fluxo de detecção de possível duplicata.';

-- ----------------------------------------------------------------------------
-- Tabela: appointments
--
-- Regra estrita definida na diretriz de modelagem: "status" é operacional
-- e de alta volatilidade, portanto VARCHAR(20) + CHECK, NÃO ENUM nativo.
-- ----------------------------------------------------------------------------

CREATE TABLE appointments (
    id                       UUID PRIMARY KEY,
    tenant_id                UUID NOT NULL REFERENCES tenants (id),
    pet_id                   UUID NOT NULL REFERENCES pets (id),
    vet_id                   UUID,  -- FK para veterinarians.id será adicionada em migration futura (tabela ainda não existe neste ponto do histórico).
    appointment_type         appointment_type NOT NULL,
    status                   VARCHAR(20) NOT NULL DEFAULT 'queued',
    scheduled_at             TIMESTAMPTZ,
    reason_text              TEXT NOT NULL,
    triage_classification    triage_classification NOT NULL,
    created_at               TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at               TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT ck_appointments_status CHECK (
        status IN ('queued', 'scheduled', 'in_progress', 'completed', 'cancelled', 'no_show')
    ),

    -- Regra de negócio da API: scheduled_at é obrigatório quando
    -- appointment_type = 'scheduled', e deve ser nulo para 'on_demand'.
    -- Reforçada aqui como defesa em profundidade além da validação Bean
    -- Validation na camada de aplicação.
    CONSTRAINT ck_appointments_scheduled_at CHECK (
        (appointment_type = 'scheduled' AND scheduled_at IS NOT NULL)
        OR (appointment_type = 'on_demand' AND scheduled_at IS NULL)
    )
);

COMMENT ON TABLE appointments IS 'Solicitações de atendimento — cobre tanto fila por demanda quanto agenda marcada.';
COMMENT ON COLUMN appointments.status IS 'VARCHAR + CHECK (não ENUM) por ser um campo operacional de alta volatilidade.';
COMMENT ON COLUMN appointments.vet_id IS 'NULL enquanto o atendimento está na fila sem veterinário atribuído.';

-- ----------------------------------------------------------------------------
-- Índices
-- ----------------------------------------------------------------------------

-- tutors
CREATE INDEX idx_tutors_tenant_id ON tutors (tenant_id);
CREATE INDEX idx_tutors_user_id ON tutors (user_id);

-- pets
CREATE INDEX idx_pets_tenant_id ON pets (tenant_id);
CREATE INDEX idx_pets_tutor_id ON pets (tutor_id);

-- Unicidade global de microchip (quando informado) — não escopada por
-- tenant, pois o mesmo animal fisicamente não pode ter dois cadastros
-- com o mesmo chip em municípios diferentes.
CREATE UNIQUE INDEX idx_pets_microchip_unique ON pets (microchip) WHERE microchip IS NOT NULL;

-- Suporte ao fluxo de detecção de possível duplicata, escopado por tenant.
CREATE INDEX idx_pets_tenant_dedup_key ON pets (tenant_id, deduplication_key);

-- appointments
CREATE INDEX idx_appointments_tenant_id ON appointments (tenant_id);
CREATE INDEX idx_appointments_pet_id ON appointments (pet_id);

-- Fila de espera do veterinário (GET /appointments/queue): filtra por
-- tenant + status = 'queued', ordenado por created_at (FIFO).
CREATE INDEX idx_appointments_tenant_status ON appointments (tenant_id, status);

-- Agenda/dashboard do veterinário: atendimentos atribuídos, ordenados
-- por horário agendado.
CREATE INDEX idx_appointments_vet_scheduled ON appointments (vet_id, scheduled_at);
