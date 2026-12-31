output "endpoint" {
  value       = aws_db_instance.main.endpoint
  description = "RDS endpoint (host:port)"
  sensitive   = true
}

output "address" {
  value       = aws_db_instance.main.address
  description = "RDS hostname only"
  sensitive   = true
}

output "port" {
  value       = aws_db_instance.main.port
  description = "RDS port"
}

output "db_name" {
  value       = aws_db_instance.main.db_name
  description = "Database name"
}

output "username" {
  value       = aws_db_instance.main.username
  description = "Master username"
}

output "rds_instance_id" {
  value       = aws_db_instance.main.id
  description = "RDS instance identifier"
}
