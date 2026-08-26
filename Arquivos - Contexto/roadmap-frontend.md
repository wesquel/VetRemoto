# VetRemoto — Roadmap Frontend Angular
## Reescrito a partir da leitura linha-a-linha do backend real (Fases 1–5 completas)

> **Reescrita em:** 2026-08-27 — cada endpoint, DTO, enum e regra abaixo foi extraído
> diretamente do código-fonte Java (`backend/src/main/java/com/vetremoto/**`), não de
> memória nem do Swagger. A versão anterior deste documento tinha várias afirmações
> que não correspondem ao código (detalhadas na seção **Divergências corrigidas**,
> no fim) — trate qualquer contrato daqui como a fonte da verdade até o backend mudar.
>
> **Backend atual: Fases 1–5 completas.** Os 6 domínios de negócio (Pets, Triagem/
> Agendamento, Prontuário/Prescrição, Billing, Notificações/LGPD, Auditoria) estão
> implementados, testados (`mvn test` — 22/22, incluindo suíte de RBAC) e rodando de
> verdade contra Postgres+Redis. Isso muda a forma de planejar o frontend: quase todo
> CRUD de negócio já tem endpoint — o trabalho agora é consumir contratos reais, não
> esperar o backend avançar.

---

## ⚠️ Bloqueador antes de começar: CORS não está configurado

**Não existe nenhuma configuração de CORS no backend** (`grep -r "Cors\|CORS" backend/src/main/java` → zero resultados). Um Angular rodando em `http://localhost:4200` batendo em `http://localhost:8080` vai ser bloqueado pelo navegador em **toda** requisição, incluindo o preflight `OPTIONS` do login. Isso precisa ser resolvido no backend (`SecurityConfig`, um bean `CorsConfigurationSource` liberando a origem do dev server) **antes** da Fase 1 do frontend ter qualquer chance de funcionar contra o backend real. Se for pedido, um agente de backend deve tratar isso separadamente — não é tarefa de frontend.

---

## O que o backend tem de concreto — por domínio (verificado arquivo por arquivo)

| Bounded Context | Classes reais | Endpoints | Papéis (via `@PreAuthorize`) |
|---|---|---|---|
| **identity** | `AuthController`, `AuthService`, `JwtTokenProvider`, `RefreshTokenService`, `User`, `Tenant` | `POST /auth/login`, `/mfa/verify`, `/refresh`, `/logout`, `GET /auth/me` | login/mfa/refresh públicos; logout/me só autenticado (qualquer papel) |
| **pets** | `PetController`, `PetService`, `Pet`, `Tutor`, `PetDuplicateSuspectedException`, `PetDuplicateSuspectedResponse` | `POST/GET /pets`, `GET/PATCH/DELETE /pets/{id}`, `POST /pets/{id}/photo` | tudo `citizen`; `GET /pets/{id}` também `veterinarian` (se tiver atendimento vinculado ao pet) |
| **appointment** | `AppointmentController`, `AppointmentService`, `Appointment`, `AppointmentStatusTransition`, `Veterinarian` | `POST/GET /appointments`, `GET /appointments/{id}`, `PATCH /appointments/{id}/status`, `POST /appointments/{id}/assign` | criar = `citizen`; listar/detalhar = `citizen`+`veterinarian`+`municipal_admin`+`platform_admin`; `assign` = só `veterinarian` (auto-atribuição da fila) |
| **teleconsultation** | `ConsultationController`, `ConsultationService`, `Consultation`, `ConsultationChannel` | `POST /consultations/{appointmentId}/start`, `/end` | só `veterinarian` |
| **medicalrecord** | `MedicalRecordController`, `PrescriptionController`, `MedicalRecordService`, `PrescriptionService` | `POST /medical-records`, `GET/PATCH /medical-records/{id}`, `GET /pets/{id}/medical-records`, `POST/GET /medical-records/{id}/prescriptions`, `GET /prescriptions/{id}/pdf` | criar/editar prontuário e prescrição = `veterinarian`; ler = `citizen`+`veterinarian` |
| **billing** | `PlanController`, `TenantBillingController`, `ConsumptionReportController`, `GlobalUsageController` | planos, contratos, uso, faturas, relatórios, uso global | ver tabela completa de endpoints abaixo |
| **notification** | `NotificationController`, `NotificationService`, `NotificationDispatcher` | `GET /notifications`, `PATCH /notifications/{id}/read` | qualquer papel autenticado (sem restrição de role) |
| **lgpd** | `ConsentController`, `DataSubjectRequestController` | `POST/GET /consents`, `POST/GET /data-subject-requests`, `PATCH .../resolve` | criar/ler = qualquer autenticado; `resolve` = `municipal_admin`+`platform_admin` |
| **audit** | `AuditLogController`, `AuditService` | `GET /audit-logs`, `GET /audit-logs/{id}`, `POST /audit-logs/exports` | só `auditor`+`platform_admin` |
| **shared.ratelimit** | `RateLimitFilter`, `RateLimitService` | — | `429` + header `Retry-After`; 100 req/60s por IP e por ator (configurável) |
| **shared.idempotency** | `IdempotencyFilter` | — | exige `Idempotency-Key` **só** em `POST /pets`, `POST /medical-records/{id}/prescriptions`, `POST /tenants/{id}/contracts` — nenhum outro POST exige o header |
| **shared.integration** | `FileStorageService`, `FileValidationService`, `LocalFileStorageService`, `PdfGeneratorService`, `SimplePdfGeneratorService`, `VideoSessionService`, `LocalVideoSessionService` | upload de foto de pet, PDF de prescrição, sessão de vídeo (stub local) | — |
| **shared.observability** | `RequestIdLoggingFilter`, `VetRemotoMetrics` | header `X-Request-Id` (o servidor gera se o cliente não mandar) | — |
| **config** | `SecurityConfig`, `JwtConfig`, `VetRemotoJwtConverter` | **sem CORS configurado** (ver bloqueador acima) | — |

