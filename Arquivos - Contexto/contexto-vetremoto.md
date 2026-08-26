# VetRemoto — Análise Completa do Contexto do Projeto

## O que é o VetRemoto?

**VetRemoto** é uma plataforma SaaS **multi-tenant** de atendimento veterinário **remoto** para uso institucional por prefeituras.
- **Projeto piloto:** Prefeitura de João Pessoa/PB
- **Modelo comercial:** cobrado por **"vida" ativa** (pet ativo cadastrado) — receita recorrente previsível por município
- **Proposta de valor tripla:** cidadão (acesso gratuito), prefeitura (ferramenta de saúde pública animal), operador (receita com baixo custo marginal por novo município)

---

## Stack Tecnológica

| Camada | Tecnologia escolhida | Justificativa |
|---|---|---|
| **Frontend** | Angular (LTS) + TypeScript + Angular Material | Opinativo, manutenível, MFA/RBAC nativos via interceptors |
| **Backend** | Java 21 + Spring Boot (monólito modular) | Segurança (Spring Security), transações ACID, auditoria |
| **Banco principal** | PostgreSQL (RDS) | ACID, RLS nativo, `pgcrypto`, extensível |
| **Cache/filas in-memory** | Redis (ElastiCache) | Sessão, filas de atendimento em tempo real, rate limiting |
| **Storage de arquivos** | S3 + URLs pré-assinadas | Privado por padrão, SSE-KMS |
| **Mensageria** | SQS + SNS | Notificações e billing assíncronos |
| **CDN + WAF** | CloudFront + API Gateway + AWS WAF | Proteção e entrega |
| **Videochamada** | Amazon Chime SDK | Integração nativa AWS, sem gravação por padrão |
| **Auth** | Cognito ou Keycloak + JWT + MFA | Access token de curta duração + refresh token rotativo |
| **Observabilidade** | CloudWatch + OpenTelemetry + X-Ray | Logs JSON, tracing por `request_id`/`tenant_id` |
| **IaC / Deploy** | Terraform + GitHub Actions + Flyway | CI/CD por PR, migrations versionadas |

---

## Arquitetura

```
[Cidadão / Staff]
       │  HTTPS
       ▼
  CloudFront + WAF
       │
  API Gateway
       │
  ECS Fargate (Spring Boot — Monólito Modular)
       │
  ┌────┼────────────────────────────┐
  │    │                            │
  ▼    ▼                            ▼
 RDS  ElastiCache         S3 (arquivos, frontend)
(PG)  (Redis)
       │
  SQS / SNS ──► Lambda (billing, notificações, PDF assíncronos)
```

**Estratégia multi-tenant:** `tenant_id` em **todas** as tabelas + **Row Level Security** no PostgreSQL como defesa em profundidade. Não é um banco por município — é um cluster único com isolamento por linha.

---

## Bounded Contexts (Módulos)

| Contexto | Tabelas principais | API OpenAPI |
|---|---|---|
| **Identidade & Acesso** | `tenants`, `users`, `roles`, `permissions`, `role_permissions`, `user_roles`, `units` | `vetremoto-api-identidade.yaml`, `vetremoto-api-rbac.yaml` |
| **Pets & Tutores** | `tutors`, `pets`, `pet_conditions` | `vetremoto-api-pets.yaml` |
| **Triagem & Agendamento** | `appointments` | `vetremoto-api-triagem-agendamento.yaml` |
| **Telemedicina** | `consultations` | (parte do módulo de Atendimento) |
| **Prontuário & Documentos** | `medical_records`, `prescriptions`, `prescription_items`, `files` | `vetremoto-api-prontuario.yaml` |
| **Billing & Uso** | `plans`, `contracts`, `usage_events`, `usage_snapshots_monthly`, `invoices`, `consumption_reports` | `vetremoto-api-billing.yaml` |
| **Consentimento & LGPD** | `consents`, `data_subject_requests` | `vetremoto-api-notificacoes-lgpd.yaml` |
| **Notificações** | `notifications` | `vetremoto-api-notificacoes-lgpd.yaml` |
| **Auditoria** | `audit_logs` (append-only, particionada por mês) | `vetremoto-api-auditoria.yaml` |

---

## Personas e Perfis RBAC

