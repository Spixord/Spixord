output "domain_name" {
  value       = "https://api.${var.domain_name}"
  description = "Production API endpoint"
}

output "ec2_instance_id" {
  value       = module.ec2.instance_id
  description = "EC2 instance ID (internal reference only)"
}

output "ec2_public_ip" {
  value       = module.ec2.instance_public_ip
  description = "EC2 public IP address"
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

output "rds_instance_id" {
  value = module.rds.rds_instance_id
}