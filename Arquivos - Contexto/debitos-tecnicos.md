# VetRemoto — Débitos Técnicos

> Lista viva de problemas reais encontrados durante o desenvolvimento (verificados contra
> código/backend real, não suposições) que não bloqueiam a fase atual mas precisam de
> atenção antes de produção ou quando a área relacionada for retomada. Ordenado por data,
> mais recente primeiro. Ao resolver um item, mova para uma seção "Resolvidos" com a data.

---

## Backend

### 0. Sem forma de buscar um prontuário por `consultation_id` (impede resumir atendimento após F5)

**Encontrado em:** 2026-08-26, ao construir a tela de Atendimento do veterinário (Fase 4B).

**Comportamento:** os únicos jeitos de ler um `MedicalRecord` são `GET /medical-records/{id}`
(por ID do próprio prontuário) e `GET /pets/{petId}/medical-records` (timeline do pet). Não
existe `GET /medical-records?consultation_id=X` nem equivalente. O fluxo do veterinário é
`POST /consultations/{appointmentId}/start` (cria a consultation) → `POST /medical-records`
com o `consultation_id` recebido (cria o prontuário) — o frontend só sabe o `id` do
prontuário porque acabou de criá-lo na mesma sessão, guardado em memória (signal do
componente). Se a página for atualizada no meio de um atendimento já `in_progress`, o
componente perde essa referência e não tem como recuperá-la: uma nova tentativa de
`POST /medical-records` com o mesmo `consultation_id` dá `409` (prontuário já existe), mas o
corpo do erro não devolve o `id` do prontuário existente (ver item 1 abaixo).

**Impacto atual:** a tela `ConsultationPage` do veterinário detecta `status=in_progress` no
carregamento inicial e mostra um aviso explicando que não é possível retomar o formulário
depois de um refresh — o veterinário precisa encerrar por ali e completar o registro depois
pelo Prontuário do pet, se precisar. Não implementei nenhuma heurística de recuperação (ex.:
"pegar o item mais recente da timeline do pet") de propósito — arriscaria anexar edições ao
prontuário errado num cenário de duas consultas em sucessão rápida para o mesmo pet.

**Correção sugerida (backend):** adicionar `GET /medical-records/by-consultation/{consultationId}`
(ou aceitar `?consultation_id=` em `GET /medical-records`), e/ou fazer o `409` de
`POST /medical-records` devolver o `id` do prontuário já existente no corpo do erro, pra o
frontend conseguir se recuperar sem uma nova rota.

---

### 1. `GET /appointments?sort=<campo>` retorna `500` com nome de campo snake_case

**Encontrado em:** 2026-08-26, verificação manual via curl durante a Fase 4A do frontend
(tela de histórico de atendimentos).

**Comportamento:**
- `GET /api/v1/appointments?sort=created_at,desc` → `500 Internal Server Error`
  (`{"error":"Internal Server Error","message":"Erro interno. Contate o suporte."}`)
- `GET /api/v1/appointments?sort=createdAt,desc` (camelCase, nome real da propriedade
  Java) → `200 OK`, funciona normalmente.

**Causa provável:** o `Pageable`/`Sort` do Spring Data resolve o parâmetro `sort` contra
o nome da propriedade da entidade JPA (camelCase) — não passa pela mesma configuração
`jackson.property-naming-strategy: SNAKE_CASE` que serializa o corpo da resposta. Como
toda a "Regra de Ouro" da API documentada no roadmap-frontend.md diz "todos os campos são
snake_case", é natural (e vai acontecer) que um cliente HTTP — frontend ou qualquer
integração futura — mande `sort=created_at,desc` esperando que funcione como todo o resto
da API, e receba um `500` sem nenhuma pista do que deu errado.

**Impacto atual:** nenhum — as telas do frontend construídas até agora (`PetList`,
`AppointmentList`) não implementam ordenação por coluna, então não mandam `sort` nenhum.
Isso muda assim que qualquer tela ganhar "ordenar por" na UI.

