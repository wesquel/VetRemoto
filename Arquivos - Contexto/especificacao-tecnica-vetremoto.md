# Especificação Técnica e de Produto — Plataforma Municipal de Telemedicina Veterinária

**Projeto piloto: Prefeitura de João Pessoa/PB**
**Codinome de trabalho: VetRemoto**

---

## 1. Visão Geral do Produto

VetRemoto é uma plataforma SaaS multi-tenant de atendimento veterinário remoto para uso institucional por prefeituras. O produto conecta tutores de animais a veterinários via triagem, chat e videochamada, com prontuário eletrônico, agendamento, notificações e indicadores de gestão pública. É comercializado por "vida" (pet ativo cadastrado), com arquitetura pensada para expansão de 1 para 100+ municípios sem reescrita.

**Proposta de valor:**

- Para o cidadão: acesso gratuito (custeado pela prefeitura) a orientação veterinária, reduzindo abandono e agravamento de casos evitáveis.
- Para a prefeitura: ferramenta de saúde pública animal (zoonoses, guarda responsável, controle populacional) com dados e indicadores.
- Para o operador da plataforma: receita recorrente previsível por vida ativa, com custo marginal baixo por município adicional.

**Não-objetivos do MVP:** substituir atendimento presencial/emergencial; prontuário legal irrestrito equivalente a clínica física; integração com sistemas de prefeitura (ex. SUS-like municipal) — deixado para V2/V3.

---

## 2. Personas

1. **Dona Marisa (Tutora, 52 anos)** — pouca familiaridade digital, celular Android básico, internet instável. Precisa de fluxo simples, linguagem clara, WhatsApp como canal preferencial.
2. **Dr. Felipe (Veterinário, 29 anos)** — atende de casa em horários flexíveis, quer fila organizada e prontuário rápido de preencher.
3. **Coordenadora Ana (Coordenação Clínica)** — supervisiona 15 veterinários, precisa redistribuir fila e revisar qualidade.
4. **Secretário Roberto (Gestor Municipal)** — quer dashboard executivo simples: quantas vidas, quanto custa, qual impacto.
5. **Admin da Plataforma (equipe do fornecedor)** — gerencia contratos, planos, billing e suporte multi-tenant.
6. **Auditora Camila (Compliance/LGPD)** — precisa de trilha de auditoria completa, sem poder de escrita.

---

## 3. Perfis e Permissões (RBAC)

Modelo: `role` × `permission` × `resource`, com escopo adicional por `tenant_id` (município) e, quando aplicável, por `unit_id` (unidade/posto).

| Perfil                  | Escopo                               | Leitura                                                           | Escrita                         | Exclusão                   | Exportação                 |
| ----------------------- | ------------------------------------ | ----------------------------------------------------------------- | ------------------------------- | -------------------------- | -------------------------- |
| Cidadão/Tutor           | próprios dados/pets                  | próprios registros                                                | próprio cadastro, solicitações  | soft-delete de pet próprio | próprios dados (LGPD)      |
| Veterinário             | pacientes atribuídos                 | prontuários atribuídos                                            | prontuário, prescrição          | não                        | não                        |
| Coordenador Vet.        | município/unidade                    | tudo da clínica                                                   | reatribuição, escalas           | não                        | relatórios operacionais    |
| Atendente/Recepção      | cidadãos do município                | cadastro, fila                                                    | cadastro tutor/pet, agendamento | não                        | não                        |
| Administrador Municipal | tenant (município)                   | tudo do tenant (exceto dado clínico bruto opcionalmente restrito) | usuários, unidades, config      | soft-delete administrativo | relatórios do tenant       |
| Gestor Municipal        | tenant                               | dashboards e indicadores agregados                                | não                             | não                        | relatórios agregados       |
| Auditor/Compliance      | tenant ou global (conforme contrato) | logs, trilhas, metadados                                          | não                             | não                        | relatórios de conformidade |
| Suporte Técnico         | multi-tenant, dados técnicos         | logs técnicos, tickets (sem PII clínica)                          | tickets                         | não                        | não                        |
| Admin da Plataforma     | global                               | tudo (com trilha reforçada)                                       | tenants, planos, contratos      | hard-delete governado      | billing, uso               |

Regras adicionais:

- **Menor privilégio por padrão**: nenhum perfil tem acesso amplo por default; escopos são explicitamente concedidos.
- **Segregação de dado clínico**: Administrador Municipal, por padrão, vê indicadores agregados, não o conteúdo do prontuário (texto livre de anamnese/diagnóstico), a menos que o contrato/base legal municipal exija acesso operacional — configurável por tenant.
- **Break-glass**: acesso emergencial a prontuário fora do fluxo padrão exige justificativa registrada e é auditado com alerta automático.
- **Todo acesso, alteração e exportação de dado pessoal ou clínico gera evento de auditoria imutável.**

