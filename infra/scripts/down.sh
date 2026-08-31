#!/usr/bin/env bash
# Derruba TUDO — RDS, ElastiCache, ECS, ALB, CloudFront, S3, VPC. Sem custo
# nenhum rodando depois. Irreversível: dados do Postgres são perdidos (o RDS
# está configurado com `skip_final_snapshot = true` nesta fase do projeto —
# ver comentário em rds.tf antes de rodar isto contra dado real).
set -euo pipefail
cd "$(dirname "$0")/.."

terraform destroy
