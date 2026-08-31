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

**Isto tem custo real.** Rodando o padrão (RDS `db.t4g.medium`, ElastiCache
`cache.t4g.small`, 1 task Fargate, ALB, CloudFront/S3 com tráfego baixo):
aproximadamente **US$110–150/mês** enquanto estiver de pé. `terraform destroy`
remove tudo — sem recurso esquecido gerando custo depois.

## Subida (`terraform apply`)

```bash
cd infra
cp terraform.tfvars.example terraform.tfvars   # opcional, os padrões já servem
./scripts/up.sh
```

Isso cria a infra **vazia** — sem imagem no ECR, sem arquivo no S3. O
serviço ECS vai ficar com o target do ALB "unhealthy" até o primeiro deploy
de verdade:

```bash
./scripts/deploy-backend.sh v1          # builda backend/Dockerfile, publica no ECR, atualiza o ECS
./scripts/deploy-frontend.sh            # builda o Angular, sincroniza com o S3, invalida o CloudFront
```

Depois disso:
- Backend: `terraform output alb_dns_name` (Swagger em `/swagger-ui/index.html`)
- Frontend: `terraform output cloudfront_domain`

Repita `deploy-backend.sh`/`deploy-frontend.sh` a cada nova versão — não
precisa rodar `terraform apply` de novo pra isso (só quando a *infra* muda,
não o código da aplicação).

## Derrubada (`terraform destroy`)

```bash
./scripts/down.sh
```

Remove tudo. **Irreversível** — o RDS está com `skip_final_snapshot = true`
e `deletion_protection = false` nesta fase do projeto (proposital, pra não
travar `destroy` durante testes); revisar essas duas flags em `rds.tf` antes
de aplicar isto contra dado real de produção.

## O que existe (e o que não existe ainda)

| Arquivo | Provisiona |
|---|---|
| `vpc.tf` | VPC com subnets públicas (ALB + tasks do backend) e privadas (RDS/Redis, sem rota de saída — **sem NAT Gateway**, ver comentário em `vpc.tf` sobre o porquê) |
| `ecr.tf` | Repositório de imagem do backend |
| `rds.tf` | Postgres `db.t4g.medium`, senha gerada automaticamente (`random_password`) e guardada só no Secrets Manager |
| `redis.tf` | ElastiCache `cache.t4g.small` |
| `iam.tf` | Role de execução do ECS (agente — pull de imagem, logs, secrets) e role da task (o app em si — vazia hoje, ainda não chama nenhuma API da AWS) |
| `alb.tf` | Load balancer público do backend, health check em `/actuator/health` |
| `ecs.tf` | Cluster + task definition + serviço Fargate do backend |
| `frontend.tf` | Bucket S3 (privado) + CloudFront com Origin Access Control — o bucket nunca é público, só o CloudFront lê |
| `domain.tf` | **Opt-in** via `domain_name` (em branco = nada disso é criado): Route53 Hosted Zone, certificado ACM (DNS-validado, cobre backend+frontend), listener HTTPS no ALB, registros ALIAS. Route53 Domains não vende `.com.br`/`.gov.br` — registre no Registro.br e só aponte os nameservers (output `route53_nameservers`) pro Route53. |

A role da task ECS (`iam.tf`) já tem permissão pra chamar a API do **Chime SDK Meetings** (`chime-sdk-meetings:CreateMeeting`/`CreateAttendee`/etc.) — não tem "servidor" de vídeo pra provisionar, é um serviço 100% gerenciado por API; a única infraestrutura de verdade é essa permissão IAM. O resto (`ConsultationService` chamando o SDK Java, frontend usando `amazon-chime-sdk-js`) é trabalho de aplicação, não de infra.

**Fora de escopo de propósito** (nada disso está nos arquivos, adicionar quando fizer sentido):
- **Deploy automático via CI** — os scripts em `scripts/` são pra rodar manualmente; wire-los no `.github/workflows/ci.yml` fica pra quando as credenciais da AWS existirem como secret do GitHub.
- **Backend remoto do state do Terraform** (S3 + lock) — comentado em `versions.tf`; o state fica local (`infra/terraform.tfstate`, no `.gitignore`) até haver mais de uma pessoa aplicando isto.
- **S3 pra upload de arquivo do app** (fotos de pet, PDF de receita) — é integração da aplicação em si (`FileStorageService` trocar de local pra S3), não infraestrutura de deploy.
- **Auto-scaling do ECS** — `backend_desired_count` é fixo (padrão 1); o roadmap fala em "1-2 tasks" mas não há política de scaling automático ainda.
- **WAF** — nenhuma proteção de aplicação web na frente do ALB/CloudFront ainda; considerar antes de expor a um público real (serviço governamental é alvo comum).
