# VetRemoto — Modelo de Dados (PostgreSQL)
## Entidades, Relacionamentos e DDL de Referência

**Base:** consolida e detalha o esboço inicial da seção 10 da especificação técnica, alinhado às regras de negócio das seções 3 (RBAC), 4 (conceito de vida), 6.4 (ciclo de billing) e 12 (LGPD/segurança).
**Revisão:** este documento incorpora a revisão técnica do DBA (ver seção 0.1) sobre estratégia de geração de PK, rigidez de ENUMs e comportamento do connection pool com RLS.
**Estratégia multi-tenant:** `tenant_id` em toda tabela com dado de município + Row Level Security no PostgreSQL como defesa em profundidade (aplicação também filtra por `tenant_id`, RLS garante isolamento mesmo em caso de falha de aplicação).
**Convenções adotadas neste documento:**
- Chaves primárias em `UUID`, **geradas na camada de aplicação (Java) como UUIDv7**, não via `gen_random_uuid()` do banco — ver justificativa e trade-off na seção 0.1.
- `created_at` / `updated_at` (`timestamptz`) em toda tabela mutável; `audit_logs` é a única tabela **append-only**, sem `updated_at`.
- Exclusão lógica (`status` ou `deleted_at`) como padrão; exclusão física (hard-delete) restrita e sempre auditada (seção 12 da spec técnica).
- Nomes de tabela em `snake_case`, plural.
- Colunas de status com risco de mudança frequente por regra de negócio usam `VARCHAR` + `CHECK`, não `ENUM` nativo — ver seção 0.1.

---

## 0.1 Revisão de Arquitetura (Feedback do DBA)

### a) UUIDs randômicos e fragmentação de índice — resolvido: UUIDv7 gerado na aplicação

`gen_random_uuid()` produz UUIDv4, com bits aleatórios em toda a extensão do valor. Em tabelas de alto volume de escrita (`audit_logs`, `usage_events`, e por extensão qualquer tabela transacional de grande porte como `appointments`/`medical_records`), isso causa inserções em posições aleatórias da B-Tree do índice de PK, gerando fragmentação de página e pior localidade de I/O no RDS.

**Decisão:** o ID passa a ser gerado **na aplicação, em Java, como UUIDv7** (RFC 9562 — os primeiros 48 bits são um timestamp em milissegundos, o restante é aleatório), e enviado explicitamente no INSERT via Hibernate, em vez de delegado ao `DEFAULT` do banco. UUIDv7 preserva ordenação temporal aproximada, o que faz a escrita se comportar como um índice essencialmente sequencial (mesmo benefício de um `BIGSERIAL` em termos de localidade), mantendo ao mesmo tempo as vantagens que motivaram UUID em primeiro lugar (não enumerável de forma trivial entre tenants, gerado sem round-trip ao banco, seguro para merge/replicação entre ambientes).

**Impacto neste documento:** toda ocorrência de `id UUID PRIMARY KEY DEFAULT gen_random_uuid()` nas seções seguintes deve ser lida como `id UUID PRIMARY KEY` — o valor chega pronto no INSERT, gerado por um `IdentifierGenerator` customizado no Hibernate (ou biblioteca como `com.github.f4b6a3:uuid-creator`), não pelo banco. Migrations/seeds executados via SQL puro (fora da aplicação) podem manter `gen_random_uuid()` como fallback pontual, já que o volume desses casos é irrelevante para o problema de fragmentação.

### b) Rigidez de ENUM nativo do PostgreSQL — resolvido: VARCHAR + CHECK para colunas de alta volatilidade de regra de negócio

`ALTER TYPE ... ADD VALUE` é seguro e simples, mas remover ou renomear um valor exige recriar o tipo inteiro (e todas as colunas que o usam, em todas as tabelas que o referenciam) — operação bloqueante e arriscada em produção.

**Decisão, aplicada seletivamente por risco de mudança:**

| Coluna | Estratégia | Justificativa |
|---|---|---|
| `appointments.status` | `VARCHAR(20)` + `CHECK` | Alto risco de a régua de negócio da fila/agenda mudar (ex. novos estados intermediários como `awaiting_payment` ou `rescheduled` são plausíveis a curto prazo) |
| `invoices.status` | `VARCHAR(20)` + `CHECK` | Financeiro tende a ganhar estados novos por exigência contratual/fiscal com o tempo (ex. `disputed`, `refunded`) |
| `pet_species`, `consultation_channel`, `file_owner_type`, `audit_action`, `usage_event_type` | Mantidos como `ENUM` nativo | Baixíssima volatilidade — são categorias estruturais do domínio, não regras de negócio operacionais; o ganho de validação e armazenamento compacto do `ENUM` compensa aqui |