### O que NÃO existe no backend (não construa telas para isso ainda)

- **Nenhum CRUD de tenant/município** (`POST/PATCH /tenants` não existe — só sub-recursos como contratos/uso/faturas de um tenant já existente).
- **Nenhum endpoint de gestão de usuário** (`POST /users/invite`, `GET /users`, atribuir/revogar papel) — é a Fase 3.3/3.4 do roadmap backend, ainda não implementada.
- **MFA real** — `POST /auth/mfa/verify` sempre responde `422 Unprocessable Entity` com `BusinessRuleException("MFA nao implementado no MVP...")`. Não desenhe um fluxo de MFA funcional; só uma tela que existe mas nunca é exercida no MVP (todos os usuários semeados têm `mfa_enabled=false`, então `POST /auth/login` nunca retorna `202`).
- **`coordinator`/`receptionist`** existem como papéis no banco (seed), mas com **zero permissões** e nenhum endpoint dedicado — não construa `/coordenador/` com funcionalidade real ainda.
- **Sem confirmação de duplicata de pet** — um `409` em `POST /pets` é definitivo nesta versão; não existe `?confirm_duplicate=true` nem qualquer outro mecanismo de override.
- **Sem WebSocket/SSE** — notificações e fila são só REST simples; qualquer "tempo real" no MVP é polling.
- **Sem exclusão física de dados LGPD** — resolver uma solicitação `elimination` como `completed` grava o evento de auditoria `hard_delete`, mas não apaga nada de verdade (não há procedure definida ainda).

---

## Contratos reais da API

### Envelopes (iguais em toda a API)

```typescript
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  timestamp: string;
}

export interface PageResponse<T> {
  data: T[];
  meta: { page: number; size: number; total_elements: number; total_pages: number };
}

export interface ErrorResponse {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
  validation_errors?: { field: string; message: string }[];
}
```

`Pageable` do Spring aceita `?page=0&size=20&sort=campo,asc` como query params — não tem corpo próprio.

### Auth (`identity`)

```typescript
// POST /api/v1/auth/login — body
export interface LoginRequest {
  email: string;
  password: string;         // min 8 caracteres
  tenant_slug?: string;      // omitido para staff de escopo global (platform_admin etc.)
}

// Resposta 200 (sem MFA) ou 202 (com MFA — NUNCA ACONTECE NO MVP, ver acima)
export interface LoginResponse {
  access_token?: string;
  refresh_token?: string;
  token_type?: string;       // sempre "Bearer"
  expires_in?: number;       // segundos, 900 em dev
  mfa_challenge_id?: string;
  mfa_required?: boolean;
}

// POST /api/v1/auth/mfa/verify — sempre 422 no MVP, ver bloco acima
export interface MfaVerifyRequest { mfa_challenge_id: string; otp_code: string; }

// POST /api/v1/auth/refresh
export interface RefreshTokenRequest { refresh_token: string; }
// resposta: mesmo LoginResponse

// POST /api/v1/auth/logout — mesmo body de RefreshTokenRequest, resposta sem data

// GET /api/v1/auth/me
export interface UserProfileDto {
  id: string;
  full_name: string;
  email: string;
  tenant_id?: string;
  tenant_slug?: string;
  roles: string[];
  mfa_enabled: boolean;
  last_login_at?: string;
}
```

