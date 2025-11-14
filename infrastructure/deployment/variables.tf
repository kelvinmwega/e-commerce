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
# TAGS
# =============================================================================

variable "additional_tags" {
  description = "Additional tags to apply to all resources"
  type        = map(string)
  default     = {}
}
