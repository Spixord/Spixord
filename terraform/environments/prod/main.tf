locals {
  app_name    = "${var.app_name}-prod"
  environment = "prod"
}

# Backend must be initialized with -backend-config values:
# bucket=spixord-terraform-state key=prod/terraform.tfstate region=us-east-1 dynamodb_table=terraform-locks encrypt=true

# Secrets module - creates Secrets Manager secret and ECR repo
module "secrets" {
  source      = "../../modules/secrets"
  app_name    = local.app_name
  environment = local.environment
  kms_key_id  = module.kms.kms_key_id
}

# KMS for encrypting secrets and S3 server-side encryption
module "kms" {
  source      = "../../modules/kms"
  app_name    = local.app_name
  environment = local.environment
}

# VPC module (assumes external VPC or create one)
module "vpc" {
  source      = "../../modules/vpc"
  app_name    = local.app_name
  environment = local.environment
  cidr_block  = "10.10.0.0/16"
}

# EC2 + ALB
module "ec2" {
  source              = "../../modules/ec2"
  app_name            = local.app_name
  environment         = local.environment
  instance_type       = var.instance_type
  domain_name         = var.domain_name
  db_endpoint         = module.db.endpoint
  db_password         = module.secrets.db_password
  docker_registry_url = module.secrets.ecr_registry_url
  auth_backend_url    = "http://127.0.0.1:8000"
  frontend_url        = "http://${local.app_name}-frontend" # used internally
  vpc_id              = module.vpc.vpc_id
  public_subnets      = module.vpc.public_subnets
  private_subnets     = module.vpc.private_subnets
  allowed_ssh_cidr    = var.allowed_ssh_cidr
  s3_frontend_bucket  = module.s3_frontend.bucket_id
  kms_key_id          = module.kms.kms_key_id
}

# S3 buckets
module "s3_frontend" {
  source             = "../../modules/s3"
  app_name           = local.app_name
  environment        = local.environment
  bucket_name        = "${local.app_name}-frontend"
  enable_versioning  = true
  block_public       = true
  server_side_encryption = "aws:kms"
  kms_key_id         = module.kms.kms_key_id
  restrict_to_cloudfront = true
  tags               = { Purpose = "frontend-cdn" }
}

module "s3_assets" {
  source             = "../../modules/s3"
  app_name           = local.app_name
  environment        = local.environment
  bucket_name        = "${local.app_name}-assets"
  enable_versioning  = true
  block_public       = true
  server_side_encryption = "aws:kms"
  kms_key_id         = module.kms.kms_key_id
  cors_rules = [
    {
      allowed_headers = ["*"]
      allowed_methods = ["GET", "PUT", "POST", "DELETE", "HEAD"]
      allowed_origins = ["https://${var.domain_name}", "https://www.${var.domain_name}"]
      expose_headers  = ["ETag"]
    }
  ]
  tags = { Purpose = "cdn-assets" }
}

# Database module - conditional RDS or Lightsail depending on var
module "db" {
  source      = "../../modules/db"
  app_name    = local.app_name
  environment = local.environment
  allocated_storage = var.db_allocated_storage
  master_username   = "postgres"
  master_password   = module.secrets.db_password
  multi_az          = true
  vpc_id            = module.vpc.vpc_id
  private_subnets   = module.vpc.private_subnets
  kms_key_id        = module.kms.kms_key_id
}

# CloudFront distribution - use ALB dns from ec2 module
module "cloudfront" {
  source                  = "../../modules/cloudfront"
  environment             = local.environment
  domain_name             = var.domain_name
  s3_bucket_id            = module.s3_frontend.bucket_id
  s3_bucket_regional_name = module.s3_frontend.bucket_regional_domain_name
  origin_domain           = module.ec2.alb_dns_name
  enable_ssl              = var.enable_https
  acm_certificate_arn     = var.enable_https ? var.acm_certificate_arn : null
}

output "cloudfront_domain" {
  value       = module.cloudfront.domain_name
  description = "CloudFront domain name"
}

output "ec2_instance_id" {
  value       = module.ec2.instance_id
  description = "EC2 instance ID"
}

output "db_endpoint" {
  value       = module.db.endpoint
  sensitive   = true
}
