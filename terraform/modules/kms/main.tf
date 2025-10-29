variable "app_name" { type = string }
variable "environment" { type = string }
variable "create_key" { type = bool default = true }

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

output "kms_key_id" {
  value = length(aws_kms_key.main) > 0 ? aws_kms_key.main[0].key_id : null
}
