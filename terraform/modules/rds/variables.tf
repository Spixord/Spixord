# ============================================================================
# General Configuration
# ============================================================================

variable "app_name" {
  type        = string
  description = "Application name (used for naming AWS resources)"
}

variable "environment" {
  type        = string
  description = "Deployment environment (e.g., dev, staging, prod)"
}

# ============================================================================
# RDS Configuration
# ============================================================================

variable "allocated_storage" {
  type        = number
  description = "Allocated storage in GB for the RDS instance"
  default     = 20
}

variable "db_instance_class" {
  type        = string
  description = "RDS instance class (e.g., db.t3.micro, db.t3.small)"
  default     = "db.t3.micro"
}

variable "db_name" {
  type        = string
  description = "Database name to create"
  default     = "spixord_prod"
}

variable "master_username" {
  type        = string
  description = "Master username for the RDS instance"
  default     = "postgres"
}

variable "master_password" {
  type        = string
  description = "Master password for the RDS instance"
  sensitive   = true
}

variable "multi_az" {
  type        = bool
  description = "Enable Multi-AZ deployment for RDS (increases cost)"
  default     = false
}

variable "deletion_protection" {
  type        = bool
  description = "Enable deletion protection to prevent accidental deletes"
  default     = false
}

# ============================================================================
# Networking
# ============================================================================

variable "private_subnets" {
  type        = list(string)
  description = "List of private subnet IDs for the RDS subnet group"
}

variable "vpc_security_group_ids" {
  type        = list(string)
  description = "List of security group IDs to attach to the RDS instance"
}

# ============================================================================
# Encryption
# ============================================================================

variable "kms_key_arn" {
  type        = string
  description = "KMS key ARN used for encrypting RDS storage"
}

# ============================================================================
# Backup & Maintenance
# ============================================================================

variable "backup_retention_period" {
  type        = number
  description = "Number of days to retain automatic backups"
  default     = 7
}

variable "backup_window" {
  type        = string
  description = "Preferred backup window in UTC (e.g., 03:00-04:00)"
  default     = "03:00-04:00"
}

variable "maintenance_window" {
  type        = string
  description = "Preferred maintenance window in UTC"
  default     = "sun:04:00-sun:05:00"
}

# ============================================================================
# Performance Insights
# ============================================================================

variable "performance_insights_enabled" {
  type        = bool
  description = "Enable Performance Insights for database monitoring"
  default     = false
}

variable "performance_insights_retention_period" {
  type        = number
  description = "Retention period (in days) for Performance Insights data"
  default     = 0
}
