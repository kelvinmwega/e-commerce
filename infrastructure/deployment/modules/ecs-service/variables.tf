variable "project_name" {
  description = "Project name used for resource naming"
  type        = string
}

variable "environment" {
  description = "Deployment environment (test, prod)"
  type        = string
}

variable "aws_region" {
  description = "AWS region for CloudWatch log group"
  type        = string
}

variable "vpc_id" {
  description = "VPC ID for security group"
  type        = string
}

variable "ecs_cluster_id" {
  description = "ECS cluster ID to deploy the service into"
  type        = string
}

variable "ecs_cluster_name" {
  description = "ECS cluster name (used for auto-scaling resource ID)"
  type        = string
}

variable "ecr_repository_url" {
  description = "ECR repository URL for the frontend image"
  type        = string
}

variable "image_tag" {
  description = "Docker image tag to deploy"
  type        = string
  default     = "latest"
}

variable "cpu" {
  description = "Fargate task CPU units (256, 512, 1024, 2048, 4096)"
  type        = number
  default     = 256
}

variable "memory" {
  description = "Fargate task memory in MB"
  type        = number
  default     = 512
}

variable "desired_count" {
  description = "Number of ECS tasks to run"
  type        = number
  default     = 2
}

variable "min_capacity" {
  description = "Minimum number of tasks for auto-scaling"
  type        = number
  default     = 1
}

variable "max_capacity" {
  description = "Maximum number of tasks for auto-scaling"
  type        = number
  default     = 10
}

variable "subnet_ids" {
  description = "Subnet IDs for ECS tasks (public subnets when no NAT gateway, private subnets otherwise)"
  type        = list(string)
}

variable "assign_public_ip" {
  description = "Assign a public IP to ECS tasks (required when using public subnets without a NAT gateway)"
  type        = bool
  default     = false
}

variable "target_group_arn" {
  description = "ALB target group ARN for service registration"
  type        = string
}

variable "alb_security_group_id" {
  description = "ALB security group ID (ECS tasks allow ingress from this)"
  type        = string
}

variable "api_url" {
  description = "Backend API URL passed to the frontend container"
  type        = string
}

variable "frontend_url" {
  description = "Frontend URL for NEXTAUTH_URL (e.g., https://app.carparts.example.com)"
  type        = string
  default     = "http://localhost:3000"
}

variable "secrets" {
  description = "ECS task secrets from Secrets Manager or SSM"
  type = list(object({
    name      = string
    valueFrom = string
  }))
  default = []
}

variable "secrets_arns" {
  description = "ARNs of Secrets Manager secrets the task execution role can access"
  type        = list(string)
  default     = ["*"]
}

variable "kms_secrets_key_arn" {
  description = "ARN of the KMS key used to encrypt Secrets Manager secrets (required for CMK-encrypted secrets)"
  type        = string
  default     = ""
}

variable "enable_ecs_exec" {
  description = "Enable ECS Exec for debugging (ssh into containers)"
  type        = bool
  default     = false
}

variable "log_retention_days" {
  description = "CloudWatch log retention in days"
  type        = number
  default     = 7
}

variable "tags" {
  description = "Tags to apply to all resources"
  type        = map(string)
  default     = {}
}
