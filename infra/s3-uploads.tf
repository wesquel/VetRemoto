# Bucket privado dos uploads da aplicação — anexos de atendimento, foto de pet,
# PDF de receita, anexo do chat. Em prod o backend grava aqui via
# `S3FileStorageService` e serve os arquivos por URL pré-assinada (GetObject
# com expiração), então o bucket NUNCA é público. Em dev/MVP o storage é disco
# local (`LocalFileStorageService`), este bucket só serve ao ambiente prod.

resource "aws_s3_bucket" "uploads" {
  bucket = "${local.name_prefix}-uploads-${data.aws_caller_identity.current.account_id}"

  # Mesmo motivo do bucket do frontend: o fluxo de teste é subir → usar →
  # derrubar, e o S3 recusa apagar um bucket não-vazio sem isto.
  force_destroy = true
}

resource "aws_s3_bucket_public_access_block" "uploads" {
  bucket                  = aws_s3_bucket.uploads.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_server_side_encryption_configuration" "uploads" {
  bucket = aws_s3_bucket.uploads.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

# Versionamento: são documentos clínicos — protege contra sobrescrita/exclusão
# acidental. O volume cabe folgado no free tier (5 GB).
resource "aws_s3_bucket_versioning" "uploads" {
  bucket = aws_s3_bucket.uploads.id

  versioning_configuration {
    status = "Enabled"
  }
}

# Permissão da task role (o app), não da role de execução (o agente ECS): só
# Put/Get nos objetos DESTE bucket. Sem `s3:ListBucket` e sem `s3:DeleteObject`
# — a aplicação nunca lista nem apaga anexo hoje.
data "aws_iam_policy_document" "ecs_task_uploads" {
  statement {
    actions   = ["s3:PutObject", "s3:GetObject"]
    resources = ["${aws_s3_bucket.uploads.arn}/*"]
  }
}

resource "aws_iam_role_policy" "ecs_task_uploads" {
  name   = "${local.name_prefix}-uploads-s3"
  role   = aws_iam_role.ecs_task.id
  policy = data.aws_iam_policy_document.ecs_task_uploads.json
}
