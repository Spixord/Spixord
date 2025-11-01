variable "app_name" {
  type        = string
  description = "Application name"
}

variable "environment" {
  type        = string
  description = "Environment name"
}

variable "allocated_storage" {
  type        = number
  description = "Database allocated storage in GB"
  default     = 20
}

variable "master_username" {
  type        = string
  description = "Master database username"
  default     = "postgres"
}

variable "master_password" {
  type        = string
  description = "Master database password"
  sensitive   = true
}

variable "multi_az" {
  type        = bool
  description = "Enable Multi-AZ deployment"
  default     = false
}

variable "private_subnets" {
  type        = list(string)
  description = "Private subnet IDs for DB subnet group"
}

variable "kms_key_arn" {
  type        = string
  description = "KMS key ARN for storage encryption"
}

variable "vpc_security_group_ids" {
  type        = list(string)
  description = "VPC security group IDs for database access"
}