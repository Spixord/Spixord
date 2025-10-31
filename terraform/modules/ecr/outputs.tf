output "repository_url" {
  value       = aws_ecr_repository.main.repository_url
  description = "Full ECR repository URL"
}

output "repository_arn" {
  value       = aws_ecr_repository.main.arn
  description = "ECR repository ARN"
}