**Correção sugerida (backend):**
- Capturar `PropertyReferenceException` (ou o que o Spring Data lança ao não achar a
  propriedade) no `GlobalExceptionHandler` e devolver `400` com uma mensagem clara
  ("Campo de ordenação inválido: {campo}"), em vez de vazar como `500` genérico; e/ou
- Fornecer um `PageableHandlerMethodArgumentResolverCustomizer` (ou resolver próprio) que
  traduza `snake_case` → propriedade Java antes de resolver o `Sort`, para manter a
  consistência de que "tudo na API é snake_case" valer também para `sort`.
- Provavelmente afeta **todo** endpoint paginado (`GET /pets`, `/notifications`,
  `/tenants/{id}/invoices` etc.), não só `/appointments` — vale testar os outros quando for
  mexer nisso.

---

### 2. Sem endpoint de teleconsulta acessível ao cidadão

**Encontrado em:** 2026-08-26, ao planejar a tela de "consulta em andamento" da Fase 4A.

**Comportamento:** `ConsultationController` (`POST /consultations/{appointmentId}/start` e
`/end`) é `@PreAuthorize("hasRole('veterinarian')")` — não existe nenhum `GET` ou outro
endpoint que o cidadão possa chamar para obter `join_url`/`session_token` do atendimento em
que ele é o tutor.

**Impacto atual:** a tela `AppointmentDetail` do cidadão, quando `status=in_progress`, só
mostra uma mensagem estática ("sua consulta está em andamento com o veterinário") — não há
como implementar um shell de chat/vídeo funcional (nem como stub local) do lado do cidadão,
porque não existe contrato de API para isso.

**Ação sugerida:** quando a Fase 6 do backend trouxer vídeo real (Chime SDK ou
equivalente), avaliar se é necessário um endpoint tipo `GET /consultations/by-appointment/
{appointmentId}` (ou incluir `join_url`/`session_token` diretamente no
`AppointmentResponse` quando `status=in_progress`) para o cidadão conseguir entrar na
sessão. Sem isso, a Fase 4A do frontend permanece com uma tela de "aguarde" sem função real
mesmo depois que o vídeo do lado do veterinário estiver pronto.

---

## Frontend

### 3. `photo_url` em dev nunca é uma URL renderizável pelo navegador

**Encontrado em:** 2026-08-26, ao construir `PetList`/`PetForm` (Fase 4A).

**Comportamento:** `LocalFileStorageService` (stub local, sem S3/CloudFront até a Fase 6
do backend) gera `photo_url` no formato `local-dev://{tenant}/pet/{id}/{arquivo}.jpg?
expires=...` — um esquema de URI que não existe de verdade, então `<img src="local-dev://
...">` nunca carrega em nenhum navegador.

**Mitigação já aplicada:** o componente `PetAvatar`
(`shared/components/pet-avatar/`) tenta carregar a imagem e cai para um ícone de fallback
no evento `(error)`, então a UI não fica com ícone de imagem quebrada. Isso já funciona sem
nenhuma mudança de código quando a Fase 6 do backend trouxer uma URL assinada real (S3),
mas **até lá, nenhuma foto de pet aparece de fato em ambiente local/dev** — é esperado, não
é bug do frontend.

**Ação sugerida:** nenhuma agora. Só reconfirmar visualmente que fotos aparecem de verdade
assim que o backend trocar `LocalFileStorageService` por um `S3FileStorageService` real.

---

### 4. Sem ordenação por coluna nas listagens (`PetList`, `AppointmentList`)

**Encontrado em:** 2026-08-26 — escopo consciente, não um bug.

**Comportamento:** as duas telas de listagem paginada da Fase 4A não implementam "ordenar
por" nenhuma coluna — só a ordem natural que o backend devolve. Ligado ao item 1 acima: ao
implementar isso, lembrar de mandar `sort=` com o nome **camelCase** da propriedade Java, não
snake_case, até o backend corrigir a inconsistência.

