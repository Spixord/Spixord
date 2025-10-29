variable "environment" {
  type        = string
  description = "Environment name (dev|prod)"
}

variable "aws_region" {
  type        = string
  description = "AWS region"
  default     = "us-east-1"
}

variable "app_name" {
  type        = string
  description = "Application name"
  default     = "spixord"
}

variable "instance_type" {
  type        = string
  description = "EC2 instance type"
  default     = "t3.small"
}

variable "domain_name" {
  type        = string
  description = "Domain name"
}

variable "enable_https" {
  type        = bool
  description = "Enable HTTPS (CloudFront + ACM)"
  default     = true
}

variable "db_allocated_storage" {
  type        = number
  description = "DB allocated storage (GB)"
  default     = 20
}

variable "tags" {
  type        = map(string)
  description = "Additional tags"
  default     = {}
}

variable "allowed_ssh_cidr" {
  type        = string
  description = "CIDR allowed for SSH (restrict in prod)"
  default     = "0.0.0.0/0"
}

variable "assume_role_arn" {
  type        = string
  description = "Optional role ARN to assume (CI)"
  default     = ""
}
