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

# Políticas gerenciadas da AWS, usadas pelo comportamento "/api/*" abaixo:
# sem cache nenhum e repassando tudo do viewer (menos o Host — "ExceptHost"
# é o recomendado pra origin em ALB) pro backend, incluindo Authorization.
data "aws_cloudfront_cache_policy" "caching_disabled" {
  name = "Managed-CachingDisabled"
}

data "aws_cloudfront_origin_request_policy" "all_viewer_except_host" {
  name = "Managed-AllViewerExceptHostHeader"
}

# Fallback de SPA no viewer-request: toda rota sem extensão de arquivo (e que
# não seja "/api/*") é reescrita pra /index.html antes de chegar no S3, pro
# Angular Router assumir. Substitui os `custom_error_response` 403/404 →
# index.html que ficavam na distribuição: aqueles são globais e
# transformariam também um 403/404 legítimo da API em index.html 200,
# quebrando o contrato JSON que os interceptors do frontend esperam. A
# função fica só no `default_cache_behavior` — o "/api/*" não a recebe.
resource "aws_cloudfront_function" "spa_fallback" {
  name    = "${local.name_prefix}-spa-fallback"
  runtime = "cloudfront-js-2.0"
  publish = true
  code    = <<-EOT
    function handler(event) {
      var request = event.request;
      var uri = request.uri;
      if (uri.startsWith('/api/')) { return request; }
      if (uri.includes('.')) { return request; }
      request.uri = '/index.html';
      return request;
    }
  EOT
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

  # Origin do backend — usada só pelo `ordered_cache_behavior` "/api/*".
  # Sem domínio próprio: CloudFront fala com o ALB em HTTP (nesse cenário o
  # ALB só tem listener :80). Com domínio: fala em HTTPS no FQDN do backend
  # (o ALB passa a ter listener :443 com o certificado ACM que cobre esse
  # nome, e o :80 vira redirect 301 — por isso http-only não serviria aqui).
  origin {
    domain_name = local.has_domain ? local.backend_fqdn : aws_lb.main.dns_name
    origin_id   = "backend-alb"

    custom_origin_config {
      http_port              = 80
      https_port             = 443
      origin_protocol_policy = local.has_domain ? "https-only" : "http-only"
      origin_ssl_protocols   = ["TLSv1.2"]
    }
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

    # Reescreve rotas client-side do Angular Router pra /index.html — ver
    # comentário na definição da função. Substitui os `custom_error_response`
    # que ficavam aqui (globais, quebravam respostas de erro da API).
    function_association {
      event_type   = "viewer-request"
      function_arn = aws_cloudfront_function.spa_fallback.arn
    }
  }

  # "/api/*" → ALB do backend. Faz o `apiUrl: '/api/v1'` relativo do
  # `environment.ts` funcionar sem nginx: o navegador só fala com o domínio
  # do CloudFront (sempre HTTPS) e o CloudFront repassa pro ALB. Sem isto, o
  # SPA publicado chamava /api/v1/... que caía no S3 e voltava index.html.
  # Cache 100% desligado + todos os headers do viewer repassados (menos Host).
  ordered_cache_behavior {
    path_pattern             = "/api/*"
    target_origin_id         = "backend-alb"
    allowed_methods          = ["GET", "HEAD", "OPTIONS", "PUT", "POST", "PATCH", "DELETE"]
    cached_methods           = ["GET", "HEAD"]
    viewer_protocol_policy   = "redirect-to-https"
    compress                 = false
    cache_policy_id          = data.aws_cloudfront_cache_policy.caching_disabled.id
    origin_request_policy_id = data.aws_cloudfront_origin_request_policy.all_viewer_except_host.id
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
