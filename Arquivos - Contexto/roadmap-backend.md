# VetRemoto — Roadmap de Desenvolvimento Backend
## Java 25 · Spring Boot 4.1.1 · Maven · Monólito Modular · MVP

> **Referências base:** [especificacao-tecnica-vetremoto.md](file:///c:/Users/wesqu/OneDrive/Área de Trabalho/VetRemoto/Arquivos - Contexto/especificacao-tecnica-vetremoto.md) · [vetremoto-modelo-de-dados-postgresql_V2.md](file:///c:/Users/wesqu/OneDrive/Área de Trabalho/VetRemoto/Arquivos - Contexto/vetremoto-modelo-de-dados-postgresql_V2.md) · 8 OpenAPI specs · 11 Migrations Flyway

---

## Stack Definida

| Decisão | Escolha |
|---|---|
| **Linguagem** | Java 25 |
| **Framework** | Spring Boot 4.1.1 |
| **Build** | Maven (`pom.xml`) |
| **Properties** | YAML (`application.yml` por perfil) |
| **Auth (MVP)** | JWT + Spring Security (implementação própria) |
| **Auth (Futuro — V2/V3)** | Migração para AWS Cognito como IdP externo |

> [!IMPORTANT]
> **Estratégia de Auth em duas etapas:** No MVP, a autenticação será implementada diretamente com **Spring Security + JWT** (emissão, validação e rotação de tokens gerenciados pela própria aplicação). A abstração deve ser projetada para que, em V2/V3, seja possível substituir o emissor de tokens por **AWS Cognito** com o mínimo de impacto — o backend continuará sendo um Resource Server que valida JWT, apenas trocando o emissor. O `JwtAuthenticationConverter` e as claims customizadas (`tenant_id`, `roles`, `is_global_scope`) devem ser desacopladas do emissor desde o início.

---

## Visão Geral das Fases

```
FASE 1 ──► FASE 2 ──► FASE 3 ──► FASE 4 ──► FASE 5 ──► FASE 6
Scaffold   Banco &    Auth &      Domínios    Hardening   CI/CD &
& Estrutura  Migrations  RBAC       de Negócio  & Obs.      Deploy
```

| Fase | Nome | Estimativa | Critério de saída |
|------|------|-----------|-------------------|
| 1 | Scaffold & Estrutura do Projeto | 1–2 dias | Projeto sobe, health check responde |
| 2 | Banco, Migrations & Multi-Tenancy | 2–3 dias | RLS funcionando, todas as migrations aplicadas |
| 3 | Identidade, Auth & RBAC | 3–5 dias | Login + MFA + RBAC por rota funcionando |
| 4 | Domínios de Negócio | 10–14 dias | Todos os endpoints OpenAPI implementados |
| 5 | Hardening, Segurança & Observabilidade | 3–4 dias | Auditoria imutável, rate limiting, tracing |
| 6 | CI/CD, Testes & Deploy AWS | 3–4 dias | Pipeline verde, deploy ECS Fargate |

---

## FASE 1 — Scaffold & Estrutura do Projeto

> **Objetivo:** ter um projeto Spring Boot modular compilando, com a estrutura de pacotes por bounded context definida e pronta para receber código.

### 1.1 Inicialização do Projeto
- [ ] Criar projeto via **Spring Initializr** com:
  - Java 25, **Maven** (`pom.xml`) com Maven Wrapper (`mvnw`)
  - Spring Boot `4.1.1`
  - Dependências base: `spring-boot-starter-web`, `spring-boot-starter-validation`, `spring-boot-starter-actuator`
- [ ] Configurar **properties em YAML** — `src/main/resources/application.yml` com perfis:
  ```
  application.yml          ← configurações comuns
  application-dev.yml      ← banco local, logs verbose, Swagger ativo
  application-test.yml     ← Testcontainers, H2 não (Postgres real via TC)
  application-prod.yml     ← vars via env/Secrets Manager, Swagger inativo
  ```
- [ ] Definir estrutura de módulos/pacotes por bounded context:
  ```
  com.vetremoto/
  ├── identity/          # Autenticação, usuários, roles
  ├── pets/              # Pets, tutores, condições
  ├── appointment/       # Triagem, agendamento, fila
  ├── teleconsultation/  # Consulta, sessão de vídeo/chat
  ├── medicalrecord/     # Prontuário, prescrição, arquivos
  ├── billing/           # Planos, contratos, vidas, faturas
  ├── notification/      # Notificações multicanal
  ├── lgpd/              # Consentimentos, DSAR
  ├── audit/             # Log imutável de auditoria
  └── shared/            # DTOs comuns, exceções, utils
  ```
- [ ] `GET /actuator/health` respondendo `200 UP`

### 1.2 Dependências Core (`pom.xml`)
- [ ] Parent: `spring-boot-starter-parent` versão `4.1.1`
- [ ] Java version: `<java.version>25</java.version>`
- [ ] Adicionar dependências:
  ```xml
  <!-- Web & Validação -->
  spring-boot-starter-web
  spring-boot-starter-validation
  spring-boot-starter-actuator

  <!-- Segurança & Auth (MVP: JWT próprio; preparado para Cognito) -->
  spring-boot-starter-security
  spring-boot-starter-oauth2-resource-server   ← valida JWT; emissor configurável via YAML

  <!-- Dados -->
  spring-boot-starter-data-jpa
  spring-boot-starter-data-redis
  flyway-core + flyway-database-postgresql
  postgresql (driver)

  <!-- Utilitários -->
  springdoc-openapi-starter-webmvc-ui          ← Swagger UI
  com.github.f4b6a3:uuid-creator               ← UUIDv7
  org.mapstruct:mapstruct                       ← DTO ↔ Entity
  org.projectlombok:lombok

  <!-- Testes -->
  spring-boot-starter-test
  org.testcontainers:postgresql
  org.testcontainers:junit-jupiter
  ```
- [ ] Configurar **Maven Wrapper** (`mvnw`) para builds reproduzíveis sem Maven instalado localmente
- [ ] Configurar **Swagger UI** em `/swagger-ui.html` (desabilitado via YAML em `prod`)

### 1.3 Estrutura Compartilhada (`shared/`)
- [ ] `ApiResponse<T>` — envelope padrão de resposta
- [ ] `PageResponse<T>` — paginação padronizada (Spring Data `Page`)
- [ ] `ErrorResponse` — formato de erro conforme OpenAPI spec
- [ ] `GlobalExceptionHandler` (`@ControllerAdvice`) — sem stack trace no response
- [ ] `IdGenerator` — wrapper do UUIDv7 via `uuid-creator`
- [ ] `BaseEntity` — `id UUID`, `createdAt`, `updatedAt` com `@MappedSuperclass`

---

## FASE 2 — Banco, Migrations & Multi-Tenancy

> **Objetivo:** banco inicializado com todas as migrations, RLS configurado e contexto de tenant injetado automaticamente em toda requisição.

### 2.1 Configuração do PostgreSQL
- [ ] Configurar `DataSource` + **HikariCP** (pool sizing para ECS Fargate: `max-pool-size=10`)
- [ ] Configurar **Flyway** — `baseline-on-migrate: true`, path `classpath:db/migration`
- [ ] Criar usuário `app_user` no banco com permissões restritas:
  ```sql
  REVOKE UPDATE, DELETE ON audit_logs FROM app_user;
  ```

### 2.2 Aplicar Migrations (V1–V11)
Migrar os SQLs já definidos em `/migrations/`:

| Migration | Conteúdo | Observação |
|-----------|----------|------------|
| `V1` | Tenants, Users, Roles, Permissions | Base de identidade |
| `V2` | Pets, Appointments | Domínios principais |
| `V3` | Row Level Security | Isolamento multi-tenant |
| `V4` | RBAC, Units | Controle de acesso fino |
| `V5` | Veterinarians, Consultations | Módulo de atendimento |
| `V6` | Medical Records, Prescriptions | Prontuário |
| `V7` | Consents, LGPD | Compliance |
| `V8` | Notifications | Canal de comunicação |
| `V9` | Billing | Faturamento |
| `V10` | Audit Logs (particionada) | Imutável |
| `V11` | Seed Roles & Permissions | Dados iniciais RBAC |

### 2.3 Multi-Tenancy com RLS

> [!IMPORTANT]
> Este é o ponto mais crítico de segurança de toda a aplicação.

- [ ] **`TenantContext`** — ThreadLocal que armazena o `tenant_id` da requisição atual
- [ ] **`TenantFilter`** (`OncePerRequestFilter`) — extrai `tenant_id` do JWT e popula o `TenantContext`
- [ ] **`TenantAwareDataSource`** — executa `SET LOCAL app.current_tenant_id = '<uuid>'` dentro de `@Transactional` (nunca `SET` de sessão)
- [ ] **`HikariCP connection checkin hook`** — executa `RESET ALL` ao devolver conexão ao pool (defesa em profundidade)
- [ ] Teste de integração: duas requisições concorrentes de tenants diferentes nunca veem dados um do outro

### 2.4 Entidades JPA (por bounded context)
Para cada bounded context, criar:
- [ ] `@Entity` com `@Table`, campos com tipos corretos, `@Column(nullable=false)` onde aplicável
- [ ] `@PrePersist` para `createdAt` / `updatedAt`
- [ ] `@GeneratedValue` customizado usando `IdGenerator` (UUIDv7)
- [ ] `Repository` extendendo `JpaRepository<Entity, UUID>`
- [ ] Nenhuma entidade exposta diretamente na API — sempre via DTO

---

## FASE 3 — Identidade, Autenticação & RBAC

> **Objetivo:** login com MFA, emissão/renovação de JWT, controle de acesso por papel e escopo de tenant em toda rota.

### 3.1 Autenticação JWT (MVP — Spring Security puro)

> [!NOTE]
> **MVP:** JWT emitido e validado pela própria aplicação Spring Security. **Futuro (V2/V3):** substituição do emissor por **AWS Cognito** — o backend permanece Resource Server, apenas muda a URL de JWKS no `application.yml`. Toda abstração deve isolar o emissor desde agora.

- [ ] Configurar **Spring Security** como Resource Server JWT:
  ```yaml
  # application-dev.yml (MVP — emissor próprio)
  spring:
    security:
      oauth2:
        resourceserver:
          jwt:
            issuer-uri: http://localhost:8080  # própria app, MVP

  # application-prod.yml (futuro — Cognito)
  # spring:
  #   security:
  #     oauth2:
  #       resourceserver:
  #         jwt:
  #           issuer-uri: https://cognito-idp.us-east-1.amazonaws.com/<pool-id>
  ```
- [ ] `JwtTokenProvider` — emissão de `access_token` (15 min) e `refresh_token` (7 dias) com chave RSA assimétrica (não HMAC — compatível com Cognito no futuro)
- [ ] `JwtAuthenticationConverter` customizado — extrai claims `tenant_id`, `roles[]`, `is_global_scope` do token; **desacoplado do emissor**
- [ ] `RefreshTokenService` — armazena hash do refresh token no Redis; rotativo (reuso = revogação de sessão)
- [ ] Claims do token padronizadas desde já para compatibilidade com Cognito:
  - `sub` → `user_id`
  - `custom:tenant_id` → `tenant_id`
  - `cognito:groups` → `roles[]` (mapeamento configurável)
  - `custom:is_global_scope` → `is_global_scope`

### 3.2 Endpoints de Auth (`/api/v1/auth/`)
Conforme [`vetremoto-api-identidade.yaml`](file:///c:/Users/wesqu/OneDrive/Área de Trabalho/VetRemoto/Arquivos - Contexto/OpenAPI/vetremoto-api-identidade.yaml):

- [ ] `POST /auth/login` — autenticação email+senha, retorna token ou `202 + mfa_challenge_id`
- [ ] `POST /auth/mfa/verify` — valida código OTP, emite token final
- [ ] `POST /auth/refresh` — refresh token rotativo (reuso = revogação de sessão)
- [ ] `POST /auth/logout` — revoga refresh token
- [ ] `GET /auth/me` — perfil do usuário autenticado (roles, escopos)

### 3.3 RBAC por Rota
- [ ] `@PreAuthorize` em cada Controller com papel exigido (conforme `x-required-roles` nas specs OpenAPI)
- [ ] `VetRemotoPermissionEvaluator` — avalia se o ator pode acessar o recurso específico (ex.: veterinário só acessa pet de paciente atribuído)
- [ ] `SecurityUtils` — helper para obter `currentUserId()`, `currentTenantId()`, `isGlobalScope()`
- [ ] Proteção contra **privilege escalation**: `municipal_admin` não pode criar `platform_admin`

### 3.4 Endpoints RBAC (`/api/v1/`)
Conforme [`vetremoto-api-rbac.yaml`](file:///c:/Users/wesqu/OneDrive/Área de Trabalho/VetRemoto/Arquivos - Contexto/OpenAPI/vetremoto-api-rbac.yaml):

- [ ] `GET /users` — listar usuários (filtro por tenant para `platform_admin`)
- [ ] `POST /users/invite` — convidar usuário (email + role inicial)
- [ ] `GET /users/{id}` — detalhar usuário
- [ ] `PATCH /users/{id}/status` — ativar/suspender
- [ ] `POST /users/{id}/roles` — conceder papel com escopo
- [ ] `DELETE /users/{id}/roles/{roleId}` — revogar papel
- [ ] `GET /roles` — catálogo de papéis
- [ ] `GET /roles/{id}/permissions` — matriz de permissões

---

## FASE 4 — Domínios de Negócio

> Cada subdomain segue o mesmo padrão: **Controller → Service → Repository → Entity/DTO**. Nenhum `tenant_id` aceito do cliente — sempre do `TenantContext`.

---

### 4A — Pets & Tutores
Conforme [`vetremoto-api-pets.yaml`](file:///c:/Users/wesqu/OneDrive/Área de Trabalho/VetRemoto/Arquivos - Contexto/OpenAPI/vetremoto-api-pets.yaml):

- [ ] `POST /pets` — criar pet com cálculo de `deduplication_key`; retorna `409` se duplicata suspeita
- [ ] `GET /pets` — listar pets do tutor autenticado (paginado)
- [ ] `GET /pets/{id}` — detalhar pet (tutor dono + vet com atendimento vinculado)
- [ ] `PATCH /pets/{id}` — atualizar parcialmente
- [ ] `DELETE /pets/{id}` — soft-delete; bloqueia se pet tem appointment `queued`/`in_progress`
- [ ] `GET /pets/{id}/conditions` — listar comorbidades
- [ ] `POST /pets/{id}/conditions` — registrar comorbidade (apenas veterinário)

**Regras de negócio:**
- [ ] `deduplication_key = hash(tutor_id + nome + espécie + data_nasc_aprox)`
- [ ] `microchip` único **global** (não por tenant)
- [ ] Todo evento de criação/inativação de pet publica evento SQS para módulo de Billing

---

### 4B — Triagem & Agendamento
Conforme [`vetremoto-api-triagem-agendamento.yaml`](file:///c:/Users/wesqu/OneDrive/Área de Trabalho/VetRemoto/Arquivos - Contexto/OpenAPI/vetremoto-api-triagem-agendamento.yaml):

- [ ] `POST /appointments` — criar solicitação com triagem; valida que `pet_id` pertence ao tutor
- [ ] `GET /appointments` — listagem filtrada por papel:
  - Cidadão: próprios appointments
  - Veterinário: fila `queued` + agenda própria
  - Coordenador: fila geral do tenant
- [ ] `GET /appointments/{id}` — detalhar
- [ ] `PATCH /appointments/{id}/status` — transição de status (validar máquina de estados)
- [ ] `POST /appointments/{id}/assign` — atribuir veterinário (Coordenador)
- [ ] `POST /consultations/{id}/start` — iniciar sessão de vídeo (Chime SDK)
- [ ] `POST /consultations/{id}/end` — encerrar sessão, registrar duração

**Regras de negócio:**
- [ ] Máquina de estados: `queued → scheduled → in_progress → completed | cancelled | no_show`
- [ ] `scheduled_at` obrigatório apenas para `appointment_type = scheduled`
- [ ] `triage_classification = emergency_redirect` → cria registro mas não bloqueia (apenas registra)
- [ ] Fila de demanda = `appointment_type='on_demand' AND status='queued'` ordenado por `created_at`

---

### 4C — Prontuário & Prescrição
Conforme [`vetremoto-api-prontuario.yaml`](file:///c:/Users/wesqu/OneDrive/Área de Trabalho/VetRemoto/Arquivos - Contexto/OpenAPI/vetremoto-api-prontuario.yaml):

- [ ] `POST /medical-records` — criar prontuário (um por `consultation_id`, constraint `UNIQUE`)
- [ ] `GET /medical-records/{id}` — detalhar (gera `audit_log action='read_sensitive'`)
- [ ] `PATCH /medical-records/{id}` — auto-save incremental durante atendimento
- [ ] `GET /pets/{id}/medical-records` — timeline do histórico (paginado por `created_at DESC`)
- [ ] `POST /medical-records/{id}/prescriptions` — emitir prescrição
- [ ] `GET /medical-records/{id}/prescriptions` — listar prescrições
- [ ] `GET /prescriptions/{id}/pdf` — gerar PDF via Lambda + S3 URL assinada

**Regras de negócio:**
- [ ] `409 Conflict` se já existe `medical_record` para aquele `consultation_id`
- [ ] Todo `GET` de prontuário gera evento de auditoria `read_sensitive`
- [ ] `vet_id` e `pet_id` resolvidos pelo backend a partir da `consultation_id` (não enviados no payload)

---

### 4D — Billing & Uso
Conforme [`vetremoto-api-billing.yaml`](file:///c:/Users/wesqu/OneDrive/Área de Trabalho/VetRemoto/Arquivos - Contexto/OpenAPI/vetremoto-api-billing.yaml):

- [ ] `GET /plans` — listar planos (`platform_admin` vê todos; `municipal_manager` só `available`)
- [ ] `POST /plans` — criar plano (apenas `platform_admin`)
- [ ] `PATCH /plans/{id}` — editar plano
- [ ] `GET /tenants/{id}/contracts` — histórico de contratos
- [ ] `POST /tenants/{id}/contracts` — criar contrato (encerra o anterior)
- [ ] `PATCH /tenants/{id}/contracts/current` — upgrade/downgrade
- [ ] `GET /tenants/{id}/usage` — snapshot de uso atual
- [ ] `GET /tenants/{id}/usage/history` — histórico mensal
- [ ] `GET /tenants/{id}/invoices` — listar faturas
- [ ] `PATCH /tenants/{id}/invoices/{id}/status` — marcar como paga
- [ ] `POST /tenants/{id}/consumption-reports` — gerar relatório de consumo
- [ ] `GET /usage/global` — agregado de todos os tenants (`platform_admin`)

**Jobs assíncronos (Lambda / Spring Scheduling):**
- [ ] **Job diário** — lê `usage_events`, calcula vidas ativas, atualiza `usage_snapshots_monthly`
- [ ] **Job mensal (fechamento)** — valida presença de `consumption_report`, fecha snapshot, gera `invoice`
- [ ] **Alerta de limite** — notifica gestor ao atingir 80%/100% das vidas contratadas

---

### 4E — Notificações & LGPD
Conforme [`vetremoto-api-notificacoes-lgpd.yaml`](file:///c:/Users/wesqu/OneDrive/Área de Trabalho/VetRemoto/Arquivos - Contexto/OpenAPI/vetremoto-api-notificacoes-lgpd.yaml):

**Notificações:**
- [ ] `GET /notifications` — listar notificações do usuário autenticado
- [ ] `PATCH /notifications/{id}/read` — marcar como lida
- [ ] `NotificationDispatcher` — consome fila SQS e envia por canal (in-app, SMS, e-mail; WhatsApp na V2)

**Consentimento:**
- [ ] `POST /consents` — registrar aceite (tipo, versão, IP do usuário)
- [ ] `GET /consents` — listar consentimentos do usuário

**LGPD — Exercício de Direitos:**
- [ ] `POST /data-subject-requests` — abrir solicitação (acesso / correção / portabilidade / eliminação)
- [ ] `GET /data-subject-requests` — listar próprias solicitações
- [ ] `GET /data-subject-requests/{id}` — detalhar (staff vê todos do tenant)
- [ ] `PATCH /data-subject-requests/{id}/resolve` — resolver solicitação (gera `audit_log` obrigatório)

**Regra crítica:**
- [ ] Hard-delete de `elimination` SOMENTE via procedure privilegiada dentro de transação que grava `audit_log` simultaneamente

---

### 4F — Auditoria
Conforme [`vetremoto-api-auditoria.yaml`](file:///c:/Users/wesqu/OneDrive/Área de Trabalho/VetRemoto/Arquivos - Contexto/OpenAPI/vetremoto-api-auditoria.yaml):

- [ ] `GET /audit-logs` — paginação por **cursor** (não por página), filtros por tenant/ator/ação/recurso/período
- [ ] `GET /audit-logs/{id}` — detalhe com diff `before`/`after`
- [ ] `POST /audit-logs/exports` — exportação assíncrona (CSV/PDF) com marca d'água → `202 Accepted`
- [ ] `GET /audit-logs/exports/{id}` — status + URL assinada S3

**`AuditService` (publicação):**
- [ ] `@TransactionalEventListener` — publica evento de auditoria APÓS commit (nunca antes)
- [ ] SQS consumer persiste em `audit_logs` (nunca write direto do request thread)
- [ ] Campos `before`/`after` em JSONB — serialização do estado antes e depois de cada escrita
- [ ] `justification` obrigatório para `hard_delete` e `break_glass` (validado na aplicação + CHECK no banco)

---

## FASE 5 — Hardening, Segurança & Observabilidade

> **Objetivo:** endurecer o que foi construído nas fases anteriores com controles de segurança transversais.

### 5.1 Segurança Transversal
- [ ] **Rate limiting** — Redis (`spring-boot-starter-data-redis` + Bucket4j): por IP e por token, configurável por rota
- [ ] **Idempotency-Key** — header em `POST` sensíveis (criação de pet, prescrição, fatura); armazenado em Redis com TTL
- [ ] **Validação de entrada** — `@Valid` em todos os request bodies; `@ControllerAdvice` formata erros
- [ ] **`HttpFirewall`** — rejeitar headers/URLs malformados
- [ ] **Tratamento de upload** — validação de MIME type real (não só extensão); max-size configurável; integração com antivírus (ClamAV via Lambda)
- [ ] Testes automatizados de RBAC no CI — garantir que cidadão não acessa rota de veterinário, etc.

### 5.2 Observabilidade
- [ ] **Logs estruturados JSON** — Logback com `logstash-logback-encoder`; campos: `request_id`, `tenant_id`, `user_id`, `duration_ms`
- [ ] **Micrometer + CloudWatch** — métricas customizadas: tamanho da fila, latência por endpoint, vidas ativas
- [ ] **OpenTelemetry + AWS X-Ray** — tracing distribuído por `request_id`
- [ ] **Actuator endpoints** restritos: `/actuator/health` público; `/actuator/metrics` autenticado

### 5.3 Armazenamento de Arquivos (S3)
- [ ] `FileService` — upload → valida → antivírus → armazena em `s3://{tenant_id}/{tipo}/{uuid}` → persiste metadados em `files`
- [ ] `PresignedUrlService` — gera URLs de curta duração (15–60 min) para download
- [ ] Nunca URL pública permanente; nunca nome original do usuário como chave S3

---

## FASE 6 — CI/CD, Testes & Deploy

### 6.1 Estratégia de Testes
- [ ] **Testes unitários** — JUnit 5 + Mockito para Services e regras de negócio críticas
- [ ] **Testes de integração** — Testcontainers (PostgreSQL + Redis real) para repositórios e RLS
- [ ] **Testes de segurança** — `@WithMockUser` para testar cada rota com cada papel
- [ ] **Testes de RBAC** — matriz automatizada: papel × endpoint → esperado 200 ou 403
- [ ] Cobertura mínima: **80%** nas camadas de Service e segurança

### 6.2 CI/CD (GitHub Actions)
```yaml
# Pipeline por PR:
build → test (unit + integration) → SAST (SpotBugs/OWASP) → dependency-check → build Docker image
# Pipeline por merge em main:
→ push para ECR → deploy em ECS Fargate (homologação)
# Deploy em produção:
→ aprovação manual → blue/green deploy → health check → rollback automático se falha
```

### 6.3 Deploy AWS (MVP)
- [ ] `Dockerfile` — multi-stage build (builder + runtime JRE 21 slim)
- [ ] Push para **Amazon ECR**
- [ ] Task Definition ECS Fargate — env vars via **Secrets Manager** (nunca hardcoded)
- [ ] **ECS Service** com 1–2 tasks, health check em `/actuator/health`
- [ ] **RDS** PostgreSQL single-AZ (`db.t4g.medium`) — Flyway roda na startup
- [ ] **ElastiCache Redis** (`cache.t4g.small`) — sessão + rate limiting

---

## Ordem de Implementação Recomendada

```
SEMANA 1
  Dia 1–2  → Fase 1 (Scaffold) + Fase 2 (Banco/Migrations/RLS)
  Dia 3–5  → Fase 3 (Auth + JWT + RBAC)

SEMANA 2
  Dia 6–8  → Fase 4A (Pets) + 4B (Triagem/Agendamento)
  Dia 9–10 → Fase 4C (Prontuário + Prescrição)

SEMANA 3
  Dia 11–12 → Fase 4D (Billing + Jobs assíncronos)
  Dia 13    → Fase 4E (Notificações + LGPD)
  Dia 14    → Fase 4F (Auditoria)

SEMANA 4
  Dia 15–17 → Fase 5 (Hardening + Observabilidade)
  Dia 18–20 → Fase 6 (CI/CD + Deploy)
```

---

## Padrões & Convenções a Manter

| Decisão | Regra |
|---|---|
| **Runtime** | Java 25, Spring Boot 4.1.1, Maven |
| **Properties** | YAML por perfil (`application-{dev/test/prod}.yml`); nunca `.properties` |
| **Auth MVP** | JWT emitido pela própria aplicação via Spring Security (chave RSA assimétrica) |
| **Auth Futuro** | Trocar `issuer-uri` no YAML para Cognito — zero mudança no código de Resource Server |
| **PKs** | Sempre UUIDv7 via `IdGenerator`, nunca `gen_random_uuid()` em prod |
| **Multi-tenant** | `tenant_id` NUNCA do payload do cliente — sempre do `TenantContext` via JWT |
| **RLS** | `SET LOCAL` (não `SET`) dentro de `@Transactional` |
| **Status de appointment/invoice** | `VARCHAR + CHECK` (não ENUM nativo) |
| **Auditoria** | `@TransactionalEventListener` — evento só publicado após COMMIT |
| **Soft-delete** | Padrão para tudo; hard-delete exclusivo para LGPD com audit obrigatório |
| **API** | REST `/api/v1/...`, DTOs explícitos, nunca entidade JPA na resposta |
| **Erros** | `GlobalExceptionHandler` — sem stack trace ao cliente, formato `ErrorResponse` |
| **Segredos** | Nunca em código ou repositório — Secrets Manager em runtime (env var em dev) |
