# Hospedagem estática do frontend Angular — S3 + CloudFront, conforme
# `roadmap-frontend.md` ("Build/Deploy: Angular CLI + esbuild → S3 +
# CloudFront"). O upload dos arquivos buildados (`ng build`) NÃO é feito por
# este Terraform — é um passo de deploy separado, `aws s3 sync` (ver README
# e `scripts/deploy-frontend.sh`), igual o push de imagem pro backend.

resource "aws_s3_bucket" "frontend" {
  bucket = "${local.name_prefix}-frontend-${data.aws_caller_identity.current.account_id}"

  # Sem isso, `terraform destroy` falha se o bucket já tiver recebido um
  # `deploy-frontend.sh` (a API do S3 recusa apagar um bucket não-vazio) —
  # e o fluxo normal de teste é sempre "subir, fazer deploy, testar, derrubar".
  force_destroy = true
}

resource "aws_s3_bucket_public_access_block" "frontend" {
  bucket                  = aws_s3_bucket.frontend.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# OAC: o bucket nunca é público — só o CloudFront consegue ler, via a
# policy abaixo. Sem isso, os arquivos estáticos ficariam acessíveis
# diretamente pela URL do S3, contornando o CDN/cache.
resource "aws_cloudfront_origin_access_control" "frontend" {
  name                              = "${local.name_prefix}-frontend"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

resource "aws_cloudfront_distribution" "frontend" {
  enabled             = true
  default_root_object = "index.html"
  price_class         = var.cloudfront_price_class
  aliases             = local.has_domain ? [local.frontend_fqdn] : []

  origin {
    domain_name              = aws_s3_bucket.frontend.bucket_regional_domain_name
    origin_id                = "frontend-s3"
    origin_access_control_id = aws_cloudfront_origin_access_control.frontend.id
  }

  default_cache_behavior {
    allowed_methods        = ["GET", "HEAD"]
    cached_methods         = ["GET", "HEAD"]
    target_origin_id       = "frontend-s3"
    viewer_protocol_policy = "redirect-to-https"
    compress               = true

    forwarded_values {
      query_string = false
      cookies {
        forward = "none"
      }
    }
  }

  # SPA: qualquer rota que o S3 não tenha como arquivo (rota client-side do
  # Angular Router) cai no index.html, devolvendo 200 — não 404/403 — pra o
  # Router assumir a partir daí.
  custom_error_response {
    error_code         = 403
    response_code      = 200
    response_page_path = "/index.html"
  }
  custom_error_response {
    error_code         = 404
    response_code      = 200
    response_page_path = "/index.html"
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  # Sem domínio: certificado padrão do CloudFront (`*.cloudfront.net`), sem
  # custo, mas sem nome bonito. Com domínio: certificado próprio validado em
  # domain.tf — CloudFront exige que esse certificado esteja em us-east-1,
  # o que já é o padrão desta infra, então não precisa de provider alias.
  viewer_certificate {
    cloudfront_default_certificate = local.has_domain ? false : true
    acm_certificate_arn            = local.has_domain ? aws_acm_certificate_validation.main[0].certificate_arn : null
    ssl_support_method             = local.has_domain ? "sni-only" : null
    minimum_protocol_version       = local.has_domain ? "TLSv1.2_2021" : null
  }
}

resource "aws_s3_bucket_policy" "frontend" {
  bucket = aws_s3_bucket.frontend.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Sid       = "AllowCloudFrontOAC"
      Effect    = "Allow"
      Principal = { Service = "cloudfront.amazonaws.com" }
      Action    = "s3:GetObject"
      Resource  = "${aws_s3_bucket.frontend.arn}/*"
      Condition = {
        StringEquals = {
          "AWS:SourceArn" = aws_cloudfront_distribution.frontend.arn
        }
      }
    }]
  })
}