**Claims do JWT** (decodificar no cliente, sem verificar assinatura): `sub` (userId), `tenant_id` (ausente = escopo global), `roles` (array — usar este, não `cognito:groups`, que é só um espelho para compatibilidade futura com Cognito), `is_global_scope` (boolean), `exp`, `iat`, `iss`.

**Papéis reais** (seed `V11__Seed_Roles_And_Permissions.sql`):
```typescript
export type UserRole =
  | 'citizen' | 'veterinarian' | 'coordinator' | 'receptionist'
  | 'municipal_admin' | 'municipal_manager'
  | 'platform_admin' | 'support' | 'auditor';
```
`coordinator`/`receptionist` existem mas sem endpoint — ver seção acima.

### Pets

```typescript
// POST /api/v1/pets — requer header Idempotency-Key
export interface CreatePetRequest {
  name: string;               // obrigatório
  species: 'dog' | 'cat';     // obrigatório — SÓ ESSES DOIS VALORES
  breed?: string;
  sex?: 'male' | 'female' | 'unknown';
  birth_date_approx?: string; // formato date (YYYY-MM-DD) — NÃO é "birth_date"
  weight_kg?: number;         // 0–120
  size?: 'pequeno' | 'medio' | 'grande';
  microchip?: string;         // único globalmente entre TODOS os municípios
}

// PATCH /api/v1/pets/{id} — todos os campos acima (exceto species) opcionais.
// NÃO tem campo photo_s3_key — foto só muda via upload (ver abaixo).

export interface PetResponse {
  id: string;
  tutor_id: string;
  name: string;
  species: 'dog' | 'cat';
  breed?: string;
  sex?: string;
  birth_date_approx?: string;
  weight_kg?: number;
  size?: string;
  microchip?: string;
  status: 'active' | 'inactive';
  photo_url?: string;          // URL assinada, só presente se já houve upload
  created_at: string;
  updated_at: string;
}
```

**Upload de foto** — `POST /api/v1/pets/{id}/photo`, `multipart/form-data`, campo `file`. Só JPEG/PNG (detectado por magic bytes, não pela extensão do nome), até 5MB. `422` se o tipo real não bater. Retorna o `PetResponse` atualizado com `photo_url` preenchido.

**Duplicata (409)** — o corpo da resposta **não** é uma lista de "PetDuplicateSuspect" com campos próprios; é:
```typescript
export interface PetDuplicateSuspectedResponse {
  message: string;
  candidates: PetResponse[];   // PetResponse completos, não um DTO reduzido
}
```
Não existe forma de forçar a criação depois disso — o usuário precisa mudar algo (nome, data de nascimento) para gerar uma `deduplication_key` diferente.

### Triagem & Agendamento (`appointment`)

```typescript
// POST /api/v1/appointments
export interface CreateAppointmentRequest {
  pet_id: string;
  reason_text: string;                                     // 5–500 chars
  triage_classification: 'routine' | 'attention' | 'emergency_redirect';
  appointment_type: 'on_demand' | 'scheduled';
  scheduled_at?: string;   // OBRIGATÓRIO se scheduled, PROIBIDO se on_demand (400 se violar)
}

export interface AppointmentResponse {
  id: string;
  pet_id: string;
  vet_id?: string;         // preenchido só após um vet dar "assign"
  reason_text: string;
  triage_classification: string;
  appointment_type: 'on_demand' | 'scheduled';
  status: 'queued' | 'scheduled' | 'in_progress' | 'completed' | 'cancelled' | 'no_show';
  scheduled_at?: string;
  created_at: string;
  updated_at: string;
}

// PATCH /api/v1/appointments/{id}/status
export interface UpdateAppointmentStatusRequest {
  status: string;                  // um dos valores acima — transição validada no backend
  cancellation_reason?: string;
}
```

**Máquina de estados real**: `queued → scheduled → in_progress → (completed | cancelled | no_show)`; `queued` também pode ir direto pra `in_progress`/`cancelled`/`no_show`. Uma transição inválida retorna `422`.

**`GET /appointments` é escopado pelo papel do token, automaticamente pelo backend** — não precisa (nem pode) passar filtro de "meus" vs "fila": `citizen` recebe só os próprios; `veterinarian` recebe a fila `queued` sem vet + os próprios já atribuídos; `municipal_admin`/`platform_admin` recebem tudo do tenant.

