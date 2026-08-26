-- ============================================================================
-- V11__Seed_Roles_And_Permissions.sql
-- VetRemoto — Seed do catálogo RBAC (roles, permissions, role_permissions)
--
-- Sem este seed, GET /roles, GET /roles/{id}/permissions e todo o fluxo de
-- login/concessão de papel (POST /users/invite, POST /users/{id}/roles)
-- não têm dado nenhum para referenciar — as tabelas existem desde V4, mas
-- vazias. Este é o único arquivo desta migration cujo conteúdo é DADO DE
-- NEGÓCIO (a matriz de permissões), não estrutura — por isso a query final
-- é escrita como uma tabela literal (CTE + VALUES), pensada para ser lida
-- e revisada por humano, não só executada.
--
-- CONVENÇÃO DE ID PARA SEED: diferente de dado transacional (gerado como
-- UUIDv7 pela aplicação Java, nunca pelo banco — ver diretrizes do
-- projeto), estas são linhas de REFERÊNCIA fixas, plantadas por migration.
-- Usamos UUIDs constantes com timestamp zerado (epoch 1970), claramente
-- artificiais e que nunca colidem com um UUIDv7 gerado de verdade pela
-- aplicação em produção (cujo timestamp embutido corresponde a 2026+).
-- Prefixo 8000 = roles, prefixo 9000 = permissions, para leitura rápida.
--
-- IMPORTANTE — esta seed foi construída cruzando, endpoint a endpoint, os
-- 8 arquivos OpenAPI já entregues (x-required-roles de cada operação), não
-- inventada isoladamente. Esse cruzamento expôs 3 inconsistências reais
-- entre o que já foi prometido/desenhado e o que está de fato especificado
-- nos YAMLs — documentadas nos comentários abaixo, no ponto exato onde
-- cada uma aparece, e repetidas na resposta de fechamento desta entrega.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- roles
-- ----------------------------------------------------------------------------

INSERT INTO roles (id, code, description, created_at) VALUES
    ('00000000-0000-7000-8000-000000000001', 'citizen',           'Tutor de pet — cidadão usuário da plataforma pública.', now()),
    ('00000000-0000-7000-8000-000000000002', 'veterinarian',      'Veterinário — realiza atendimentos remotos e emite prontuários/prescrições.', now()),
    ('00000000-0000-7000-8000-000000000003', 'coordinator',       'Coordenador Clínico — supervisiona a equipe de veterinários e a fila de atendimento de um município. Sem tela/API dedicada no MVP (escopo adiado por decisão de produto).', now()),
    ('00000000-0000-7000-8000-000000000004', 'receptionist',      'Atendente/Recepção — apoia cadastro de tutores/pets e agendamento, sem acesso a dado clínico. Sem tela/API dedicada no MVP (escopo adiado por decisão de produto).', now()),
    ('00000000-0000-7000-8000-000000000005', 'municipal_admin',   'Administrador Municipal — gestão operacional da equipe e configuração do município; acesso a conteúdo clínico individual apenas via break-glass justificado.', now()),
    ('00000000-0000-7000-8000-000000000006', 'municipal_manager', 'Gestor Municipal — visão executiva de indicadores e faturamento do próprio município.', now()),
    ('00000000-0000-7000-8000-000000000007', 'auditor',           'Auditor/Compliance — consulta somente leitura a logs de auditoria e billing, sem acesso a conteúdo clínico.', now()),
    ('00000000-0000-7000-8000-000000000008', 'support',           'Suporte Técnico — atende tickets operacionais, sem acesso a dado clínico (PII de saúde).', now()),
    ('00000000-0000-7000-8000-000000000009', 'platform_admin',    'Administrador da Plataforma — gestão global de tenants, planos, billing e equipe interna do fornecedor. Sem acesso a conteúdo clínico individual (mesma restrição de qualquer outro papel administrativo).', now());

-- ----------------------------------------------------------------------------
-- permissions
-- Um código por "recurso" do sistema — granularidade pensada para bater
-- 1:1 com os domínios de API já especificados (Pets, Prontuário/Prescrição,
-- Billing, Auditoria, RBAC, Notificações/LGPD).
-- ----------------------------------------------------------------------------

