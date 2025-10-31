variable "app_name" {
  type        = string
  description = "Application name"
}

variable "environment" {
  type        = string
  description = "Environment name"
}

variable "aws_region" {
  type        = string
  description = "AWS region"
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

variable "vpc_id" {
  type        = string
  description = "VPC ID"
}

variable "public_subnets" {
  type        = list(string)
  description = "Public subnet IDs"
}

variable "docker_registry_url" {
  type        = string
  description = "ECR registry URL"
}

variable "s3_frontend_bucket" {
  type        = string
  description = "S3 bucket for frontend assets"
}

variable "allowed_ssh_cidr" {
  type        = string
  description = "CIDR block allowed for SSH"
}

variable "certificate_arn" {
  type        = string
  description = "ACM certificate ARN"
  default     = null
}

variable "kms_key_arn" {
  type        = string
  description = "KMS key ARN for encryption"
}

variable "secrets_name" {
  type        = string
  description = "Secrets Manager secret name"
}

variable "s3_compose_bucket" {
  type        = string
  description = "S3 bucket containing docker-compose file"
}

variable "s3_compose_key" {
  type        = string
  description = "S3 key for docker-compose file"
}