---

## 4. Conceito de "Vida" e Regras Operacionais

- **Vida** = registro único de pet vinculado a um tutor dentro de um tenant, com status `ativa`/`inativa`.
- **Vida ativa**: teve pelo menos 1 interação (solicitação, consulta, atualização de prontuário) nos últimos N dias (parametrizável por contrato, ex. 90 dias) OU está em um plano onde toda vida cadastrada é faturável (a definir comercialmente).
- **Anti-duplicidade**: chave de deduplicação por `tutor_id + nome_pet + espécie + data_nascimento aproximada + microchip (se houver)`; microchip, quando informado, é único globalmente (índice único). Fluxo de "possível duplicata" com sugestão de merge para Atendente/Coordenador, nunca automático sem confirmação humana.
- **Auditoria de billing**: todo evento que altera contagem de vidas faturáveis (criação, inativação, merge, exclusão) gera log com ator, timestamp e motivo — necessário para disputas de fatura.
- Métricas requeridas (vidas totais/ativas/inativas/novas, por município/período/espécie/porte/região, custo médio por vida, consumo vs. contratado, alertas de limite) são todas derivadas de eventos, não de contagem mutável em tempo real, para permitir reconstrução histórica confiável (event sourcing parcial na camada de billing).

---

## 5. Módulos do Sistema

1. **Portal do Cidadão** — dashboard, pets, solicitações, consultas, histórico, documentos, notificações, perfil/segurança.
2. **Módulo Veterinário** — agenda, fila, atendimento (chat/vídeo), prontuário, histórico, documentos.
3. **Telemedicina** — vídeo, áudio, chat, compartilhamento de arquivo, consentimento, controle de duração, auditoria de sessão.
4. **Gestão de Pets** — cadastro estruturado (espécie, raça, sexo, nascimento, peso, porte, pelagem, microchip, vacinação, alergias, medicamentos, comorbidades, anexos).
5. **Prontuário Veterinário** — queixa, anamnese, avaliação, diagnóstico, conduta, prescrição, evolução, anexos.
6. **Agendamento** — agenda por veterinário, disponibilidade, bloqueios, feriados, encaixe, cancelamento/reagendamento com política de no-show.
7. **Triagem** — fluxo de classificação de risco (ver seção 6).
8. **Notificações** — e-mail, SMS, WhatsApp Business API, in-app.
9. **Dashboards** — por perfil (cidadão, veterinário, coordenador, prefeitura, plataforma).
10. **Administração e Governança** — gestão de tenants, planos, contratos, billing, suporte, auditoria.

---

## 6. Fluxos Principais

**6.1 Cadastro e Onboarding do Cidadão**
Cadastro (CPF opcional/parametrizável por LGPD — evitar coleta excessiva) → verificação (SMS/e-mail) → MFA opcional/obrigatório conforme política do tenant → cadastro do primeiro pet → aceite de termos e política de privacidade com registro de consentimento versionado.

**6.2 Solicitação de Atendimento**
Cidadão abre solicitação → **Triagem** (formulário guiado: sintomas, urgência, espécie) → classificação automática sugerida (ex. rotina / atenção / encaminhar presencial-emergência) com confirmação humana possível → se emergência, sistema exibe alerta claro de que a plataforma **não substitui atendimento presencial de urgência** e direciona a canal apropriado (não realiza atendimento remoto de emergência) → se não-emergência, entra na fila/agenda.

**6.3 Atendimento**
Veterinário assume da fila ou agenda marcada → consentimento de vídeo/gravação (se aplicável) coletado antes do início → consulta (chat/vídeo) → registro em prontuário → emissão de documento/orientação → encerramento com avaliação do cidadão.

**6.4 Ciclo de Billing**
Evento de vida nova/ativação → agregação diária (job assíncrono) → fechamento mensal → geração de fatura por tenant baseada no plano contratado → disponibilização de relatório de consumo ao Gestor Municipal antes do fechamento (evitar surpresas de fatura).

**6.5 Exercício de Direitos do Titular (LGPD)**
Solicitação via portal (acesso, correção, portabilidade, eliminação) → fila de atendimento a titulares (SLA definido) → validação de identidade → execução → registro de resposta e prazo cumprido.

---

## 7. Arquitetura

