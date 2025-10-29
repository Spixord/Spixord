variable "environment" {
  type        = string
  description = "Environment name (e.g. dev, staging, prod)"
}

variable "aws_region" {
  type        = string
  description = "AWS region for all resources"
}

variable "app_name" {
  type        = string
  description = "Base name of the application"
}

variable "allowed_ssh_cidr" {
  type        = string
  description = "CIDR range allowed for SSH access (restrict tightly in prod)"
}

variable "instance_type" {
  type        = string
  description = "EC2 instance type for backend"
}

variable "db_allocated_storage" {
  type        = number
  description = "RDS allocated storage in GiB"
}

variable "domain_name" {
  type        = string
  description = "Primary domain name used for CloudFront and SSL"
}

variable "enable_https" {
  type        = bool
  description = "Enable HTTPS via ACM and CloudFront"
}

variable "acm_certificate_arn" {
  type        = string
  description = "ACM certificate ARN (required if enable_https = true)"
  default     = ""
}

variable "tags" {
  type        = map(string)
  description = "Common tags to apply to all resources"
  default     = {}
}

variable "assume_role_arn" {
  type        = string
  description = "Optional AWS role ARN to assume in CI/CD"
  default     = ""
}
