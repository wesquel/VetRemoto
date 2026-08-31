#!/usr/bin/env bash
# Sobe (ou atualiza) toda a infraestrutura AWS do VetRemoto.
# Precisa de: terraform >= 1.9, AWS CLI configurado (`aws configure`) com
# uma conta/credenciais válidas. Ver infra/README.md para o passo a passo
# completo, incluindo o que fazer DEPOIS deste comando (build+push das
# imagens — a infra sobe vazia, sem aplicação rodando ainda).
set -euo pipefail
cd "$(dirname "$0")/.."

terraform init
terraform apply
