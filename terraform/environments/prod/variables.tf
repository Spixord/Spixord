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
  description = "Domain name (e.g., spixord.com)"
}

variable "instance_type" {
  type        = string
  description = "EC2 instance type"
  default     = "t3.small"
}

variable "vpc_cidr_block" {
  type        = string
  description = "VPC CIDR block"
  default     = "10.10.0.0/16"
}

variable "allowed_ssh_cidr" {
  type        = string
  description = "CIDR block allowed for SSH (restrict in production)"
}

variable "db_allocated_storage" {
  type        = number
  description = "Database allocated storage in GB"
  default     = 20
}

variable "db_multi_az" {
  type        = bool
  description = "Enable Multi-AZ for RDS"
  default     = false
}

variable "s3_compose_bucket" {
  type        = string
  description = "S3 bucket containing docker-compose.prod.yaml"
}

variable "s3_compose_key" {
  type        = string
  description = "S3 object key for docker-compose.prod.yaml"
}

# ============================================================================
# Existing Resources - ARNs to be provided via tfvars
# ============================================================================

variable "kms_key_arn" {
  type        = string
  description = "ARN of existing KMS key for encryption"
}

variable "kms_key_id" {
  type        = string
  description = "ID of existing KMS key"
}

variable "acm_certificate_arn" {
  type        = string
  description = "ARN of existing ACM certificate (us-east-1)"
}

variable "secrets_manager_arn" {
  type        = string
  description = "ARN of existing Secrets Manager secret"
}

variable "secrets_manager_name" {
  type        = string
  description = "Name of existing Secrets Manager secret"
}

variable "create_root_domain_record" {
  type        = bool
  description = "Whether to create Route53 record for root domain"
  default     = false
}

variable "tags" {
  type        = map(string)
  description = "Additional tags for all resources"
  default     = {}
}

variable "mgmt_route53_role_arn" {
  type        = string
  description = "ARN of the management-account role Terraform will assume to manage Route53"
  default     = ""  # set in tfvars
}
