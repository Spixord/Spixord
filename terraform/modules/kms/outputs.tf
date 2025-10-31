
output "kms_key_arn" {
  value = length(aws_kms_key.main) > 0 ? aws_kms_key.main[0].arn : null
}

output "kms_key_id" {
  value = length(aws_kms_key.main) > 0 ? aws_kms_key.main[0].key_id : null
}
