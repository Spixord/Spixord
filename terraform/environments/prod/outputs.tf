output "domain_name" {
  value       = "https://api.${var.domain_name}"
  description = "Production API endpoint"
}

output "ec2_instance_id" {
  value       = module.ec2.instance_id
  description = "EC2 instance ID (internal reference only)"
}

output "db_endpoint" {
  value       = module.rds.endpoint
  sensitive   = true
  description = "RDS endpoint"
}

output "db_address" {
  value       = module.rds.address
  sensitive   = true
  description = "RDS address (hostname only)"
}

output "s3_frontend_bucket" {
  value       = module.s3_frontend.bucket_id
  description = "Frontend S3 bucket"
}

output "s3_assets_bucket" {
  value       = module.s3_assets.bucket_id
  description = "Assets S3 bucket"
}