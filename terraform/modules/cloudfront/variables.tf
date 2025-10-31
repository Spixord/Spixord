variable "environment" {
  type        = string
  description = "Environment name"
}

variable "domain_name" {
  type        = string
  description = "Domain name for CloudFront"
}

variable "s3_bucket_id" {
  type        = string
  description = "S3 bucket name (for bucket policy)"
}

variable "s3_bucket_regional_name" {
  type        = string
  description = "S3 bucket regional domain name (for origin)"
}

variable "acm_certificate_arn" {
  type        = string
  description = "ACM certificate ARN (must be in us-east-1)"
}

variable "create_cdn_record" {
  type        = bool
  description = "Whether to create cdn.domain Route53 record"
  default     = false
}