**"Assumir" da fila** — `POST /appointments/{id}/assign`, só `veterinarian`, só funciona se `status=queued` e `vet_id` ainda nulo (senão `422`). Não existe atribuição manual por um coordenador.

### Teleconsulta

```typescript
// POST /api/v1/consultations/{appointmentId}/start  — {appointmentId} é o ID do APPOINTMENT, não de uma consultation pré-existente (a consultation é criada nessa chamada)
// POST /api/v1/consultations/{appointmentId}/end
export interface ConsultationResponse {
  id: string;
  appointment_id: string;
  started_at?: string;
  ended_at?: string;
  channel: 'video' | 'chat' | 'audio';
  join_url?: string;        // stub local — nunca é uma URL de video real (Chime SDK é Fase 6)
  session_token?: string;   // stub local
}
```
Iniciar a consulta também transiciona o appointment para `in_progress` automaticamente; encerrar transiciona para `completed`. Não existe campo/enum `ConsultationStatus` — o estado da consulta se infere de `started_at`/`ended_at` nulos ou não.

### Prontuário & Prescrição

```typescript
// POST /api/v1/medical-records — 409 se já existe prontuário para essa consultation_id
export interface CreateMedicalRecordRequest {
  consultation_id: string;
  queixa?: string; anamnese?: string; avaliacao?: string; diagnostico?: string; conduta?: string;
}
// PATCH /api/v1/medical-records/{id} — mesmos campos, todos opcionais (auto-save).
// 422 se a consultation já foi encerrada (ended_at preenchido).

export interface MedicalRecordResponse {
  id: string; tenant_id: string; pet_id: string; consultation_id: string; vet_id: string;
  queixa?: string; anamnese?: string; avaliacao?: string; diagnostico?: string; conduta?: string;
  created_at: string; updated_at: string;
}

// GET /api/v1/pets/{petId}/medical-records — timeline paginada (PageResponse<MedicalRecordSummary>)
export interface MedicalRecordSummary {
  id: string; vet_id: string; queixa?: string; conduta_resumo?: string; created_at: string;
}

// POST /api/v1/medical-records/{id}/prescriptions
export interface CreatePrescriptionRequest {
  items: { medication: string; dosage?: string; frequency?: string; duration?: string }[];
}

export interface PrescriptionResponse {
  id: string; medical_record_id: string; issued_by: string;
  items: { id: string; medication: string; dosage?: string; frequency?: string; duration?: string; sort_order: number }[];
  pdf_status: 'pending' | 'ready';   // NUNCA 'failed' no código atual — geração é síncrona e ou funciona ou lança erro
  created_at: string;
}

// GET /api/v1/prescriptions/{id}/pdf — gera o PDF na primeira chamada (síncrono), cacheia depois
export interface PrescriptionPdfResponse { file_url: string; expires_at: string; }
```

### Billing

```typescript
// GET/POST /api/v1/plans, PATCH /api/v1/plans/{id}
export interface PlanResponse {
  id: string; name: string; min_lives: number; max_lives?: number; base_price: number;
  visibility: 'available' | 'legacy'; internal_notes?: string; created_at: string;
}
// GET: platform_admin vê tudo; municipal_admin/municipal_manager só visibility=available.

// GET/POST /api/v1/tenants/{tenantId}/contracts, PATCH /api/v1/tenants/{tenantId}/contracts/current
export interface ContractResponse {
  id: string; tenant_id: string; plan_id: string; contracted_lives: number;
  start_date: string; end_date?: string; is_current: boolean; created_at: string;
}
// POST requer Idempotency-Key. Trocar de plano é sempre um POST/PATCH novo — nunca edita um contrato existente.

// GET /api/v1/tenants/{tenantId}/usage
export interface UsageSnapshotResponse {
  tenant_id: string; period: string; active_lives_count: number; contracted_lives: number;
  amount_due: number; status: 'open' | 'closed'; closed_at?: string;
}
// GET /api/v1/tenants/{tenantId}/usage/history → array do mesmo shape.
// Snapshot do mês corrente só existe depois que o job diário (@Scheduled, 03:00) rodar pelo menos uma vez — pode dar 422 "Nenhum snapshot" em ambiente recém-criado.

// GET /api/v1/tenants/{tenantId}/invoices (paginado), PATCH .../invoices/{invoiceId}/status
export interface InvoiceResponse {
  id: string; tenant_id: string; amount: number; due_date: string;
  status: 'pending' | 'paid' | 'overdue' | 'cancelled'; paid_at?: string; created_at: string;
}

// GET /api/v1/usage/global — só platform_admin
export interface GlobalUsageResponse {
  active_tenants_count: number; global_active_lives: number; estimated_mrr: number;
  history: never[];   // SEMPRE array vazio na versão atual — sem série histórica implementada, não desenhe gráfico de tendência
}

// POST /api/v1/tenants/{tenantId}/consumption-reports — síncrono (não é fila real)
export interface ConsumptionReportResponse {
  id: string; batch_id: string; period: string; sent_to_email: string;
  status: 'pending' | 'sent' | 'failed'; created_at: string;
}
```

