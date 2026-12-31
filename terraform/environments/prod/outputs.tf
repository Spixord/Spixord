output "ec2_instance_id" { value = module.ec2.instance_id }
output "distribution_id" { value = aws_cloudfront_distribution.web.id }
output "frontend_bucket" { value = module.s3_frontend.bucket_id }
output "db_address" {
  value     = module.rds.address
  sensitive = true
}