**Recomendação para o MVP: monólito modular na AWS, com fronteiras de domínio bem definidas (DDD leve), preparado para extração futura de serviços.**

Justificativa: uma prefeitura piloto não tem escala que justifique custo operacional de microsserviços (times múltiplos, service mesh, tracing distribuído, deploy independente). Monólito modular reduz complexidade de operação, latência de desenvolvimento e custo de infraestrutura, mantendo separação de módulos por bounded context (Identidade, Pets, Atendimento, Telemedicina, Billing, Notificações) para permitir extração posterior (ex. Telemedicina e Notificações são os primeiros candidatos a virar serviços, por terem perfil de carga e escala diferentes do resto).

**Componentes de alto nível:**

- **Frontend**: SPA (Angular) servida como estático via S3 + CloudFront.
- **Backend**: API modular (Java + Spring Boot) atrás de API Gateway.
- **Autenticação**: serviço de identidade centralizado (Cognito ou Keycloak self-hosted) com MFA e RBAC.
- **Banco de dados**: PostgreSQL (RDS) multi-tenant via `tenant_id`.
- **Armazenamento de arquivos**: S3 com criptografia e URLs assinadas.
- **Mensageria/filas**: SQS para eventos assíncronos (notificações, billing); SNS para fan-out.
- **Cache**: Redis (ElastiCache) para sessão, filas de atendimento em tempo real e rate limiting.
- **CDN**: CloudFront.
- **Gateway/WAF**: API Gateway + AWS WAF na frente de tudo.
- **Segredos**: AWS Secrets Manager + KMS para chaves.
- **Observabilidade**: CloudWatch + OpenTelemetry + X-Ray.

**Trade-offs considerados:**

- _Microsserviços agora_: escalabilidade teórica maior, mas custo operacional (times, CI/CD por serviço, observabilidade distribuída) inviável para 1 tenant piloto. Rejeitado para o MVP.
- _Serverless total (Lambda-first)_: reduz custo ocioso, mas videochamada/estado de fila em tempo real e prontuário complexo ficam mais difíceis de modelar em funções stateless com cold start; usado seletivamente (jobs assíncronos, processamento de billing, geração de relatórios), não como base de toda a API.
- _Híbrida (adotada)_: monólito modular em Spring Boot rodando em ECS Fargate para a API principal + Lambda (Java) para tarefas assíncronas/event-driven (billing, notificações, geração de PDF) + serviço externo especializado para vídeo (ver seção 15). Observação: Lambda em Java tem cold start maior que Node/Python — mitigado com Provisioned Concurrency nas funções mais sensíveis a latência, ou uso pontual de Lambda com runtime mais leve (ex. Node) apenas para as funções assíncronas onde a linguagem do restante do time não é um requisito.

---

## 8. Frontend

**Recomendação: Angular (versão LTS mais recente) com TypeScript.**

Justificativa para um sistema institucional de prefeitura: Angular impõe estrutura opinativa (módulos, injeção de dependência, convenções de projeto), o que reduz variação de estilo entre desenvolvedores em um time que já domina a stack — importante em um contrato público onde manutenibilidade e previsibilidade de longo prazo pesam mais do que velocidade inicial de prototipação. O framework já inclui, nativamente ou via pacotes oficiais, roteamento, formularios reativos, HTTP client com interceptors (úteis para RBAC/token/tenant), e Angular Material como base de design system acessível — o que reduz decisões de terceiros a tomar.

Trade-offs assumidos ao escolher Angular em vez de React/Next.js:

- **SEO/SSR das páginas públicas** (landing, termos, FAQ): Angular puro é CSR por padrão. Se SEO for relevante para a página pública/institucional, usar **Angular Universal (SSR)** apenas para essas rotas públicas, mantendo o restante da aplicação (autenticada, por perfil) como SPA client-side — não é necessário SSR na área logada.
- **Bundle inicial**: Angular tende a gerar bundles maiores que uma SPA React minimalista; mitigado com lazy loading por módulo/perfil (cada perfil — cidadão, veterinário, prefeitura — carrega só seu próprio módulo) e budgets de bundle configurados no Angular CLI, importante dado o público com conexão instável.
- **Curva de aprendizado**: mais alta para novos desenvolvedores, mas irrelevante aqui já que o time já domina Angular.

**Definições adicionais:**

