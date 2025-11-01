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
# S3 Bucket - Frontend Assets (backend will place static files on EC2)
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
# S3 Bucket - Assets (kept for object storage; no CloudFront)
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
  certificate_arn = var.acm_certificate_arn
  kms_key_arn     = var.kms_key_arn

  depends_on = [module.vpc, module.s3_frontend]
}

# -----------------------
# API Gateway (HTTP API) - HTTPS termination here
# -----------------------

resource "aws_apigatewayv2_api" "http_api" {
  name          = "${local.app_name}-http-api"
  protocol_type = "HTTP"
  tags = { Name = "${local.app_name}-http-api" }
}

# Integration: proxy to EC2 public DNS (nginx)
resource "aws_apigatewayv2_integration" "http_integration" {
  api_id                 = aws_apigatewayv2_api.http_api.id
  integration_type       = "HTTP_PROXY"
  integration_uri        = "http://${module.ec2.instance_public_dns}"
  integration_method     = "ANY"
  payload_format_version = "1.0"

  depends_on = [module.ec2]
}

resource "aws_apigatewayv2_route" "default" {
  api_id    = aws_apigatewayv2_api.http_api.id
  route_key = "$default"
  target    = "integrations/${aws_apigatewayv2_integration.http_integration.id}"
}

resource "aws_apigatewayv2_stage" "default" {
  api_id      = aws_apigatewayv2_api.http_api.id
  name        = "$default"
  auto_deploy = true
  tags = { Name = "${local.app_name}-http-api-stage" }
}

# Regional custom domain for API (uses ACM cert in us-east-1)
resource "aws_apigatewayv2_domain_name" "api_domain" {
  domain_name = "api.${var.domain_name}"

  domain_name_configuration {
    certificate_arn = var.acm_certificate_arn
    endpoint_type   = "REGIONAL"
    security_policy = "TLS_1_2"
  }

  tags = { Name = "${local.app_name}-api-domain" }
}

resource "aws_apigatewayv2_api_mapping" "api_map" {
  api_id      = aws_apigatewayv2_api.http_api.id
  domain_name = aws_apigatewayv2_domain_name.api_domain.domain_name
  stage       = aws_apigatewayv2_stage.default.name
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
# Data sources for existing resources
# ============================================================================
data "aws_secretsmanager_secret" "main" {
  arn = var.secrets_manager_arn
}

data "aws_secretsmanager_secret_version" "main" {
  secret_id = data.aws_secretsmanager_secret.main.id
}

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
  name     = var.domain_name
}

# API record -> API Gateway regional custom domain
# API endpoint -> API Gateway custom domain
resource "aws_route53_record" "api" {
  provider = aws.mgmt_dns
  zone_id  = data.aws_route53_zone.main.zone_id
  name     = "api.${var.domain_name}"
  type     = "A"

  alias {
    name                   = aws_apigatewayv2_domain_name.api_domain.domain_name_configuration[0].target_domain_name
    zone_id                = aws_apigatewayv2_domain_name.api_domain.domain_name_configuration[0].hosted_zone_id
    evaluate_target_health = false
  }
}

# Optional: root domain -> point to EC2 public IP (if requested)
resource "aws_route53_record" "root" {
  provider = aws.mgmt_dns
  count    = var.create_root_domain_record ? 1 : 0
  zone_id  = data.aws_route53_zone.main.zone_id
  name     = var.domain_name
  type     = "A"

  records = [module.ec2.instance_public_ip]
  ttl     = 300
}