| Perfil (role code) | Escopo | Quem é |
|---|---|---|
| `citizen` | próprios dados/pets | Dona Marisa — tutora |
| `veterinarian` | pacientes atribuídos | Dr. Felipe — atende remotamente |
| `coordinator` | município/unidade | Coord. Ana — supervisiona 15 vets |
| `receptionist` | cidadãos do município | Atendente de recepção |
| `municipal_admin` | tenant (município) | Gestor técnico do município |
| `municipal_manager` | tenant | Secretário Roberto — dashboard executivo |
| `auditor` | tenant ou global | Auditora Camila — compliance/LGPD |
| `support` | multi-tenant (técnico) | Suporte do fornecedor |
| `platform_admin` | global | Equipe do fornecedor — admin total |

---

## Modelo de Dados — Decisões Técnicas Críticas

### PKs: UUIDv7 gerado na aplicação Java
- **Não** usa `gen_random_uuid()` (UUIDv4) do banco — evita fragmentação de índice B-Tree em tabelas de alto volume
- Gerado via `IdentifierGenerator` customizado no Hibernate (ex.: lib `com.github.f4b6a3:uuid-creator`)
- Ordenável no tempo → inserts sequenciais → mesma performance de `BIGSERIAL`

### ENUMs vs. VARCHAR+CHECK
- Colunas de **alta volatilidade de negócio** (`appointments.status`, `invoices.status`) usam `VARCHAR(20) + CHECK` — `ALTER TABLE` de baixo risco
- Categorias estruturais fixas (`pet_species`, `consultation_channel`, etc.) mantém `ENUM` nativo do PostgreSQL

### RLS + HikariCP — Risco de vazamento entre tenants
- **Mitigação primária:** `SET LOCAL app.current_tenant_id = '<uuid>'` dentro de `@Transactional` — escopado à transação, revertido automaticamente no COMMIT/ROLLBACK
- **Mitigação secundária:** callback de checkin do HikariCP executando `RESET ALL`
- **Regra:** nunca abrir conexão fora de `@Transactional` para setar `app.current_tenant_id`

---

## Fluxos Principais

```
1. CADASTRO DO CIDADÃO
   CPF (opcional) → verificação (SMS/e-mail) → MFA opcional → cadastro de pet
   → aceite de termos + consentimento versionado

2. SOLICITAÇÃO DE ATENDIMENTO
   Tutor abre solicitação → Triagem guiada (sintomas, urgência, espécie)
   → classificação (routine / attention / emergency_redirect)
   → se emergência: alerta claro + redirecionamento presencial (sem atendimento remoto)
   → se não-emergência: entra na fila / agenda

3. ATENDIMENTO
   Vet assume da fila / agenda → consentimento de vídeo coletado
   → consulta (chat/vídeo, fallback: vídeo→áudio→chat)
   → prontuário preenchido → prescrição PDF → encerramento + avaliação

4. BILLING
   Evento de ativação/inativação de pet → job assíncrono diário
   → snapshot mensal → relatório de consumo enviado ao Gestor antes do fechamento
   → fatura gerada (bloqueio: sem relatório de consumo = sem fechamento)

5. LGPD — EXERCÍCIO DE DIREITOS
   Solicitação via portal → fila LGPD (SLA) → validação de identidade
   → execução (acesso / correção / portabilidade / eliminação)
   → registro em audit_logs como hard_delete com justificativa obrigatória
```

---

## APIs — Estrutura dos Endpoints

Base: `https://api.vetremoto.com.br/api/v1/`

