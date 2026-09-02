data "aws_iam_policy_document" "ecs_assume_role" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["ecs-tasks.amazonaws.com"]
    }
  }
}

# Role usada pelo AGENTE do ECS (não pelo app) — puxar a imagem do ECR,
# escrever no CloudWatch Logs, ler os secrets referenciados na task
# definition. Nunca é assumida pelo código da aplicação.
resource "aws_iam_role" "ecs_execution" {
  name               = "${local.name_prefix}-ecs-execution"
  assume_role_policy = data.aws_iam_policy_document.ecs_assume_role.json
}

resource "aws_iam_role_policy_attachment" "ecs_execution_managed" {
  role       = aws_iam_role.ecs_execution.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}

data "aws_iam_policy_document" "ecs_execution_secrets" {
  statement {
    actions   = ["secretsmanager:GetSecretValue"]
    resources = [aws_secretsmanager_secret.db_password.arn]
  }
}

resource "aws_iam_role_policy" "ecs_execution_secrets" {
  name   = "${local.name_prefix}-secrets-read"
  role   = aws_iam_role.ecs_execution.id
  policy = data.aws_iam_policy_document.ecs_execution_secrets.json
}

# Role assumida PELO APP em si (dentro do container), via credenciais
# injetadas automaticamente pelo Fargate — hoje só tem a permissão de Chime
# SDK abaixo; o resto (upload em S3 etc.) fica pra quando essa integração
# entrar. É o lugar certo pra anexar essas permissões, sem precisar tocar na
# role de execução (que é do agente ECS, não do app).
resource "aws_iam_role" "ecs_task" {
  name               = "${local.name_prefix}-ecs-task"
  assume_role_policy = data.aws_iam_policy_document.ecs_assume_role.json
}

# Chime SDK Meetings — sem isso, `CreateMeeting`/`CreateAttendee` (chamados
# pelo `ChimeVideoSessionService`) dão AccessDenied. Não precisa de nenhum
# recurso "Chime" provisionado à parte — é um serviço 100% gerenciado por API,
# a única infraestrutura de verdade é esta permissão.
#
# ATENÇÃO ao prefixo: a API do Chime SDK Meetings (namespace de SERVIÇO
# `chimesdkmeetings`) autoriza contra ações no prefixo IAM **`chime:`**, não
# `chime-sdk-meetings:` (esse prefixo de ação não existe). Confirmado ao vivo:
# com `chime-sdk-meetings:*` a task recebia "not authorized to perform:
# chime:CreateMeeting". resource "*" porque `CreateMeeting` não tem ARN de
# antemão (a sala é criada em tempo de execução).
data "aws_iam_policy_document" "ecs_task_chime" {
  statement {
    actions = [
      "chime:CreateMeeting",
      "chime:GetMeeting",
      "chime:DeleteMeeting",
      "chime:CreateAttendee",
      "chime:BatchCreateAttendee",
      "chime:ListAttendees",
      "chime:DeleteAttendee",
    ]
    resources = ["*"]
  }
}

resource "aws_iam_role_policy" "ecs_task_chime" {
  name   = "${local.name_prefix}-chime-sdk-meetings"
  role   = aws_iam_role.ecs_task.id
  policy = data.aws_iam_policy_document.ecs_task_chime.json
}

# ECS Exec (`aws ecs execute-command`) — o agente dentro da task abre um canal
# com o Systems Manager por estas 4 ações. Sem elas o execute-command falha
# com "The execute command failed". `resources = ["*"]` porque a API de
# ssmmessages não suporta escopo por recurso (canais são efêmeros, sem ARN).
data "aws_iam_policy_document" "ecs_task_exec_ssm" {
  statement {
    actions = [
      "ssmmessages:CreateControlChannel",
      "ssmmessages:CreateDataChannel",
      "ssmmessages:OpenControlChannel",
      "ssmmessages:OpenDataChannel",
    ]
    resources = ["*"]
  }
}

resource "aws_iam_role_policy" "ecs_task_exec_ssm" {
  name   = "${local.name_prefix}-ecs-exec-ssm"
  role   = aws_iam_role.ecs_task.id
  policy = data.aws_iam_policy_document.ecs_task_exec_ssm.json
}
