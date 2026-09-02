resource "aws_elasticache_subnet_group" "main" {
  name       = local.name_prefix
  subnet_ids = module.vpc.private_subnets
}

resource "aws_security_group" "redis" {
  name        = "${local.name_prefix}-redis"
  description = "Redis - so acessivel pelas tasks do backend"
  vpc_id      = module.vpc.vpc_id

  ingress {
    description     = "Redis a partir do backend"
    from_port       = 6379
    to_port         = 6379
    protocol        = "tcp"
    security_groups = [aws_security_group.backend.id]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

resource "aws_elasticache_cluster" "main" {
  cluster_id         = local.name_prefix
  engine             = "redis"
  engine_version     = "7.1"
  node_type          = var.redis_node_type
  num_cache_nodes    = 1
  port               = 6379
  subnet_group_name  = aws_elasticache_subnet_group.main.name
  security_group_ids = [aws_security_group.redis.id]

  # Sem TLS em trânsito: `aws_elasticache_cluster` de nó único (sem
  # replication group) NÃO aceita encryption pra engine Redis — a API
  # rejeita o create com "Encryption feature is not supported for engine
  # REDIS". Habilitar TLS exigiria migrar pra `aws_elasticache_replication_group`
  # (que traz junto Multi-AZ/réplicas, adiado no roadmap 6.3). Pro MVP o
  # Redis fica isolado: subnet privada SEM rota de saída + SG que só aceita
  # :6379 vindo do SG do backend. `application-prod.yml` acompanha com
  # `spring.data.redis.ssl.enabled: false`.
  apply_immediately = true
}
