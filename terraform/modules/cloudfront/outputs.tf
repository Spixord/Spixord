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