| Domínio | Endpoints-chave |
|---|---|
| **Auth** | `POST /auth/login`, `POST /auth/mfa/verify`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me` |
| **Pets** | `POST /pets`, `GET /pets`, `GET /pets/{id}`, `PATCH /pets/{id}`, `DELETE /pets/{id}` (soft), `GET/POST /pets/{id}/conditions` |
| **Triagem/Agenda** | `POST /appointments`, `GET /appointments`, `GET /appointments/{id}`, `PATCH /appointments/{id}/status`, `POST /appointments/{id}/assign`, `POST /consultations/{id}/start`, `POST /consultations/{id}/end` |
| **Prontuário** | `POST /medical-records`, `GET /medical-records/{id}`, `PATCH /medical-records/{id}`, `POST /medical-records/{id}/prescriptions` |
| **Billing** | `GET /plans`, `GET/POST/PATCH /tenants/{id}/contracts`, `GET /tenants/{id}/usage`, `GET/POST /tenants/{id}/invoices`, `POST /tenants/{id}/consumption-reports` |
| **RBAC** | `GET/POST /users`, `GET/PATCH /users/{id}`, `POST /users/{id}/roles`, `DELETE /users/{id}/roles/{roleId}`, `GET /roles`, `GET /roles/{id}/permissions` |
| **Notificações/LGPD** | `GET /notifications`, `PATCH /notifications/{id}/read`, `POST /consents`, `GET /consents`, `POST /data-subject-requests`, `GET /data-subject-requests/{id}` |
| **Auditoria** | `GET /audit-logs`, `GET /audit-logs/{id}`, `POST /audit-logs/exports`, `GET /audit-logs/exports/{id}` |

> Todos os endpoints exigem `Authorization: Bearer <jwt>`. `tenant_id` **nunca** vem do payload do cliente — sempre derivado do token.

---

## Modelo de Dados — Diagrama Simplificado

```
tenants ──┬──< units
          ├──< contracts >── plans
          ├──< users ──< user_roles >── roles ── role_permissions ── permissions
          ├──< tutors ──< pets ──< pet_conditions
          │                └──< usage_events
          ├──< veterinarians
          ├──< appointments >── pets
          │        └──1:1── consultations ──< medical_records ──< prescriptions ──< prescription_items
          ├──< usage_snapshots_monthly ──< invoices
          ├──< consumption_reports
          ├──< consents
          ├──< data_subject_requests
          ├──< notifications
          └──< audit_logs (particionada por mês; tenant_id nullable para eventos globais)

files ── owner_type/owner_id polimórfico → (pet | medical_record | prescription | consultation | ...)
```

---

## Conceito de "Vida" (Métrica Faturável)

- **Vida** = registro único de pet vinculado a tutor dentro de um tenant, com status `active`/`inactive`
- **Ativa** = pet com evento `activated` sem `deactivated` correspondente nos últimos N dias (parametrizável por contrato)
- Calculada via **job assíncrono** que lê `usage_events` (event sourcing parcial de billing)
- **Anti-duplicidade:** `deduplication_key = hash(tutor_id + nome + espécie + data_nasc_aprox)` + `microchip` único global
- Merge nunca automático — sempre requer confirmação humana (Atendente/Coordenador)

---

## Segurança e LGPD

| Controle | Implementação |
|---|---|
| Multi-tenancy | `tenant_id` em todas as tabelas + RLS PostgreSQL |
| AuthN | JWT de curta duração + refresh token rotativo |
| AuthZ | RBAC via `@PreAuthorize` + RLS |
| MFA | Obrigatório para perfis admin/clínicos |
| Criptografia em trânsito | TLS 1.2+ em toda comunicação |
| Criptografia em repouso | RDS/S3 com KMS + `pgcrypto` para colunas sensíveis (CPF, texto clínico candidato) |
| Auditoria | `audit_logs` append-only, imutável (REVOKE UPDATE/DELETE para `app_user`), particionada por mês |
| Break-glass | `justification` obrigatório + CHECK no banco + alerta automático |
| Hard-delete | Somente via `data_subject_requests` aprovado + dentro de transação que grava audit_log |
| XSS | CSP estrita + sanitização |
| Brute force | Rate limiting Redis + bloqueio progressivo + MFA |
| Upload | Validação de tipo/tamanho + scan antivírus (ClamAV em Lambda) |

---

## Páginas do Sistema

| Portal | Páginas |
|---|---|
| **Público** | Landing, Sobre, FAQ, Termos, Política de privacidade, Login, Cadastro, Recuperação de senha |
| **Cidadão** | Dashboard, Meus pets, Cadastro de pet, Solicitar atendimento, Triagem, Agendamento, Consulta, Histórico, Documentos, Notificações, Perfil/Segurança |
| **Veterinário** | Dashboard, Agenda, Fila, Atendimento, Prontuários, Histórico de pacientes, Documentos, Perfil |
| **Coordenador** | Dashboard operacional, Escalas, Fila geral, Revisão de atendimentos, Relatórios |
| **Prefeitura (Admin/Gestor)** | Dashboard, Indicadores, Cidadãos, Pets, Veterinários, Unidades, Relatórios, Auditoria, Configurações |
| **Admin Plataforma** | Dashboard global, Municípios, Contratos, Planos, Usuários e permissões, Uso/Billing, Suporte, Auditoria global, Configurações globais |

---

## Roadmap

```
MVP (0–4 meses)
├── Cadastro, autenticação, MFA básica, RBAC essencial
├── Triagem simples, fila, agendamento básico
├── Chat + videochamada (sem gravação)
├── Prontuário essencial + prescrição PDF
├── Dashboards básicos por perfil
├── Billing manual/semiautomático
├── Infra AWS MVP, CI/CD básico, observabilidade mínima
└── LGPD desde o início

