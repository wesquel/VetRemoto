# VetRemoto — Débitos Técnicos

> Lista viva de problemas reais encontrados durante o desenvolvimento (verificados contra
> código/backend real, não suposições) que não bloqueiam a fase atual mas precisam de
> atenção antes de produção ou quando a área relacionada for retomada. Ordenado por data,
> mais recente primeiro. Ao resolver um item, mova para uma seção "Resolvidos" com a data.

---

## Infraestrutura (Terraform/AWS)

> `infra/` — provisiona a infra da Fase 6.3 do roadmap backend (RDS, ElastiCache, ECS
> Fargate + ALB, S3 + CloudFront, Route53/ACM opt-in). Nada aplicado ainda — só os arquivos
> existem no repositório.

### A. Sem auto-scaling no serviço ECS do backend

**Encontrado em:** 2026-08-29, ao montar `infra/ecs.tf`.

**Comportamento:** `aws_ecs_service.backend` usa `desired_count = var.backend_desired_count`,
um número fixo (padrão 1) — não existe `aws_appautoscaling_target`/`aws_appautoscaling_policy`
nenhum. O roadmap backend fala em "1-2 tasks" (Fase 6.3), mas hoje isso é só o valor manual
da variável; sob carga real, o serviço não sobe uma segunda task sozinho.

**Ação sugerida:** antes de expor a um público real, adicionar target tracking por CPU (ex.:
manter ~60-70% de uso médio, min=1/max=2-3 tasks) via `aws_appautoscaling_target` +
`aws_appautoscaling_policy` apontando pro `aws_ecs_service.backend`. Avisar se quiserem que
eu prepare isso.

---

### B. Sem WAF na frente do ALB/CloudFront

**Encontrado em:** 2026-08-29, ao montar a infra Terraform.

**Comportamento:** nenhuma proteção de aplicação web (SQLi, XSS, rate limiting por IP em
nível de borda, bloqueio de bots) na frente do `aws_lb.main` nem do
`aws_cloudfront_distribution.frontend` — só o rate limiting em nível de aplicação
(`RateLimitFilter`, já implementado no backend) protege hoje. Isso é uma superfície pública
de um serviço governamental (prefeituras), o que costuma ser alvo mais comum que uma API
qualquer.

**Ação sugerida:** considerar `aws_wafv2_web_acl` (managed rule groups da AWS —
`AWSManagedRulesCommonRuleSet`, `AWSManagedRulesKnownBadInputsRuleSet` são um bom ponto de
partida) associado ao ALB e/ou ao CloudFront, antes de qualquer exposição a público real
(não necessário pra ambiente de teste/homologação fechado). Tem custo recorrente por Web ACL
+ por regra + por requisição avaliada — vale considerar junto da decisão de quando expor de
verdade. Avisar se quiserem que eu prepare isso.

---

## Resolvidos

### Fila de atendimento FIFO com posição/ETA em tempo real + estado "é a sua vez"

**Entregue em:** 2026-09-04. Antes "a fila" era só `appointments WHERE status='queued'
AND vet_id IS NULL`: o cidadão não sabia a posição, não havia previsão de espera, e o
vet pegava qualquer card via "Assumir" (sem FIFO garantido). Faltava o momento
"chamaram você" com prazo pra entrar.

**Decisões (com o usuário):** polling ~5s (padrão do app, sem SSE/WebSocket);
timeout de 60s sem entrar → `no_show`; ETA = média das últimas ~10 consultas
concluídas do tenant × pessoas à frente (oculta com <3 amostras); "Chamar próximo"
FIFO estrito só pra `on_demand` (agendados mantêm "Assumir").

**Backend:**
- Novo status `awaiting_citizen` (entre `queued` e `in_progress`) + coluna
  `appointments.called_at` + índice parcial. Migration **V22**, que também troca a
  policy RLS de `appointments` pela **dupla** (tenant OU escopo global), como a V21 fez
  com `consultations` — necessário pro sweeper `@Scheduled`.
- `AppointmentStatusTransition`: `queued → awaiting_citizen → (in_progress | no_show |
  cancelled)`. `BLOCKING_STATUSES` (1 ativo por tutor) passou a incluir `awaiting_citizen`.
- Endpoints (`AppointmentController`): `POST /appointments/queue/call-next` (vet, pega a
  cabeça da FIFO com `FOR UPDATE SKIP LOCKED`, seta `awaiting_citizen`+`called_at`+`vet_id`,
  publica `AppointmentCalledEvent`); `POST /appointments/{id}/join` (citizen dono, só em
  `awaiting_citizen` → `in_progress` + cria a sala Chime via `ConsultationService.ensureRoom`,
  extraído do `start()`); `GET /appointments/{id}/queue-status` (`position`, `people_ahead`,
  `estimated_wait_minutes` nullable, `available_vets` por `availability_status='available'`,
  `accept_deadline`).
- `QueueCallTimeoutSweeper` (`@Scheduled` 15s, `runAsGlobalSystem`) → `AppointmentService.expireCall`
  transiciona `awaiting_citizen`→`no_show` e publica `AppointmentCallExpiredEvent`. A sala só
  nasce no `/join`, então timeout não deixa sala órfã.
- `NotificationDispatcher`: `appointment_called` / `appointment_call_expired` (in-app, ao tutor).
- Config `vetremoto.queue.call-timeout-seconds: 60` (+ cadência do sweeper) em `application.yml`.

**Frontend:**
- Novo `app-queue-waiting-panel` (`shared/components/`): modo "Aguardando atendimento"
  (posição, pessoas à frente, ETA, vets disponíveis, spinner) e modo "É a sua vez!"
  (botão **Entrar no atendimento** + countdown regressivo). `AppointmentStatus` +
  `status.ts` ganharam `awaiting_citizen` ("É a sua vez" / tom `live`).
- `AppointmentDetail`: poll de `queue-status` a 5s enquanto `queued`/`awaiting_citizen`,
  renderiza o painel acima do card de dados; `joinCall` no botão; cancelar liberado nos
  dois estados de espera.
