output "aws_region" {
  description = "Região AWS usada — útil pros scripts de deploy não precisarem redescobrir isso."
  value       = var.aws_region
}

output "alb_dns_name" {
  description = "URL pública do backend (API, Swagger)."
  value       = "http://${aws_lb.main.dns_name}"
}

output "cloudfront_domain" {
  description = "URL pública do frontend."
  value       = "https://${aws_cloudfront_distribution.frontend.domain_name}"
}

output "ecr_backend_repository_url" {
  description = "Repositório ECR do backend — usar no `docker tag`/`docker push` (ver README)."
  value       = aws_ecr_repository.backend.repository_url
}

output "frontend_bucket_name" {
  description = "Bucket S3 do frontend — usar no `aws s3 sync` (ver README)."
  value       = aws_s3_bucket.frontend.bucket
}

output "uploads_bucket_name" {
  description = "Bucket S3 dos uploads da aplicação (anexos, fotos, PDFs) — injetado no backend como VETREMOTO_UPLOADS_BUCKET."
  value       = aws_s3_bucket.uploads.bucket
}

output "cloudfront_distribution_id" {
  description = "ID da distribuição CloudFront — necessário pra invalidar o cache após cada deploy do frontend."
  value       = aws_cloudfront_distribution.frontend.id
}

output "rds_endpoint" {
  description = "Endpoint do RDS (uso interno — não é acessível de fora da VPC)."
  value       = aws_db_instance.main.address
}

output "ecs_cluster_name" {
  description = "Nome do cluster ECS — usar em `aws ecs update-service`."
  value       = aws_ecs_cluster.main.name
}

output "ecs_service_name" {
  description = "Nome do serviço ECS do backend — usar em `aws ecs update-service`."
  value       = aws_ecs_service.backend.name
}

output "route53_nameservers" {
  description = "Nameservers da zona criada — só existe quando `domain_name` está preenchido. Copiar esta lista pro painel do registrador (Registro.br etc.)."
  value       = local.has_domain ? aws_route53_zone.main[0].name_servers : null
}

output "backend_url" {
  description = "URL pública do backend — domínio próprio quando configurado, senão o DNS direto do ALB."
  value       = local.has_domain ? "https://${local.backend_fqdn}" : "http://${aws_lb.main.dns_name}"
}

output "frontend_url" {
  description = "URL pública do frontend — domínio próprio quando configurado, senão o domínio direto do CloudFront."
  value       = local.has_domain ? "https://${local.frontend_fqdn}" : "https://${aws_cloudfront_distribution.frontend.domain_name}"
}
