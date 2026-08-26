-- ============================================================================
-- V3__Setup_Row_Level_Security.sql
-- VetRemoto — Isolamento multi-tenant via Row Level Security
--
-- Este arquivo é focado exclusivamente em segurança: habilita RLS e cria
-- a política de isolamento por tenant_id em tutors, pets e appointments.
--
-- Pré-requisito de runtime (camada de aplicação, não deste script): toda
-- conexão deve executar, no início de cada transação,
--   SET app.current_tenant_id = '<uuid-do-tenant-do-token-jwt>';
-- e a aplicação é responsável por garantir RESET app.current_tenant_id
-- (ou SET LOCAL, escopado à transação) antes da conexão retornar ao pool
-- do HikariCP — caso contrário uma conexão reciclada pode herdar
-- silenciosamente o tenant_id de uma requisição anterior. Esse ponto foi
-- sinalizado pelo DBA como um cuidado obrigatório na configuração do
-- HikariCP/interceptor de request e não é resolvido por SQL puro; fica
-- registrado aqui como lembrete para a implementação do módulo de acesso
-- a dados.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- tutors
-- ----------------------------------------------------------------------------

ALTER TABLE tutors ENABLE ROW LEVEL SECURITY;

-- Aplica a política mesmo para o dono/owner da tabela (papel usado por
-- migrations/DBA), garantindo que só o bypass explícito via BYPASSRLS
-- (nunca concedido ao usuário de aplicação) escape do isolamento.
ALTER TABLE tutors FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_tutors ON tutors
    USING (tenant_id = current_setting('app.current_tenant_id')::uuid);

-- ----------------------------------------------------------------------------
-- pets
-- ----------------------------------------------------------------------------

ALTER TABLE pets ENABLE ROW LEVEL SECURITY;
ALTER TABLE pets FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_pets ON pets
    USING (tenant_id = current_setting('app.current_tenant_id')::uuid);

-- ----------------------------------------------------------------------------
-- appointments
-- ----------------------------------------------------------------------------

ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_appointments ON appointments
    USING (tenant_id = current_setting('app.current_tenant_id')::uuid);