V2 (4–9 meses)
├── WhatsApp Business API para notificações
├── Billing automatizado com faturas e alertas
├── Coordenação avançada de escalas
├── Extração de Telemedicina/Notificações como serviços (se justificado)
├── Relatórios avançados e exportação para Gestor
└── Auditoria WCAG formalizada

V3 (9–18 meses)
├── Expansão multi-município (onboarding self-service)
├── Portal LGPD completo (exportação/eliminação automatizada)
├── Integrações com sistemas municipais (saúde/zoonoses)
├── Otimizações de escala (Aurora, sharding lógico)
└── IA assistiva na triagem (apoio à decisão, não substituição)
```

---

## Infraestrutura MVP — Custo Estimado

| Componente | Estimativa/mês |
|---|---|
| ECS Fargate (API, 1–2 tasks) | US\$ 50–120 |
| RDS PostgreSQL single-AZ | US\$ 60–100 |
| ElastiCache Redis | US\$ 30–50 |
| S3 + CloudFront | US\$ 10–30 |
| WAF + API Gateway | US\$ 20–40 |
| Outros (Secrets, CloudWatch, SQS/SNS) | US\$ 20–40 |
| **Total (excl. vídeo/min)** | **US\$ 200–400/mês** |

---

## Migrations Flyway (banco)

| Migration | Conteúdo |
|---|---|
| V1 | Identidade e Tenants |
| V2 | Pets e Appointments |
| V3 | Row Level Security |
| V4 | RBAC e Units |
| V5 | Veterinarians e Consultations |
| V6 | Medical Records e Prescriptions |
| V7 | Consents e LGPD |
| V8 | Notifications |
| V9 | Billing |
| V10 | Audit Logs |
| V11 | Seed de Roles e Permissions |

---

## Páginas Conceito (Referências Visuais)

Existem 4 HTML de conceito visual disponíveis:
- [`vetremoto-landing.html`](file:///c:/Users/wesqu/OneDrive/Área de Trabalho/VetRemoto/Arquivos - Contexto/Páginas Conceito site/vetremoto-landing.html) — Landing page pública
- [`vetremoto-dashboard.html`](file:///c:/Users/wesqu/OneDrive/Área de Trabalho/VetRemoto/Arquivos - Contexto/Páginas Conceito site/vetremoto-dashboard.html) — Dashboard do cidadão
- [`vetremoto-modulo-veterinario.html`](file:///c:/Users/wesqu/OneDrive/Área de Trabalho/VetRemoto/Arquivos - Contexto/Páginas Conceito site/vetremoto-modulo-veterinario.html) — Módulo do veterinário
- [`vetremoto-admin-plataforma.html`](file:///c:/Users/wesqu/OneDrive/Área de Trabalho/VetRemoto/Arquivos - Contexto/Páginas Conceito site/vetremoto-admin-plataforma.html) — Painel Admin da Plataforma

---

> **Documentos de referência base:**
> - [especificacao-tecnica-vetremoto.md](file:///c:/Users/wesqu/OneDrive/Área de Trabalho/VetRemoto/Arquivos - Contexto/especificacao-tecnica-vetremoto.md) — Spec técnica completa (454 linhas)
> - [vetremoto-modelo-de-dados-postgresql_V2.md](file:///c:/Users/wesqu/OneDrive/Área de Trabalho/VetRemoto/Arquivos - Contexto/vetremoto-modelo-de-dados-postgresql_V2.md) — Modelo de dados DDL completo (633 linhas)
> - 8 arquivos OpenAPI em `/OpenAPI/*.yaml` — Contratos REST de cada domínio
> - 11 migrations Flyway em `/migrations/V*.sql` — DDL definitivo do banco