- **Design system**: Angular Material como base, customizado com tema próprio (cores com contraste AA/AAA, tipografia legível, espaçamento consistente), reduzindo retrabalho visual entre os 6+ perfis.
- **Acessibilidade**: conformidade WCAG 2.2 AA como meta mínima (Angular Material já cobre boa parte de ARIA/foco/teclado nativamente); testes automatizados (axe-core, integrado ao pipeline de testes Angular) no CI.
- **Responsividade**: mobile-first via Angular Flex Layout/CSS Grid, já que a maior parte do público cidadão acessará por celular.
- **Arquitetura de módulos**: um módulo Angular por perfil/domínio (cidadão, veterinário, coordenação, prefeitura, admin), com lazy loading e guards de rota alinhados ao RBAC do backend.
- **Formulários**: Reactive Forms com validação client+server (nunca confiar só no client), mensagens de erro claras em linguagem simples.
- **Loading/erro**: interceptors HTTP centralizados para tratamento de erro e loading state, skeleton states, modo degradado para conexão lenta (ex. vídeo cai para áudio, áudio cai para chat).

---

## 9. Backend

**Recomendação: Java + Spring Boot (LTS mais recente do JDK, ex. 21).**

Justificativa: para um sistema institucional com requisitos fortes de segurança, auditoria, transação (billing, prontuário) e longevidade contratual, Spring Boot é a escolha mais madura — ecossistema consolidado de segurança (Spring Security, com suporte nativo a RBAC via `@PreAuthorize`, OAuth2/JWT, integração com Cognito/Keycloak), observabilidade (Micrometer/Actuator, integração direta com CloudWatch e OpenTelemetry), transações declarativas (`@Transactional`) essenciais para o fluxo de billing e prontuário, e forte tooling de teste (JUnit, Testcontainers para testes de integração com PostgreSQL real). Alinha-se também à estrutura modular da arquitetura (seção 7): cada bounded context (Identidade, Pets, Atendimento, Telemedicina, Billing, Notificações) mapeado como módulo Maven/Gradle dentro do monólito, com fronteiras claras via pacotes e interfaces, preparado para extração futura em módulo/serviço próprio.

Trade-offs assumidos:

- **Verbosidade/tempo de desenvolvimento** maior que Node ou Python — aceito em troca de robustez e alinhamento à stack do time.
- **Cold start em Lambda** (quando usado para tarefas assíncronas) é maior em Java — mitigado com Provisioned Concurrency nas funções críticas de latência, ou preferindo ECS/Fargate/filas consumidas por processo long-running para as tarefas assíncronas de billing e notificações, reservando Lambda Java para jobs agendados não sensíveis a latência (ex. geração de relatórios, fechamento mensal).
- **Consumo de memória por instância** maior que runtimes mais leves — dimensionar Fargate/RDS connection pool (HikariCP) considerando esse perfil desde o MVP.

**Definições de API:**

- REST versionado (`/api/v1/...`) com Spring MVC, documentado via springdoc-openapi (Swagger), com plano de migração documentado para v2 sem quebra.
- AuthN via JWT de curta duração + refresh token rotativo (Spring Security + OAuth2 Resource Server); AuthZ via `@PreAuthorize`/RBAC customizado + verificação obrigatória de `tenant_id` em toda query (isolamento reforçado por Row Level Security no PostgreSQL, seção 10, como defesa em profundidade caso a checagem na aplicação falhe).
- Validação de entrada via Bean Validation (`jakarta.validation`), rejeição estrita de payloads não esperados (DTOs explícitos, nunca expor entidade JPA diretamente na API).
- Tratamento de exceções centralizado via `@ControllerAdvice`, sem vazamento de stack trace ao cliente.
- Idempotência via `Idempotency-Key` em operações de criação sensíveis (evita duplicidade de solicitação/pet/fatura).
- Paginação (Spring Data `Pageable`, preferencialmente cursor-based nas listagens muito grandes como logs de auditoria).
- Toda escrita relevante publica evento assíncrono (via SQS) para o serviço de auditoria, sem impacto na latência da requisição principal — usar `@TransactionalEventListener` para garantir que o evento só é publicado após commit bem-sucedido.
- Acesso a dados via Spring Data JPA/Hibernate, com cuidado explícito para não introduzir N+1 queries em telas de dashboard/listagem (uso de projections/DTO queries).

---

## 10. Banco de Dados

**Recomendação: PostgreSQL como banco principal; Redis como cache/estado efêmero.**

- **PostgreSQL**: escolhido por suporte robusto a transações ACID (crítico para prontuário e billing), extensões relevantes (`pgcrypto` para dados sensíveis, `row level security` como camada extra de isolamento multi-tenant), maturidade em RDS com backup/PITR nativo, e melhor ajuste a dados relacionais estruturados (prontuário, agenda, contratos) do que um banco documental.
- **MongoDB**: considerado apenas para casos específicos futuros (ex. logs semi-estruturados de telemetria de vídeo), não como banco primário — o domínio é fortemente relacional.
- **MySQL**: alternativa viável, mas PostgreSQL tem vantagem em recursos de segurança (RLS) e extensibilidade mais relevantes aqui.
- **Redis**: sessões, filas de atendimento em tempo real, rate limiting, cache de dashboards agregados.

