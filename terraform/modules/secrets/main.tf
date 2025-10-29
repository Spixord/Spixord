resource "random_password" "django_secret" {
  length  = 64
  special = true
}

resource "random_password" "db_password" {
  length  = 32
  special = true
}

resource "aws_secretsmanager_secret" "app_secrets" {
  name                    = "${var.app_name}-${var.environment}-secrets"
  description             = "Secrets for ${var.app_name} ${var.environment}"
  kms_key_id              = var.kms_key_id
  recovery_window_in_days = 7

  tags = {
    Name        = "${var.app_name}-secrets"
    Environment = var.environment
  }
}

resource "aws_secretsmanager_secret_version" "app_secrets_version" {
  secret_id     = aws_secretsmanager_secret.app_secrets.id
  secret_string = jsonencode({
    auth_django_secret_key = random_password.django_secret.result
    db_password            = random_password.db_password.result
  })
}

resource "aws_ecr_repository" "app" {
  name                 = "${var.app_name}-${var.environment}"
  image_tag_mutability = "MUTABLE"

  image_scanning_configuration {
    scan_on_push = true
  }

  encryption_configuration {
    encryption_type = var.kms_key_id != null ? "KMS" : "AES256"
    kms_key          = var.kms_key_id != null ? var.kms_key_id : null
  }

  tags = {
    Name        = "${var.app_name}-${var.environment}-ecr"
    Environment = var.environment
  }
}
