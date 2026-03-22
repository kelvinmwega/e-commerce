# =============================================================================
# GENERAL VARIABLES
# =============================================================================

variable "environment" {
  description = "Environment name (test, prod)"
  type        = string
  validation {
    condition     = contains(["test", "prod"], var.environment)
    error_message = "Environment must be either 'test' or 'prod'."
  }
}

variable "aws_region" {
  description = "AWS region for resource deployment"
  type        = string
  default     = "us-east-1"
}

variable "project_name" {
  description = "Project name for resource naming"
  type        = string
  default     = "carparts"
}

# =============================================================================
# NETWORKING VARIABLES
# =============================================================================

variable "vpc_cidr" {
  description = "CIDR block for VPC"
  type        = string
  default     = "10.0.0.0/16"
}

variable "enable_nat_gateway" {
  description = "Enable NAT Gateway for private subnets (POC: disabled, POST-POC: enable for VPC peering)"
  type        = bool
  default     = false
}

variable "enable_mongodb_vpc_peering" {
  description = "Enable VPC peering to MongoDB Atlas (POC: disabled, POST-POC: enable for M10+ clusters)"
  type        = bool
  default     = false
}

variable "mongodb_atlas_vpc_cidr" {
  description = "CIDR block for MongoDB Atlas VPC (only used if VPC peering enabled)"
  type        = string
  default     = "192.168.0.0/16"
}

variable "mongodb_atlas_region" {
  description = "MongoDB Atlas region (AWS region format)"
  type        = string
  default     = "US_EAST_1"
}

# =============================================================================
# SECURITY & SECRETS VARIABLES
# =============================================================================

variable "jwt_secret" {
  description = "JWT signing secret (use TF_VAR_jwt_secret env var)"
  type        = string
  sensitive   = true
}

variable "nextauth_secret" {
  description = "NextAuth.js secret for JWT encryption (use TF_VAR_nextauth_secret env var). Generate with: openssl rand -base64 32"
  type        = string
  sensitive   = true
}

variable "mongodb_uri" {
  description = "MongoDB credentials as JSON string: {\"host\":\"...\",\"username\":\"...\",\"password\":\"...\",\"database\":\"carparts\"} (use TF_VAR_mongodb_uri env var or will be auto-generated from Atlas module)"
  type        = string
  sensitive   = true
  default     = ""
}

variable "mongodb_atlas_public_key" {
  description = "MongoDB Atlas API public key"
  type        = string
  sensitive   = true
}

variable "mongodb_atlas_private_key" {
  description = "MongoDB Atlas API private key"
  type        = string
  sensitive   = true
}

variable "enable_waf" {
  description = "Enable AWS WAF for API Gateway"
  type        = bool
  default     = false
}

# =============================================================================
# MONGODB ATLAS VARIABLES
# =============================================================================

variable "mongodb_atlas_project_id" {
  description = "MongoDB Atlas project ID"
  type        = string
}

variable "mongodb_cluster_tier" {
  description = "MongoDB Atlas cluster tier (M0 for free, M10+ for production)"
  type        = string
  default     = "M10"
}

variable "mongodb_version" {
  description = "MongoDB version"
  type        = string
  default     = "8.0"
}

variable "mongodb_num_replicas" {
  description = "Number of MongoDB replica set members (1 for test, 3 for prod)"
  type        = number
  default     = 1
}

variable "enable_mongodb_backup" {
  description = "Enable automated backups for MongoDB Atlas"
  type        = bool
  default     = false
}

variable "enable_mongodb_pit" {
  description = "Enable point-in-time recovery for MongoDB Atlas"
  type        = bool
  default     = false
}

# =============================================================================
# LAMBDA VARIABLES
# =============================================================================

variable "lambda_runtime" {
  description = "Lambda runtime version"
  type        = string
  default     = "nodejs20.x"
}

variable "enable_lambda_dlq" {
  description = "Enable Dead Letter Queue for Lambda functions (POC: disabled for simplicity)"
  type        = bool
  default     = false
}

# =============================================================================
# API GATEWAY VARIABLES
# =============================================================================

variable "api_throttle_burst_limit" {
  description = "API Gateway throttle burst limit"
  type        = number
  default     = 500
}

variable "api_throttle_rate_limit" {
  description = "API Gateway throttle rate limit (requests per second)"
  type        = number
  default     = 1000
}

variable "cors_allow_origins" {
  description = "CORS allowed origins"
  type        = list(string)
  default     = ["*"]
}

variable "custom_domain_name" {
  description = "Custom domain name for API Gateway (optional)"
  type        = string
  default     = ""
}

variable "acm_certificate_arn" {
  description = "ACM certificate ARN for custom domain (required if custom_domain_name is set)"
  type        = string
  default     = ""
}

# =============================================================================
# STORAGE VARIABLES
# =============================================================================

variable "s3_versioning_enabled" {
  description = "Enable versioning for S3 bucket"
  type        = bool
  default     = true
}

variable "s3_lifecycle_noncurrent_days" {
  description = "Days to keep noncurrent S3 object versions"
  type        = number
  default     = 30
}

# =============================================================================
# CLOUDFRONT VARIABLES
# =============================================================================

variable "enable_cloudfront" {
  description = "Enable CloudFront CDN for S3 static assets"
  type        = bool
  default     = true
}

