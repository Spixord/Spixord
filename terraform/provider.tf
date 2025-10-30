terraform {
  required_version = ">= 1.5"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.5"
    }
  }
}

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = merge({
      Project   = "spixord"
      ManagedBy = "terraform"
    }, var.tags)
  }

  # Optional assume role for CI. Fill via env if used.
  assume_role {
    role_arn = var.assume_role_arn != "" ? var.assume_role_arn : null
  }
}

data "aws_caller_identity" "current" {}
data "aws_region" "current" {}
