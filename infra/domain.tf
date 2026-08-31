# Domínio próprio + HTTPS — 100% opt-in via `domain_name`. Em branco (padrão),
# nenhum recurso deste arquivo é criado e o resto da infra continua exatamente
# como antes (HTTP direto no ALB, certificado padrão do CloudFront).
#
# Route53 Domains NÃO vende .com.br/.gov.br — domínio brasileiro se registra
# no Registro.br (https://registro.br), não na AWS. O que este arquivo faz é
# só a HOSPEDAGEM DO DNS (Hosted Zone) + o certificado HTTPS — funciona pra
# qualquer domínio já registrado em qualquer lugar. Depois do primeiro
# `apply` com `domain_name` preenchido, pegue os nameservers do output
# `route53_nameservers` e aponte-os no painel do Registro.br (ou do seu
# registrador).

variable "domain_name" {
  description = "Domínio raiz já registrado (ex.: vetremoto.com.br). Em branco pula Route53/ACM/HTTPS inteiramente."
  type        = string
  default     = ""
}

variable "backend_subdomain" {
  description = "Subdomínio do backend/API."
  type        = string
  default     = "api"
}

variable "frontend_subdomain" {
  description = "Subdomínio do frontend — em branco usa o domínio raiz (apex, sem subdomínio)."
  type        = string
  default     = "app"
}

locals {
  has_domain    = var.domain_name != ""
  backend_fqdn  = local.has_domain ? "${var.backend_subdomain}.${var.domain_name}" : null
  frontend_fqdn = local.has_domain ? (var.frontend_subdomain != "" ? "${var.frontend_subdomain}.${var.domain_name}" : var.domain_name) : null
}

resource "aws_route53_zone" "main" {
  count = local.has_domain ? 1 : 0
  name  = var.domain_name
}

# Um certificado só, cobrindo os dois subdomínios via SAN — CloudFront exige
# que o certificado esteja em us-east-1, e como toda esta infra já é
# us-east-1 por padrão, o mesmo certificado serve pro ALB também (sem
# precisar de um provider alias só pra isso).
resource "aws_acm_certificate" "main" {
  count                     = local.has_domain ? 1 : 0
  domain_name               = local.frontend_fqdn
  subject_alternative_names = [local.backend_fqdn]
  validation_method         = "DNS"

  lifecycle {
    create_before_destroy = true
  }
}

resource "aws_route53_record" "cert_validation" {
  for_each = local.has_domain ? {
    for dvo in aws_acm_certificate.main[0].domain_validation_options : dvo.domain_name => {
      name   = dvo.resource_record_name
      record = dvo.resource_record_value
      type   = dvo.resource_record_type
    }
  } : {}

  allow_overwrite = true
  zone_id         = aws_route53_zone.main[0].zone_id
  name            = each.value.name
  type            = each.value.type
  records         = [each.value.record]
  ttl             = 60
}

resource "aws_acm_certificate_validation" "main" {
  count                   = local.has_domain ? 1 : 0
  certificate_arn         = aws_acm_certificate.main[0].arn
  validation_record_fqdns = [for r in aws_route53_record.cert_validation : r.fqdn]
}

resource "aws_route53_record" "backend" {
  count   = local.has_domain ? 1 : 0
  zone_id = aws_route53_zone.main[0].zone_id
  name    = local.backend_fqdn
  type    = "A"

  alias {
    name                   = aws_lb.main.dns_name
    zone_id                = aws_lb.main.zone_id
    evaluate_target_health = true
  }
}

resource "aws_route53_record" "frontend" {
  count   = local.has_domain ? 1 : 0
  zone_id = aws_route53_zone.main[0].zone_id
  name    = local.frontend_fqdn
  type    = "A"

  alias {
    name                   = aws_cloudfront_distribution.frontend.domain_name
    zone_id                = aws_cloudfront_distribution.frontend.hosted_zone_id
    evaluate_target_health = false
  }
}