### Notificações

```typescript
// GET /api/v1/notifications (paginado), PATCH /api/v1/notifications/{id}/read
export interface NotificationResponse {
  id: string; channel: 'app' | 'sms' | 'whatsapp' | 'email'; template_code: string;
  payload: Record<string, unknown>; status: 'queued' | 'sent' | 'failed' | 'read';
  sent_at?: string; created_at: string;
}
```
Sem título/corpo prontos — `template_code` + `payload` (JSON livre) é o que existe; a tradução para texto exibível é responsabilidade do frontend (mapear `template_code` → mensagem em PT-BR).

### LGPD

```typescript
// POST/GET /api/v1/consents — ip_address é tirado da requisição no backend, nunca enviado pelo cliente
export interface CreateConsentRequest { consent_type: 'terms_of_use' | 'privacy_policy' | 'video_recording' | 'whatsapp_contact'; version: string; }
export interface ConsentResponse { id: string; consent_type: string; version: string; accepted_at: string; }

// POST/GET /api/v1/data-subject-requests, PATCH .../{id}/resolve (só municipal_admin/platform_admin)
export interface CreateDataSubjectRequestRequest { request_type: 'access' | 'correction' | 'portability' | 'elimination'; }
export interface DataSubjectRequestResponse {
  id: string; request_type: string; status: 'pending' | 'in_review' | 'completed' | 'rejected';
  sla_due_at?: string; resolved_at?: string; created_at: string;
}
```

### Auditoria (só `auditor`/`platform_admin`)

```typescript
// GET /api/v1/audit-logs — PAGINAÇÃO POR CURSOR, não page/size
// query params: tenant_id, actor_id, action, resource_type, resource_id, date_from, date_to, cursor
export interface AuditLogCursorPage { data: AuditLogSummary[]; next_cursor?: string; }
export interface AuditLogSummary {
  id: string; tenant_id?: string; actor_id: string; actor_email: string;
  action: 'read_sensitive' | 'write' | 'soft_delete' | 'hard_delete' | 'export' | 'break_glass';
  resource_type: string; resource_id: string; created_at: string;
}
// GET /api/v1/audit-logs/{id} → AuditLogDetailResponse (AuditLogSummary + before/after/justification/ip_address)
// POST /api/v1/audit-logs/exports → sempre síncrono, status sempre "ready" já na resposta do POST (sem polling real)
```

---

## Regras de Ouro (derivadas do código real, com correções)

| Regra | Confirmado em |
|---|---|
| Todos os campos são **snake_case** | `application.yml` — `jackson.property-naming-strategy: SNAKE_CASE` |
| `tenant_id` nunca no body/query — vem só do JWT | `TenantFilter.java` |
| `Idempotency-Key` **só** em `POST /pets`, `.../prescriptions`, `.../contracts` — não em qualquer POST | `IdempotencyFilter.PROTECTED_PATTERNS` |
| `429` vem com header `Retry-After` em segundos | `RateLimitFilter.respondTooManyRequests` |
| `X-Request-Id`: o servidor gera se ausente, mas ecoa o que o cliente mandar | `RequestIdLoggingFilter.resolveRequestId` |
| `409` em `POST /pets` = `PetDuplicateSuspectedResponse{message, candidates: PetResponse[]}`, sem override | `PetController.createPet` |
| Roles no frontend = só UX; autorização real é `@PreAuthorize` no backend | todos os Controllers |
| UUIDs são sempre string (UUIDv7) | `BaseEntity` |
| `mfa_required: true` → `202`, mas nunca acontece no MVP (todo user semeado tem `mfa_enabled=false`) | `DevDataSeeder`, `AuthService.verifyMfa` |
| Refresh token é opaco (UUID aleatório) e rotativo (usar 2x = sessão revogada) | `RefreshTokenService` |
| **CORS não configurado — bloqueador, ver topo do documento** | ausência confirmada em todo `config/` |

---

## Contas de desenvolvimento já semeadas (perfil `dev` do backend)

Senha de todas: `Senha@123`. Município: `joaopessoa`.

