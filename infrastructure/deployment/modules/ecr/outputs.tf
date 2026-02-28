output "repository_url" {
  description = "ECR repository URL for Docker push/pull"
  value       = aws_ecr_repository.frontend.repository_url
}

output "repository_arn" {
  description = "ECR repository ARN"
  value       = aws_ecr_repository.frontend.arn
}

output "repository_name" {
  description = "ECR repository name"
  value       = aws_ecr_repository.frontend.name
}
