output "domain_name" {
  value       = aws_cloudfront_distribution.assets.domain_name
  description = "CloudFront distribution domain name"
}

output "distribution_id" {
  value       = aws_cloudfront_distribution.assets.id
  description = "CloudFront distribution ID"
}

output "hosted_zone_id" {
  value       = aws_cloudfront_distribution.assets.hosted_zone_id
  description = "CloudFront hosted zone ID (for Route53 alias)"
}

output "oai_canonical_user_id" {
  value       = aws_cloudfront_origin_access_identity.s3_oai.s3_canonical_user_id
  description = "OAI canonical user ID for S3 bucket policy"
}

output "api_domain_name" {
  value       = length(aws_cloudfront_distribution.api) > 0 ? aws_cloudfront_distribution.api[0].domain_name : ""
  description = "CloudFront domain for API (empty if create_api_cdn=false)"
}

output "api_distribution_id" {
  value       = length(aws_cloudfront_distribution.api) > 0 ? aws_cloudfront_distribution.api[0].id : ""
  description = "CloudFront distribution ID for API"
}

output "api_hosted_zone_id" {
  value       = length(aws_cloudfront_distribution.api) > 0 ? aws_cloudfront_distribution.api[0].hosted_zone_id : ""
  description = "CloudFront hosted zone ID for API"
}