INSERT INTO permissions (id, code, description, created_at) VALUES
    ('00000000-0000-7000-9000-000000000001', 'pet',               'Cadastro e dados de pets', now()),
    ('00000000-0000-7000-9000-000000000002', 'appointment',       'Agendamentos e fila de atendimento', now()),
    ('00000000-0000-7000-9000-000000000003', 'medical_record',    'Prontuário clínico (queixa, anamnese, diagnóstico, conduta)', now()),
    ('00000000-0000-7000-9000-000000000004', 'prescription',      'Prescrições emitidas', now()),
    ('00000000-0000-7000-9000-000000000005', 'billing',           'Planos, contratos, faturas e apuração de uso', now()),
    ('00000000-0000-7000-9000-000000000006', 'audit_log',         'Log de auditoria global', now()),
    ('00000000-0000-7000-9000-000000000007', 'user_management',   'Usuários e papéis (RBAC)', now()),
    ('00000000-0000-7000-9000-000000000008', 'tenant_management', 'Cadastro e status de municípios (tenants) — NENHUM domínio de API cobre isto ainda (ver nota abaixo).', now()),
    ('00000000-0000-7000-9000-000000000009', 'notification',      'Notificações do próprio usuário', now()),
    ('00000000-0000-7000-9000-00000000000a', 'consent_dsr',       'Consentimentos e solicitações de titular (LGPD)', now());

COMMENT ON COLUMN permissions.description IS
    'Reaproveitado pela API de RBAC como "resource_label" na matriz de permissões (GET /roles/{id}/permissions) — não há coluna de label separada por design.';

-- ----------------------------------------------------------------------------
-- role_permissions — a matriz propriamente dita
--
-- Cada linha abaixo foi conferida contra o x-required-roles real de cada
-- operação nos 8 arquivos OpenAPI. Onde a matriz diverge do que seria
-- "esperado" pela regra de negócio, o motivo está anotado.
-- ----------------------------------------------------------------------------