variable "cloudfront_price_class" {
  description = "CloudFront price class (PriceClass_100, PriceClass_200, PriceClass_All)"
  type        = string
  default     = "PriceClass_100"
}

variable "cloudfront_custom_domain" {
  description = "Custom domain for CloudFront distribution (optional)"
  type        = string
  default     = ""
}

# =============================================================================
# OBSERVABILITY VARIABLES
# =============================================================================

variable "log_retention_days" {
  description = "CloudWatch Logs retention period in days"
  type        = number
  default     = 7
}

variable "enable_xray_tracing" {
  description = "Enable AWS X-Ray tracing"
  type        = bool
  default     = true
}

variable "enable_cloudwatch_alarms" {
  description = "Enable CloudWatch alarms for monitoring"
  type        = bool
  default     = false
}

variable "alarm_email_endpoints" {
  description = "Email addresses for CloudWatch alarm notifications"
  type        = list(string)
  default     = []
}

variable "alarm_error_rate_threshold" {
  description = "Error rate threshold percentage for CloudWatch alarms"
  type        = number
  default     = 10
}

variable "alarm_slack_webhook_url" {
  description = "Slack webhook URL for alarm notifications"
  type        = string
  default     = ""
  sensitive   = true
}

# =============================================================================
# FRONTEND ECS VARIABLES
# =============================================================================

variable "enable_frontend_ecs" {
  description = "Enable frontend ECS Fargate infrastructure (ECR, ECS, ALB)"
  type        = bool
  default     = false
}

variable "frontend_cpu" {
  description = "Fargate task CPU units (256, 512, 1024, 2048, 4096)"
  type        = number
  default     = 256
}

variable "frontend_memory" {
  description = "Fargate task memory in MB"
  type        = number
  default     = 512
}

variable "frontend_desired_count" {
  description = "Number of ECS tasks to run"
  type        = number
  default     = 2
}

variable "frontend_min_capacity" {
  description = "Minimum number of tasks for auto-scaling"
  type        = number
  default     = 1
}

variable "frontend_max_capacity" {
  description = "Maximum number of tasks for auto-scaling"
  type        = number
  default     = 10
}

variable "frontend_image_tag" {
  description = "Docker image tag to deploy"
  type        = string
  default     = "latest"
}

variable "frontend_url" {
  description = "Frontend URL for NEXTAUTH_URL (e.g., https://app.carparts.example.com). Leave empty to auto-derive from ALB DNS."
  type        = string
  default     = ""
}

variable "frontend_acm_certificate_arn" {
  description = "ACM certificate ARN for frontend ALB/CloudFront HTTPS. Empty for HTTP only."
  type        = string
  default     = ""
}

variable "frontend_domain_aliases" {
  description = "Custom domain aliases for the frontend CloudFront distribution"
  type        = list(string)
  default     = []
}

variable "enable_frontend_cloudfront" {
  description = "Enable CloudFront CDN in front of the frontend ALB"
  type        = bool
  default     = false
}

variable "frontend_cloudfront_price_class" {
  description = "CloudFront price class for frontend (PriceClass_100, PriceClass_200, PriceClass_All)"
  type        = string
  default     = "PriceClass_100"
}

# =============================================================================
# TAGS
# =============================================================================

variable "additional_tags" {
  description = "Additional tags to apply to all resources"
  type        = map(string)
  default     = {}
}

# =============================================================================
# DNS / CUSTOM DOMAIN VARIABLES
# =============================================================================

variable "enable_custom_domain" {
  description = <<-EOT
    Enable custom domain names for API Gateway and frontend.
    Requires: custom_domain_name, api_acm_certificate_arn, and
    either dns_zone_id (full mode) or manual CPanel setup (cname mode).
  EOT
  type        = bool
  default     = false
}

variable "dns_zone_id" {
  description = <<-EOT
    Route 53 hosted zone ID for the domain.
    Only required when dns_mode = "full".
    Find it in the thrivy-infrastructure Terraform outputs.
  EOT
  type        = string
  default     = ""
}

variable "dns_mode" {
  description = <<-EOT
    DNS delegation strategy:
      "full"  — Route 53 is authoritative. Alias records created automatically.
      "cname" — CPanel is authoritative. Outputs CNAME values for manual setup.
    Must match the domain config in thrivy-infrastructure.
  EOT
  type        = string
  default     = "cname"
}

variable "api_acm_certificate_arn" {
  description = <<-EOT
    ACM certificate ARN for the API custom domain.
    Must cover api.<project>.<domain> and be a REGIONAL cert in the same
    region as API Gateway.
    Obtain from: thrivy-infrastructure → project outputs → regional_certificate_arn
  EOT
  type        = string
  default     = ""
}

variable "dns_domain_name" {
  description = <<-EOT
    Root domain for custom DNS (e.g. "thrivy.co.ke").
    Used by the dns module to build subdomains:
      prod:  api.car-parts.thrivy.co.ke
      test:  api.test.car-parts.thrivy.co.ke
    Separate from custom_domain_name (API Gateway legacy var).
    Required when enable_custom_domain = true.
  EOT
  type        = string
  default     = ""
}

variable "dns_project_name" {
  description = <<-EOT
    Project name used in DNS subdomains (e.g. "car-parts").
    Defaults to project_name variable. Override here if the DNS-friendly
    name differs (e.g. project_name="carparts", dns_project_name="car-parts").
  EOT
  type        = string
  default     = ""
}