Um `CHECK` é uma constraint local à tabela — alterá-la é um `ALTER TABLE ... DROP CONSTRAINT` + `ADD CONSTRAINT` de baixo risco, sem impacto em outras tabelas que porventura usem o mesmo tipo. As definições de `appointment_status` e `invoice_status` como `CREATE TYPE ENUM` foram removidas da seção 0 e substituídas pela abordagem `VARCHAR` + `CHECK` diretamente nas tabelas `appointments` e `invoices` (seções 5 e 3, respectivamente). O valor permitido continua espelhado como `enum` Java no Hibernate, garantindo a mesma segurança de tipo do lado da aplicação sem a rigidez de migração no banco.

### c) Connection pool (HikariCP) + `SET app.current_tenant_id` — anotado para lembrança futura, mitigação já definida

Risco real: HikariCP reutiliza conexões físicas entre requisições. Um `SET app.current_tenant_id = '<uuid>'` de sessão que não for limpo ao devolver a conexão ao pool pode vazar silenciosamente o contexto de tenant de uma requisição para a próxima que reutilizar a mesma conexão — falha crítica de isolamento multi-tenant, mesmo com RLS habilitado.

**Mitigação primária (a implementar na camada de acesso a dados, fora do escopo deste documento de modelo de dados, mas registrada aqui para não se perder):** trocar `SET app.current_tenant_id = '<uuid>'` por **`SET LOCAL app.current_tenant_id = '<uuid>'`**, executado sempre dentro dos limites da transação (`@Transactional` do Spring). `SET LOCAL` é escopado à transação atual e é revertido **automaticamente** pelo PostgreSQL no `COMMIT` ou `ROLLBACK` — elimina o risco de vazamento por design, sem depender de lembrar de "limpar" nada manualmente.

**Mitigação secundária (defesa em profundidade, cinto e suspensório):** ainda assim configurar um `ConnectionEventListener`/hook do HikariCP que executa `RESET ALL` no momento em que a conexão retorna ao pool (`connectionInitSql` não serve para isso — é necessário um `HikariConfig` com callback de checkin, ou um `DataSource` decorator), como rede de segurança adicional caso algum ponto do código futuramente use `SET` de sessão fora de uma transação gerenciada.

Este item fica registrado como **pendência de implementação a validar com o time de backend** quando a camada de acesso a dados (`TenantContextInterceptor`/`Filter` do Spring) for implementada — não há DDL correspondente, é comportamento de aplicação, mas o risco é grave o suficiente para não ficar só na memória da equipe.

---

## 0. Tipos Customizados (ENUMs)

```sql
CREATE TYPE tenant_status AS ENUM ('onboarding', 'active', 'suspended', 'terminated');
CREATE TYPE plan_visibility AS ENUM ('available', 'legacy');
CREATE TYPE user_status AS ENUM ('active', 'inactive', 'invited', 'suspended');
CREATE TYPE pet_species AS ENUM ('dog', 'cat');
CREATE TYPE pet_status AS ENUM ('active', 'inactive');
CREATE TYPE appointment_type AS ENUM ('on_demand', 'scheduled');
-- appointment_status NÃO é ENUM nativo por decisão do item 0.1(b) — ver CHECK em appointments (seção 5).
CREATE TYPE triage_classification AS ENUM ('routine', 'attention', 'emergency_redirect');
CREATE TYPE consultation_channel AS ENUM ('video', 'chat', 'audio');
CREATE TYPE file_owner_type AS ENUM ('pet', 'medical_record', 'prescription', 'consultation', 'tenant_report');
CREATE TYPE consent_type AS ENUM ('terms_of_use', 'privacy_policy', 'video_recording', 'whatsapp_contact');
CREATE TYPE notification_channel AS ENUM ('app', 'sms', 'whatsapp', 'email');
CREATE TYPE notification_status AS ENUM ('queued', 'sent', 'failed', 'read');
CREATE TYPE usage_event_type AS ENUM ('activated', 'deactivated');
-- invoice_status NÃO é ENUM nativo por decisão do item 0.1(b) — ver CHECK em invoices (seção 3).
CREATE TYPE audit_action AS ENUM ('read_sensitive', 'write', 'soft_delete', 'hard_delete', 'export', 'break_glass');
```

---

## 1. Visão Geral — Entidades por Domínio (Bounded Context)

