#!/usr/bin/env bash
# Builda o frontend, sincroniza com o S3 e invalida o cache do CloudFront.
# Roda `up.sh` (ou `terraform apply`) pelo menos uma vez antes.
set -euo pipefail
cd "$(dirname "$0")/.."

REGION="$(terraform output -raw aws_region)"
BUCKET="$(terraform output -raw frontend_bucket_name)"
DISTRIBUTION_ID="$(terraform output -raw cloudfront_distribution_id)"

echo "==> Build do frontend (ng build)"
(cd ../vetremoto-web && npx ng build)

echo "==> Sincronizando com s3://$BUCKET"
aws s3 sync ../vetremoto-web/dist/vetremoto-web/browser "s3://$BUCKET" --region "$REGION" --delete

echo "==> Invalidando o cache do CloudFront ($DISTRIBUTION_ID)"
aws cloudfront create-invalidation --distribution-id "$DISTRIBUTION_ID" --paths '/*' >/dev/null

echo "==> Pronto: $(terraform output -raw cloudfront_domain)"
