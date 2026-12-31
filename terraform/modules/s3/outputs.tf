output "bucket_id" {
  value       = aws_s3_bucket.main.id
  description = "S3 bucket name"
}

output "bucket_regional_domain_name" {
  value       = aws_s3_bucket.main.bucket_regional_domain_name
  description = "S3 bucket regional domain name"
}

output "bucket_arn" {
  value       = aws_s3_bucket.main.arn
  description = "S3 bucket ARN"
}
