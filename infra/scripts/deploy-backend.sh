#!/usr/bin/env bash
# Builda a imagem do backend, publica no ECR e força o ECS a atualizar pra
# essa imagem. Roda `up.sh` (ou `terraform apply`) pelo menos uma vez antes
# — precisa dos outputs do Terraform (repositório ECR, cluster/serviço).
set -euo pipefail
cd "$(dirname "$0")/.."

TAG="${1:-latest}"
REGION="$(terraform output -raw aws_region)"
REPO_URL="$(terraform output -raw ecr_backend_repository_url)"
CLUSTER="$(terraform output -raw ecs_cluster_name)"
SERVICE="$(terraform output -raw ecs_service_name)"

echo "==> Login no ECR ($REPO_URL)"
aws ecr get-login-password --region "$REGION" | docker login --username AWS --password-stdin "${REPO_URL%/*}"

echo "==> Build da imagem (backend/Dockerfile)"
docker build -t "$REPO_URL:$TAG" ../backend

echo "==> Push pro ECR"
docker push "$REPO_URL:$TAG"

echo "==> Forçando o ECS a implantar a nova imagem"
aws ecs update-service --region "$REGION" --cluster "$CLUSTER" --service "$SERVICE" --force-new-deployment >/dev/null

echo "==> Pronto. Acompanhe com: aws ecs wait services-stable --cluster $CLUSTER --services $SERVICE"
