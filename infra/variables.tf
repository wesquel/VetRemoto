variable "aws_region" {
  description = "Região AWS onde a infraestrutura é criada."
  type        = string
  default     = "us-east-1"
}

variable "project" {
  description = "Nome do projeto — prefixo de todos os recursos."
  type        = string
  default     = "vetremoto"
}

variable "environment" {
  description = "Nome do ambiente (dev, staging, prod) — só afeta nomes/tags, não há lógica condicional por ambiente ainda."
  type        = string
  default     = "dev"
}

variable "vpc_cidr" {
  description = "Bloco CIDR da VPC."
  type        = string
  default     = "10.20.0.0/16"
}

variable "availability_zones" {
  description = "AZs usadas para as subnets — mínimo 2 (exigência do ALB)."
  type        = list(string)
  default     = ["us-east-1a", "us-east-1b"]
}

variable "db_name" {
  description = "Nome do banco Postgres."
  type        = string
  default     = "vetremoto"
}

variable "db_username" {
  description = "Usuário administrador do RDS (a senha é gerada automaticamente — ver random_password em rds.tf)."
  type        = string
  default     = "vetremoto_app"
}

variable "db_instance_class" {
  description = "Classe da instância RDS. Roadmap 6.3 pede db.t4g.medium, mas o plano gratuito restrito da AWS só libera db.t4g.micro/db.t3.micro — subir pra medium ao fazer upgrade da conta."
  type        = string
  default     = "db.t4g.micro"
}

variable "db_allocated_storage_gb" {
  description = "Armazenamento inicial do RDS, em GB (gp3, autoscaling não configurado nesta versão)."
  type        = number
  default     = 20
}

variable "redis_node_type" {
  description = "Tipo do node ElastiCache. Roadmap 6.3 pede cache.t4g.small; plano gratuito restrito só libera cache.t4g.micro/cache.t3.micro — subir ao fazer upgrade da conta."
  type        = string
  default     = "cache.t4g.micro"
}

variable "backend_image_tag" {
  description = "Tag da imagem do backend no ECR a ser implantada (mude após cada `docker push` de uma versão nova)."
  type        = string
  default     = "latest"
}

variable "backend_cpu" {
  description = "CPU da task Fargate do backend, em unidades vCPU×1024 (256 = 0.25 vCPU). Menor tier pra economizar — Fargate não tem free tier. Combo 256+1024MB é válido e dá folga pro Spring Boot subir sem OOM."
  type        = number
  default     = 256
}

variable "backend_memory" {
  description = "Memória da task Fargate do backend, em MB."
  type        = number
  default     = 1024
}

variable "backend_desired_count" {
  description = "Número de tasks do backend rodando simultaneamente (roadmap: 1-2)."
  type        = number
  default     = 1
}

variable "extra_cors_allowed_origins" {
  description = "Origens extras liberadas no CORS do backend, além do domínio do CloudFront (que já é liberado automaticamente) — ex. um domínio próprio, separadas por vírgula."
  type        = string
  default     = ""
}

variable "jwt_access_expiry_seconds" {
  description = "Validade do access token, em segundos."
  type        = number
  default     = 900
}

variable "jwt_refresh_expiry_seconds" {
  description = "Validade do refresh token, em segundos."
  type        = number
  default     = 604800
}

variable "cloudfront_price_class" {
  description = "Classe de preço do CloudFront. PriceClass_200 inclui América do Sul (público-alvo é o Brasil) — PriceClass_100 é mais barato mas serve o Brasil por edges mais distantes."
  type        = string
  default     = "PriceClass_200"
}

variable "bootstrap_seed" {
  description = "Liga o ProdBootstrapSeeder do backend: com o banco vazio (ex. após destroy+apply), cria tenant + 5 usuários de acesso (logins do DevDataSeeder, senha Senha@123). Nunca toca num banco que já tem usuários. Deixar true nesta fase de testes; virar false quando houver dado real (junto do skip_final_snapshot do RDS)."
  type        = bool
  default     = true
}
