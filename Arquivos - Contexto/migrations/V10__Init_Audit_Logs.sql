-- ============================================================================
-- V10__Init_Audit_Logs.sql
-- VetRemoto — Domínio: Auditoria Global
--
-- Esta é a última tabela do núcleo do modelo de dados e a mais rígida em
-- termos de garantias: append-only, particionada por mês, e protegida
-- contra alteração mesmo pela própria aplicação.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- ENUM
-- Taxonomia fechada de tipos de ação de auditoria — cresce apenas se um
-- novo TIPO de operação sensível for introduzido no sistema; um tipo já
-- existente nunca é renomeado (quebraria a interpretação de todo o
-- histórico já gravado). ENUM é o encaixe certo aqui, apesar de o próprio
-- conteúdo da tabela ser extremamente sensível a mudanças de regra —
-- a rigidez do ENUM neste caso específico é uma FEATURE, não um bug: não
-- queremos que seja fácil renomear silenciosamente o significado de
-- 'hard_delete' ou 'break_glass' já gravados.
-- ----------------------------------------------------------------------------

CREATE TYPE audit_action AS ENUM ('read_sensitive', 'write', 'soft_delete', 'hard_delete', 'export', 'break_glass');

-- ----------------------------------------------------------------------------
-- Tabela: audit_logs
--
-- ATENÇÃO — desvio deliberado da regra geral "UUID PRIMARY KEY" sozinha:
-- o Postgres exige que toda constraint UNIQUE (inclusive PRIMARY KEY) em
-- uma tabela particionada inclua a(s) coluna(s) usada(s) como chave de
-- partição. Como particionamos por created_at, a PK precisa ser composta
-- (id, created_at) — id sozinho não seria aceito pelo banco nesta tabela
-- especificamente. Isso não compromete a unicidade prática do id (nenhum
-- outro lugar do sistema depende de id sozinho ser UNIQUE a nível de
-- constraint de banco para esta tabela específica).
-- ----------------------------------------------------------------------------

CREATE TABLE audit_logs (
    id              UUID NOT NULL,
    tenant_id       UUID REFERENCES tenants (id),  -- NULL = evento de escopo global (ex.: ação do Admin da Plataforma sem tenant específico).
    actor_id        UUID NOT NULL REFERENCES users (id),
    action          audit_action NOT NULL,
    resource_type   TEXT NOT NULL,
    resource_id     UUID NOT NULL,
    before          JSONB,
    after           JSONB,
    justification   TEXT,
    ip_address      INET,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),

    PRIMARY KEY (id, created_at),

    CONSTRAINT ck_audit_logs_break_glass_justification CHECK (
        action <> 'break_glass' OR justification IS NOT NULL
    ),
    CONSTRAINT ck_audit_logs_hard_delete_justification CHECK (
        action <> 'hard_delete' OR justification IS NOT NULL
    )
) PARTITION BY RANGE (created_at);

COMMENT ON TABLE audit_logs IS 'Append-only. Sem updated_at por design: um evento de auditoria já gravado nunca é editado — isso seria autocontraditório com o propósito da tabela.';

-- Partição do mês corrente (ajustar/gerar via job agendado em produção;
-- aqui cobre o período de lançamento do MVP).
CREATE TABLE audit_logs_2026_08 PARTITION OF audit_logs
    FOR VALUES FROM ('2026-08-01') TO ('2026-09-01');

-- Partição DEFAULT como rede de segurança: qualquer created_at fora de
-- uma partição explícita cai aqui em vez de falhar o INSERT. Um job
-- mensal (fora do escopo do Flyway) deve criar a partição do mês
-- seguinte com antecedência, mantendo a DEFAULT sempre vazia na prática.
CREATE TABLE audit_logs_default PARTITION OF audit_logs DEFAULT;

-- ----------------------------------------------------------------------------
-- Índices (criados na tabela particionada raiz; o Postgres 11+ propaga
-- automaticamente um índice equivalente para cada partição, existente ou
-- futura).
-- ----------------------------------------------------------------------------

CREATE INDEX idx_audit_logs_tenant_date ON audit_logs (tenant_id, created_at DESC);
CREATE INDEX idx_audit_logs_actor_date ON audit_logs (actor_id, created_at DESC);
CREATE INDEX idx_audit_logs_resource ON audit_logs (resource_type, resource_id);

-- Suporta o destaque permanente de hard_delete/break_glass na tela de
-- Auditoria Global, independente de filtro ativo.
CREATE INDEX idx_audit_logs_critical_actions ON audit_logs (action, created_at DESC)
    WHERE action IN ('hard_delete', 'break_glass');

-- ----------------------------------------------------------------------------
-- Row Level Security
-- Mesma política dupla (tenant da sessão OU escopo global) usada em
-- user_roles e nas tabelas de billing — Auditor/Compliance e Admin da
-- Plataforma com escopo global precisam consultar eventos de múltiplos
-- tenants na mesma tela.
-- ----------------------------------------------------------------------------

ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_or_global_scope_audit_logs ON audit_logs
    USING (
        tenant_id = current_setting('app.current_tenant_id', true)::uuid
        OR current_setting('app.is_global_scope', true) = 'true'
    );

-- ----------------------------------------------------------------------------
-- Garantia de imutabilidade a nível de GRANT, além da convenção de
-- aplicação: revoga explicitamente UPDATE/DELETE do papel de runtime da
-- aplicação.
--
-- Guardado em bloco condicional (DO $$ ... $$) porque a criação do papel
-- `app_user` é responsabilidade da provisão de infraestrutura (Terraform
-- / script de bootstrap do RDS), não desta migration Flyway — em um
-- ambiente onde o papel ainda não existe (ex.: primeira aplicação das
-- migrations num banco novo, antes do bootstrap de IAM/roles rodar), um
-- REVOKE direto falharia e quebraria o deploy. O bloco abaixo aplica a
-- revogação quando o papel já existe e não faz nada (sem erro) quando
-- ainda não existe — mas a ausência do papel neste ponto deve ser tratada
-- como item de checklist do runbook de cada ambiente, não como algo
-- silenciosamente aceitável a longo prazo.
-- ----------------------------------------------------------------------------

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_user') THEN
        EXECUTE 'REVOKE UPDATE, DELETE ON audit_logs FROM app_user';
    END IF;
END $$;
