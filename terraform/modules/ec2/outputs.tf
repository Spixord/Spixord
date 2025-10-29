output "instance_id" { value = aws_instance.main.id }
output "public_ip"    { value = aws_instance.main.public_ip }
output "private_ip"   { value = aws_instance.main.private_ip }
output "security_group_id" { value = aws_security_group.main.id }
output "alb_dns_name" { value = aws_lb.alb.dns_name }