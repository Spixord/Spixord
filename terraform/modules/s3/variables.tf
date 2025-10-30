variable "app_name" { type = string }
variable "environment" { type = string }
variable "bucket_name" { type = string }
variable "enable_versioning" { type = bool default = false }
variable "block_public" { type = bool default = true }
variable "server_side_encryption" { type = string default = "AES256" }
variable "kms_key_id" { type = string default = null }
variable "cors_rules" { type = list(any) default = [] }
variable "restrict_to_cloudfront" { type = bool default = false } # if true, module will expect input cloudfront OAI canonical user id to restrict
