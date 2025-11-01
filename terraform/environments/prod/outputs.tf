output "api_custom_domain" {
  value       = aws_apigatewayv2_domain_name.api_domain.domain_name
  description = "Custom API domain (api.<domain>)"
}

output "api_invoke_url" {
  value       = aws_apigatewayv2_api.http_api.api_endpoint
  description = "Default HTTP API invoke URL (no custom domain)"
}

output "ec2_public_ip" {
  value       = module.ec2.instance_public_ip
  description = "EC2 public IP"
}

output "ec2_instance_id" {
  value       = module.ec2.instance_id
  description = "EC2 instance ID"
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