**Estratégia multi-tenant recomendada: `tenant_id` em todas as tabelas + Row Level Security no PostgreSQL, não banco por município.**

Justificativa: banco por tenant simplifica isolamento mas explode custo/complexidade operacional em escala (100 municípios = 100 bancos para migrar, monitorar, fazer backup). Schema por tenant é intermediário mas ainda complica migrations em escala. `tenant_id` com RLS dá isolamento forte a nível de linha, aplicado no banco (defesa em profundidade além da aplicação), com operação de um único cluster gerenciável — trade-off aceito: exige disciplina de sempre setar o `tenant_id` da sessão antes de qualquer query, o que é mitigado por middleware obrigatório.

**Principais entidades (visão inicial):**

```
municipality (tenant)
users (id, tenant_id, role, email, mfa_enabled, ...)
roles / permissions (RBAC)
tutors (id, tenant_id, user_id, cpf?, phone, address, consent_version)
pets (id, tenant_id, tutor_id, nome, especie, raca, sexo, nascimento, porte,
      microchip, status, created_at, deduplication_key)
veterinarians (id, tenant_id, user_id, crmv, specialties)
appointments (id, tenant_id, pet_id, vet_id, status, scheduled_at, channel)
consultations (id, appointment_id, started_at, ended_at, channel, consent_id)
medical_records (id, pet_id, consultation_id, queixa, anamnese, avaliacao,
                  diagnostico, conduta, created_by)
prescriptions (id, medical_record_id, conteudo, emitido_por, pdf_url)
files (id, tenant_id, owner_type, owner_id, s3_key, mime_type, checksum)
notifications (id, tenant_id, user_id, canal, status, payload)
audit_logs (id, tenant_id, actor_id, action, resource, before, after, ts)
subscriptions / contracts (id, tenant_id, plan_id, vidas_contratadas, vigencia)
usage_metrics (id, tenant_id, period, vidas_ativas, consultas, custo)
```

---

## 11. Infraestrutura AWS

**MVP (baixo custo, 1 município):**

- ECS Fargate (1–2 tasks) para a API Spring Boot; frontend Angular compilado como build estático servido via S3 + CloudFront (ou AWS Amplify Hosting), sem necessidade de task/servidor dedicado por ser SPA.
- RDS PostgreSQL (instância single-AZ `db.t4g.medium` para começar, com plano de upgrade para Multi-AZ antes de ir a produção real).
- ElastiCache Redis (nó único, `cache.t4g.small`).
- S3 + CloudFront para arquivos e frontend estático.
- API Gateway + WAF (regras gerenciadas + rate limiting).
- SQS/SNS para filas de notificação e billing.
- Secrets Manager + KMS.
- CloudWatch Logs/Alarms básicos.

**Produção em escala (múltiplos municípios):**

- ECS Fargate com auto scaling, múltiplas AZs.
- RDS Multi-AZ com read replicas por região/carga; considerar Aurora PostgreSQL para escalabilidade de leitura.
- ElastiCache em cluster mode.
- WAF com regras customizadas por padrão de abuso observado.
- CloudTrail habilitado em toda a conta, com log imutável em bucket S3 dedicado (Object Lock) para auditoria.
- Estratégia de multi-região avaliada apenas se exigido por contrato/disponibilidade (não é prioridade inicial: aumenta muito custo/complexidade para o estágio atual).

---

## 12. Segurança e LGPD

**Classificação de dados:**

- **Dados pessoais**: nome, CPF (se coletado), endereço, telefone, e-mail.
- **Dados potencialmente sensíveis**: dados de saúde do animal podem, indiretamente, revelar padrões sobre o tutor (ex. condição socioeconômica); tratados com o mesmo rigor de dado sensível por precaução, mesmo não sendo dado de saúde humana sob a LGPD.
- **Base legal**: execução de política pública / interesse legítimo do município para o serviço em si; **consentimento explícito e versionado** para videochamada, gravação (se houver) e comunicação via WhatsApp.

**Privacy by Design — controles técnicos:**

