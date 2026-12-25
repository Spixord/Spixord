variable "table_name" {
  description = "DynamoDB table name"
  type        = string
}

variable "hash_key" {
  description = "Primary (hash) key name"
  type        = string
}

variable "range_key" {
  description = "Optional primary range (sort) key name (empty string if none)"
  type        = string
  default     = ""
}

variable "attributes" {
  description = <<EOF
List of attribute definitions required by the table and indexes.
Each item: { name = string, type = string } where type is one of "S","N","B".
EOF
  type = list(object({
    name = string
    type = string
  }))
  default = []
}

variable "global_secondary_indexes" {
  description = <<EOF
List of GSIs. Each item: {
  name = string,
  hash_key = string,
  range_key = optional(string, ""),
  projection_type = optional(string, "ALL")
}
EOF
  type = list(object({
    name            = string
    hash_key        = string
    range_key       = optional(string, "")
    projection_type = optional(string, "ALL")
  }))
  default = []
}

variable "billing_mode" {
  description = "Billing mode - PAY_PER_REQUEST or PROVISIONED"
  type        = string
  default     = "PAY_PER_REQUEST"
}

variable "read_capacity" {
  description = "Read capacity units when PROVISIONED selected"
  type        = number
  default     = 5
}

variable "write_capacity" {
  description = "Write capacity units when PROVISIONED selected"
  type        = number
  default     = 5
}

variable "point_in_time_recovery" {
  description = "Enable PITR (point-in-time recovery)"
  type        = bool
  default     = true
}

variable "ttl_attribute" {
  description = "TTL attribute name (empty string to disable)"
  type        = string
  default     = ""
}

variable "stream_enabled" {
  description = "Enable DynamoDB Streams"
  type        = bool
  default     = false
}

variable "stream_view_type" {
  description = "Stream view type (NEW_IMAGE, OLD_IMAGE, NEW_AND_OLD_IMAGES, KEYS_ONLY)"
  type        = string
  default     = "NEW_IMAGE"
}

variable "enable_sse" {
  description = "Enable server-side encryption (SSE-S3 or SSE-KMS if kms_key_arn provided)"
  type        = bool
  default     = true
}

variable "kms_key_arn" {
  description = "Optional KMS key ARN for SSE-KMS; leave empty to use SSE-S3"
  type        = string
  default     = ""
}

variable "deletion_protection" {
  type    = bool
  default = false
}

variable "tags" {
  description = "Tags applied to table"
  type        = map(string)
  default     = {}
}
