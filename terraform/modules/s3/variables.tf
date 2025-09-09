variable "bucket_name" {
  description = "Name of the S3 bucket to create"
  type        = string
}

variable "enable_versioning" {
  description = "Enable S3 versioning"
  type        = bool
  default     = true
}

variable "tags" {
  description = "Tags to apply to bucket"
  type        = map(string)
  default     = {}
}

variable "cors_rules" {
  description = "Optional CORS rules"
  type        = list(object({
    allowed_headers = list(string)
    allowed_methods = list(string)
    allowed_origins = list(string)
    expose_headers  = optional(list(string), [])
  }))
  default = []
}
