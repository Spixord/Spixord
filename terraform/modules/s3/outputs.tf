output "s3_bucket_arn" {
  value = aws_s3_bucket.applications_gov_ids.arn
}

output "upload_dev_bucket_arn" {
  value = aws_s3_bucket.upload_dev.arn
}