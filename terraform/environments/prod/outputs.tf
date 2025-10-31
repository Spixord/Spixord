output "alb_dns_name" {
  value       = module.ec2.alb_dns_name
  description = "ALB DNS name"
}

output "api_endpoint" {
  value       = "https://api.${var.domain_name}"
  description = "API endpoint URL"
}

output "cdn_domain" {
  value       = module.cloudfront.domain_name
  description = "CloudFront CDN domain"
}

output "ec2_instance_id" {
  value       = module.ec2.instance_id
  description = "EC2 instance ID"
}

output "ec2_public_ip" {
  value       = module.ec2.instance_public_ip
  description = "EC2 public IP"
}

output "db_endpoint" {
  value       = module.db.endpoint
  sensitive   = true
  description = "RDS endpoint"
}

output "db_address" {
  value       = module.db.address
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