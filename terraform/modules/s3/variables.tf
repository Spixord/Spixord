variable "app_name" {
  type        = string
  description = "Application name"
}

variable "environment" {
  type        = string
  description = "Environment name"
}

variable "bucket_name" {
  type        = string
  description = "S3 bucket name (must be globally unique)"
}

variable "enable_versioning" {
  type        = bool
  description = "Enable versioning on bucket"
  default     = true
}

variable "block_public" {
  type        = bool
  description = "Block all public access"
  default     = true
}

variable "server_side_encryption" {
  type        = string
  description = "Server-side encryption type (AES256 or aws:kms)"
  default     = "AES256"
}

variable "kms_key_id" {
  type        = string
  description = "KMS key ID (required if server_side_encryption is aws:kms)"
  default     = null
}

variable "cors_rules" {
  type        = list(any)
  description = "CORS rules configuration"
  default     = []
}

variable "enforce_tls" {
  type    = bool
  default = false
}

variable "noncurrent_version_days" {
  type    = number
  default = 30
}