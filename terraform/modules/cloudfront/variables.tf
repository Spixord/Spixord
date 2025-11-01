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

variable "api_origin_domain_name" {
  type        = string
  description = "Optional: API origin domain name (EC2 public DNS or IP). If empty, API distribution is not created."
  default     = ""
}

variable "api_origin_protocol" {
  type        = string
  description = "Protocol CloudFront uses to contact API origin: 'http' or 'https'"
  default     = "http"
}

variable "create_api_cdn" {
  type        = bool
  description = "Whether to create a CloudFront distribution that fronts the API origin"
  default     = false
}