---

## Resolvidos

### `AuthService.logout()` não limpava a sessão local se o backend falhasse

**Encontrado e corrigido em:** 2026-08-27, ao construir o `UserMenu` (Fase 6) — mesma
classe de bug já corrigida no login (Fase 3): `logout()` usava `tap()` pra chamar
`clearLocalSession()`, mas `tap` só roda no `next`, nunca no `error`. Se `POST /auth/logout`
falhasse (rede, refresh token já revogado etc.), o usuário ficava preso numa sessão "logada"
no navegador mesmo tendo clicado em "Sair".

**Correção aplicada:** trocado `tap()` por `finalize()` — roda em qualquer desfecho
(sucesso, erro ou unsubscribe), garantindo que a sessão local é sempre limpa
independentemente do que acontecer no backend. Uma linha.

**Verificado:** testado ao vivo — `POST /auth/logout` com token e refresh_token reais
retorna `200`.

---

### `ContractService.createOrChangePlan` quebrava toda troca de plano (`500`)

**Encontrado e corrigido em:** 2026-08-27, ao construir a tela de Contratos/Faturas da
Fase 4D — todo `PATCH /tenants/{id}/contracts/current` (mudar plano) num tenant que já
tinha um contrato ativo dava `500`, e o mesmo valia pra um segundo `POST /contracts`. Não
era caso raro — acontecia sempre que já existia um contrato "current".

**Causa raiz:** `createOrChangePlan` chama `.save()` no contrato antigo (`is_current=false`)
e depois `.save()` no novo (`is_current=true`), na mesma transação. O Hibernate ordena o
flush automático por **tipo de operação** (todos os INSERTs antes de todos os UPDATEs),
não pela ordem das chamadas em código — o INSERT do contrato novo executava antes do UPDATE
que desativaria o antigo, e colidia com o índice único parcial
`idx_contracts_one_current_per_tenant` (só uma linha com `is_current=true` por tenant).
Confirmado via log do Hibernate: o `INSERT` aparecia na querela SQL logo após o `SELECT`,
sem nenhum `UPDATE` entre os dois.

**Correção aplicada:** trocado `contractRepository.save(current)` por
`contractRepository.saveAndFlush(current)` — força o UPDATE a ir pro banco antes do código
seguir pro INSERT do novo contrato. Um método, uma linha.

**Verificado:** `mvn test` — 22/22 sem regressão; testado ao vivo (antes: `500` em toda
segunda tentativa de definir um contrato "current"; depois: `200`, histórico de contratos
mostrando corretamente o antigo com `is_current=false` e `end_date` preenchida, e o novo
com `is_current=true`).

---

### Sem endpoint de listagem de tenants (travava Contratos/Faturas na Fase 4D)

**Encontrado e corrigido em:** 2026-08-26/27. Todo endpoint de billing por município exige
um `tenantId` no path, mas não existia nenhum `GET /tenants` que listasse os municípios
existentes — o `platform_admin` não tinha como escolher qual tenant gerenciar sem saber o
UUID de cor. Não é o CRUD de tenant que o roadmap explicitamente adia (criar/editar
município) — só uma listagem **só leitura**.

**Correção aplicada:** novo `TenantController` (`GET /api/v1/tenants`,
`@PreAuthorize("hasRole('platform_admin')")`) + `TenantSummaryResponse{id, name, slug,
status}`, reaproveitando o `TenantRepository` já existente (sem RLS na tabela `tenants` —
ela é a tabela que *define* os tenants, não dado tenant-scoped). Consumido pelo
`TenantService`/seletor de município da tela de Contratos e Faturas.

**Verificado:** `mvn test` — 22/22 sem regressão; testado ao vivo como `platform_admin`
(200, lista o município semeado) e como `citizen` (403, confirmando a restrição de papel).

---

### `GET /data-subject-requests` não dava pro `municipal_admin` ver a fila do tenant