WITH perm_matrix (role_code, permission_code, can_read, can_write, can_delete, can_export) AS (
    VALUES
    -- citizen: dono dos próprios pets/agendamentos; leitura (não escrita)
    -- do próprio prontuário/prescrição; sem qualquer acesso administrativo.
    ('citizen', 'pet',               true,  true,  true,  false),
    ('citizen', 'appointment',       true,  true,  true,  false),  -- can_delete=true representa o cancelamento (POST .../cancel)
    ('citizen', 'medical_record',    true,  false, false, false),
    ('citizen', 'prescription',      true,  false, false, false),
    ('citizen', 'billing',           false, false, false, false),
    ('citizen', 'audit_log',         false, false, false, false),
    ('citizen', 'user_management',   false, false, false, false),
    ('citizen', 'tenant_management', false, false, false, false),
    ('citizen', 'notification',      true,  true,  false, false),
    ('citizen', 'consent_dsr',       true,  true,  false, false),

    -- veterinarian: escreve prontuário/prescrição dos atendimentos que
    -- realiza; sem acesso administrativo/financeiro.
    ('veterinarian', 'pet',               true,  true,  false, false),  -- write = registrar comorbidade (pet_conditions)
    ('veterinarian', 'appointment',       true,  true,  false, false),  -- write = assumir da fila (muda status)
    ('veterinarian', 'medical_record',    true,  true,  false, false),
    ('veterinarian', 'prescription',      true,  true,  false, false),
    ('veterinarian', 'billing',           false, false, false, false),
    ('veterinarian', 'audit_log',         false, false, false, false),
    ('veterinarian', 'user_management',   false, false, false, false),
    ('veterinarian', 'tenant_management', false, false, false, false),
    ('veterinarian', 'notification',      true,  true,  false, false),
    ('veterinarian', 'consent_dsr',       true,  true,  false, false),

    -- coordinator / receptionist: papéis existem no catálogo (previstos na
    -- spec técnica), mas NENHUM endpoint dos 8 domínios já especificados os
    -- lista em x-required-roles hoje, além de /auth/me e /notifications —
    -- reflexo direto da decisão de produto de adiar suas telas/fluxos
    -- dedicados para depois do MVP. Matriz abaixo é fiel a essa realidade,
    -- não uma aspiração futura.
    ('coordinator', 'pet',               false, false, false, false),
    ('coordinator', 'appointment',       false, false, false, false),
    ('coordinator', 'medical_record',    false, false, false, false),
    ('coordinator', 'prescription',      false, false, false, false),
    ('coordinator', 'billing',           false, false, false, false),
    ('coordinator', 'audit_log',         false, false, false, false),
    ('coordinator', 'user_management',   false, false, false, false),
    ('coordinator', 'tenant_management', false, false, false, false),
    ('coordinator', 'notification',      true,  true,  false, false),
    ('coordinator', 'consent_dsr',       false, false, false, false),

    ('receptionist', 'pet',               false, false, false, false),
    ('receptionist', 'appointment',       false, false, false, false),
    ('receptionist', 'medical_record',    false, false, false, false),
    ('receptionist', 'prescription',      false, false, false, false),
    ('receptionist', 'billing',           false, false, false, false),
    ('receptionist', 'audit_log',         false, false, false, false),
    ('receptionist', 'user_management',   false, false, false, false),
    ('receptionist', 'tenant_management', false, false, false, false),
    ('receptionist', 'notification',      true,  true,  false, false),
    ('receptionist', 'consent_dsr',       false, false, false, false),

    -- municipal_admin: gestão de equipe do próprio tenant + leitura de
    -- billing/DSR; SEM leitura padrão de pet/medical_record/prescription —
    -- exatamente a Decisão 3 (agregado por padrão). O acesso pontual ao
    -- prontuário é via break-glass (POST .../break-glass-access), que é um
    -- caminho de EXCEÇÃO auditado, não uma permissão de leitura padrão —
    -- por isso medical_record.can_read fica false aqui de propósito, não
    -- por omissão.
    ('municipal_admin', 'pet',               false, false, false, false),
    ('municipal_admin', 'appointment',       false, false, false, false),
    ('municipal_admin', 'medical_record',    false, false, false, false),  -- acesso real via break-glass, fora desta matriz por design
    ('municipal_admin', 'prescription',      false, false, false, false),
    ('municipal_admin', 'billing',           true,  false, false, false),
    ('municipal_admin', 'audit_log',         false, false, false, false),  -- auditoria.yaml não lista municipal_admin em nenhuma operação hoje
    ('municipal_admin', 'user_management',   true,  true,  true,  false),
    ('municipal_admin', 'tenant_management', false, false, false, false),  -- não há API de gestão do próprio cadastro de tenant ainda
    ('municipal_admin', 'notification',      true,  true,  false, false),
    ('municipal_admin', 'consent_dsr',       true,  true,  false, false),

    -- municipal_manager: perfil executivo, essencialmente somente leitura
    -- de indicadores financeiros do próprio município.
    ('municipal_manager', 'pet',               false, false, false, false),
    ('municipal_manager', 'appointment',       false, false, false, false),
    ('municipal_manager', 'medical_record',    false, false, false, false),
    ('municipal_manager', 'prescription',      false, false, false, false),
    ('municipal_manager', 'billing',           true,  false, false, false),  -- export=false: nenhum endpoint de billing.yaml concede export a este papel hoje
    ('municipal_manager', 'audit_log',         false, false, false, false),
    ('municipal_manager', 'user_management',   false, false, false, false),
    ('municipal_manager', 'tenant_management', false, false, false, false),
    ('municipal_manager', 'notification',      true,  true,  false, false),
    ('municipal_manager', 'consent_dsr',       false, false, false, false),

    -- auditor: somente leitura por natureza. billing.can_read=true reflete
    -- a intenção já registrada no mockup do painel do Admin da Plataforma
    -- ("Matriz de permissões — Auditor/Compliance": billing = Sim/Não/Não)
    -- — MAS nenhum endpoint de billing.yaml lista "auditor" hoje. Isto é
    -- uma inconsistência real entre o que já foi desenhado/prometido e o
    -- que está especificado; ver observações finais desta migration.
    ('auditor', 'pet',               false, false, false, false),
    ('auditor', 'appointment',       false, false, false, false),
    ('auditor', 'medical_record',    false, false, false, false),
    ('auditor', 'prescription',      false, false, false, false),
    ('auditor', 'billing',           true,  false, false, false),  -- ⚠ ver observação: billing.yaml precisa incluir "auditor" nos endpoints de leitura
    ('auditor', 'audit_log',         true,  false, false, true),
    ('auditor', 'user_management',   false, false, false, false),
    ('auditor', 'tenant_management', false, false, false, false),
    ('auditor', 'notification',      true,  true,  false, false),  -- ⚠ ver observação: notificacoes-lgpd.yaml não lista "auditor" hoje
    ('auditor', 'consent_dsr',       true,  false, false, false),

    -- support: apenas o inbox do próprio usuário; deliberadamente sem
    -- qualquer acesso a dado clínico, financeiro ou de auditoria (PII de
    -- saúde fora do escopo de Suporte Técnico, por design do produto).
    ('support', 'pet',               false, false, false, false),
    ('support', 'appointment',       false, false, false, false),
    ('support', 'medical_record',    false, false, false, false),
    ('support', 'prescription',      false, false, false, false),
    ('support', 'billing',           false, false, false, false),
    ('support', 'audit_log',         false, false, false, false),
    ('support', 'user_management',   false, false, false, false),
    ('support', 'tenant_management', false, false, false, false),
    ('support', 'notification',      true,  true,  false, false),  -- ⚠ mesma observação de notificacoes-lgpd.yaml acima
    ('support', 'consent_dsr',       false, false, false, false),

    -- platform_admin: escopo global sobre billing/auditoria/equipe — mas
    -- SEM leitura padrão de medical_record/prescription, pelo mesmo
    -- princípio aplicado a municipal_admin (nenhum papel administrativo
    -- vê conteúdo clínico por padrão; não há sequer um break-glass
    -- definido para este papel nos YAMLs atuais).
    ('platform_admin', 'pet',               false, false, false, false),
    ('platform_admin', 'appointment',       false, false, false, false),
    ('platform_admin', 'medical_record',    false, false, false, false),
    ('platform_admin', 'prescription',      false, false, false, false),
    ('platform_admin', 'billing',           true,  true,  false, true),
    ('platform_admin', 'audit_log',         true,  false, false, true),
    ('platform_admin', 'user_management',   true,  true,  true,  false),
    ('platform_admin', 'tenant_management', false, false, false, false),  -- não há domínio de API para isto ainda — ver observação final
    ('platform_admin', 'notification',      true,  true,  false, false),  -- ⚠ mesma observação de notificacoes-lgpd.yaml acima
    ('platform_admin', 'consent_dsr',       true,  true,  false, false)
)
INSERT INTO role_permissions (role_id, permission_id, can_read, can_write, can_delete, can_export)
SELECT r.id, p.id, m.can_read, m.can_write, m.can_delete, m.can_export
FROM perm_matrix m
JOIN roles r ON r.code = m.role_code
JOIN permissions p ON p.code = m.permission_code;

