-- ============================================================================
-- V9__Init_Billing.sql
-- VetRemoto — Domínio: Uso & Billing
--
-- Nuance de multi-tenancy específica deste domínio (espelha a decisão já
-- documentada na especificação OpenAPI do domínio de Billing): o Admin da
-- Plataforma opera em escopo GLOBAL, não em um único tenant. As tabelas
-- desta migration que carregam tenant_id (contracts, usage_events,
-- usage_snapshots_monthly, invoices, consumption_reports) recebem por
-- isso a MESMA política dupla já usada em user_roles (V4): visível se
-- tenant_id bate com a sessão, OU se a sessão tem app.is_global_scope =
-- 'true'. Isso permite que endpoints agregados (ex. GET /usage/global)
-- funcionem sem forçar um tenant_id único por requisição, sem abrir mão
-- do isolamento para os papéis municipal_admin/municipal_manager, que
-- nunca recebem app.is_global_scope = 'true'.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- ENUMs
-- ----------------------------------------------------------------------------

-- Taxonomia de tipo de evento de uso — fechada por natureza (uma vida só
-- pode ser ativada ou inativada), risco de mudança praticamente nulo.
CREATE TYPE usage_event_type AS ENUM ('activated', 'deactivated');

-- ----------------------------------------------------------------------------
-- Tabela: plans
-- Catálogo GLOBAL de planos comerciais (sem tenant_id) — não recebe RLS.
-- ----------------------------------------------------------------------------

CREATE TABLE plans (
    id               UUID PRIMARY KEY,
    name             TEXT NOT NULL,
    min_lives        INTEGER NOT NULL DEFAULT 0,
    max_lives        INTEGER,
    base_price       NUMERIC(12, 2) NOT NULL,
    visibility       VARCHAR(10) NOT NULL DEFAULT 'available',
    internal_notes   TEXT,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT uq_plans_name UNIQUE (name),
    CONSTRAINT ck_plans_visibility CHECK (visibility IN ('available', 'legacy')),
    CONSTRAINT ck_plans_lives_range CHECK (max_lives IS NULL OR max_lives > min_lives)
);

COMMENT ON COLUMN plans.visibility IS
    'VARCHAR+CHECK (não ENUM): embora hoje só existam 2 valores, é um estado de ciclo de vida do plano (ativo -> legado), tratado com a mesma política dos demais campos de status por consistência e por risco real de ganhar um terceiro estado (ex. "draft").';

-- ----------------------------------------------------------------------------
-- Tabela: contracts
-- Vínculo tenant x plano, com vigência. Nunca sofre UPDATE nos campos de
-- negócio (contracted_lives/plan_id) — upgrade/downgrade sempre encerra o
-- contrato vigente e cria um novo. updated_at aqui registra apenas o
-- instante em que um contrato deixou de ser o vigente (is_current
-- alternado para false), não uma edição de conteúdo histórico.
-- ----------------------------------------------------------------------------

