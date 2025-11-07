output "instance_id" {
  value       = aws_instance.main.id
  description = "EC2 instance ID"
}

output "instance_private_ip" {
  value       = aws_instance.main.private_ip
  description = "EC2 private IP"
}

output "instance_public_ip" {
  value       = aws_instance.main.public_ip
  description = "EC2 public IP"
}

output "instance_public_dns" {
  value       = aws_instance.main.public_dns
  description = "EC2 public DNS"
}

output "ec2_sg_id" {
  value       = aws_security_group.ec2_sg.id
  description = "EC2 security group ID"
}

output "rds_sg_id" {
  value       = aws_security_group.rds_sg.id
  description = "RDS security group ID"
}

output "instance_profile_arn" {
  value       = aws_iam_instance_profile.ec2_profile.arn
  description = "EC2 instance profile ARN"
}
