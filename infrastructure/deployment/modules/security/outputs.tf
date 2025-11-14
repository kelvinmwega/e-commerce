output "kms_secrets_key_id" {
  description = "KMS key ID for Secrets Manager"
  value       = aws_kms_key.secrets.id
}

output "kms_secrets_key_arn" {
  description = "KMS key ARN for Secrets Manager"
  value       = aws_kms_key.secrets.arn
}

output "kms_s3_key_id" {
  description = "KMS key ID for S3"
  value       = aws_kms_key.s3.id
}

output "kms_s3_key_arn" {
  description = "KMS key ARN for S3"
  value       = aws_kms_key.s3.arn
}

output "secret_arns" {
  description = "ARNs of Secrets Manager secrets"
  value = {
    for k, v in aws_secretsmanager_secret.this : k => v.arn
  }
}

output "secret_ids" {
  description = "IDs of Secrets Manager secrets"
  value = {
    for k, v in aws_secretsmanager_secret.this : k => v.id
  }
}

output "lambda_assume_role_policy" {
  description = "IAM assume role policy for Lambda"
  value       = data.aws_iam_policy_document.lambda_assume_role.json
}

output "lambda_logs_policy" {
  description = "IAM policy for Lambda CloudWatch Logs"
  value       = data.aws_iam_policy_document.lambda_logs.json
}

output "lambda_xray_policy" {
  description = "IAM policy for Lambda X-Ray tracing"
  value       = data.aws_iam_policy_document.lambda_xray.json
}

output "lambda_vpc_policy" {
  description = "IAM policy for Lambda VPC access"
  value       = data.aws_iam_policy_document.lambda_vpc.json
}

output "waf_web_acl_arn" {
  description = "ARN of WAF Web ACL"
  value       = var.enable_waf ? aws_wafv2_web_acl.api[0].arn : null
}

output "waf_web_acl_id" {
  description = "ID of WAF Web ACL"
  value       = var.enable_waf ? aws_wafv2_web_acl.api[0].id : null
}
