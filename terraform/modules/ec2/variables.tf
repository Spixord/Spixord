variable "app_name" { type = string }
variable "environment" { type = string }
variable "instance_type" { type = string }
variable "domain_name" { type = string }
variable "db_endpoint" { type = string }
variable "db_password" { type = string, sensitive = true }
variable "docker_registry_url" { type = string }
variable "auth_backend_url" { type = string }
variable "frontend_url" { type = string }
variable "vpc_id" { type = string }
variable "public_subnets" { type = list(string) }
variable "private_subnets" { type = list(string) }
variable "allowed_ssh_cidr" { type = string default = "0.0.0.0/0" }
variable "s3_frontend_bucket" { type = string default = "" }
variable "kms_key_id" { type = string default = null }