| Domínio | Tabelas |
|---|---|
| Identidade & Acesso | `tenants`, `roles`, `permissions`, `role_permissions`, `users`, `user_roles`, `units` |
| Tenants & Billing | `plans`, `contracts`, `usage_events`, `usage_snapshots_monthly`, `invoices`, `consumption_reports` |
| Tutores & Pets | `tutors`, `pets`, `pet_conditions` |
| Atendimento & Telemedicina | `veterinarians`, `appointments`, `consultations` |
| Prontuário & Documentos | `medical_records`, `prescriptions`, `prescription_items`, `files` |
| Consentimento & LGPD | `consents`, `data_subject_requests` |
| Notificações | `notifications` |
| Auditoria | `audit_logs` (append-only, isolada das demais por design) |

---

## 2. Identidade & Acesso

### `tenants` — municípios (o tenant multi-tenant)
```sql
CREATE TABLE tenants (
  id UUID PRIMARY KEY,  -- gerado como UUIDv7 na aplicação (ver 0.1a)
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,          -- usado em subdomínio/URL: joaopessoa.vetremoto.com
  cnpj TEXT,
  status tenant_status NOT NULL DEFAULT 'onboarding',
  manager_name TEXT,                   -- Gestor Municipal, exibido no drawer do Admin
  manager_email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### `units` — postos/clínicas dentro de um município (opcional, RBAC escopa por aqui quando aplicável)
```sql
CREATE TABLE units (
  id UUID PRIMARY KEY,  -- gerado como UUIDv7 na aplicação (ver 0.1a)
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  name TEXT NOT NULL,
  address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_units_tenant ON units(tenant_id);
```

### `roles` e `permissions` — catálogo global de papéis e permissões (RBAC, seção 3 da spec técnica)
```sql
CREATE TABLE roles (
  id UUID PRIMARY KEY,  -- gerado como UUIDv7 na aplicação (ver 0.1a)
  code TEXT NOT NULL UNIQUE,     -- ex.: 'citizen', 'veterinarian', 'municipal_admin', 'platform_admin', 'auditor'
  description TEXT NOT NULL
);

CREATE TABLE permissions (
  id UUID PRIMARY KEY,  -- gerado como UUIDv7 na aplicação (ver 0.1a)
  code TEXT NOT NULL UNIQUE,     -- ex.: 'medical_record.read', 'billing.export', 'tenant.hard_delete'
  description TEXT NOT NULL
);

CREATE TABLE role_permissions (
  role_id UUID NOT NULL REFERENCES roles(id),
  permission_id UUID NOT NULL REFERENCES permissions(id),
  can_read BOOLEAN NOT NULL DEFAULT false,
  can_write BOOLEAN NOT NULL DEFAULT false,
  can_delete BOOLEAN NOT NULL DEFAULT false,
  can_export BOOLEAN NOT NULL DEFAULT false,
  PRIMARY KEY (role_id, permission_id)
);
```
*Esta tabela é exatamente o que alimenta o modal "Matriz de permissões" do painel do Administrador da Plataforma.*

### `users` — identidade de qualquer ator humano do sistema (cidadão, veterinário, staff, admin)
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY,  -- gerado como UUIDv7 na aplicação (ver 0.1a)
  tenant_id UUID REFERENCES tenants(id),   -- NULL para staff global da plataforma (Admin, Suporte, Auditor global)
  full_name TEXT NOT NULL,
  email CITEXT NOT NULL,
  phone TEXT,
  password_hash TEXT,                       -- ou referência a IdP externo (Cognito/Keycloak sub)
  external_idp_subject TEXT,
  mfa_enabled BOOLEAN NOT NULL DEFAULT false,
  status user_status NOT NULL DEFAULT 'invited',
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, email)                 -- mesmo e-mail pode existir em tenants diferentes; único por tenant
);
CREATE INDEX idx_users_tenant ON users(tenant_id);
```

### `user_roles` — associação usuário × papel, com escopo opcional de tenant/unidade
```sql
CREATE TABLE user_roles (
  id UUID PRIMARY KEY,  -- gerado como UUIDv7 na aplicação (ver 0.1a)
  user_id UUID NOT NULL REFERENCES users(id),
  role_id UUID NOT NULL REFERENCES roles(id),
  tenant_id UUID REFERENCES tenants(id),    -- NULL = escopo global (ex.: Admin da Plataforma)
  unit_id UUID REFERENCES units(id),        -- opcional, escopo mais fino
  granted_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role_id, tenant_id, unit_id)
);
CREATE INDEX idx_user_roles_user ON user_roles(user_id);
```
*Um usuário pode ter múltiplos papéis (ex. um Coordenador que também atende). Papel sem `tenant_id` = escopo global, cobrindo a equipe da plataforma (seção 3, tabela RBAC).*

---

## 3. Tenants & Billing

### `plans` — planos comerciais (seção 20 da spec técnica)
```sql
CREATE TABLE plans (
  id UUID PRIMARY KEY,  -- gerado como UUIDv7 na aplicação (ver 0.1a)
  name TEXT NOT NULL UNIQUE,          -- Piloto, Small, Medium, Large, Enterprise
  min_lives INTEGER NOT NULL DEFAULT 0,
  max_lives INTEGER,                  -- NULL = sem teto superior (Enterprise)
  base_price NUMERIC(12,2) NOT NULL,
  visibility plan_visibility NOT NULL DEFAULT 'available',
  internal_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (max_lives IS NULL OR max_lives > min_lives)
);
```

### `contracts` — vínculo tenant × plano, com vigência (histórico preservado, nunca sobrescrito)
```sql
CREATE TABLE contracts (
  id UUID PRIMARY KEY,  -- gerado como UUIDv7 na aplicação (ver 0.1a)
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  plan_id UUID NOT NULL REFERENCES plans(id),
  contracted_lives INTEGER NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE,                      -- NULL = vigente
  is_current BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_contracts_tenant ON contracts(tenant_id);
-- Garante um único contrato "vigente" por tenant por vez:
CREATE UNIQUE INDEX idx_contracts_one_current_per_tenant
  ON contracts(tenant_id) WHERE is_current = true;
```
*Upgrade/downgrade de plano nunca faz `UPDATE` no contrato antigo — encerra (`end_date`, `is_current = false`) e cria um novo registro, preservando histórico para a aba "Contrato" do drawer de Municípios.*

### `usage_events` — eventos brutos de ativação/inativação de vida (fonte de verdade do billing)
```sql
CREATE TABLE usage_events (
  id UUID PRIMARY KEY,  -- gerado como UUIDv7 na aplicação (ver 0.1a)
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  pet_id UUID NOT NULL REFERENCES pets(id),
  event_type usage_event_type NOT NULL,
  event_date DATE NOT NULL,
  source TEXT NOT NULL,               -- 'consultation', 'manual_admin', 'inactivity_job'
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_usage_events_tenant_date ON usage_events(tenant_id, event_date);
```
*"Vida ativa" (seção 4 da spec técnica) é derivada, não armazenada diretamente: pet com evento `activated` sem `deactivated` correspondente nos últimos N dias parametrizáveis por contrato. O cálculo roda como job assíncrono diário que popula `usage_snapshots_monthly`.*

### `usage_snapshots_monthly` — fechamento mensal agregado por tenant
```sql
CREATE TABLE usage_snapshots_monthly (
  id UUID PRIMARY KEY,  -- gerado como UUIDv7 na aplicação (ver 0.1a)
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  period DATE NOT NULL,               -- sempre dia 1 do mês de referência
  active_lives_count INTEGER NOT NULL,
  contracted_lives INTEGER NOT NULL,
  amount_due NUMERIC(12,2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'open', -- open | closed
  closed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, period)
);
```

### `invoices` — fatura gerada a partir do fechamento
```sql
CREATE TABLE invoices (
  id UUID PRIMARY KEY,  -- gerado como UUIDv7 na aplicação (ver 0.1a)
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  usage_snapshot_id UUID NOT NULL REFERENCES usage_snapshots_monthly(id),
  amount NUMERIC(12,2) NOT NULL,
  due_date DATE NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CONSTRAINT chk_invoice_status CHECK (status IN
      ('pending','paid','overdue','cancelled')),
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- status como VARCHAR+CHECK (não ENUM) por decisão do item 0.1(b) — financeiro tende a ganhar estados novos (ex. 'disputed', 'refunded').
CREATE INDEX idx_invoices_tenant_status ON invoices(tenant_id, status);
```

### `consumption_reports` — registro do fluxo "Gerar Relatório de Consumo" (seção 6.4)
```sql
CREATE TABLE consumption_reports (
  id UUID PRIMARY KEY,  -- gerado como UUIDv7 na aplicação (ver 0.1a)
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  period DATE NOT NULL,
  generated_by UUID NOT NULL REFERENCES users(id),
  sent_to_email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'sent',  -- sent | failed
  file_id UUID REFERENCES files(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

---

## 4. Tutores & Pets

### `tutors`
```sql
CREATE TABLE tutors (
  id UUID PRIMARY KEY,  -- gerado como UUIDv7 na aplicação (ver 0.1a)
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  user_id UUID NOT NULL REFERENCES users(id),
  cpf TEXT,                            -- coleta opcional/parametrizável (seção 12, minimização de dados)
  phone TEXT,
  address TEXT,
  consent_version TEXT,                -- FK lógica para consents.version aceita mais recente
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id)
);
CREATE INDEX idx_tutors_tenant ON tutors(tenant_id);
-- cpf, quando coletado, é criptografado a nível de coluna (pgcrypto) na camada de aplicação/migração — não fica em texto plano.
```

### `pets`
```sql
CREATE TABLE pets (
  id UUID PRIMARY KEY,  -- gerado como UUIDv7 na aplicação (ver 0.1a)
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  tutor_id UUID NOT NULL REFERENCES tutors(id),
  name TEXT NOT NULL,
  species pet_species NOT NULL,
  breed TEXT,
  sex TEXT,
  birth_date_approx DATE,
  weight_kg NUMERIC(5,2),
  size TEXT,                          -- pequeno/médio/grande
  microchip TEXT,
  status pet_status NOT NULL DEFAULT 'active',
  photo_s3_key TEXT,
  deduplication_key TEXT NOT NULL,    -- hash(tutor_id + nome + espécie + data_nasc_aproximada)
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_pets_tenant ON pets(tenant_id);
CREATE INDEX idx_pets_tutor ON pets(tutor_id);
CREATE UNIQUE INDEX idx_pets_microchip ON pets(microchip) WHERE microchip IS NOT NULL; -- único globalmente, não só por tenant
CREATE INDEX idx_pets_dedup_key ON pets(tenant_id, deduplication_key);
```
*O índice único de `microchip` é intencionalmente **global** (sem `tenant_id`), conforme regra de negócio da seção 4: microchip é um identificador físico único do animal, não pode se repetir entre municípios diferentes.*

### `pet_conditions` — comorbidades/condições relevantes (exibidas no card de contexto do atendimento)
```sql
CREATE TABLE pet_conditions (
  id UUID PRIMARY KEY,  -- gerado como UUIDv7 na aplicação (ver 0.1a)
  pet_id UUID NOT NULL REFERENCES pets(id),
  condition_name TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  noted_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_pet_conditions_pet ON pet_conditions(pet_id);
```

---

## 5. Atendimento & Telemedicina

### `veterinarians`
```sql
CREATE TABLE veterinarians (
  id UUID PRIMARY KEY,  -- gerado como UUIDv7 na aplicação (ver 0.1a)
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  user_id UUID NOT NULL REFERENCES users(id),
  crmv TEXT NOT NULL,
  specialties TEXT[],
  availability_status TEXT NOT NULL DEFAULT 'away', -- available | away
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id)
);
CREATE INDEX idx_vets_tenant ON veterinarians(tenant_id);
```

### `appointments` — cobre tanto fila de demanda quanto agenda marcada
```sql
CREATE TABLE appointments (
  id UUID PRIMARY KEY,  -- gerado como UUIDv7 na aplicação (ver 0.1a)
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  pet_id UUID NOT NULL REFERENCES pets(id),
  vet_id UUID REFERENCES veterinarians(id),   -- NULL enquanto na fila sem atribuição
  appointment_type appointment_type NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'queued'
    CONSTRAINT chk_appointment_status CHECK (status IN
      ('queued','scheduled','in_progress','completed','cancelled','no_show')),
  scheduled_at TIMESTAMPTZ,                    -- NULL para itens de fila por demanda
  reason_text TEXT NOT NULL,                   -- "Motivo" exibido no dashboard do veterinário
  triage_classification triage_classification,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- status como VARCHAR+CHECK (não ENUM) por decisão do item 0.1(b) — evita ALTER TYPE bloqueante quando a régua de fila mudar.
CREATE INDEX idx_appointments_tenant_status ON appointments(tenant_id, status);
CREATE INDEX idx_appointments_vet ON appointments(vet_id, scheduled_at);
CREATE INDEX idx_appointments_pet ON appointments(pet_id);
```
*A "Fila de Espera" do módulo veterinário é simplesmente `appointments WHERE appointment_type = 'on_demand' AND status = 'queued' AND tenant_id = ...`, ordenado por `created_at`.*

### `consultations` — sessão real de telemedicina vinculada a um appointment
```sql
CREATE TABLE consultations (
  id UUID PRIMARY KEY,  -- gerado como UUIDv7 na aplicação (ver 0.1a)
  appointment_id UUID NOT NULL UNIQUE REFERENCES appointments(id),
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  channel consultation_channel NOT NULL DEFAULT 'video',
  connection_fallback_used BOOLEAN NOT NULL DEFAULT false, -- vídeo caiu para chat/áudio
  consent_id UUID REFERENCES consents(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

---

## 6. Prontuário & Documentos

### `medical_records`
```sql
CREATE TABLE medical_records (
  id UUID PRIMARY KEY,  -- gerado como UUIDv7 na aplicação (ver 0.1a)
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  pet_id UUID NOT NULL REFERENCES pets(id),
  consultation_id UUID NOT NULL UNIQUE REFERENCES consultations(id),
  vet_id UUID NOT NULL REFERENCES veterinarians(id),
  queixa TEXT,
  anamnese TEXT,
  avaliacao TEXT,
  diagnostico TEXT,
  conduta TEXT,
  created_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_medical_records_pet ON medical_records(pet_id, created_at DESC); -- alimenta a timeline do Histórico de Pacientes
CREATE INDEX idx_medical_records_tenant ON medical_records(tenant_id);
```

### `prescriptions` e `prescription_items`
```sql
CREATE TABLE prescriptions (
  id UUID PRIMARY KEY,  -- gerado como UUIDv7 na aplicação (ver 0.1a)
  medical_record_id UUID NOT NULL REFERENCES medical_records(id),
  issued_by UUID NOT NULL REFERENCES users(id),
  pdf_file_id UUID REFERENCES files(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE prescription_items (
  id UUID PRIMARY KEY,  -- gerado como UUIDv7 na aplicação (ver 0.1a)
  prescription_id UUID NOT NULL REFERENCES prescriptions(id) ON DELETE CASCADE,
  medication TEXT NOT NULL,
  dosage TEXT,
  frequency TEXT,
  duration TEXT,
  sort_order SMALLINT NOT NULL DEFAULT 0
);
CREATE INDEX idx_rx_items_prescription ON prescription_items(prescription_id);
```

### `files` — metadados de qualquer arquivo (S3 é o storage real; esta tabela guarda referência + auditoria de acesso)
```sql
CREATE TABLE files (
  id UUID PRIMARY KEY,  -- gerado como UUIDv7 na aplicação (ver 0.1a)
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  owner_type file_owner_type NOT NULL,
  owner_id UUID NOT NULL,
  s3_key TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  checksum TEXT NOT NULL,
  uploaded_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_files_owner ON files(owner_type, owner_id);
CREATE INDEX idx_files_tenant ON files(tenant_id);
```
*`owner_id` é polimórfico por design (sem FK direta) — aceito porque simplifica um único ponto de metadados de arquivo para múltiplos tipos de dono; integridade garantida na camada de aplicação, não no banco.*

---

## 7. Consentimento & LGPD

### `consents`
```sql
CREATE TABLE consents (
  id UUID PRIMARY KEY,  -- gerado como UUIDv7 na aplicação (ver 0.1a)
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  user_id UUID NOT NULL REFERENCES users(id),
  consent_type consent_type NOT NULL,
  version TEXT NOT NULL,
  accepted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ip_address INET
);
CREATE INDEX idx_consents_user ON consents(user_id, consent_type);
```

### `data_subject_requests` — fluxo de exercício de direitos do titular (seção 6.5)
```sql
CREATE TABLE data_subject_requests (
  id UUID PRIMARY KEY,  -- gerado como UUIDv7 na aplicação (ver 0.1a)
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  user_id UUID NOT NULL REFERENCES users(id),
  request_type TEXT NOT NULL,   -- access | correction | portability | elimination
  status TEXT NOT NULL DEFAULT 'pending',
  sla_due_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ,
  resolved_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```
*Uma solicitação de eliminação (`elimination`) aprovada e concluída é o gatilho de negócio que gera um evento `hard_delete` em `audit_logs` — nunca o inverso.*

---

## 8. Notificações

```sql
CREATE TABLE notifications (
  id UUID PRIMARY KEY,  -- gerado como UUIDv7 na aplicação (ver 0.1a)
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  user_id UUID NOT NULL REFERENCES users(id),
  channel notification_channel NOT NULL,
  template_code TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}',
  status notification_status NOT NULL DEFAULT 'queued',
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_notifications_user ON notifications(user_id, status);
```

---

## 9. Auditoria — `audit_logs` (append-only, isolada por design)

```sql
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY,  -- gerado como UUIDv7 na aplicação (ver 0.1a)
  tenant_id UUID REFERENCES tenants(id),   -- NULL = evento global (ex. ação do Admin da Plataforma sem tenant específico)
  actor_id UUID NOT NULL REFERENCES users(id),
  action audit_action NOT NULL,
  resource_type TEXT NOT NULL,             -- 'pet', 'medical_record', 'invoice', 'user_roles', ...
  resource_id UUID NOT NULL,
  before JSONB,
  after JSONB,
  justification TEXT,                      -- obrigatório para 'break_glass' e 'hard_delete' (checado na aplicação)
  ip_address INET,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
) PARTITION BY RANGE (created_at);

-- Partição mensal (facilita retenção/arquivamento e mantém índice performático em alto volume — seção 9/21 da spec técnica):
CREATE TABLE audit_logs_2026_08 PARTITION OF audit_logs
  FOR VALUES FROM ('2026-08-01') TO ('2026-09-01');

CREATE INDEX idx_audit_tenant_date ON audit_logs(tenant_id, created_at DESC);
CREATE INDEX idx_audit_actor ON audit_logs(actor_id, created_at DESC);
CREATE INDEX idx_audit_resource ON audit_logs(resource_type, resource_id);
CREATE INDEX idx_audit_critical_actions ON audit_logs(action, created_at DESC)
  WHERE action IN ('hard_delete', 'break_glass');  -- suporta o destaque permanente na UI de Auditoria Global
```

**Garantia de imutabilidade a nível de banco** (nenhum papel de aplicação, nem o Admin da Plataforma, pode alterar/apagar um log já gravado):
```sql
REVOKE UPDATE, DELETE ON audit_logs FROM app_user;
-- Apenas um papel de manutenção de infraestrutura (não usado pela aplicação) tem permissão de DDL sobre partições antigas para expurgo por política de retenção contratual.
```

---

## 10. Row Level Security — Padrão Aplicado a Toda Tabela Multi-Tenant

```sql
ALTER TABLE pets ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_pets ON pets
  USING (tenant_id = current_setting('app.current_tenant_id')::uuid);
```
*A aplicação (middleware obrigatório, seção 10 da spec técnica) executa **`SET LOCAL app.current_tenant_id = '<uuid>'`** — não `SET` de sessão — no início de cada transação de request, derivado do token JWT autenticado e nunca aceito como parâmetro vindo do cliente. `SET LOCAL` é escopado à transação corrente e revertido automaticamente pelo PostgreSQL no `COMMIT`/`ROLLBACK`, o que evita por construção o risco de uma conexão do HikariCP devolvida ao pool "vazar" o `tenant_id` de uma requisição anterior para a próxima que reutilizar aquela conexão física (ver detalhamento do risco e da mitigação de defesa em profundidade no item 0.1c). Esse mesmo padrão de política se repete em: `tutors`, `pets`, `appointments`, `consultations`, `medical_records`, `prescriptions`, `usage_events`, `usage_snapshots_monthly`, `invoices`, `notifications`, `consents`, `units`, `veterinarians`.*

**Exceção deliberada — `users` e `audit_logs`:** possuem política mais permissiva, já que Admin da Plataforma e Auditor com escopo global (seção 3) precisam consultar múltiplos tenants; nesses casos, a política RLS verifica um *claim* adicional (`app.is_global_scope = true`) setado pela aplicação somente quando o papel do ator autenticado permite escopo global — mantendo o mesmo mecanismo de defesa em profundidade sem quebrar o caso de uso do painel do Administrador.

---

## 11. Diagrama de Relacionamentos (visão simplificada)

```
tenants ──┬──< units
          ├──< contracts >── plans
          ├──< users ──< user_roles >── roles ── role_permissions ── permissions
          ├──< tutors ──< pets ──< pet_conditions
          │                 └──< usage_events
          ├──< veterinarians
          ├──< appointments >── pets
          │        └──1:1── consultations ──< medical_records ──< prescriptions ──< prescription_items
          ├──< usage_snapshots_monthly ──< invoices
          ├──< consumption_reports
          ├──< consents
          ├──< data_subject_requests
          ├──< notifications
          └──< audit_logs (partition by month; tenant_id nullable para eventos globais)

files ── referenciado por (pet | medical_record | prescription | consultation | consumption_report), via owner_type/owner_id
```

**Cardinalidades-chave:**
- `tenant` 1—N `contracts` (histórico), mas apenas 1 `is_current = true` por vez.
- `tutor` 1—N `pets`; `pet` N—1 `tutor` (nunca compartilhado entre tutores diretamente — transferência de tutela, se necessária, é modelada como novo registro + evento de auditoria, não `UPDATE` silencioso).
- `appointment` 1—1 `consultation` (só existe consulta se o atendimento efetivamente ocorreu).
- `consultation` 1—1 `medical_record` (todo atendimento realizado gera exatamente um prontuário).
- `medical_record` 1—N `prescriptions` (raramente mais de uma, mas o modelo permite reemissão sem perder a original).
- `pet` 1—N `medical_records` ao longo do tempo → é exatamente a query que popula a timeline da tela "Histórico de Pacientes".

---

## 12. Regras de Negócio Mapeadas para o Banco

| Regra (spec técnica) | Implementação no modelo |
|---|---|
| Vida ativa = interação nos últimos N dias (seção 4) | Calculada via job assíncrono lendo `usage_events`, nunca um campo booleano direto em `pets` — evita inconsistência entre o status exibido e a janela de tempo parametrizável por contrato. |
| Anti-duplicidade de pet (seção 4) | `deduplication_key` indexado por tenant + `microchip` único global. Fluxo de merge é decisão humana (Atendente/Coordenador), não automático — não modelado como constraint de banco, e sim como fila de revisão na aplicação. |
| Segregação de dado clínico para Administrador Municipal (seção 3) | Não é uma constraint de banco — é uma política de RLS/aplicação adicional sobre `medical_records`, configurável por tenant via uma coluna `tenants.clinical_data_access_level` (a definir junto ao time de produto). |
| Break-glass auditado (seção 3) | `audit_logs.action = 'break_glass'` com `justification` obrigatório, validado na camada de aplicação antes do INSERT (constraint `CHECK` complementar pode reforçar: `CHECK (action != 'break_glass' OR justification IS NOT NULL)`). |
| Hard-delete governado (seção 12) | Nunca é um `DELETE` direto disparado pela aplicação padrão — apenas uma função/procedure privilegiada, chamada exclusivamente pelo fluxo de `data_subject_requests` aprovado, que executa o delete dentro da mesma transação que grava o `audit_logs` correspondente. |
| Fatura antes do fechamento (seção 6.4) | `consumption_reports` é gerado e enviado **antes** de `usage_snapshots_monthly.status` mudar para `closed` — a aplicação bloqueia o fechamento se não houver um `consumption_report` correspondente ao período. |
| Retenção diferenciada por tipo de dado (seção 12) | Não modelada como TTL automático de banco (arriscado para dado de prontuário) — implementada como job de anonimização/arquivamento com política por tipo de tabela, documentada fora do schema. |

---

## 13. Índices — Resumo de Performance Crítica

- Toda tabela com `tenant_id` tem índice simples em `tenant_id` no mínimo (RLS se beneficia diretamente).
- `medical_records(pet_id, created_at DESC)` — timeline do histórico é a query mais repetida do módulo veterinário.
- `appointments(vet_id, scheduled_at)` e `appointments(tenant_id, status)` — dashboard e fila de espera.
- `audit_logs` particionada por mês + índice parcial para `hard_delete`/`break_glass` — evita scan completo do log em buscas de compliance.
- `usage_events(tenant_id, event_date)` — job diário de agregação de billing.

---

## Observações finais para implementação

1. **Nenhuma tabela de negócio tem `DELETE` físico exposto pela aplicação padrão**, exceto o fluxo único e auditado de hard-delete descrito na seção 12 deste documento — reforça a mesma regra já estabelecida no painel de Auditoria da UI.
2. **`tenant_id` nunca é opcional por acidente** — as únicas tabelas com `tenant_id` nullable (`users`, `audit_logs`) são exceções deliberadas para cobrir a equipe/eventos globais da plataforma, nunca por omissão de design.
3. Este modelo é a base para as migrations Flyway/Liquibase do backend Spring Boot (seção 7/9 da spec técnica) — cada bounded context listado na seção 1 deste documento mapeia 1:1 para os módulos Maven já definidos (Identidade, Pets, Atendimento, Telemedicina, Billing, Notificações).
4. Campos de texto livre de prontuário (`queixa`, `anamnese`, `avaliacao`, `diagnostico`, `conduta`) são tratados como dado sensível por precaução (seção 12) — criptografia de coluna via `pgcrypto` é candidata natural para essas colunas especificamente, a validar custo de performance em queries de busca/timeline antes de decidir aplicar em produção.
5. **Geração de PK via UUIDv7 (seção 0.1a) é uma dependência de implementação do backend**, não apenas de schema — o `IdentifierGenerator` customizado no Hibernate precisa existir antes da primeira migration rodar em ambiente com volume real; usar `gen_random_uuid()` como placeholder em desenvolvimento inicial é aceitável, mas não deve chegar a produção.
6. **A mitigação `SET LOCAL` (seção 0.1c) depende da disciplina de nunca abrir uma conexão fora de uma transação gerenciada pelo Spring** para setar `app.current_tenant_id` — qualquer acesso direto ao `DataSource` fora de `@Transactional` reabre o risco de vazamento entre requisições e deve ser tratado como bug crítico de segurança, não como detalhe de implementação.
