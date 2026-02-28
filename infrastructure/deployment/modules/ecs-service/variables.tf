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

variable "private_subnet_ids" {
  description = "Private subnet IDs for ECS tasks"
  type        = list(string)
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

variable "enable_ecs_exec" {
  description = "Enable ECS Exec for debugging (ssh into containers)"
  type        = bool
  default     = false
}

variable "deployment_strategy" {
  description = "ECS deployment strategy: ROLLING, BLUE_GREEN, LINEAR, or CANARY"
  type        = string
  default     = "ROLLING"
  validation {
    condition     = contains(["ROLLING", "BLUE_GREEN", "LINEAR", "CANARY"], var.deployment_strategy)
    error_message = "deployment_strategy must be one of: ROLLING, BLUE_GREEN, LINEAR, CANARY."
  }
}

variable "deployment_bake_time_minutes" {
  description = "Minutes to wait after full rollout before completing deployment (BLUE_GREEN, LINEAR, CANARY)"
  type        = number
  default     = 10
}

variable "canary_percent" {
  description = "Percentage of tasks to shift in the canary phase (CANARY strategy only)"
  type        = number
  default     = 10
}

variable "canary_bake_time_minutes" {
  description = "Minutes to observe the canary before proceeding to full rollout"
  type        = number
  default     = 5
}

variable "linear_step_percent" {
  description = "Percentage of tasks to shift per step (LINEAR strategy only)"
  type        = number
  default     = 25
}

variable "linear_step_bake_time_minutes" {
  description = "Minutes to bake between each linear step"
  type        = number
  default     = 5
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
