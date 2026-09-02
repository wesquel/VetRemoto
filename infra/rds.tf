resource "aws_db_subnet_group" "main" {
  name       = local.name_prefix
  subnet_ids = module.vpc.private_subnets
}

resource "aws_security_group" "rds" {
  name        = "${local.name_prefix}-rds"
  description = "Postgres - so acessivel pelas tasks do backend"
  vpc_id      = module.vpc.vpc_id

  ingress {
    description     = "Postgres a partir do backend"
    from_port       = 5432
    to_port         = 5432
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

# Sem senha manual em variável/tfvars — gerada e guardada só no Secrets
# Manager, nunca aparece em texto puro no state em lugar nenhum além do
# próprio atributo (que já é sensível por padrão neste provider).
resource "random_password" "db" {
  length  = 32
  special = false # evita caracteres que a URL JDBC precisaria escapar
}

resource "aws_secretsmanager_secret" "db_password" {
  name = "${local.name_prefix}/db-password"

  # 0 = `terraform destroy` apaga na hora, sem janela de recuperação. Sem isto
  # o Secrets Manager agenda a exclusão pra 7-30 dias e reserva o nome — o
  # próximo `apply` falha com "a secret with this name is already scheduled
  # for deletion". Nesta fase a senha é descartável (gerada a cada apply);
  # revisar quando o RDS tiver dado real (junto do skip_final_snapshot).
  recovery_window_in_days = 0
}

resource "aws_secretsmanager_secret_version" "db_password" {
  secret_id     = aws_secretsmanager_secret.db_password.id
  secret_string = random_password.db.result
}

resource "aws_db_instance" "main" {
  identifier     = local.name_prefix
  engine         = "postgres"
  engine_version = "16"

  instance_class    = var.db_instance_class
  allocated_storage = var.db_allocated_storage_gb
  storage_type      = "gp3"
  storage_encrypted = true

  db_name  = var.db_name
  username = var.db_username
  password = random_password.db.result

  db_subnet_group_name   = aws_db_subnet_group.main.name
  vpc_security_group_ids = [aws_security_group.rds.id]
  publicly_accessible    = false
  multi_az               = false # roadmap Fase 6.3: single-AZ no MVP

  # Flyway roda as migrations no startup do backend (mesmo padrão do
  # ambiente local) — o RDS só precisa existir vazio.
  skip_final_snapshot = true  # MVP — trocar para false antes de haver dado real de produção
  deletion_protection = false # idem — permite `terraform destroy` limpo nesta fase

  # 0 = backups automáticos desligados. O plano gratuito restrito da AWS
  # recusa retenção acima do limite dele ("FreeTierRestrictionError"); e nesta
  # fase o banco é descartável (skip_final_snapshot = true). Voltar pra 7 ao
  # fazer upgrade da conta / antes de dado real.
  backup_retention_period = 0
}