- Vet `Queue`: passou a ter polling (5s); seção "Aguardando atendimento (N)" virou lista
  ordinal FIFO só-leitura; botão **"Chamar próximo"** no header (desabilitado com fila
  vazia ou vet já com atendimento em aberto); "Assumir" só sobra nos agendados.
- Vet `ConsultationPage`: trata `awaiting_citizen` (aviso "Aguardando o cidadão entrar…"
  + countdown, poll leve até `in_progress`/`no_show`), não bloqueia mais a tela.

**Verificado:** `mvn test` 140/140 (+`AppointmentStatusTransitionTest`,
`AppointmentQueueCallTest`, `QueueCallTimeoutSweeperTest`). `ng build` limpo; `ng test`
225/225 (+`queue-waiting-panel.spec` e specs de `queue`/`appointment-detail` estendidos;
o flake `audit-log-list` foi corrigido à parte — stub de `TenantService`). O card do
`AppointmentDetail` passou a ocupar a largura toda e o "Cancelar solicitação" virou
vermelho encostado à direita, no mesmo passe. **Não testado ao vivo** (2 navegadores).

> Nota: a suíte `ng test` desta máquina é instável sob carga — checks de axe-core e testes
> de `MatDialog` (`::ng-deep`) falham de forma não-determinística, variando a cada run.
> Os specs desta entrega passam consistentemente.

### Upload de arquivo dava 500 em produção — storage local (disco) rodando no ECS

**Encontrado em:** 2026-09-03, ao anexar documento num atendimento em prod:
`POST /appointments/{id}/attachments` → 500 "Erro interno. Contate o suporte."

**Causa:** não existia implementação S3 do `FileStorageService` — só o
`LocalFileStorageService` (MVP, grava em `data/uploads/…` em disco), e **sem
`@Profile`**, então rodava no ECS. O container roda como usuário não-root
(`USER vetremoto` no Dockerfile), mas só o `app.jar` recebe `chown` — o dir
`/app` é do root. `Files.createDirectories("/app/data/uploads/…")` → *permission
denied* → `UncheckedIOException` → handler genérico → 500. Afetava **todo**
upload em prod (anexo de atendimento, foto de pet, PDF de receita, anexo do
chat). Mesmo com permissão, o disco do Fargate é efêmero (perde tudo a cada
deploy) e não é compartilhado entre tasks.

**Correção (S3 real, "Fase 6" do roadmap):**
- **Backend:** novo `S3FileStorageService` (`@Profile("prod")`) — `PutObject` num
  bucket privado + `generateSignedUrl` via `S3Presigner` (GetObject pré-assinado,
  TTL 15min). `AwsS3Config` (`@Profile("prod")`) cria `S3Client`
  (`UrlConnectionHttpClient`, igual ao Chime) + `S3Presigner`.
  `LocalFileStorageService`/`LocalFileController`/`LocalFileSigningService` viraram
  `@Profile("!prod")`. Dep `software.amazon.awssdk:s3` (BOM 2.31.6, netty/apache
  excluídos). Chave do objeto nunca inclui o nome do arquivo do cliente
  (`<tenant>/<ownerType>/<ownerId>/<uuid><ext>`); Content-Type derivado da
  extensão pra o S3 servir inline. Env nova `VETREMOTO_UPLOADS_BUCKET`
  (obrigatória, sem default — se faltar o container não sobe).
- **Infra:** `infra/s3-uploads.tf` — bucket `*-uploads-<account>` privado (block
  public access total, SSE AES256, versionamento, `force_destroy`), policy
  `s3:PutObject/GetObject` na **task role** (não na de execução), env var na task
  definition (`ecs.tf`), output `uploads_bucket_name`.
- **Deploy:** `terraform apply` **antes** do `deploy-backend.sh` (a nova imagem
  precisa da env que o Terraform injeta). Documentado no `infra/README.md`.

**Verificado:** `mvn test` 129/129 (+3 `S3FileStorageServiceTest`, cliente/presigner
mockados); `terraform validate` OK. **Não testado ao vivo ainda** — depende do
`apply` + redeploy na conta AWS.

### Área de anexo de documento se confundia com o fundo (sem moldura própria)

**Reportado em:** 2026-09-03 — o anexo de documento era só um botão secundário
solto + texto de ajuda + lista, sem container; no `AppointmentDetail` ficava
direto sobre o `--surface-page` (fora do card branco) e "sumia" no fundo.

**Correção:** novo componente `app-upload-panel`
(`shared/components/upload-panel/`) — moldura própria (borda tracejada
`--border-strong` + fundo `--surface-sunken` + cabeçalho com ícone/título),
cuida só do visual: cada tela projeta o próprio `<input type="file">` + botão no
slot padrão e passa a lista pronta em `[files]`; `[removable]` liga o "x" por
item (emite `remove` com o índice). Aplicado em `AppointmentRequest` (anexos em
staging, removíveis) e `AppointmentDetail` (anexos do servidor como links, com
`mime_type` trocado por rótulo amigável — "Documento PDF" etc. via `MIME_LABELS`).
`EmptyState`/`DsIconButton` e o CSS de lista duplicado saíram das duas telas.
Spec do componente (3 casos) + `ng build`/`ng test` limpos (215/216; a falha
`audit-log-list` é a pré-existente sem relação). **Não** aplicado ao upload de
foto do pet (`PetForm`) — é outro padrão (preview de avatar, imagem única) nem
ao paperclip do chat da consulta (ícone de toolbar, não bloco solto).

### Cidadão conseguia abrir vários atendimentos ao mesmo tempo (furava a fila)

**Encontrado em:** 2026-09-03, reportado em uso — um cidadão solicitava um 2º
(3º, …) atendimento mesmo com um já `queued`/`in_progress`. `AppointmentService`
já tinha o conceito (`hasBlockingAppointment` / `BLOCKING_STATUSES =
[queued, in_progress]`), mas só era consultado pra impedir **inativar um pet** —
`createAppointment` não checava nada.

