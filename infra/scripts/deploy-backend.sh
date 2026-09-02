#!/usr/bin/env bash
# Builda a imagem do backend, publica no ECR e força o ECS a atualizar.
# Roda `up.sh` (ou `terraform apply`) pelo menos uma vez antes — precisa dos
# outputs do Terraform (repositório ECR, cluster/serviço).
#
# USO: ./scripts/deploy-backend.sh            (sem argumento — o normal)
#      ./scripts/deploy-backend.sh <tag>      (só se quiser uma tag específica)
#
# O que o ECS roda é SEMPRE a imagem `:latest` — a task definition aponta pra
# ela. A "versão" é só um rótulo no ECR pra rastrear qual commit está no ar;
# sem argumento o script usa o SHA curto do git, então você nunca precisa
# lembrar "qual foi o último número".
set -euo pipefail
cd "$(dirname "$0")/.."

TAG="${1:-$(git rev-parse --short HEAD 2>/dev/null || echo latest)}"
REGION="$(terraform output -raw aws_region)"
REPO_URL="$(terraform output -raw ecr_backend_repository_url)"
CLUSTER="$(terraform output -raw ecs_cluster_name)"
SERVICE="$(terraform output -raw ecs_service_name)"

echo "==> Login no ECR ($REPO_URL)"
aws ecr get-login-password --region "$REGION" | docker login --username AWS --password-stdin "${REPO_URL%/*}"

echo "==> Build da imagem (backend/Dockerfile)"
docker build -t "$REPO_URL:$TAG" ../backend

echo "==> Push pro ECR ($TAG)"
docker push "$REPO_URL:$TAG"

# A task definition do Terraform aponta pra :latest (var.backend_image_tag,
# default "latest") e o --force-new-deployment abaixo reusa essa task def sem
# trocar a tag. Então :latest tem que apontar sempre pra imagem mais nova —
# senão o ECS puxa uma tag antiga, ou inexistente (CannotPullContainerError).
if [ "$TAG" != "latest" ]; then
  docker tag "$REPO_URL:$TAG" "$REPO_URL:latest"
  echo "==> Push pro ECR (latest)"
  docker push "$REPO_URL:latest"
fi

echo "==> Forçando o ECS a implantar a nova imagem"
aws ecs update-service --region "$REGION" --cluster "$CLUSTER" --service "$SERVICE" --force-new-deployment >/dev/null

echo "==> Pronto — no ar: $REPO_URL:latest (tag $TAG)"
echo "    Acompanhe: aws ecs wait services-stable --cluster $CLUSTER --services $SERVICE"