-- ============================================================================
-- OBSERVAÇÕES — 3 inconsistências reais encontradas ao montar este seed,
-- cruzando a matriz de negócio contra os 8 arquivos OpenAPI já entregues.
-- Nenhuma delas é bloqueante para este seed funcionar, mas todas precisam
-- de um patch de acompanhamento nos respectivos YAMLs:
--
-- 1) vetremoto-api-billing.yaml não lista "auditor" em nenhum endpoint de
--    leitura (listTenantContracts, getTenantUsage, listTenantInvoices,
--    getInvoice), embora o próprio mockup do painel do Admin da Plataforma
--    já tivesse prometido isso explicitamente ("Auditor/Compliance: Dados
--    de billing = Sim"). A matriz acima foi semeada seguindo a intenção
--    já registrada — o YAML precisa alcançar essa intenção.
--
-- 2) vetremoto-api-notificacoes-lgpd.yaml restringe listMyNotifications e
--    markNotificationRead a [citizen, veterinarian, municipal_admin,
--    municipal_manager, coordinator, receptionist], deixando de fora
--    auditor, support e platform_admin — mas "ver minhas próprias
--    notificações" é uma capacidade que não depende do papel, é inerente
--    a qualquer conta autenticada. A matriz acima trata como universal;
--    o YAML precisa incluir os 3 papéis restantes nesses dois endpoints.
--
-- 3) Não existe, em nenhum dos 8 domínios de API já especificados, um
--    endpoint para CRUD da própria tabela tenants (nome, status, contato
--    do Gestor Municipal) — apenas planos/contratos/uso ANINHADOS sob um
--    tenant_id já existente. O botão "+ Novo Município" do painel do
--    Admin da Plataforma não tem, hoje, nenhum endpoint real por trás.
--    Candidato natural a um 9º domínio de API ("Gestão de Municípios"),
--    ainda não escrito.
-- ============================================================================
