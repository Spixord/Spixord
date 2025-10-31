provider "aws" {
  alias  = "default"
  region = "us-east-1"
}

provider "aws" {
  alias  = "mgmt_dns"
  region = "us-east-1"
  assume_role {
    role_arn = var.mgmt_route53_role_arn
  }
}