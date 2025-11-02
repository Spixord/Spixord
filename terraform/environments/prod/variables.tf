variable "app_name" {
  type        = string
  description = "Application name"
  default     = "spixord"
}

variable "environment" {
  type        = string
  description = "Environment name"
  default     = "prod"
}

variable "aws_region" {
  type        = string
  description = "AWS region"
  default     = "us-east-1"
}

variable "domain_name" {
  type        = string
  description = "Domain name"
}

variable "tags" {
  type        = map(string)
  description = "Additional tags for all resources"
  default     = {}
}

variable "vpc_cidr_block" {
  type        = string
  description = "CIDR block for the VPC"
  default     = "10.10.0.0/16"
}

variable "instance_type" {
  type        = string
  description = "EC2 instance type"
  default     = "t3.small"
}

variable "s3_compose_bucket" {
  type        = string
  description = "S3 bucket containing docker-compose.prod.yaml"
}

variable "s3_compose_key" {
  type        = string
  description = "S3 object key for docker-compose.prod.yaml"
}

variable "db_allocated_storage" {
  type        = number
  description = "Allocated storage in GB for RDS instance"
  default     = 20
}

variable "db_instance_class" {
  type        = string
  description = "RDS instance class (e.g., db.t3.micro, db.t3.small)"
  default     = "db.t3.micro"
}

variable "db_name" {
  type        = string
  description = "Database name"
  default     = "spixord_prod"
}

variable "db_multi_az" {
  type        = bool
  description = "Enable Multi-AZ deployment for RDS (higher availability, higher cost)"
  default     = false
}

variable "db_deletion_protection" {
  type        = bool
  description = "Enable deletion protection for RDS"
  default     = false
}

variable "db_backup_retention_period" {
  type        = number
  description = "Number of days to retain RDS backups"
  default     = 7
}

variable "db_backup_window" {
  type        = string
  description = "Preferred backup window (UTC)"
  default     = "03:00-04:00"
}

variable "db_maintenance_window" {
  type        = string
  description = "Preferred maintenance window (UTC)"
  default     = "sun:04:00-sun:05:00"
}

variable "db_performance_insights_enabled" {
  type        = bool
  description = "Enable Performance Insights for RDS monitoring"
  default     = false
}

variable "db_performance_insights_retention_period" {
  type        = number
  description = "Retention period (days) for Performance Insights data"
  default     = 0
}

variable "kms_key_arn" {
  type        = string
  description = "ARN of existing KMS key for encryption"
}

variable "kms_key_id" {
  type        = string
  description = "ID of existing KMS key"
}

variable "secrets_manager_arn" {
  type        = string
  description = "ARN of existing AWS Secrets Manager secret"
}

variable "secrets_manager_name" {
  type        = string
  description = "Name of existing AWS Secrets Manager secret"
}

variable "mgmt_route53_role_arn" {
  type        = string
  description = "ARN of the management-account IAM role assumed by Terraform to manage Route53 records"
  default     = ""
}