- Minimização: CPF só coletado se estritamente necessário à identificação municipal; campos opcionais claramente marcados.
- Criptografia em trânsito (TLS 1.2+ em toda comunicação) e em repouso (RDS/S3 com KMS, campos sensíveis específicos com criptografia de coluna via `pgcrypto`).
- Pseudonimização em relatórios agregados e ambientes de teste/homologação (nunca dado real de produção em não-produção).
- Retenção: política definida por tipo de dado (ex. prontuário retido conforme prazo legal/contratual, logs de auditoria retidos por período mínimo definido em contrato, dados de sessão de vídeo não retidos além do necessário).
- Exclusão: soft-delete com anonimização programada após prazo de retenção; hard-delete governado para atendimento a direito de eliminação, respeitando exceções legais (ex. obrigação de guarda de prontuário).
- Exportação: portal de autoatendimento para exportação de dados próprios (JSON/PDF).
- **RBAC + MFA obrigatório para perfis administrativos e clínicos**; gestão de sessão com expiração curta e revogação centralizada.
- Auditoria: log imutável (append-only, com hash encadeado) para toda leitura/escrita de dado sensível.
- Segregação de dados entre municípios reforçada por RLS no banco (seção 10) + verificação de `tenant_id` em toda camada de API.

**Proteções técnicas contra ataques comuns:**

- SQL Injection: ORM parametrizado (nunca query concatenada) + RLS como defesa adicional.
- XSS: sanitização de entrada/saída, CSP estrita no frontend.
- CSRF: tokens anti-CSRF em formulários com sessão baseada em cookie; APIs stateless com JWT mitigam parte do vetor.
- Brute force / credential stuffing: rate limiting por IP/conta (Redis), bloqueio progressivo, MFA, monitoramento de padrões anômalos de login.
- Vazamento de dados: DLP básico em exportações, revisão de permissões de S3 (bucket privado por padrão, sem acesso público jamais).
- Abuso de API / automação: WAF com regras de bot detection, rate limiting por token/IP, CAPTCHA em pontos críticos (cadastro, login).
- Privilege escalation: testes automatizados de RBAC no CI, revisão periódica de papéis.
- Upload malicioso: validação de tipo/tamanho de arquivo, scan antivírus (ex. ClamAV em Lambda) antes de disponibilizar o arquivo, armazenamento isolado do arquivo original de execução direta.
- DDoS: CloudFront + WAF + AWS Shield Standard (incluído); Shield Advanced avaliado se o contrato de disponibilidade exigir.

---

## 13. Armazenamento de Documentos

- Todo arquivo (receita, exame, imagem, PDF administrativo) vai para S3 em bucket privado, chave nomeada com `tenant_id/tipo/uuid`, nunca nome original do usuário.
- Acesso via **URLs pré-assinadas de curta duração** (nunca URL pública permanente).
- Criptografia SSE-KMS por padrão.
- Versionamento de bucket habilitado para permitir recuperação e trilha de alterações.
- Lifecycle policy: transição para storage classes mais baratas após período de baixa probabilidade de acesso, alinhado à política de retenção definida por tipo de documento.
- Antivírus/scan automático antes de disponibilizar download.
- Toda operação de upload/download/exclusão gera evento de auditoria.

---

## 14. Videochamada e Atendimento Remoto

**Recomendação para o MVP: Amazon Chime SDK.**

Comparativo:

- **WebRTC puro (self-managed)**: menor custo por minuto, mas exige montar e manter TURN/STUN, sinalização, gravação e escalabilidade — overhead de engenharia alto para o estágio do produto.
- **Twilio Video**: excelente qualidade e DX, custo por minuto competitivo, boa opção alternativa.
- **Daily**: muito simples de integrar, boa opção para MVP rápido, porém menos integrado ao ecossistema AWS já adotado.
- **Chime SDK (escolhido)**: integração nativa com a infraestrutura AWS já usada (IAM, CloudWatch, KMS), bom custo-benefício em escala, suporta gravação opcional gerenciada via S3 quando/se necessária.

**Sobre gravação:** não presumir necessidade. Avaliar com a área jurídica/compliance do município se há exigência legal ou valor operacional real (ex. resolução de disputas) que justifique o custo de armazenamento, consentimento adicional e risco de exposição de dado sensível — recomenda-se **não gravar por padrão no MVP**, mantendo apenas registro textual estruturado do atendimento no prontuário, com opção de habilitar gravação por tenant caso exigido contratualmente, sempre com consentimento explícito e prazo de retenção curto.

**Requisitos técnicos:** fallback automático de vídeo→áudio→chat em conexão instável; consentimento coletado antes do início da sessão; logs de sessão (duração, participantes, qualidade) para auditoria e indicadores, sem armazenar conteúdo por padrão.

