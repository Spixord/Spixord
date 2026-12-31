terraform {
  required_version = ">= 1.11"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
  backend "s3" {}
}

provider "aws" {
  region = var.aws_region
  default_tags {
    tags = { Project = "spixord", Environment = var.environment, ManagedBy = "terraform" }
  }
}

provider "aws" {
  alias  = "mgmt_dns"
  region = "us-east-1"
  assume_role {
    role_arn = var.mgmt_route53_role_arn
  }
}
