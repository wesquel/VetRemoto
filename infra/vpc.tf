# Módulo oficial/mais usado da comunidade — evita reinventar a malha de
# subnets/route tables/internet gateway na mão.
module "vpc" {
  source  = "terraform-aws-modules/vpc/aws"
  version = "~> 5.13"

  name = local.name_prefix
  cidr = var.vpc_cidr

  azs             = var.availability_zones
  public_subnets  = [for i, az in var.availability_zones : cidrsubnet(var.vpc_cidr, 8, i)]
  private_subnets = [for i, az in var.availability_zones : cidrsubnet(var.vpc_cidr, 8, i + 10)]

  # Sem NAT Gateway de propósito — custa ~US$32/mês + tráfego, desnecessário
  # pro tamanho deste MVP. RDS/Redis ficam nas subnets privadas SEM rota de
  # saída (nunca precisam de internet — só são alcançados de dentro da VPC).
  # As tasks do backend rodam nas subnets PÚBLICAS com IP público (ver
  # ecs.tf), mas só aceitam tráfego do ALB — o security group é quem isola,
  # não a topologia de subnet.
  enable_nat_gateway = false

  enable_dns_hostnames = true
  enable_dns_support   = true
}
