resource "aws_ecs_cluster" "main" {
  name = local.name_prefix

  # "disabled" pra economizar: Container Insights publica métricas custom no
  # CloudWatch, que são cobradas (fora do free tier). Os logs da aplicação
  # continuam indo pro CloudWatch Logs (ver aws_cloudwatch_log_group.backend).
  # Reativar ao fazer upgrade da conta, se quiser as métricas de cluster.
  setting {
    name  = "containerInsights"
    value = "disabled"
  }
}

resource "aws_cloudwatch_log_group" "backend" {
  name              = "/ecs/${local.name_prefix}-backend"
  retention_in_days = 14
}

resource "aws_security_group" "backend" {
  name        = "${local.name_prefix}-backend"
  description = "Tasks do backend - so aceita trafego do ALB"
  vpc_id      = module.vpc.vpc_id

  ingress {
    description     = "HTTP a partir do ALB"
    from_port       = 8080
    to_port         = 8080
    protocol        = "tcp"
    security_groups = [aws_security_group.alb.id]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

# `JWT_PRIVATE_KEY_PATH`/`JWT_PUBLIC_KEY_PATH` do application-prod.yml
# propositalmente NÃO aparecem aqui — confirmado em auditoria que `JwtConfig`
# gera o par RSA em memória e nunca lê esses caminhos; são placeholders
# mortos no YAML, não bloqueiam o startup por não serem resolvidos por
# ninguém. Não vale a pena provisionar Secrets Manager pra chaves que o
# código não consome.
resource "aws_ecs_task_definition" "backend" {
  family                   = "${local.name_prefix}-backend"
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = var.backend_cpu
  memory                   = var.backend_memory
  execution_role_arn       = aws_iam_role.ecs_execution.arn
  task_role_arn            = aws_iam_role.ecs_task.arn

  container_definitions = jsonencode([
    {
      name      = "backend"
      image     = "${aws_ecr_repository.backend.repository_url}:${var.backend_image_tag}"
      essential = true

      portMappings = [{ containerPort = 8080, protocol = "tcp" }]

      environment = [
        { name = "SPRING_PROFILES_ACTIVE", value = "prod" },
        # Fargate normalmente ja injeta AWS_REGION, mas explicito garante a
        # cadeia de regiao do AWS SDK (usada pelo ChimeVideoSessionService).
        { name = "AWS_REGION", value = var.aws_region },
        { name = "VETREMOTO_VIDEO_MEDIA_REGION", value = var.aws_region },
        # Semeia tenant + usuarios de acesso quando o banco sobe vazio (so age
        # com `users` vazia — inofensivo em re-deploys). Virar false quando
        # houver dado real. Ver variables.tf / ProdBootstrapSeeder.
        { name = "VETREMOTO_BOOTSTRAP_ENABLED", value = tostring(var.bootstrap_seed) },
        # Bucket dos uploads (S3FileStorageService, só no perfil prod). Ver
        # infra/s3-uploads.tf.
        { name = "VETREMOTO_UPLOADS_BUCKET", value = aws_s3_bucket.uploads.id },
        { name = "DB_URL", value = "jdbc:postgresql://${aws_db_instance.main.address}:5432/${var.db_name}?sslmode=require" },
        { name = "DB_USERNAME", value = var.db_username },
        { name = "REDIS_HOST", value = aws_elasticache_cluster.main.cache_nodes[0].address },
        { name = "REDIS_PORT", value = "6379" },
        {
          name  = "JWT_ISSUER_URI"
          value = local.has_domain ? "https://${local.backend_fqdn}" : "http://${aws_lb.main.dns_name}"
        },
        { name = "JWT_ACCESS_EXPIRY", value = tostring(var.jwt_access_expiry_seconds) },
        { name = "JWT_REFRESH_EXPIRY", value = tostring(var.jwt_refresh_expiry_seconds) },
        {
          name = "CORS_ALLOWED_ORIGINS",
          value = join(",", compact([
            "https://${aws_cloudfront_distribution.frontend.domain_name}",
            local.has_domain ? "https://${local.frontend_fqdn}" : "",
            var.extra_cors_allowed_origins,
          ]))
        },
      ]

      secrets = [
        { name = "DB_PASSWORD", valueFrom = aws_secretsmanager_secret.db_password.arn },
      ]

      logConfiguration = {
        logDriver = "awslogs"
        options = {
          "awslogs-group"         = aws_cloudwatch_log_group.backend.name
          "awslogs-region"        = var.aws_region
          "awslogs-stream-prefix" = "backend"
        }
      }

      healthCheck = {
        command     = ["CMD-SHELL", "wget -qO- http://localhost:8080/actuator/health | grep -q '\"status\":\"UP\"' || exit 1"]
        interval    = 30
        timeout     = 5
        retries     = 3
        startPeriod = 120 # 0.25 vCPU: boot do Spring Boot + Flyway é lento; falhas aqui não contam pros retries
      }
    }
  ])
}

# Numa primeira aplicação, o ECR ainda está vazio (nenhuma imagem publicada)
# — o serviço fica com o alvo "unhealthy"/tasks reiniciando até você fazer o
# primeiro `docker push` (ver README) e rodar `aws ecs update-service
# --force-new-deployment`. Isso é esperado, não é erro do Terraform.
resource "aws_ecs_service" "backend" {
  name            = "${local.name_prefix}-backend"
  cluster         = aws_ecs_cluster.main.id
  task_definition = aws_ecs_task_definition.backend.arn
  desired_count   = var.backend_desired_count
  launch_type     = "FARGATE"

  # "Break-glass": permite `aws ecs execute-command` pra abrir um shell dentro
  # da task (debug, acesso pontual ao RDS que é privado). Exige as permissões
  # ssmmessages:* na task role (ver iam.tf) e o Session Manager plugin no
  # cliente. É gated por IAM (ecs:ExecuteCommand) — não é uma porta aberta.
  # Desligar (false) se algum dia isto virar ambiente sensível.
  enable_execute_command = true

  network_configuration {
    subnets          = module.vpc.public_subnets
    security_groups  = [aws_security_group.backend.id]
    assign_public_ip = true # sem NAT Gateway — a task precisa de IP público pra puxar a imagem do ECR
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.backend.arn
    container_name   = "backend"
    container_port   = 8080
  }

  # Sem isto (default 0), o ECS passa a honrar o health check do ALB assim que
  # a task registra — e num Fargate de 0.25 vCPU o Spring Boot + Flyway pode
  # levar 2-3 min pra responder 200 em /actuator/health, o que viraria um loop
  # de kill/restart. 240s dá folga pro primeiro boot. Reduzir se subir a CPU.
  health_check_grace_period_seconds = 240

  # Sem domínio só o primeiro existe (count=1/0 ou 0/1, dependendo de
  # `local.has_domain`) — depender dos dois é seguro mesmo assim, o que
  # tiver `count=0` simplesmente não adiciona nada à dependência.
  depends_on = [aws_lb_listener.backend_http_only, aws_lb_listener.backend_https]
}