CREATE TABLE contracts (
    id                  UUID PRIMARY KEY,
    tenant_id           UUID NOT NULL REFERENCES tenants (id),
    plan_id             UUID NOT NULL REFERENCES plans (id),
    contracted_lives    INTEGER NOT NULL,
    start_date          DATE NOT NULL,
    end_date            DATE,
    is_current          BOOLEAN NOT NULL DEFAULT true,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_contracts_tenant_id ON contracts (tenant_id);

-- Garante um único contrato "vigente" por tenant por vez.
CREATE UNIQUE INDEX idx_contracts_one_current_per_tenant
    ON contracts (tenant_id) WHERE is_current = true;

ALTER TABLE contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE contracts FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_or_global_scope_contracts ON contracts
    USING (
        tenant_id = current_setting('app.current_tenant_id', true)::uuid
        OR current_setting('app.is_global_scope', true) = 'true'
    );

-- ----------------------------------------------------------------------------
-- Tabela: usage_events
-- Ledger de eventos brutos de ativação/inativação de vida — append-only
-- por design (fonte de verdade do billing). Sem updated_at, no mesmo
-- espírito de audit_logs (V10): um evento já registrado não é editado.
-- ----------------------------------------------------------------------------

CREATE TABLE usage_events (
    id           UUID PRIMARY KEY,
    tenant_id    UUID NOT NULL REFERENCES tenants (id),
    pet_id       UUID NOT NULL REFERENCES pets (id),
    event_type   usage_event_type NOT NULL,
    event_date   DATE NOT NULL,
    source       TEXT NOT NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_usage_events_tenant_date ON usage_events (tenant_id, event_date);

ALTER TABLE usage_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_events FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_or_global_scope_usage_events ON usage_events
    USING (
        tenant_id = current_setting('app.current_tenant_id', true)::uuid
        OR current_setting('app.is_global_scope', true) = 'true'
    );

-- ----------------------------------------------------------------------------
-- Tabela: usage_snapshots_monthly
-- Fechamento mensal agregado por tenant.
-- ----------------------------------------------------------------------------

CREATE TABLE usage_snapshots_monthly (
    id                    UUID PRIMARY KEY,
    tenant_id             UUID NOT NULL REFERENCES tenants (id),
    period                DATE NOT NULL,
    active_lives_count    INTEGER NOT NULL,
    contracted_lives      INTEGER NOT NULL,
    amount_due            NUMERIC(12, 2) NOT NULL,
    status                VARCHAR(10) NOT NULL DEFAULT 'open',
    closed_at             TIMESTAMPTZ,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT uq_usage_snapshots_tenant_period UNIQUE (tenant_id, period),
    CONSTRAINT ck_usage_snapshots_status CHECK (status IN ('open', 'closed'))
);

CREATE INDEX idx_usage_snapshots_tenant_id ON usage_snapshots_monthly (tenant_id);

ALTER TABLE usage_snapshots_monthly ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_snapshots_monthly FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_or_global_scope_usage_snapshots ON usage_snapshots_monthly
    USING (
        tenant_id = current_setting('app.current_tenant_id', true)::uuid
        OR current_setting('app.is_global_scope', true) = 'true'
    );

-- ----------------------------------------------------------------------------
-- Tabela: invoices
-- ----------------------------------------------------------------------------

CREATE TABLE invoices (
    id                    UUID PRIMARY KEY,
    tenant_id             UUID NOT NULL REFERENCES tenants (id),
    usage_snapshot_id     UUID NOT NULL REFERENCES usage_snapshots_monthly (id),
    amount                NUMERIC(12, 2) NOT NULL,
    due_date              DATE NOT NULL,
    status                VARCHAR(20) NOT NULL DEFAULT 'pending',
    paid_at               TIMESTAMPTZ,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT ck_invoices_status CHECK (status IN ('pending', 'paid', 'overdue', 'cancelled'))
);

CREATE INDEX idx_invoices_tenant_status ON invoices (tenant_id, status);

ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_or_global_scope_invoices ON invoices
    USING (
        tenant_id = current_setting('app.current_tenant_id', true)::uuid
        OR current_setting('app.is_global_scope', true) = 'true'
    );

-- ----------------------------------------------------------------------------
-- Tabela: consumption_reports
-- Registra o fluxo "Gerar Relatório de Consumo" (1 linha por município
-- por execução). batch_id agrupa todas as linhas geradas por uma mesma
-- chamada (ex.: "gerar para todos os municípios de julho/2026").
-- ----------------------------------------------------------------------------

CREATE TABLE consumption_reports (
    id               UUID PRIMARY KEY,
    tenant_id        UUID NOT NULL REFERENCES tenants (id),
    batch_id         UUID NOT NULL,
    period           DATE NOT NULL,
    generated_by     UUID NOT NULL REFERENCES users (id),
    sent_to_email    TEXT NOT NULL,
    status           VARCHAR(10) NOT NULL DEFAULT 'pending',
    file_id          UUID REFERENCES files (id),
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT ck_consumption_reports_status CHECK (status IN ('pending', 'sent', 'failed'))
);

CREATE INDEX idx_consumption_reports_tenant_id ON consumption_reports (tenant_id);
CREATE INDEX idx_consumption_reports_batch_id ON consumption_reports (batch_id);

ALTER TABLE consumption_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE consumption_reports FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_or_global_scope_consumption_reports ON consumption_reports
    USING (
        tenant_id = current_setting('app.current_tenant_id', true)::uuid
        OR current_setting('app.is_global_scope', true) = 'true'
    );
