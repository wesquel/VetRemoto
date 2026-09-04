# VetRemoto — Infraestrutura AWS (Terraform)

Provisiona a infra descrita na Fase 6.3 do `roadmap-backend.md`: RDS Postgres,
ElastiCache Redis, ECS Fargate + ALB pro backend, S3 + CloudFront pro frontend,
ECR pra imagem do backend. **Nada aqui é aplicado automaticamente** — os
arquivos só existem no repositório até alguém rodar `terraform apply` com
credenciais AWS reais.

## Antes de começar

- [Terraform](https://developer.hashicorp.com/terraform/install) >= 1.9
- [AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html) configurado (`aws configure`) com uma conta AWS real
- Docker (pra buildar/publicar a imagem do backend)

**Isto tem custo real.** Os defaults atuais estão **reduzidos pra caber no
plano gratuito restrito da AWS**: RDS `db.t4g.micro`, ElastiCache
`cache.t4g.micro`, 1 task Fargate `256`/`1024`, `backup_retention_period = 0`,
Container Insights desligado, ECR guardando 3 imagens. O que ainda gera custo
fora do free tier: **ALB** (~US$16/mês + LCU), **Fargate** (~US$12/mês, não tem
free tier), **Secrets Manager** (US$0,40/mês). Estimativa: **~US$30–40/mês**, ou
coberto pelos créditos. `terraform destroy` remove tudo — sem recurso esquecido
gerando custo depois.

Ao fazer **upgrade da conta pro plano pago**, volte os valores do roadmap 6.3:
`db_instance_class = "db.t4g.medium"`, `redis_node_type = "cache.t4g.small"`,
`backend_cpu = 512`, `backup_retention_period = 7` (em `rds.tf`),
`containerInsights = "enabled"` (em `ecs.tf`) — cada um está com um comentário
apontando isso no arquivo. Nesse cenário a estimativa é **~US$110–150/mês**.

## Subida — passo a passo

Rodar no **Git Bash** (os scripts são `.sh`), dentro de `infra/`.

```bash
# 1. Provisiona a infra (~20-40 min — RDS e CloudFront são os gargalos). Digite: yes
terraform apply
#    (ou ./scripts/up.sh, que faz `terraform init` + `terraform apply`)

# 2. Backend: build da imagem + push no ECR + redeploy do ECS (~5-10 min, Docker rodando)
#    Rode SEM argumento — a "versão" não importa: o ECS sempre roda a imagem
#    :latest (a task definition aponta pra ela), e o script usa o SHA do git
#    como tag de rastreio automaticamente. Passe uma tag só se quiser uma
#    específica.
./scripts/deploy-backend.sh

# 3. Frontend: ng build + sync no S3 + invalidação do CloudFront
./scripts/deploy-frontend.sh

# 4. Espera a task do backend estabilizar (target healthy no ALB)
aws ecs wait services-stable --cluster vetremoto-dev --services vetremoto-dev-backend

# 5. URLs públicas
terraform output frontend_url
terraform output backend_url
```

### Usuários / login

O RDS sobe **vazio** e o `DevDataSeeder` não roda em `prod`. Com
`bootstrap_seed = true` (default — ver `variables.tf`), o `ProdBootstrapSeeder`
do backend cria, **só quando a tabela `users` está vazia**, o tenant
`joaopessoa` + 5 usuários (mesmos logins do `DevDataSeeder`, senha `Senha@123`:
`platform@vetremoto.dev.local`, `admin@joaopessoa.dev.local`,
`vet@joaopessoa.dev.local`, `cidadao@joaopessoa.dev.local`). Ou seja: após um
`terraform destroy` + `apply` + `deploy-backend.sh`, a stack já sobe com login
funcionando, sem passo manual. Confirme no log da task: `[bootstrap] ...`.
Virar `bootstrap_seed = false` (e o `skip_final_snapshot` do RDS) quando o
ambiente tiver dado real.

Entre o passo 1 e o 2 a stack está de pé mas **sem aplicação** — a task ECS
reinicia em loop e o alvo do ALB fica "unhealthy" até a imagem existir no
ECR. Isso é esperado, não é erro do Terraform. `terraform apply` só precisa
rodar de novo quando a *infra* muda; pra nova versão de código, só os dois
scripts de deploy:

```bash
./scripts/deploy-backend.sh
./scripts/deploy-frontend.sh
```

Swagger fica **desabilitado** no perfil `prod` (`application-prod.yml`) — a
API responde igual, só não tem a UI em `/swagger-ui`.

## Derrubada — passo a passo

```bash
# Remove tudo (~15-20 min; CloudFront é o mais lento pra desprovisionar). Digite: yes
terraform destroy
#    (ou ./scripts/down.sh)

# Confirma que zerou — não deve listar recurso nenhum
terraform state list
```

**Irreversível.** O RDS é apagado **sem snapshot final** (`skip_final_snapshot
= true`) — os dados do Postgres vão junto. `deletion_protection = false` no
RDS idem. S3 e ECR têm `force_destroy`/`force_delete`, então saem mesmo com
arquivos/imagens dentro. Revisar essas flags em `rds.tf` (e o `force_*` em
`frontend.tf`/`ecr.tf`) antes de aplicar isto contra dado real de produção.
Depois do `destroy`, o custo para de contar.

## Redeploy só de código (sem tocar na infra)

```bash
./scripts/deploy-backend.sh    # tag = SHA do git, automático; ECS roda :latest
./scripts/deploy-frontend.sh
```

> **Ordem importa ao introduzir o bucket de uploads (`s3-uploads.tf`):** rode
> `terraform apply` **antes** do `deploy-backend.sh`. A nova imagem do backend
> usa `S3FileStorageService`, que exige a env `VETREMOTO_UPLOADS_BUCKET`
> (injetada pelo Terraform na task definition) — sem ela o container não sobe
> (placeholder `${vetremoto.storage.s3.bucket}` não resolvido). `apply` também
> cria o bucket e a permissão `s3:PutObject/GetObject` na task role.

## O que existe (e o que não existe ainda)

| Arquivo | Provisiona |
|---|---|
| `vpc.tf` | VPC com subnets públicas (ALB + tasks do backend) e privadas (RDS/Redis, sem rota de saída — **sem NAT Gateway**, ver comentário em `vpc.tf` sobre o porquê) |
| `ecr.tf` | Repositório de imagem do backend |
| `rds.tf` | Postgres `db.t4g.micro` (default reduzido pro free tier; roadmap 6.3 = `db.t4g.medium`), sem backup automático (`backup_retention_period = 0`), senha gerada automaticamente (`random_password`) e guardada só no Secrets Manager |
| `redis.tf` | ElastiCache `cache.t4g.micro` (default reduzido pro free tier; roadmap 6.3 = `cache.t4g.small`), sem TLS — nó único não suporta encryption pra Redis |
| `iam.tf` | Role de execução do ECS (agente — pull de imagem, logs, secrets) e role da task (o app em si — Chime SDK Meetings, ECS Exec/SSM, e `s3:PutObject/GetObject` no bucket de uploads via `s3-uploads.tf`) |
| `s3-uploads.tf` | Bucket S3 **privado** dos uploads da aplicação (anexos de atendimento, foto de pet, PDF de receita, anexo do chat) — SSE AES256, versionamento, block-public-access total. Em prod o backend grava aqui (`S3FileStorageService`) e serve por URL pré-assinada; em dev/MVP é disco local. Injetado no backend como `VETREMOTO_UPLOADS_BUCKET`. |
| `alb.tf` | Load balancer público do backend, health check em `/actuator/health` |
| `ecs.tf` | Cluster + task definition + serviço Fargate do backend |
| `frontend.tf` | Bucket S3 (privado) + CloudFront com Origin Access Control — o bucket nunca é público, só o CloudFront lê. O CloudFront também faz proxy de `/api/*` pro ALB do backend (comportamento dedicado, cache desligado), então o SPA usa `/api/v1` relativo, tudo no mesmo domínio/HTTPS, sem CORS. Rotas do Angular Router caem no `index.html` via CloudFront Function (não mais via `custom_error_response`, que afetaria também respostas de erro da API). |
| `domain.tf` | **Opt-in** via `domain_name` (em branco = nada disso é criado): Route53 Hosted Zone, certificado ACM (DNS-validado, cobre backend+frontend), listener HTTPS no ALB, registros ALIAS. Route53 Domains não vende `.com.br`/`.gov.br` — registre no Registro.br e só aponte os nameservers (output `route53_nameservers`) pro Route53. |

A role da task ECS (`iam.tf`) tem permissão pra chamar a API do **Chime SDK Meetings** — ações no prefixo IAM `chime:*` (`chime:CreateMeeting`/`CreateAttendee`/etc.; **não** `chime-sdk-meetings:*`, que não é namespace de ação válido). Não tem "servidor" de vídeo pra provisionar, é um serviço 100% gerenciado por API; a única infraestrutura de verdade é essa permissão IAM. O `ChimeVideoSessionService` (backend) e o `ConsultationVideo` (frontend, `amazon-chime-sdk-js`) já existem.

**Fora de escopo de propósito** (nada disso está nos arquivos, adicionar quando fizer sentido):
- **Deploy automático via CI** — os scripts em `scripts/` são pra rodar manualmente; wire-los no `.github/workflows/ci.yml` fica pra quando as credenciais da AWS existirem como secret do GitHub.
- **Backend remoto do state do Terraform** (S3 + lock) — comentado em `versions.tf`; o state fica local (`infra/terraform.tfstate`, no `.gitignore`) até haver mais de uma pessoa aplicando isto.
- **Auto-scaling do ECS** — `backend_desired_count` é fixo (padrão 1); o roadmap fala em "1-2 tasks" mas não há política de scaling automático ainda.
- **WAF** — nenhuma proteção de aplicação web na frente do ALB/CloudFront ainda; considerar antes de expor a um público real (serviço governamental é alvo comum).