| Email | Papel | `tenant_slug` no login |
|---|---|---|
| `cidadao@joaopessoa.dev.local` | `citizen` | `joaopessoa` |
| `vet@joaopessoa.dev.local` | `veterinarian` | `joaopessoa` |
| `admin@joaopessoa.dev.local` | `municipal_admin` | `joaopessoa` |
| `platform@vetremoto.dev.local` | `platform_admin` | *(omitir — escopo global)* |

Não há usuário semeado para `municipal_manager`, `auditor`, `support`, `coordinator`, `receptionist` — criar via SQL direto se precisar testar essas telas.

---

## Stack do Frontend

(Decisões de projeto — não dependem do backend, mantidas da versão anterior.)

| Decisão | Escolha |
|---|---|
| Framework | Angular (Standalone Components) |
| UI | Angular Material, tema customizado |
| Estado | NgRx Signal Store |
| HTTP | `HttpClient` + interceptors |
| Auth storage | Access + refresh em `sessionStorage` (o backend devolve o refresh no corpo JSON, não em cookie) |
| Testes | Jest + Playwright |
| Build/Deploy | Angular CLI + esbuild → S3 + CloudFront (Fase 6 do backend ainda não tem infra AWS real — deploy fica em Docker/local até lá) |

---

## Estrutura de Pastas

```
src/app/
├── core/
│   ├── auth/
│   │   ├── auth.service.ts          ← POST /auth/login, /mfa/verify, /refresh, /logout, /me
│   │   └── token.service.ts         ← decodifica JWT, extrai sub/tenant_id/roles/is_global_scope
│   ├── http/
│   │   ├── auth.interceptor.ts      ← Authorization: Bearer
│   │   ├── refresh.interceptor.ts   ← 401 → /refresh → reenfileira
│   │   ├── idempotency.interceptor.ts ← Idempotency-Key só nas 3 rotas listadas acima
│   │   ├── request-id.interceptor.ts
│   │   ├── rate-limit.interceptor.ts  ← 429 + Retry-After → snackbar, sem retry automático
│   │   └── error.interceptor.ts
│   ├── guards/
│   │   ├── auth.guard.ts
│   │   ├── role.guard.ts
│   │   └── unauthenticated.guard.ts
│   └── store/
│       └── auth.store.ts
│
├── shared/
│   ├── models/                      ← interfaces desta doc, um arquivo por domínio real:
│   │   api-response.model.ts, auth.model.ts, pet.model.ts, appointment.model.ts,
│   │   consultation.model.ts, medical-record.model.ts, billing.model.ts,
│   │   notification.model.ts, lgpd.model.ts, audit.model.ts
│   ├── components/
│   │   ├── page-header/, empty-state/, confirm-dialog/, pagination/
│   │   ├── duplicate-pet-dialog/     ← usa PetDuplicateSuspectedResponse real (candidates: PetResponse[])
│   │   └── notification-badge/
│   ├── directives/has-role.directive.ts
│   └── pipes/date-br.pipe.ts, status-label.pipe.ts, pet-species.pipe.ts
│
├── features/
│   ├── auth/                        ← /auth
│   ├── citizen/                     ← /cidadao (citizen)
│   ├── veterinarian/                ← /veterinario (veterinarian)
│   ├── admin-municipal/             ← /admin (municipal_admin, municipal_manager)
│   └── admin-platform/              ← /plataforma (platform_admin, support, auditor)
│   (sem /coordenador — sem backend por trás ainda, ver seção de gaps)
│
└── layouts/
    ├── auth-layout/
    └── app-layout/
```

---

## FASE 1 — Scaffold & Setup

- [ ] `ng new vetremoto-web --routing --style=scss --strict`
- [ ] `ng add @angular/material`, `ng add @ngrx/signals`
- [ ] `environment.ts`: `apiUrl: 'http://localhost:8080/api/v1'`
- [ ] Confirmar com o backend que CORS foi liberado para a origem do dev server **antes** de tentar qualquer chamada real (bloqueador do topo)
- [ ] Estrutura de pastas acima; roteamento raiz com lazy loading por perfil; rota `**` → 404

---

## FASE 2 — Core: Contratos, Interceptors e Guards

Modelos TypeScript = as interfaces desta doc (seção de Contratos), uma por domínio.

