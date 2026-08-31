resource "aws_ecs_cluster" "main" {
  name = local.name_prefix

  setting {
    name  = "containerInsights"
    value = "enabled"
  }
}

resource "aws_cloudwatch_log_group" "backend" {
  name              = "/ecs/${local.name_prefix}-backend"
  retention_in_days = 14
}

resource "aws_security_group" "backend" {
  name        = "${local.name_prefix}-backend"
  description = "Tasks do backend — só aceita tráfego do ALB"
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
        startPeriod = 60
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

  # Sem domínio só o primeiro existe (count=1/0 ou 0/1, dependendo de
  # `local.has_domain`) — depender dos dois é seguro mesmo assim, o que
  # tiver `count=0` simplesmente não adiciona nada à dependência.
  depends_on = [aws_lb_listener.backend_http_only, aws_lb_listener.backend_https]
}
