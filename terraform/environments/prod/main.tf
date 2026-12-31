data "aws_caller_identity" "current" {}

locals {
  name    = "${var.app_name}-${var.environment}"
  account = data.aws_caller_identity.current.account_id
  origin  = "https://${var.domain_name}"

  images       = toset(["auth", "applications", "admin", "store", "editor", "gateway"])
  data_buckets = toset(["store", "gov-ids", "editor-scenes"])
}

module "vpc" {
  source      = "../../modules/vpc"
  app_name    = local.name
  environment = var.environment
}

resource "aws_ecr_repository" "svc" {
  for_each             = local.images
  name                 = "${var.app_name}/${each.key}"
  image_tag_mutability = "IMMUTABLE"
  image_scanning_configuration {
    scan_on_push = true
  }
}

resource "aws_ecr_lifecycle_policy" "svc" {
  for_each   = aws_ecr_repository.svc
  repository = each.value.name
  policy = jsonencode({
    rules = [{
      rulePriority = 1
      description  = "keep last 10"
      selection    = { tagStatus = "any", countType = "imageCountMoreThan", countNumber = 10 }
      action       = { type = "expire" }
    }]
  })
}

module "data_bucket" {
  source            = "../../modules/s3"
  for_each          = local.data_buckets
  app_name          = local.name
  environment       = var.environment
  bucket_name       = "${local.name}-${each.key}-${local.account}"
  enable_versioning = true
  enforce_tls       = true
  cors_rules = [{
    allowed_headers = ["*"]
    allowed_methods = ["GET", "PUT", "POST", "HEAD"]
    allowed_origins = [local.origin]
    expose_headers  = ["ETag"]
  }]
}

module "s3_frontend" {
  source            = "../../modules/s3"
  app_name          = local.name
  environment       = var.environment
  bucket_name       = "${local.name}-frontend"
  enable_versioning = true
}

module "dynamodb_assets" {
  source              = "../../modules/dynamodb"
  table_name          = "Assets"
  hash_key            = "asset_id"
  attributes          = [{ name = "asset_id", type = "S" }]
  deletion_protection = true
}

module "dynamodb_comments" {
  source     = "../../modules/dynamodb"
  table_name = "Comments"
  hash_key   = "commentId"
  attributes = [
    { name = "commentId", type = "S" },
    { name = "assetId", type = "S" },
    { name = "createdAt", type = "S" }
  ]
  global_secondary_indexes = [
    { name = "AssetIndex", hash_key = "assetId", range_key = "createdAt", projection_type = "ALL" }
  ]
  deletion_protection = true
}

module "ec2" {
  source              = "../../modules/ec2"
  app_name            = var.app_name
  environment         = var.environment
  instance_type       = var.instance_type
  vpc_id              = module.vpc.vpc_id
  subnet_id           = module.vpc.public_subnets[0]
  kms_key_arn         = var.kms_key_arn
  secrets_manager_arn = var.secrets_manager_arn
  deploy_bucket       = var.deploy_bucket
  ecr_repository_arns = [for r in aws_ecr_repository.svc : r.arn]
  data_bucket_arns    = [for b in module.data_bucket : b.bucket_arn]
  table_arns          = [module.dynamodb_assets.table_arn, module.dynamodb_comments.table_arn]

  permissions_boundary_arn = "arn:aws:iam::${local.account}:policy/spixord-boundary-policy"
}

# Read at apply time and never written to state
ephemeral "aws_secretsmanager_secret_version" "app" {
  secret_id = var.secrets_manager_arn
}

module "rds" {
  source                 = "../../modules/rds"
  app_name               = local.name
  db_instance_class      = var.db_instance_class
  db_name                = var.db_name
  master_username        = var.db_username
  master_password        = jsondecode(ephemeral.aws_secretsmanager_secret_version.app.secret_string).global.POSTGRES_PASSWORD
  password_version       = var.db_password_version
  private_subnets        = module.vpc.private_subnets
  vpc_security_group_ids = [module.ec2.rds_sg_id]
  kms_key_arn            = var.kms_key_arn
}

resource "aws_budgets_budget" "monthly" {
  name         = "${local.name}-monthly"
  budget_type  = "COST"
  limit_amount = "100"
  limit_unit   = "USD"
  time_unit    = "MONTHLY"

  cost_types {
    include_credit = false # otherwise credits hide the spend
    include_refund = false
  }

  dynamic "notification" {
    for_each = [60, 80, 100]
    content {
      comparison_operator        = "GREATER_THAN"
      threshold                  = notification.value
      threshold_type             = "PERCENTAGE"
      notification_type          = "ACTUAL"
      subscriber_email_addresses = [var.alert_email]
    }
  }
}

resource "aws_sns_topic" "alerts" {
  name = "${local.name}-alerts"
}

resource "aws_sns_topic_subscription" "email" {
  topic_arn = aws_sns_topic.alerts.arn
  protocol  = "email"
  endpoint  = var.alert_email
}

resource "aws_cloudwatch_metric_alarm" "status" {
  alarm_name          = "${local.name}-status-check"
  namespace           = "AWS/EC2"
  metric_name         = "StatusCheckFailed"
  statistic           = "Maximum"
  comparison_operator = "GreaterThanThreshold"
  threshold           = 0
  period              = 300
  evaluation_periods  = 2
  dimensions          = { InstanceId = module.ec2.instance_id }
  alarm_actions       = [aws_sns_topic.alerts.arn]
}