- [ ] `AuthInterceptor` — `Authorization: Bearer` em tudo exceto `/auth/login`, `/auth/refresh`, `/auth/mfa/verify`
- [ ] `RefreshInterceptor` — `401` → `POST /auth/refresh` com o `refresh_token` salvo → reenfileira; falha → logout
- [ ] `IdempotencyInterceptor` — UUID v4 gerado no cliente, **só** nas 3 rotas listadas na tabela de regras de ouro
- [ ] `RequestIdInterceptor` — UUID por requisição (opcional para o backend funcionar, mas ajuda a correlacionar logs)
- [ ] `RateLimitInterceptor` — `429` → lê `Retry-After`, snackbar, **não reenfileira**
- [ ] `ErrorInterceptor` — `400`→`validation_errors[]` no form; `403`→`/acesso-negado`; `404`→snackbar; `409`→devolve pro componente (fluxo de duplicata de pet); `500`→mensagem genérica
- [ ] `TokenService` — claims reais: `sub`, `tenant_id`, `roles`, `is_global_scope`, `exp`
- [ ] `AuthGuard`, `RoleGuard` (lê `data.requiredRoles`), `UnauthenticatedGuard`
- [ ] `AuthStore` (Signal Store): `{ user: UserProfileDto | null; isAuthenticated; isLoading; error }`

---

## FASE 3 — Auth & Login

- [ ] `/auth/login`: form `email` + `password` + `tenant_slug` (opcional). Submit → `POST /auth/login`.
- [ ] **200** → salva tokens → redireciona por role:
  ```typescript
  const ROLE_ROUTES: Record<UserRole, string> = {
    citizen: '/cidadao/dashboard', veterinarian: '/veterinario/dashboard',
    municipal_admin: '/admin/dashboard', municipal_manager: '/admin/dashboard',
    platform_admin: '/plataforma/dashboard', support: '/plataforma/dashboard',
    auditor: '/plataforma/auditoria',
    coordinator: '/acesso-negado', receptionist: '/acesso-negado', // sem tela real ainda
  };
  ```
- [ ] **202** (MFA) — implementar a tela por completude de contrato, mas sabendo que **nunca dispara no MVP** (nenhum usuário tem `mfa_enabled=true`); não investir tempo além do formulário básico.
- [ ] Erros: `401` → "Credenciais inválidas" (backend nunca revela qual campo); `422` com `BusinessRuleException` → mostrar a mensagem do backend (ex.: "Município com acesso suspenso").
- [ ] `RefreshInterceptor` já cobre o refresh automático — não precisa de tela própria para isso.

---

## FASE 4A — Módulo Cidadão (`/cidadao/`)

**Backend real:** `PetController`, `AppointmentController` (rotas `citizen`), `ConsultationController` (só leitura indireta via appointment), `MedicalRecordController`/`PrescriptionController` (leitura), `NotificationController`, `ConsentController`, `DataSubjectRequestController`.

- [ ] **Meus Pets** — `GET /pets` (paginado); criar (`POST /pets` + `Idempotency-Key`, espécie só `dog`/`cat`); editar (`PATCH`); upload de foto (`POST /pets/{id}/photo`, multipart, JPEG/PNG até 5MB); desativar (`DELETE`, com confirmação — bloqueado com `422` se o pet tem atendimento `queued`/`in_progress`).
  - Fluxo de duplicata: `409` → `DuplicatePetDialogComponent` mostrando `candidates` (PetResponse completos) → **sem** reenvio automático; o usuário precisa editar algo e tentar de novo.
- [ ] **Solicitar Atendimento** — formulário com `pet_id`, `reason_text`, `triage_classification`, `appointment_type` (+ `scheduled_at` só se `scheduled`) → `POST /appointments`. Se `emergency_redirect`: registra normalmente, mas exibir alerta de emergência presencial (o backend não bloqueia, só classifica).
- [ ] **Fila/Aguardando** — polling em `GET /appointments/{id}` (sem SSE/WebSocket).
- [ ] **Consulta** — quando `status=in_progress`, exibir shell de chat (sem vídeo real — `join_url`/`session_token` são stubs locais nesta fase).
- [ ] **Prontuário (histórico)** — `GET /pets/{id}/medical-records` (timeline paginada, `MedicalRecordSummary`) e `GET /prescriptions/{id}/pdf` para baixar receita.
- [ ] **Notificações** — `GET /notifications` + `PATCH /{id}/read`.
- [ ] **LGPD** — modal de consentimento (`POST /consents`) e tela de solicitação de direitos (`POST/GET /data-subject-requests`).

## FASE 4B — Módulo Veterinário (`/veterinario/`)

