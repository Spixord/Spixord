variable "environment" { type = string }
variable "domain_name" { type = string }
variable "s3_bucket_id" { type = string }
variable "s3_bucket_regional_name" { type = string }
variable "origin_domain" { type = string } # ALB or origin domain
variable "enable_ssl" { type = bool default = true }
variable "acm_certificate_arn" { type = string default = null }