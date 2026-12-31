variable "aws_region" {
  type    = string
  default = "us-east-1" # CloudFront certificates must be here
}
variable "app_name" {
  type    = string
  default = "spixord"
}
variable "environment" {
  type    = string
  default = "prod"
}
variable "instance_type" {
  type    = string
  default = "t4g.large"
}
variable "db_instance_class" {
  type    = string
  default = "db.t4g.micro"
}
variable "db_name" {
  type    = string
  default = "spixord_prod"
}
variable "db_username" {
  type    = string
  default = "spixord_admin"
}
variable "db_password_version" {
  type    = number
  default = 1 # bump after changing the password in Secrets Manager
}
variable "domain_name" { type = string }
variable "kms_key_arn" { type = string }
variable "secrets_manager_arn" { type = string }
variable "mgmt_route53_role_arn" { type = string }
variable "deploy_bucket" { type = string }
variable "alert_email" { type = string }
variable "origin_verify_secret" {
  type      = string
  sensitive = true
}