---

## 15. Observabilidade

- **Logs centralizados**: CloudWatch Logs com agregação estruturada (JSON), correlação por `request_id`/`tenant_id`.
- **Métricas**: CloudWatch Metrics customizadas (latência por endpoint, fila de atendimento, uso de vidas) + dashboards.
- **Tracing**: OpenTelemetry + AWS X-Ray para rastrear requisições através do monólito modular e serviços externos (Chime, WhatsApp API).
- **Alertas**: CloudWatch Alarms para erro elevado, latência, fila de atendimento acima do SLA, uso anômalo (possível abuso/fraude de vidas).
- **Auditoria como observabilidade de compliance**: dashboard específico para o perfil Auditor, separado da observabilidade técnica.

---

## 16. CI/CD e DevOps

- **Versionamento**: GitHub com fluxo de branches (trunk-based ou GitFlow simplificado) e revisão obrigatória via PR.
- **CI/CD**: GitHub Actions — build, testes (unitário, integração, segurança estática/SAST, dependência), deploy automatizado por ambiente.
- **Ambientes**: dev → homologação (com dado mascarado, nunca produção real) → produção.
- **IaC**: Terraform (preferível a CDK aqui pela portabilidade e por ser mais comum em times de infraestrutura de governo/consultorias que podem herdar o projeto), com módulos reutilizáveis por tenant/ambiente.
- **Migrations**: Flyway (integrado nativamente ao Spring Boot), versionada em repositório, aplicada via pipeline com aprovação manual em produção.
- **Deploy**: blue/green ou rolling em ECS Fargate, com rollback automático em caso de falha de health check.
- **Secrets**: nunca em repositório; injetados via Secrets Manager em tempo de execução.

---

## 17. APIs Principais (exemplos)

```
POST   /api/v1/auth/login
POST   /api/v1/auth/mfa/verify
POST   /api/v1/tutors
POST   /api/v1/pets
GET    /api/v1/pets/:id
POST   /api/v1/appointments/request        (inclui triagem)
GET    /api/v1/appointments/queue          (veterinário/coordenador)
POST   /api/v1/consultations/:id/start
POST   /api/v1/consultations/:id/end
POST   /api/v1/medical-records
POST   /api/v1/prescriptions
GET    /api/v1/dashboards/municipality/:id
GET    /api/v1/usage-metrics/:tenantId
GET    /api/v1/audit-logs (Auditor/Admin)
POST   /api/v1/data-subject-requests       (LGPD)
```

Todas exigem `Authorization: Bearer <jwt>` e resolvem `tenant_id` a partir do token — nunca do payload do cliente.

---

## 18. Páginas do Sistema

**Público:** Landing, Sobre o programa, FAQ, Termos de uso, Política de privacidade, Login, Cadastro, Recuperação de senha.

**Cidadão:** Dashboard, Meus pets, Cadastro de pet, Solicitar atendimento, Triagem, Agendamento, Consulta, Histórico, Documentos, Notificações, Perfil/Segurança.

**Veterinário:** Dashboard, Agenda, Fila, Atendimento, Prontuários, Histórico de pacientes, Documentos, Perfil.

**Coordenador:** Dashboard operacional, Escalas, Fila geral, Revisão de atendimentos, Relatórios.

**Prefeitura (Administrador/Gestor Municipal):** Dashboard, Indicadores, Cidadãos, Pets, Veterinários, Unidades, Relatórios, Auditoria, Configurações municipais.

**Administrador da Plataforma:** Dashboard global, Municípios, Contratos, Planos, Usuários e permissões, Uso/Billing, Suporte, Auditoria global, Configurações globais.

---

## 19. KPIs / Indicadores

Vidas cadastradas/ativas; cidadãos cadastrados; consultas realizadas (total/período/veterinário); tempo médio de atendimento e de espera; taxa de cancelamento e de ausência (no-show); satisfação (NPS/avaliação pós-consulta); atendimentos por região/espécie; taxa de reincidência; custo por vida; custo por atendimento; consumo contratado vs. utilizado (com alerta antes de estourar plano).

---

## 20. Modelo de Cobrança por Vidas

**Faixas sugeridas (exemplo, a validar comercialmente):**

| Plano      | Vidas contratadas | Observação                                |
| ---------- | ----------------- | ----------------------------------------- |
| Piloto     | até 5.000         | preço reduzido, foco em prova de conceito |
| Small      | até 10.000        |                                           |
| Medium     | até 25.000        |                                           |
| Large      | até 50.000        |                                           |
| Enterprise | acima de 50.000   | negociado, com SLA dedicado               |

