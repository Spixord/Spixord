variable "app_name" { type = string }
variable "environment" { type = string }
variable "allocated_storage" { type = number default = 20 }
variable "master_username" { type = string default = "postgres" }
variable "master_password" { type = string sensitive = true }
variable "multi_az" { type = bool default = false }
variable "vpc_id" { type = string default = null }
variable "private_subnets" { type = list(string) default = [] }
variable "publicly_accessible" { type = bool default = false }
variable "kms_key_id" { type = string default = null }