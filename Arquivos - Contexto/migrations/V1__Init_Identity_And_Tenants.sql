-- ============================================================================
-- V1__Init_Identity_And_Tenants.sql
-- VetRemoto — Domínio: Identidade & Tenants
--
-- Convenções aplicadas neste arquivo (e mantidas em todo o projeto):
--   * PKs são UUID PRIMARY KEY, SEM valor DEFAULT no banco. O UUIDv7 é
--     gerado na camada de aplicação (Java) antes do INSERT, para evitar
--     fragmentação de índice B-Tree que UUIDv4 aleatório causaria em
--     tabelas de alto volume de escrita.
--   * ENUM nativo do Postgres é usado apenas para colunas estruturais de
--     baixa volatilidade (ex.: tenant_status, user_status). Colunas de
--     status operacional de alta volatilidade usam VARCHAR + CHECK
--     (ver V2, tabela appointments).
-- ============================================================================

-- Extensão usada para e-mail case-insensitive (comparação/UNIQUE sem
-- depender de LOWER() manual em toda query e índice).
CREATE EXTENSION IF NOT EXISTS citext;

-- ----------------------------------------------------------------------------
-- ENUMs
-- ----------------------------------------------------------------------------

CREATE TYPE tenant_status AS ENUM ('onboarding', 'active', 'suspended', 'terminated');

CREATE TYPE user_status AS ENUM ('active', 'inactive', 'invited', 'suspended');

-- ----------------------------------------------------------------------------
-- Tabela: tenants
-- Representa cada município (tenant) da plataforma multi-tenant.
-- ----------------------------------------------------------------------------

CREATE TABLE tenants (
    id             UUID PRIMARY KEY,
    name           TEXT NOT NULL,
    slug           TEXT NOT NULL,
    cnpj           TEXT,
    status         tenant_status NOT NULL DEFAULT 'onboarding',
    manager_name   TEXT,
    manager_email  CITEXT,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT uq_tenants_slug UNIQUE (slug)
);

COMMENT ON TABLE tenants IS 'Municípios (tenants) da plataforma VetRemoto.';
COMMENT ON COLUMN tenants.slug IS 'Identificador amigável usado em subdomínio/URL (ex.: joaopessoa).';

-- ----------------------------------------------------------------------------
-- Tabela: users
-- Identidade de qualquer ator humano do sistema (cidadão, veterinário,
-- staff municipal, equipe da plataforma). tenant_id é NULL apenas para
-- staff de escopo global da plataforma (Admin, Suporte, Auditor global).
-- ----------------------------------------------------------------------------

CREATE TABLE users (
    id                     UUID PRIMARY KEY,
    tenant_id              UUID REFERENCES tenants (id),
    full_name              TEXT NOT NULL,
    email                  CITEXT NOT NULL,
    phone                  TEXT,
    password_hash          TEXT,
    external_idp_subject   TEXT,
    mfa_enabled            BOOLEAN NOT NULL DEFAULT false,
    status                 user_status NOT NULL DEFAULT 'invited',
    last_login_at          TIMESTAMPTZ,
    created_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at             TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT uq_users_tenant_email UNIQUE (tenant_id, email)
);

COMMENT ON TABLE users IS 'Identidade de qualquer ator humano do sistema (cidadão, veterinário, staff, admin da plataforma).';
COMMENT ON COLUMN users.tenant_id IS 'NULL para staff de escopo global da plataforma (Admin da Plataforma, Suporte, Auditor global).';

-- ----------------------------------------------------------------------------
-- Índices
-- ----------------------------------------------------------------------------

-- Chave estrangeira users.tenant_id — praticamente toda query de listagem
-- de usuários é filtrada por tenant, e RLS (V3) também se beneficia deste
-- índice diretamente.
CREATE INDEX idx_users_tenant_id ON users (tenant_id);

-- Suporte a login/busca por e-mail dentro de um tenant específico
-- (a UNIQUE constraint acima já cria um índice, mas deixamos explícito
-- aqui por documentação e para eventual FILLFACTOR/tuning futuro).
CREATE INDEX idx_users_email ON users (email);