**Métrica faturável recomendada:** vidas **ativas** no período (não apenas cadastradas), para alinhar custo ao uso real e reduzir resistência política a "pagar por cadastro parado".

**Prevenção de fraude/duplicidade:** chave de deduplicação (seção 4), auditoria de eventos de ativação, revisão amostral mensal pela equipe de billing, alerta automático para crescimento anômalo de vidas em curto período (possível cadastro fraudulento para inflar contagem — relevante inclusive como controle interno, já que o número afeta a fatura do próprio cliente/prefeitura, não da plataforma).

---

## 21. Escalabilidade (1 → 100+ municípios)

- **1 município**: infraestrutura MVP da seção 11, monólito modular, RLS para isolamento.
- **10 municípios**: mesma arquitetura, RDS com read replica, ajuste de tamanho de instância, revisão de índices por `tenant_id`.
- **50 municípios**: possível extração de Telemedicina e Notificações como serviços independentes (maior volume/perfil de carga distinto); considerar Aurora PostgreSQL para leitura escalável; cache mais agressivo de dashboards agregados.
- **100+ municípios**: reavaliar particionamento de dados (sharding lógico por região se necessário), times dedicados por domínio, observabilidade multi-tenant mais sofisticada (custo por tenant rastreável para billing e para otimização).

O ponto central: nenhuma dessas evoluções exige reescrever o núcleo do domínio, porque as fronteiras de módulo já existem desde o MVP (seção 7).

---

## 22. Acessibilidade e Inclusão Digital

WCAG 2.2 AA como padrão mínimo; navegação completa por teclado; contraste adequado; compatibilidade com leitores de tela; linguagem simples (evitar jargão veterinário/jurídico sem explicação); interface funcional em conexão lenta (imagens otimizadas, modo texto priorizado, fallback de vídeo para chat); suporte a dispositivos de baixo desempenho (bundle leve, lazy loading agressivo); canal WhatsApp como porta de entrada alternativa ao app/site para reduzir barreira de adoção.

---

## 23. Estimativa de Infraestrutura para o MVP (ordem de grandeza)

_Valores aproximados, região us-east-1/sa-east-1, sujeitos a variação — apresentar como estimativa, não cotação final:_

- ECS Fargate (API, 1–2 tasks pequenas): ~US$50–120/mês
- RDS PostgreSQL single-AZ pequeno: ~US$60–100/mês
- ElastiCache Redis pequeno: ~US$30–50/mês
- S3 + CloudFront (baixo volume inicial): ~US$10–30/mês
- WAF + API Gateway: ~US$20–40/mês
- Chime SDK (custo por minuto de vídeo, variável com uso real)
- Outros (Secrets Manager, CloudWatch, SNS/SQS): ~US$20–40/mês

**Total aproximado MVP (excluindo vídeo por minuto): US$ 200–400/mês**, escalando com uso real. Recomenda-se validar com AWS Pricing Calculator antes de compromisso contratual.

---

## 24. Roadmap

**MVP (0–4 meses):**

- Cadastro, autenticação, MFA básica, RBAC essencial.
- Triagem simples, fila, agendamento básico.
- Chat + videochamada (sem gravação).
- Prontuário essencial, prescrição em PDF.
- Dashboards básicos por perfil.
- Billing manual/semiautomático por vidas.
- Infraestrutura AWS MVP, CI/CD básico, observabilidade mínima viável.
- Conformidade LGPD desde o início (não é item de V2).

**V2 (4–9 meses):**

- Notificações via WhatsApp Business API.
- Billing automatizado com faturas geradas e alertas de consumo.
- Coordenação avançada de escalas e redistribuição de fila.
- Extração de Telemedicina/Notificações como serviços independentes se justificado por carga.
- Relatórios avançados e exportação para Gestor Municipal.
- Programa de acessibilidade auditado formalmente (WCAG).

**V3 (9–18 meses):**

- Expansão multi-município real (onboarding self-service de novos tenants).
- Portal de autoatendimento LGPD completo (exportação/eliminação automatizada).
- Integrações externas (sistemas municipais de saúde/zoonoses, se demandado).
- Otimizações de escala (Aurora, sharding lógico, observabilidade por tenant para billing de infraestrutura interna).
- Avaliação de IA assistiva na triagem (com governança e limites claros — apoio à decisão, nunca substituição do julgamento veterinário).

---

_Documento produzido como especificação inicial de produto e arquitetura. Decisões de stack, provedor de vídeo e modelo comercial devem ser validadas com jurídico, DPO do município e time técnico antes da contratação/implementação final._
