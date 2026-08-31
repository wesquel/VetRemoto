terraform {
  required_version = ">= 1.9"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }

  # Estado local por padrao (arquivo terraform.tfstate nesta pasta, no
  # .gitignore) — adequado pra uso individual/MVP. Antes de qualquer uso em
  # equipe ou de produção real, migrar para um backend remoto (S3 + lock via
  # DynamoDB ou o "S3 native locking" do Terraform 1.10+), senão dois applies
  # simultâneos corrompem o estado. Descomentar e ajustar depois de criar o
  # bucket/tabela (fora deste módulo, pra evitar o problema de "a infra que
  # guarda o estado depende do próprio Terraform pra existir"):
  #
  # backend "s3" {
  #   bucket         = "vetremoto-terraform-state"
  #   key            = "vetremoto/terraform.tfstate"
  #   region         = "us-east-1"
  #   dynamodb_table = "vetremoto-terraform-locks"
  #   encrypt        = true
  # }
}

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Project     = var.project
      Environment = var.environment
      ManagedBy   = "terraform"
    }
  }
}

data "aws_caller_identity" "current" {}

locals {
  name_prefix = "${var.project}-${var.environment}"
}
