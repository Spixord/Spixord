resource "aws_kms_key" "main" {
  count = var.create_key ? 1 : 0

  description             = "${var.app_name}-${var.environment} CMK"
  deletion_window_in_days = 30
  enable_key_rotation     = true
  tags = {
    Name        = "${var.app_name}-${var.environment}-cmk"
    Environment = var.environment
  }
}
