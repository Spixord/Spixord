variable "app_name" { type = string }
variable "db_instance_class" { type = string }
variable "db_name" { type = string }
variable "master_username" { type = string }
variable "master_password" {
  type      = string
  sensitive = true
  ephemeral = true
}
variable "password_version" { type = number }
variable "private_subnets" { type = list(string) }
variable "vpc_security_group_ids" { type = list(string) }
variable "kms_key_arn" { type = string }
