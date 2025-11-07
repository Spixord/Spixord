terraform {
  required_version = ">= 1.5"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = merge({
      Project   = "spixord"
      ManagedBy = "terraform"
      Terraform = "true"
    }, var.tags)
  }
}

data "aws_caller_identity" "current" {}
data "aws_region" "current" {}