- [ ] **Fila** — `GET /appointments` (o backend já filtra: fila `queued` sem vet + agenda própria). Botão "Assumir" → `POST /appointments/{id}/assign`.
- [ ] **Atendimento** — `POST /consultations/{appointmentId}/start` → `POST /medical-records` (uma vez, 409 se repetir) → autosave via `PATCH /medical-records/{id}` → `POST /consultations/{appointmentId}/end`.
- [ ] **Prescrição** — `POST /medical-records/{id}/prescriptions`; link de PDF via `GET /prescriptions/{id}/pdf`.

## FASE 4C — Módulo Admin Municipal (`/admin/`)

**Só o que tem backend:** `PlanController` (leitura, planos `available`), `TenantBillingController` (contratos/uso/faturas do próprio tenant), `NotificationController`, `ConsentController`/`DataSubjectRequestController` (resolver, exclusivo `municipal_admin`).
- [ ] Dashboard de uso do município (`GET /tenants/{id}/usage`, `/usage/history`) — **atenção**: pode dar `422` "sem snapshot" se o job diário ainda não rodou no ambiente.
- [ ] Faturas (`GET /tenants/{id}/invoices`, `municipal_admin` só lê — marcar como paga é `platform_admin`).
- [ ] Fila LGPD — `PATCH /data-subject-requests/{id}/resolve`.
- [ ] **Não construir**: gestão de usuários/convite (sem backend), redistribuição de fila por coordenador (sem backend).

## FASE 4D — Módulo Admin Plataforma (`/plataforma/`)

- [ ] `PlanController` completo (criar/editar planos, `platform_admin`).
- [ ] `TenantBillingController` completo (criar contrato, mudar plano, marcar fatura paga) + `ConsumptionReportController`.
- [ ] `GET /usage/global` — dashboard agregado (**sem** série histórica real, `history` sempre vazio — não montar gráfico de tendência ainda).
- [ ] `AuditLogController` — listagem por **cursor** (não paginação page/size), com filtros; export síncrono.
- [ ] **Não construir**: CRUD de município/tenant (sem backend).

---

## FASE 5 — Notificações (transversal)

- [ ] `GET /notifications` com polling; badge com contagem de `status=queued|sent` (não há campo de "não lida" separado — usar `status !== 'read'`).
- [ ] `PATCH /notifications/{id}/read`.
- [ ] Mapear `template_code` → texto em PT-BR no frontend (backend não manda título/corpo prontos).

---

## FASE 6 — Perfil e LGPD transversal

- [ ] `GET /auth/me` para tela de perfil.
- [ ] Modal de consentimento obrigatório no primeiro acesso (`POST /consents`).

---

## FASE 7 — Hardening, Testes e Deploy

- [ ] Acessibilidade WCAG 2.2 AA (`axe-core` no Jest, `aria-live` em fila/notificações).
- [ ] Jest: `AuthService`, `TokenService`, interceptors, guards.
- [ ] Jest: fluxo de duplicata de pet com o shape real (`candidates: PetResponse[]`).
- [ ] Playwright: login → criar pet → solicitar atendimento → vet assume → consulta → prontuário → prescrição.
- [ ] Deploy: sem infraestrutura AWS real ainda (backend Fase 6 não implementada) — `ng build` + servir via Docker/nginx local até existir S3+CloudFront de verdade.

---

## Divergências corrigidas nesta reescrita

A versão anterior deste documento continha as seguintes imprecisões, corrigidas acima:

1. Dizia "Fases 1–3 completas" — na verdade Fases 1–5 estão completas.
2. `appointment` descrito como "endpoints a implementar" — já está implementado por completo.
3. `POST /pets?confirm_duplicate=true` não existe em lugar nenhum do código.
4. `PetDuplicateSuspect` com campos `tutor_name`/`similarity_reason` — o DTO real é `PetDuplicateSuspectedResponse{message, candidates: PetResponse[]}`.
5. Campo `birth_date` em `CreatePetRequest` — o campo real é `birth_date_approx`.
6. Espécies `dog, cat, bird...` — só existem `dog` e `cat`.
7. "CORS configurado" — não existe nenhuma configuração de CORS no backend (bloqueador real).
8. `ConsultationDto`/`ConsultationStatus`, `PdfGenerator`, `NotificationDto`, `RequestIdFilter` — nomes de classe não batem com o código (`ConsultationResponse`, `PdfGeneratorService`, `NotificationResponse`, `RequestIdLoggingFilter`).
9. "Gestão de usuários" e "CRUD de municípios" descritos como features do frontend — não existe nenhum endpoint de backend para isso.
10. Não mencionava que `coordinator`/`receptionist` não têm nenhuma permissão nem endpoint no seed atual.
11. Não mencionava que MFA nunca dispara no MVP (sempre `422` se chamado).