**Correção:** `createAppointment` agora, depois da checagem de posse do pet,
busca todos os `petIds` do tutor (`petRepository.findIdsByTutorId`) e recusa com
`BusinessRuleException` (→ 422, mensagem "Você já possui um atendimento na fila
ou em andamento…") se `appointmentRepository.existsByPetIdInAndStatusIn(petIds,
BLOCKING_STATUSES)`. Regra é **por cidadão (tutor)**, somando todos os pets — não
por pet. Novo método no repositório + `AppointmentQueueRuleTest` (2 casos:
2ª solicitação pro mesmo pet e pra outro pet do mesmo tutor). `mvn test` 126/126.
O front já exibe a mensagem do 422 no snackbar (`AppointmentRequest.showError`);
não há pré-bloqueio do botão "Solicitar atendimento" (a lista é paginada, um
ativo poderia estar fora da 1ª página) — fica como polimento futuro.
**Concorrência:** dois POST simultâneos (duplo-clique) ainda podem passar os dois
pela checagem; sem `tutor_id` desnormalizado em `appointments` não dá índice
parcial único por tutor. Mitigar com advisory lock por tutor se virar problema.

### Cidadão sem pet caía em `/acesso-negado` ao abrir "Meus Atendimentos"

**Encontrado em:** 2026-09-02, ao logar como o cidadão semeado (que não tinha
`tutor`/`pet`). `GET /api/v1/appointments` → `AppointmentService.listForCurrentCitizen`
fazia `tutorRepository.findByUserId(...).orElseThrow(ForbiddenException)` — mas
cidadão sem tutor é um estado **normal** (nunca cadastrou pet), não um acesso
proibido. O 403 batia no `error.interceptor` do front (403 → `router.navigate
(['/acesso-negado'])`), então qualquer navegação pra "Meus Atendimentos" antes
do 1º pet jogava o cidadão na tela de erro.

**Correção:** `listForCurrentCitizen` devolve `Page.empty()` quando não há tutor
(igual ao que já fazia pra `petIds.isEmpty()`). `createAppointment` troca o
`ForbiddenException` por `BusinessRuleException("Cadastre um pet antes...")` —
4xx de negócio, não 403. `DemoAccountSeeder` passou a criar tutor + 1 pet demo
("Rex") pro cidadão, então um banco recém-semeado já sai usável ponta a ponta.

### `prod` subia sem nenhum usuário — precisava re-bootstrap manual a cada `destroy`+`apply`

**Resolvido em:** 2026-09-02. `DevDataSeeder` só roda em `dev`/`docker` e não há
endpoint de cadastro, então todo RDS novo (recriado a cada `terraform destroy`)
ficava sem tenant nem usuário — dependia do fluxo manual ECS Exec + `psql`.

**Correção:** lógica de semeadura extraída pro `DemoAccountSeeder` (compartilhado);
`DevDataSeeder` virou um runner fino. Novo `ProdBootstrapSeeder`
(`@Profile("prod")` + `@ConditionalOnProperty vetremoto.bootstrap.enabled`) que,
**só com `users` vazia**, cria o tenant `joaopessoa` + os 5 usuários (mesmos
logins, senha via `vetremoto.bootstrap.password`, default `Senha@123`). Nunca
toca num banco populado. Terraform: `variable "bootstrap_seed"` (default `true`)
→ env `VETREMOTO_BOOTSTRAP_ENABLED` na task def. Virar `false` (junto do
`skip_final_snapshot` do RDS) quando o ambiente tiver dado real.

### Vídeo real da teleconsulta (Chime SDK Meetings) — implementado ponta a ponta

**Aberto desde:** 2026-08-26 (era o item "Fase 6"). **Resolvido em:** 2026-09-01, depois que
a conta AWS foi criada e o `aws chime-sdk-meetings create-meeting` confirmou que o plano
gratuito restrito libera o serviço.

**Backend:** `ChimeVideoSessionService` (`@Profile("prod")`) — `CreateMeeting` idempotente
(`ClientRequestToken = consultationId`, dedupe de 24h), `CreateAttendee` por participante,
`GetMeeting` com fallback de recriação quando a sala expirou, `DeleteMeeting` tolerante a
404. `LocalVideoSessionService` virou `@Profile("!prod")` e devolve credenciais `null`.
`VideoSessionService` foi reformada: `createSession → String` (id da sala, persistido na
nova coluna `consultations.video_meeting_id`, migration `V20`), `joinCredentials(...) →
{meeting, attendee}` (maps no shape PascalCase que o `amazon-chime-sdk-js` consome),
`endSession(id, meetingId)`. Novo endpoint `GET /consultations/{appointmentId}/video-credentials`
(`citizen`/`veterinarian`, mesma autz de `getAppointmentForCurrentActor`, só com a consulta
em andamento). `ConsultationResponse` trocou `join_url`/`session_token` (sempre null) por
`video_ready`. Deps: `software.amazon.awssdk:chimesdkmeetings` + `url-connection-client`
(BOM `2.31.6`); `AwsChimeConfig` cria o client; `AWS_REGION`/`VETREMOTO_VIDEO_MEDIA_REGION`
na task def do ECS. A permissão IAM da task role (`infra/iam.tf`) existia mas com o prefixo
errado — `chime-sdk-meetings:*` não é um namespace de ação IAM; a API do Chime SDK Meetings
autoriza contra **`chime:*`** (`chime:CreateMeeting` etc.). Corrigido depois do primeiro 403
ao vivo (`not authorized to perform: chime:CreateMeeting`).

**Frontend:** componente `ConsultationVideo` (`amazon-chime-sdk-js@3.32`, carregado por
`import()` dinâmico — fica num lazy chunk de ~230 kB, fora do bundle inicial). Câmera + mic
(sem screen-share no v1), tiles local/remoto, mudo, liga/desliga câmera, sair. Montado no
`ConsultationPage` (vet) e no `AppointmentDetail` (cidadão) quando `status=in_progress`.
Credenciais `null` → mostra "vídeo indisponível neste ambiente" (perfil local).

**Ajustes pós-deploy (2026-09-01, testando ao vivo):**
- **IAM**: a policy da task role usava `chime-sdk-meetings:*` — prefixo de ação **inexistente**.
  A API do Chime SDK Meetings autoriza contra `chime:*` (`chime:CreateMeeting` etc.). Trocado
  em `infra/iam.tf`; `terraform apply` (só a policy, sem redeploy).
- **Frontend**: `import('amazon-chime-sdk-js')` (CJS) devolve os exports embaixo de `.default`
  via o interop do esbuild — `chime.LogLevel` vinha `undefined`. `connect()` agora faz
  `const chime = mod.ConsoleLogger ? mod : mod.default`.
- **Custo / limpeza**: `ConsultationService.end()` já chama `DeleteMeeting`, mas consulta que
  nunca é "encerrada" deixaria a sala até o teto de 24h. Novo `StaleVideoMeetingSweeper`
  (`@Scheduled`, a cada 20 min, via `TenantContext.runAsGlobalSystem`) encerra salas de
  consultas já terminadas ou abertas há > 3h (`vetremoto.video.stale-after-hours`). Exigiu a
  migration **V21** — `consultations` ganhou a política RLS dupla (tenant OU `is_global_scope`),
  igual `user_roles`/`contracts`, pra o job varrer todos os tenants.

**Verificado:** `mvn test` 124/124 (V20+V21 aplicam limpas; 6 testes do adaptador Chime + 3 do
sweeper, todos com mocks). `ng build` limpo (SDK confirmado em lazy chunk). `ng test` 211/212
— a única falha (`audit-log-list.spec.ts > "polls the export status until ready"`) reproduz
igual no tree limpo, sem relação. **Ao vivo:** backend cria meeting+attendee de verdade (log
`[chime] attendee criado`); fluxo de mídia WebRTC ainda em teste manual (2 dispositivos).

**Ajuste 2026-09-03 — seleção de câmera/mic:** `connect()` fixava `cams[0]`/`mics[0]` da lista
que o navegador devolve (ordem não-determinística), ignorando o que o usuário escolhe no prompt
de permissão — parecia pegar câmera aleatória. Agora `pickDevice()` honra a preferência salva
(`localStorage` `vetremoto:video:cameraId` / `:micId`, casada por `deviceId`) e cai pro primeiro
só como fallback. Botão de engrenagem na barra de controles abre um painel com dois `<select>`
(câmera + microfone) que trocam o dispositivo ao vivo via `startVideoInput`/`startAudioInput` e
persistem a escolha; `addDeviceChangeObserver` mantém as listas em dia quando algo é plugado.
Barra de controles reestilizada (`.video__ctrl` + `::ng-deep .ds-icon-btn`): círculo sólido,
ícone branco; `--off` (mudo/câmera off) e `--hangup` em `--red-500`, `--active` (painel aberto)
em `--teal-500`.

---

### Infra Terraform tinha 2 bloqueadores que impediam a stack de funcionar após `terraform apply`

**Encontrado e corrigido em:** 2026-09-01, ao revisar o `infra/` antes da primeira
criação da conta AWS (nada aplicado ainda — correção feita direto nos `.tf`, sem
migration/state envolvido).

**1. Frontend publicado não alcançava o backend.** `environment.ts` usa
`apiUrl: '/api/v1'` (relativo) — funciona no docker-compose por causa do proxy
nginx, mas no cenário AWS o frontend é servido por S3+CloudFront e o
`frontend.tf` só tinha origin de S3. O SPA chamava `/api/v1/...`, caía no S3 e
voltava `index.html`. Sem `domain_name`, o ALB é HTTP puro, então nem apontar
`apiUrl` pro DNS do ALB resolvia (mixed content). **Correção:** novo
`ordered_cache_behavior` `/api/*` no CloudFront com origin custom no ALB
(`http-only` sem domínio, `https-only` no FQDN do backend com domínio), cache
desligado via `Managed-CachingDisabled` + `Managed-AllViewerExceptHostHeader`.
De quebra, os dois `custom_error_response` 403/404→`index.html` (globais na
distribuição — transformariam também erros legítimos da API em `index.html` 200)
foram trocados por uma CloudFront Function no `viewer-request` do
`default_cache_behavior`, que reescreve só rotas sem extensão e fora de `/api/`.

**2. TLS do Redis: app exigia, ElastiCache não conseguia oferecer.**
`application-prod.yml` conectava com `spring.data.redis.ssl.enabled: true`, mas
`aws_elasticache_cluster` de nó único **não aceita encryption pra engine Redis**
— a API recusa o create com "Encryption feature is not supported for engine
REDIS" (só `aws_elasticache_replication_group` suporta TLS, e ele traz
Multi-AZ/réplicas junto, adiado no roadmap 6.3). Com SSL ligado no app e texto
puro no servidor, o handshake do Lettuce falharia → `/actuator/health` `DOWN` →
task ECS em loop de restart no health check do ALB. **Correção:**
`ssl.enabled: false` no perfil prod + comentário no `redis.tf`. Isolamento do
Redis é por rede: subnet privada sem rota de saída + SG que só aceita :6379 do
SG do backend. (Tentei `transit_encryption_enabled = true` primeiro; passou no
`terraform validate` mas quebrou no `apply` com o erro acima.)

**Contexto do ambiente:** a conta AWS está no **plano gratuito restrito** (não
só créditos — bloqueia `db.t4g.medium`, retenção de backup > limite, etc.). Pra
caber nele, os defaults do `variables.tf` foram reduzidos: RDS `db.t4g.micro`,
ElastiCache `cache.t4g.micro`, Fargate `256` CPU / `1024` MB,
`backup_retention_period = 0`, Container Insights `disabled`, ECR guardando 3
imagens em vez de 10. Todos com comentário "subir ao fazer upgrade da conta".
Roadmap 6.3 (medium/small, retenção 7) continua sendo o alvo pós-upgrade.

**Verificação pendente:** `terraform` não estava instalado na máquina no momento
da correção — rodar `terraform init && terraform validate` (e um `plan`) depois
de instalar, antes do `apply`.

---

### Colunas de tabela (`mat-table`) não preenchiam a largura do card — coluna de ação com vão vazio enorme

**Encontrado em:** 2026-08-30, reportado pelo usuário com screenshot da tela de Planos —
o card tinha um tamanho visível, mas as colunas paravam bem antes da borda direita.

**Causa raiz:** o Material dá `flex: 1` igual pra TODA célula por padrão — inclusive uma
coluna "actions" que só tem um ícone de editar, que então recebia a mesma largura que
"Nome"/"Preço base", deixando um vão vazio enorme entre o conteúdo e o ícone sempre que o
card era mais largo que a soma do conteúdo natural das colunas. Sistêmico: o mesmo bloco
`.ds-table`/`.ds-table-wrap` estava copiado e colado em **11 telas diferentes**
(`PlanList`, `InvoiceList`, `TenantList`, `VeterinarianList`, ambos `UserList`,
`AuditLogList`, `LgpdQueue`, `TenantBilling`, `AppointmentList`, `PetList`), então qualquer
uma com coluna de ação tinha o mesmo problema.

**Correção aplicada:** extraído um mixin Sass único (`src/styles/ds-table.scss`,
`@mixin ds-table($min-width, $row-height, $clickable)`) — as 11 telas passaram a `@include`
ele em vez de duplicar o CSS, com `stylePreprocessorOptions.includePaths` novo no
`angular.json` pra não precisar de caminho relativo (`@use 'ds-table' as *;` funciona de
qualquer profundidade). O mixin ganhou uma classe utilitária `.ds-table__col--narrow`
(`flex: 0 0 auto`) aplicada nas 5 colunas de ação que existiam (`PlanList`, `TenantList`,
`LgpdQueue`, `TenantBilling`, `PetList`) — devolve o espaço sobrando pras colunas de texto
em vez de dividir igualmente com uma coluna que só tem um ícone.

**Verificado:** `ng build` limpo; `ng test --watch=false` — 209/209 (as 4 falhas na primeira
rodada eram o padrão de timeout por concorrência já documentado neste log — confirmado
reproduzindo os mesmos testes isolados, sem nenhum `ng serve` concorrente, e todos passaram).
Verificado visualmente com Playwright: Planos (a tela reportada), Municípios e Usuários —
ícone de ação agora encosta no conteúdo, sem vão vazio.

---

### `photo_url` em dev nunca era uma URL renderizável pelo navegador (`net::ERR_UNKNOWN_URL_SCHEME`)

**Encontrado em:** 2026-08-26, ao construir `PetList`/`PetForm` (Fase 4A). **Resolvido em:**
2026-08-30, a pedido do usuário depois de reproduzir o erro ao vivo (`net::
ERR_UNKNOWN_URL_SCHEME` no console, exatamente pela foto do pet "Bilu").

**Comportamento original:** `LocalFileStorageService.generateSignedUrl` fabricava um
esquema fake (`local-dev://{key}?expires=...`) que nenhum navegador sabe carregar — não
existia nenhum endpoint servindo esse caminho de verdade. O plano documentado aqui era só
esperar a Fase 6 (S3 real), mas isso é resolvível localmente sem AWS nenhum: só faltava um
endpoint de verdade servindo os arquivos que já são gravados em disco.

**Correção aplicada:** `LocalFileStorageService.generateSignedUrl` agora devolve uma URL
HTTP de verdade (`/api/v1/files/{key}?expires=...&sig=...`), servida por um novo
`LocalFileController`. Autorização é só a própria URL — sem JWT, de propósito (`<img src>`/
`<a href>` não mandam header `Authorization`, a mesma razão pela qual uma URL pré-assinada
do S3 real também não exige sessão): `LocalFileSigningService` assina com HMAC-SHA256
(chave gerada uma vez em memória na subida do processo, mesmo padrão do par RSA do
`JwtConfig`) e expira em 15 min, igual o TTL que já existia no texto da URL fake. O
controller ainda normaliza+confere que o caminho resolvido continua dentro do diretório de
upload antes de ler (defesa em profundidade contra path traversal, mesmo a chave já sendo
gerada só com UUID/tipo/extensão).

A origem da URL (`http://localhost:8080` etc.) é detectada a partir da requisição HTTP atual
(`ServletUriComponentsBuilder`) — funciona tanto acessando o backend direto quanto atrás do
proxy do nginx no docker-compose (que repassa o header `Host` original). Só cai para uma
origem configurável (`vetremoto.storage.local.base-url`) quando não há requisição ativa —
caso do `AuditExportWorker`, que roda numa thread `@Async`.

**Verificado ao vivo:** instância própria em porta separada — upload de foto real, `GET` na
URL devolvida **sem nenhum header de autenticação** (simulando `<img src>`) devolve `200`
com `Content-Type: image/jpeg` e bytes idênticos ao arquivo original; assinatura adulterada
devolve `403`; tentativa de path traversal é barrada. `mvn test` — 113/113. Nenhuma mudança
de frontend necessária — `PetAvatar` já consumia `photo_url` como uma URL comum.

---

### Faltava Dockerfile, docker-compose, pipeline CI e CRUD de município — últimos itens 100% locais do roadmap

**Fechado em:** 2026-08-28, a pedido explícito do usuário após confirmar que o resto do
roadmap backend/frontend restante depende de integração AWS/terceiros — estes 3 itens não.

**1. `backend/Dockerfile`** (multi-stage: `eclipse-temurin:25-jdk-alpine` build +
`eclipse-temurin:25-jre-alpine` runtime, usuário não-root) e Maven Wrapper (`./mvnw`, item
explícito da Fase 6.1 do roadmap, não existia). **`vetremoto-web/Dockerfile`** (multi-stage:
`node:24-alpine` build + `nginx:1.27-alpine` runtime) + `nginx.conf` fazendo proxy de `/api/`
pro backend no mesmo origin (evita CORS no ambiente containerizado — `environment.ts` do
build "production" já esperava `/api/v1` relativo, então bateu certo sem mudar nada ali).

**2. `docker-compose.yml`** (raiz do repo) — Postgres + Redis + backend + frontend, portas
parametrizadas via env var (`POSTGRES_PORT`, `REDIS_PORT`, `BACKEND_PORT`, `FRONTEND_PORT`,
default nas portas padrão) pra não colidir com containers/dev-server já rodando. Novo perfil
Spring `application-docker.yml` (mesma base do `dev`, só trocando `localhost` pelos nomes de
serviço do compose) — o perfil `dev` não dava pra reusar direto porque tem
`jdbc:postgresql://localhost:5432/...` hardcoded, que dentro de um container aponta pro
próprio container, não pro vizinho. `DevDataSeeder` passou a rodar também no perfil `docker`
(`@Profile({"dev", "docker"})`) pra a stack subir com dados de demonstração sem passo manual.

**Verificado ao vivo:** `docker compose build` (as duas imagens buildam limpo) +
`docker compose up` com portas isoladas (não tocou nos containers/porta 8080 que o usuário já
tinha rodando) — confirmado saúde dos 4 serviços, `GET /` do frontend 200, login via
`POST /api/v1/auth/login` funcionando através do proxy do nginx (sem CORS, mesma origem), a
partir de um banco **completamente vazio** (todas as migrations, V1→V18, rodaram do zero sem
erro). Stack derrubada e limpa (`docker compose down -v`) depois de confirmar.

**3. `.github/workflows/ci.yml`** — build+test do backend (`./mvnw test`, Testcontainers
funciona nos runners hospedados do GitHub, que já vêm com Docker), build+test do frontend,
`actions/dependency-review-action` (nativo do GitHub, sem chave/serviço externo) e `npm audit`
em PRs, e uma checagem de que as duas imagens Docker buildam. **Sem** estágio de deploy
(ECR/ECS) — precisa de credenciais/infra que ainda não existem, fica pra quando a fase AWS
começar de verdade. **Sem** SAST Java (SpotBugs): testado ao vivo contra este código —
`com.github.spotbugs:spotbugs-maven-plugin:4.9.3.0` (a mais recente disponível) não consegue
nem ler o bytecode do Java 25 (`IllegalArgumentException: Unsupported class file major
version 69`) — ferramenta ainda não suporta esta versão do JDK, revisitar quando suportar.

**4. CRUD de município (`tenants`)** — o roadmap frontend descrevia isso como "explicitamente
adiado", não como limitação técnica; `platform_admin` só conseguia *listar* municípios,
criar/editar exigia inserir direto no banco. Novo `TenantService` (backend) +
`POST`/`PATCH /api/v1/tenants/{id}` (`TenantController`, já existia só o `GET`) — `slug`
só existe em `CreateTenantRequest` (imutável depois de criado, é usado na resolução de
login) e a checagem de duplicata espelha `uq_tenants_slug` com um `409` limpo em vez do erro
cru do Postgres. Frontend: `TenantList` + `TenantFormDialog` (`/plataforma/municipios`, novo
item de menu), mesmo padrão de `PlanList`/`PlanFormDialog` já usado no resto do admin de
plataforma.

**Verificado:** `mvn test` — 113/113 (7 novos testes de `TenantService`, incluindo a
regra de slug duplicado e a imutabilidade do slug em edição); `ng build` limpo, `ng test` —
209/209; testado ao vivo numa instância própria (porta separada, sem tocar a sessão do
usuário): criar município, editar status, tentar slug duplicado (`409`) e acesso negado pra
um papel que não é `platform_admin` (`403`) — todos com o comportamento esperado, dados de
teste limpos do banco depois.

---

### `VeterinarianList` ordenava por colunas que não existiam no backend — `sort=fullName`/`sort=status` falhava silenciosamente

**Encontrado e corrigido em:** 2026-08-28, 5ª rodada de auditoria pré-AWS, ao verificar ao
vivo (curl contra uma instância própria, não só leitura de código) o comportamento dos
`mat-sort-header` adicionados a `VeterinarianList` num round anterior.

**Comportamento:** `Veterinarian` (entidade JPA paginada por
`VeterinarianAdminService.listForTenant`) não tem propriedade `fullName` nem `status` —
"fullName" mora em `User` (FK crua `userId`, sem associação JPA mapeada) e o campo próprio
de `Veterinarian` é `availabilityStatus`, não `status` (que também é da `User`, é o status da
CONTA — active/inactive — não confundir com disponibilidade). Clicar "Nome" ou "Status" na
tela mandava `sort=fullName,asc`/`sort=status,asc`, que o Spring Data não conseguia resolver
— a coluna simplesmente não reordenava nada, sem nenhum aviso visível ao usuário.

**Correção aplicada:** novo `VeterinarianRepository.findAllWithUserJoin` (`@Query` com JOIN
explícito `Veterinarian`↔`User` via `userId`, já que não há associação JPA mapeada) +
`VeterinarianAdminService.listForTenant` traduz o `Sort` recebido do cliente
(`fullName`→`u.fullName`, `status`→`u.status`) antes de aplicá-lo — o frontend continua
mandando os mesmos nomes de sempre, sem precisar conhecer o schema por trás.

**Verificado ao vivo:** instância própria em porta separada — `sort=fullName,asc` e
`sort=fullName,desc` devolvem ordens diferentes (200, antes: 400 "Campo de ordenação
inválido"); `sort=status,asc` resolve sem erro contra o campo certo (`u.status`, confirmado
lendo `VeterinarianAdminResponse.from()` — a coluna "Status" da tela mostra `user.status`,
não `availability_status`). `mvn test` — 106/106 sem regressão.

---

### 7 endpoints paginados sem ordenação padrão (`AppointmentController`, `VeterinarianAdminController`, faturas, `UserAdminController`, fila LGPD, timeline de prontuário, `PetController`)

**Encontrado em:** 2026-08-28, 5ª rodada — mesma classe de problema já corrigida uma vez
(notificações, ver abaixo) mas não propagada aos outros endpoints paginados.

**Correção aplicada:** `@PageableDefault` em cada controller, mais migration
`V18__Add_Default_Sort_Indexes.sql` com os índices de suporte que faltavam
(`invoices(tenant_id, due_date)`, `users(tenant_id, full_name)`,
`appointments(tenant_id, created_at DESC)`, `pets(tenant_id, name)`,
`data_subject_requests(tenant_id, created_at)` — `medical_records(pet_id, created_at DESC)`
já existia desde a V6). Defaults escolhidos por relevância de cada tela: fila LGPD por
`createdAt` ASC (FIFO, SLA legal), timeline de prontuário por `createdAt` DESC (mais recente
primeiro), faturas por `dueDate` ASC (vencimento mais próximo primeiro), listas de
pessoas/pets por nome ASC (alfabético), atendimentos por `createdAt` DESC.

**Verificado:** `mvn test` — 106/106.

---

### `vetremoto.security.mfa.enabled` — config morta removida

**Encontrado e corrigido em:** 2026-08-28, 5ª rodada. Existia em `application-dev.yml`,
`application-test.yml` e `application-prod.yml`, mas nunca era lida em nenhum lugar do
código — MFA é controlado só por `User.mfaEnabled` (por conta), não por essa chave global.
Removida dos três arquivos pra não deixar uma alavanca de config que não faz nada (risco de
alguém assumir, num incidente, que ela desliga o MFA globalmente).

---

### `.page-header` não quebrava linha em telas estreitas — botão de ação cortado em mobile

**Encontrado e corrigido em:** 2026-08-28, durante um passe real de verificação de
responsividade mobile (Bloco D, 4ª rodada) — a rodada de auditoria anterior tinha sinalizado
"telas de formulário do cidadão sem `@media` verificado" como possível gap, mas só leitura
de código não seria capaz de pegar este problema especifico, porque ele nao depende de
nenhum `@media` faltando — e sim de flex nao quebrar linha.

**Comportamento:** `shared/components/page-header/page-header.scss` — `.page-header` era
`display:flex; justify-content:space-between` **sem** `flex-wrap`, e `.page-header__actions`
tinha `flex-shrink:0`. Em telas estreitas (testado a 390px, iPhone-padrão), o título
conseguia encolher/quebrar linha internamente, mas o botão de ação (`flex-shrink:0`) não
cedia espaço nenhum — o resultado era o botão ser empurrado pra fora da viewport, cortado
silenciosamente pelo `overflow:hidden` que o `mat-sidenav-container` do Angular Material
aplica em si mesmo (por isso nenhuma barra de rolagem aparecia denunciando o problema, e o
`document.body.scrollWidth` não acusava overflow nenhum — o corte acontecia num container
interno, não na página). Confirmado via Playwright com medição de bounding box: o botão
"Solicitar atendimento" de `AppointmentList` tinha a borda direita em `x=400px` numa
viewport de `390px` — 10px inacessíveis, sem nenhuma forma de rolar até eles.

**Impacto:** `app-page-header` é o cabeçalho compartilhado usado por praticamente toda tela
de listagem (`PetList`, `AppointmentList`, `InvoiceList`, `VeterinarianList`, ambos
`UserList`, `AuditLogList`, `PlanList` etc.) — qualquer uma com um botão de ação no cabeçalho
tinha o mesmo problema em telas de celular.

**Correção aplicada:** uma linha — `flex-wrap: wrap;` em `.page-header`. Agora, quando
título+ação não cabem lado a lado, a ação desce pra própria linha (full width disponível),
em vez de ser espremida/cortada. Verificado visualmente (screenshot antes/depois) e por
medição de bounding box (botão totalmente dentro da viewport depois da correção).

**Verificado:** `ng build` limpo; `ng test --watch=false` sem falhas atribuíveis a esta
mudança (mudança é puramente CSS, não afeta conteúdo/DOM testável).

---

### `AppointmentDetail` prometia permitir reenvio de anexo falho, mas não tinha nenhuma forma de fazer isso

**Encontrado e corrigido em:** 2026-08-28, auditoria de gaps de frontend (Bloco D, 4ª
rodada). `AppointmentRequest.uploadAttachmentsThenNavigate` mostra um toast quando um anexo
falha ao enviar: *"Você pode tentar novamente na tela do atendimento."* — mas
`AppointmentDetail` só tinha `GET /appointments/{id}/attachments` (lista somente leitura,
com `app-empty-state` quando vazia); não existia input de arquivo, botão de upload, nem
qualquer chamada a `uploadAttachment` nessa tela. Um cidadão cujo anexo falhasse ficava sem
nenhuma forma de completar o envio.

**Correção aplicada:** `AppointmentDetail` ganhou um bloco de upload (mesmo padrão visual de
`AppointmentRequest`: input de arquivo oculto + botão "Anexar documento ou imagem",
JPEG/PNG/PDF até 5MB), visível enquanto o atendimento não estiver num status terminal
(`completed`/`cancelled`/`no_show`). De quebra, o envio sequencial com contadores manuais
(`failures`/`remaining` incrementados à mão) tanto aqui quanto em `AppointmentRequest` foi
trocado por `forkJoin` + `catchError` por item — mesmo resultado (um anexo falho não trava
os outros nem a navegação), só que sem o risco de um contador ficar dessincronizado se
alguém mexer no fluxo no futuro.

**Verificado:** `ng test --watch=false` — novo teste cobrindo upload bem-sucedido numa
consulta ainda ativa, mais o teste pré-existente confirmando que o botão não aparece quando
`status=completed`; `ng build` limpo.

---

### Notificações sem ordenação garantida (nem "mais recentes primeiro")

**Encontrado e corrigido em:** 2026-08-28, auditoria de gaps de backend (Bloco D, 4ª
rodada). `NotificationController.list()` recebia um `Pageable` sem nenhum sort default —
a listagem nunca pediu `ORDER BY` nenhum, então a ordem devolvida pelo Postgres não era
garantida (o frontend sempre assumiu visualmente "mais recentes no topo", mas nada no
backend garantia isso).

**Correção aplicada:** `@PageableDefault(sort = "createdAt", direction = DESC)` no
parâmetro do controller (só aplica quando o cliente não manda `sort` explícito) + migration
`V17__Add_Notifications_User_Created_Index.sql` (índice `(user_id, created_at DESC)`, já
que o índice existente `idx_notifications_user_status` cobre o filtro mas não a ordenação).

**Verificado:** `mvn test` — 35/35, migration aplicada sem erro pelo Flyway.

---

### Sem cabeçalho Content-Security-Policy

**Encontrado e corrigido em:** 2026-08-28, auditoria de gaps de backend (Bloco D, 4ª
rodada). `SecurityConfig` nunca chamava `.headers(...)` explicitamente — os headers default
do Spring Security (X-Frame-Options, X-Content-Type-Options, HSTS, Cache-Control) já vinham
ativos mesmo assim (são automáticos), mas CSP não tem default nenhum e precisa ser
declarado.

**Correção aplicada:** policy conservadora (`default-src 'self'`, `'unsafe-inline'` em
script/style — necessário porque a página padrão do springdoc/Swagger UI, servida pelo
próprio backend em `/swagger-ui/**`, usa inicialização inline; `frame-ancestors 'none'`,
`object-src 'none'` etc.).

**Verificado ao vivo:** subiu uma instância própria em porta separada (8099, sem tocar a
sessão de debug do usuário já rodando em 8080) — confirmado o header
`Content-Security-Policy` presente em toda resposta, `/swagger-ui/index.html` e `/api-docs`
continuam `200`, todos os assets do Swagger são same-origin (nenhuma dependência de CDN
externo pra quebrar). `mvn test` — 35/35 depois da mudança.

---

### `GET /appointments?sort=<campo>` retornava `500` com nome de campo snake_case

**Encontrado em:** 2026-08-26, verificação manual via curl durante a Fase 4A do frontend
(tela de histórico de atendimentos). **Verificado como já resolvido em:** 2026-08-28,
levantamento de auditoria pré-AWS (Bloco D, 4ª rodada) — o commit que introduziu isso não
foi rastreado neste log na hora certa.

**Comportamento original:** `GET /api/v1/appointments?sort=created_at,desc` (snake_case)
devolvia `500 Internal Server Error` genérico; só `sort=createdAt,desc` (camelCase, nome
real da propriedade Java) funcionava — o `Pageable`/`Sort` do Spring Data resolve `sort`
contra o nome da propriedade JPA, sem passar pela mesma configuração
`jackson.property-naming-strategy: SNAKE_CASE` que serializa o corpo da resposta.

**Correção já presente no código:** `GlobalExceptionHandler.handleInvalidSortProperty`
(`shared/exception/GlobalExceptionHandler.java:55`) captura
`org.springframework.data.core.PropertyReferenceException` e devolve `400` com
"Campo de ordenação inválido: {campo}" em vez de vazar como `500`. Confirmado via leitura
do handler e do histórico do arquivo — não é `500` mais para nenhum endpoint paginado.
Todas as telas que ganharam "ordenar por coluna" nesta e em fases anteriores (`PetList`,
`AppointmentList`, `InvoiceList`, `VeterinarianList`, ambos `UserList`) já mandam `sort` em
**camelCase**, então nunca acionam esse handler na prática — ele é rede de segurança, não o
caminho comum.

**Residual (não bloqueia nada, nice-to-have):** não existe tradução automática
snake_case→camelCase antes do `Sort` resolver — então `sort=created_at` ainda falha (com
`400` limpo, não `500`) em vez de simplesmente funcionar como o resto da API faz para todo
outro parâmetro. Corrigir isso exigiria um `PageableHandlerMethodArgumentResolverCustomizer`
— pequeno esforço, mas nenhuma tela do frontend precisa disso hoje.

---

### Sem ordenação por coluna nas listagens (`PetList`, `AppointmentList`, `InvoiceList`, `VeterinarianList`, `UserList`)

**Encontrado em:** 2026-08-26 — escopo consciente, não um bug. **Resolvido em:** 2026-08-28,
Bloco D (Parte D — polimento de listagens).

**Correção aplicada:** `PetList`/`AppointmentList` já tinham `MatSortModule` de uma fase
anterior; esta rodada estendeu o mesmo padrão (`mat-sort-header` + `sort` signal mandado
sempre em **camelCase**, ver item resolvido acima) para `InvoiceList`
(`dueDate`/`status`) e, junto com paginador (`mat-paginator`, que nenhuma das três tinha
antes — carregavam `list(0, 50)` fixo sem paginação real na tela), para `VeterinarianList`
(`fullName`/`status`) e os dois `UserList` (prefeitura e plataforma, `fullName`/`status`).
Ficaram de fora conscientemente: `PlanList` (serviço devolve array puro, não `PageResponse` —
precisaria reescrever a paginação do zero), `AuditLogList` (paginação por cursor, incompatível
com reordenação client-side) e `NotificationList`/`PatientList` (não são `mat-table`).

**Verificado:** `ng build` limpo; `ng test --watch=false` — 84/84 (nenhuma regressão nos specs
existentes de `VeterinarianList`/`UserList`/`InvoiceList`, que já mockavam `meta.total_elements`).

---

### 0. Sem forma de buscar um prontuário por `consultation_id` (impede resumir atendimento após F5)

**Encontrado em:** 2026-08-26, ao construir a tela de Atendimento do veterinário (Fase 4B).
**Resolvido em:** 2026-08-28, Bloco D (Parte A1).

**Comportamento original:** os únicos jeitos de ler um `MedicalRecord` eram
`GET /medical-records/{id}` (por ID do próprio prontuário) e `GET /pets/{petId}/medical-records`
(timeline do pet) — sem `GET /medical-records?consultation_id=X` nem equivalente, o
veterinário perdia a referência ao prontuário em andamento se desse refresh no meio de um
atendimento `in_progress` (o `id` só existia em memória, no signal do componente).

**Correção aplicada:** novo `GET /api/v1/medical-records/by-consultation/{consultationId}`
(`MedicalRecordService.getByConsultationForCurrentActor`, mesma autorização de
`getRecordForCurrentActor` via `assertCanViewPet` + auditoria `read_sensitive`). No frontend,
`ConsultationPage` chama esse endpoint tanto no load inicial (quando `status=in_progress`)
quanto no `409` de `startConsultation()`, populando `recordForm` com os dados reais em vez do
antigo aviso estático sem recuperação.

**Verificado:** `mvn test` — 35/35; `ng test --watch=false` — 83/83 (specs reescritos de
`consultation.spec.ts` cobrindo recuperação bem-sucedida e o caso de falha).

---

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
