-- ============================================================================
-- V4__Init_Rbac_And_Units.sql
-- VetRemoto — Domínio: RBAC (papéis/permissões) & Unidades
--
-- CRITÉRIO CONSOLIDADO — ENUM vs. VARCHAR+CHECK (aplicado a partir daqui
-- em todo o projeto, incorporando o feedback do DBA sobre rigidez de ENUM):
--
--   ENUM nativo  -> taxonomias estruturais que só CRESCEM (novos valores
--                   adicionados ao longo do tempo, mas nunca renomeados
--                   ou removidos) — ex.: tipos de canal, tipos de dono de
--                   arquivo, tipos de consentimento, tipo de ação de
--                   auditoria. ALTER TYPE ADD VALUE é barato; é exatamente
--                   esse o caso de uso onde ENUM continua sendo a escolha
--                   certa.
--
--   VARCHAR+CHECK -> qualquer coluna que representa um STATUS/ESTADO de
--                   ciclo de vida (workflow), sujeito a ganhar, perder ou
--                   ser renomeado ao longo da evolução da regra de
--                   negócio — ex.: status de agendamento, de fatura, de
--                   notificação, de disponibilidade do veterinário, de
--                   solicitação LGPD. Alterar um CHECK é uma migration
--                   simples; recriar um ENUM não é.
--
-- Esta migration não cria nenhuma nova estrutura tenant-escopada além de
-- `units` e `user_roles` — RLS é habilitado diretamente aqui (a partir de
-- V4 em diante, cada migration de domínio já inclui sua própria política
-- RLS no mesmo arquivo, em vez de um arquivo dedicado como foi V3).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Tabela: units
-- Postos/clínicas dentro de um município — escopo mais fino de RBAC.
-- ----------------------------------------------------------------------------

CREATE TABLE units (
    id          UUID PRIMARY KEY,
    tenant_id   UUID NOT NULL REFERENCES tenants (id),
    name        TEXT NOT NULL,
    address     TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_units_tenant_id ON units (tenant_id);

ALTER TABLE units ENABLE ROW LEVEL SECURITY;
ALTER TABLE units FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_units ON units
    USING (tenant_id = current_setting('app.current_tenant_id')::uuid);

-- ----------------------------------------------------------------------------
-- Tabelas: roles, permissions, role_permissions
-- Catálogo GLOBAL (sem tenant_id) — não recebe RLS: é dado de referência
-- do sistema, não dado de um município específico.
-- ----------------------------------------------------------------------------

CREATE TABLE roles (
    id           UUID PRIMARY KEY,
    code         TEXT NOT NULL,
    description  TEXT NOT NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT uq_roles_code UNIQUE (code)
);

COMMENT ON TABLE roles IS 'Catálogo global de papéis (citizen, veterinarian, municipal_admin, platform_admin, etc.). Não recebe updated_at: reference data essencialmente estática, editada apenas por migration.';

CREATE TABLE permissions (
    id           UUID PRIMARY KEY,
    code         TEXT NOT NULL,
    description  TEXT NOT NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT uq_permissions_code UNIQUE (code)
);

CREATE TABLE role_permissions (
    role_id        UUID NOT NULL REFERENCES roles (id),
    permission_id  UUID NOT NULL REFERENCES permissions (id),
    can_read       BOOLEAN NOT NULL DEFAULT false,
    can_write      BOOLEAN NOT NULL DEFAULT false,
    can_delete     BOOLEAN NOT NULL DEFAULT false,
    can_export     BOOLEAN NOT NULL DEFAULT false,

    PRIMARY KEY (role_id, permission_id)
);

COMMENT ON TABLE role_permissions IS 'Tabela associativa pura (role x permission) — sem created_at/updated_at, conforme exceção definida nas diretrizes de modelagem do projeto.';

-- ----------------------------------------------------------------------------
-- Tabela: user_roles
-- Associação usuário x papel, com escopo opcional de tenant/unidade.
-- tenant_id NULO = papel de escopo GLOBAL (equipe da plataforma).
-- ----------------------------------------------------------------------------

CREATE TABLE user_roles (
    id           UUID PRIMARY KEY,
    user_id      UUID NOT NULL REFERENCES users (id),
    role_id      UUID NOT NULL REFERENCES roles (id),
    tenant_id    UUID REFERENCES tenants (id),
    unit_id      UUID REFERENCES units (id),
    granted_by   UUID REFERENCES users (id),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT uq_user_roles_scope UNIQUE (user_id, role_id, tenant_id, unit_id)
);

COMMENT ON TABLE user_roles IS 'Sem updated_at: uma concessão de papel não é editada, apenas concedida (INSERT) ou revogada (DELETE/soft-delete futuro).';
COMMENT ON CONSTRAINT uq_user_roles_scope ON user_roles IS
    'Atenção operacional: no Postgres, valores NULL em colunas de uma UNIQUE constraint são tratados como distintos entre si. Isto significa que múltiplas concessões globais (tenant_id NULL) do mesmo user_id+role_id NÃO são bloqueadas por esta constraint sozinha. Mitigado hoje pela camada de aplicação; candidato a endurecer futuramente com um índice único parcial dedicado ao caso tenant_id IS NULL, se necessário.';

CREATE INDEX idx_user_roles_user_id ON user_roles (user_id);
CREATE INDEX idx_user_roles_tenant_id ON user_roles (tenant_id);

ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_roles FORCE ROW LEVEL SECURITY;

-- Política dupla: linha visível se pertence ao tenant da sessão, OU se a
-- sessão tem escopo global (app.is_global_scope = 'true', setado pela
-- aplicação apenas para papéis com escopo global, ex. Admin da
-- Plataforma). Ambos os current_setting() usam o segundo argumento
-- 'true' (missing_ok), que faz retornar NULL em vez de lançar exceção
-- quando o parâmetro nunca foi definido na sessão — isto é essencial
-- aqui: uma sessão de escopo puramente global nunca chega a setar
-- app.current_tenant_id, e sem missing_ok=true o primeiro termo do OR
-- lançaria erro antes mesmo de o segundo termo (is_global_scope) ser
-- avaliado, quebrando exatamente o caso de uso que esta política existe
-- para cobrir. Quando ambos os parâmetros estão ausentes, a expressão
-- resolve para NULL/false — fail-closed, como esperado.
CREATE POLICY tenant_or_global_scope_user_roles ON user_roles
    USING (
        tenant_id = current_setting('app.current_tenant_id', true)::uuid
        OR current_setting('app.is_global_scope', true) = 'true'
    );