**Encontrado e corrigido em:** 2026-08-26, ao planejar a "Fila LGPD" da Fase 4C —
`DataSubjectRequestService.listMine()` filtrava por `userId` do ator autenticado, então um
`municipal_admin` só via as solicitações que ele mesmo tivesse aberto (normalmente nenhuma)
— nunca as dos cidadãos do próprio município. Sem uma listagem tenant-wide, não havia como o
admin descobrir o `id` de uma solicitação pendente pra chamar `PATCH .../resolve`; a
funcionalidade pedida no roadmap era irrealizável, não um bug de comportamento incorreto.

**Correção aplicada:** `DataSubjectRequestService.listForTenantStaff()` (novo método,
`repository.findAll(pageable)` — a RLS `tenant_isolation_dsr` da V7 já restringe ao tenant
do ator) + `DataSubjectRequestController.list()` agora escolhe entre `listMine` e
`listForTenantStaff` conforme o papel do ator, mesmo padrão já usado em
`AppointmentController.list()`. `citizen` continua vendo só as próprias; `municipal_admin`/
`platform_admin` passam a ver todas as do tenant.

**Verificado:** `mvn test` — 22/22 sem regressão; testado ao vivo criando uma solicitação
como cidadão, confirmando que o admin não a via antes da correção, e resolvendo-a
(`status: pending → completed`) depois — e que a listagem do próprio cidadão continuou
funcionando igual.

---

### `GET /medical-records/{id}/prescriptions` retornava `500` (`LazyInitializationException`)

**Encontrado e corrigido em:** 2026-08-26, ao construir a tela de Prontuário (Fase 4A) —
sem essa lista, o cidadão não tinha nenhum jeito de descobrir o `id` de uma prescrição pra
baixar o PDF, então isso bloqueava mesmo o recurso "baixar receita".

**Causa raiz:** `PrescriptionController.list()` chamava
`prescriptionService.listByMedicalRecord(medicalRecordId).stream().map(PrescriptionResponse::from)`
— o mapeamento pra DTO acontecia **no controller, fora** do método
`@Transactional(readOnly = true)` do service. `Prescription.items` é
`@OneToMany(fetch = FetchType.LAZY)`; `PrescriptionResponse.from()` chama
`p.getItems().stream()`, o que tenta inicializar a coleção preguiçosa sem sessão Hibernate
ativa → `LazyInitializationException` → `500` genérico sem nenhuma pista. Reproduzia pra
**qualquer** papel (`citizen` e `veterinarian`), não era um problema de permissão.

**Correção aplicada:** movido o `.stream().map(PrescriptionResponse::from)` pra **dentro**
de `PrescriptionService.listByMedicalRecord`, que já é `@Transactional(readOnly = true)` —
mesmo padrão que `create()` já usava (build/mapeamento inteiramente dentro da transação).
`PrescriptionController.list()` agora só repassa a lista já mapeada. Arquivos alterados:
`PrescriptionService.java`, `PrescriptionController.java`.

**Verificado:** `mvn test` — 22/22 (nenhuma regressão); testado ao vivo criando um
atendimento → prontuário → prescrição de ponta a ponta e lendo como `citizen` (antes da
correção: `500`; depois: `200` com o `PrescriptionResponse[]` esperado).

---

### `<mat-chip>` usado fora de um `<mat-chip-set>` — verificado, não é problema

**Levantado e resolvido em:** 2026-08-26. Cheguei a suspeitar que `<mat-chip>` solto (sem
`<mat-chip-set>` em volta) em `pet-list.html` pudesse não renderizar direito — o redesenho
M3 geralmente recomenda esse aninhamento. Conferi o código-fonte do
`MatChip` (`@angular/material/fesm2022/chips.mjs`) e ele **não injeta nem depende de** um
`MatChipSet` pai — o chip-set só existe para dar layout `flex-wrap` a múltiplos chips
irmãos, irrelevante quando é um chip único por célula de tabela, como aqui. Não precisou de
nenhuma mudança de código.
