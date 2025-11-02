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
# S3 Bucket - Frontend Assets
# ============================================================================
module "s3_frontend" {
  source                 = "../../modules/s3"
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
# S3 Bucket - Assets
# ============================================================================
module "s3_assets" {
  source                 = "../../modules/s3"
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
      allowed_methods = ["GET", "HEAD"]
      allowed_origins = ["https://${var.domain_name}", "https://www.${var.domain_name}"]
      expose_headers  = ["ETag", "x-amz-version-id"]
    }
  ]
}

# ============================================================================
# EC2 Module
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
  kms_key_arn     = var.kms_key_arn

  depends_on = [module.vpc, module.s3_frontend]
}

# ============================================================================
# RDS Database Module
# ============================================================================
module "rds" {
  source = "../../modules/rds"

  # Basic identifiers
  app_name    = local.app_name
  environment = local.environment

  # Core configuration
  allocated_storage = var.db_allocated_storage
  db_instance_class = var.db_instance_class
  db_name           = var.db_name
  master_username   = jsondecode(data.aws_secretsmanager_secret_version.main.secret_string)["POSTGRES_USER"]
  master_password   = jsondecode(data.aws_secretsmanager_secret_version.main.secret_string)["POSTGRES_PASSWORD"]

  # Availability and resilience
  multi_az             = var.db_multi_az
  deletion_protection  = var.db_deletion_protection

  # Networking
  private_subnets        = module.vpc.private_subnets
  vpc_security_group_ids = [module.ec2.rds_sg_id]

  # Encryption
  kms_key_arn = var.kms_key_arn

  # Backup and maintenance
  backup_retention_period   = var.db_backup_retention_period
  backup_window             = var.db_backup_window
  maintenance_window        = var.db_maintenance_window
  performance_insights_enabled          = var.db_performance_insights_enabled
  performance_insights_retention_period = var.db_performance_insights_retention_period

  depends_on = [module.ec2, module.vpc]
}

# ============================================================================
# Data sources for Secrets Manager
# ============================================================================
data "aws_secretsmanager_secret" "main" {
  arn = var.secrets_manager_arn
}

data "aws_secretsmanager_secret_version" "main" {
  secret_id = data.aws_secretsmanager_secret.main.id
}

# ============================================================================
# Route53 DNS Records
# ============================================================================
data "aws_route53_zone" "main" {
  provider = aws.mgmt_dns
  name     = var.domain_name
}

# Root domain -> EC2 public IP
resource "aws_route53_record" "root" {
  provider = aws.mgmt_dns
  zone_id  = data.aws_route53_zone.main.zone_id
  name     = var.domain_name
  type     = "A"
  records  = [module.ec2.instance_public_ip]
  ttl      = 300
}

# www subdomain -> EC2 public IP
resource "aws_route53_record" "www" {
  provider = aws.mgmt_dns
  zone_id  = data.aws_route53_zone.main.zone_id
  name     = "www.${var.domain_name}"
  type     = "A"
  records  = [module.ec2.instance_public_ip]
  ttl      = 300
}

# api subdomain -> EC2 public IP
resource "aws_route53_record" "api" {
  provider = aws.mgmt_dns
  zone_id  = data.aws_route53_zone.main.zone_id
  name     = "api.${var.domain_name}"
  type     = "A"
  records  = [module.ec2.instance_public_ip]
  ttl      = 300
}
