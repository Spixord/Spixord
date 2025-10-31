data "aws_caller_identity" "current" {}

locals {
  app_name    = "${var.app_name}-${var.environment}"
  environment = var.environment
}

# ============================================================================
# VPC Module - Network infrastructure
# ============================================================================
module "vpc" {
  source      = "../../modules/vpc"
  app_name    = local.app_name
  environment = local.environment
  cidr_block  = var.vpc_cidr_block
}

# ============================================================================
# S3 Bucket - Frontend Assets (restricted to CloudFront)
# ============================================================================
module "s3_frontend" {
  source                 = "../../modules/s3"
  providers = {
    aws = aws
  }
  app_name               = local.app_name
  environment            = local.environment
  bucket_name            = "${local.app_name}-frontend"
  enable_versioning      = true
  block_public           = true
  server_side_encryption = "aws:kms"
  kms_key_id             = var.kms_key_id

  cors_rules = [
    {
      allowed_headers = ["*"]
      allowed_methods = ["GET", "HEAD"]
      allowed_origins = ["https://${var.domain_name}", "https://www.${var.domain_name}"]
    }
  ]
}

# ============================================================================
# S3 Bucket - Assets CDN
# ============================================================================
module "s3_assets" {
  source                 = "../../modules/s3"
  providers = {
    aws = aws
  }
  app_name               = local.app_name
  environment            = local.environment
  bucket_name            = "${local.app_name}-assets"
  enable_versioning      = true
  block_public           = true
  server_side_encryption = "aws:kms"
  kms_key_id             = var.kms_key_id

  cors_rules = [
    {
      allowed_headers = ["*"]
      allowed_methods = ["GET", "HEAD", "OPTIONS"]
      allowed_origins = ["https://${var.domain_name}", "https://www.${var.domain_name}"]
      expose_headers  = ["ETag", "x-amz-version-id"]
    }
  ]
}

module "ecr" {
  source      = "../../modules/ecr"
  app_name    = local.app_name
  environment = local.environment
  kms_key_id  = var.kms_key_id
}

# Pass repository URL to EC2 module or CI/CD
output "ecr_repository_url" {
  value = module.ecr.repository_url
}

# ============================================================================
# EC2 + ALB Module
# ============================================================================
module "ec2" {
  source = "../../modules/ec2"

  app_name      = var.app_name
  environment   = var.environment
  aws_region    = var.aws_region
  instance_type = var.instance_type

  vpc_id           = module.vpc.vpc_id
  public_subnets   = module.vpc.public_subnets

  domain_name         = var.domain_name
  docker_registry_url = "${data.aws_caller_identity.current.account_id}.dkr.ecr.${var.aws_region}.amazonaws.com"

  s3_frontend_bucket = module.s3_frontend.bucket_id
  s3_compose_bucket  = var.s3_compose_bucket
  s3_compose_key     = var.s3_compose_key

  secrets_name    = var.secrets_manager_name
  certificate_arn = var.acm_certificate_arn
  kms_key_arn     = var.kms_key_arn

  depends_on = [module.vpc, module.s3_frontend]
}

# ============================================================================
# RDS Database Module
# ============================================================================
module "db" {
  source = "../../modules/db"

  app_name               = local.app_name
  environment            = local.environment
  allocated_storage      = var.db_allocated_storage
  master_username        = "postgres"
  master_password        = data.aws_secretsmanager_secret_version.db_password.secret_string
  multi_az               = var.db_multi_az
  private_subnets        = module.vpc.private_subnets
  kms_key_arn            = var.kms_key_arn
  vpc_security_group_ids = [module.ec2.rds_sg_id]

  depends_on = [module.ec2, module.vpc]

}

# ============================================================================
# CloudFront Distribution (S3 assets)
# ============================================================================
module "cloudfront" {
  source = "../../modules/cloudfront"

  environment             = local.environment
  domain_name             = var.domain_name
  s3_bucket_id            = module.s3_assets.bucket_id
  s3_bucket_regional_name = module.s3_assets.bucket_regional_domain_name
  acm_certificate_arn     = var.acm_certificate_arn
  create_cdn_record       = false

  depends_on = [module.s3_assets]
}

# ============================================================================
# Data sources for existing resources
# ============================================================================

# Fetch existing secret version (contains DB password)
data "aws_secretsmanager_secret" "main" {
  arn = var.secrets_manager_arn
}

data "aws_secretsmanager_secret_version" "main" {
  secret_id = data.aws_secretsmanager_secret.main.id
}

# Extract DB password from secret JSON
data "aws_secretsmanager_secret_version" "db_password" {
  secret_id = data.aws_secretsmanager_secret.main.id
}

locals {
  secret_json = jsondecode(data.aws_secretsmanager_secret_version.main.secret_string)
}

# ============================================================================
# Route53 DNS Records (reference existing hosted zone)
# ============================================================================
data "aws_route53_zone" "main" {
  provider = aws.mgmt_dns
  name = var.domain_name
}

# API endpoint -> ALB
resource "aws_route53_record" "api" {
  provider = aws.mgmt_dns
  zone_id = data.aws_route53_zone.main.zone_id
  name    = "api.${var.domain_name}"
  type    = "A"

  alias {
    name                   = module.ec2.alb_dns_name
    zone_id                = "Z35SXDOTRQ7X7K" # ALB zone for us-east-1
    evaluate_target_health = true
  }
}

# Optional: Create root domain record pointing to ALB
resource "aws_route53_record" "root" {
  provider = aws.mgmt_dns
  count   = var.create_root_domain_record ? 1 : 0
  zone_id = data.aws_route53_zone.main.zone_id
  name    = var.domain_name
  type    = "A"

  alias {
    name                   = module.ec2.alb_dns_name
    zone_id                = "Z35SXDOTRQ7X7K"
    evaluate_target_health = true
  }
}

# CDN subdomain -> CloudFront
resource "aws_route53_record" "cdn" {
  provider = aws.mgmt_dns
  zone_id = data.aws_route53_zone.main.zone_id
  name    = "cdn.${var.domain_name}"
  type    = "A"

  alias {
    name                   = module.cloudfront.domain_name
    zone_id                = module.cloudfront.hosted_zone_id
    evaluate_target_health = false
  }
}
