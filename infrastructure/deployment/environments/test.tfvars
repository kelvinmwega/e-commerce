# =============================================================================
# TEST ENVIRONMENT CONFIGURATION
# =============================================================================

environment = "test"
aws_region  = "us-east-1"

# Networking
vpc_cidr                   = "10.0.0.0/16"
enable_nat_gateway         = false # Cost savings for test
enable_mongodb_vpc_peering = false # Cost savings for test

# MongoDB Atlas
mongodb_atlas_project_id = "638a74d62ed2477a79dabaf3" # Replace with actual project ID
mongodb_cluster_tier     = "M0"                       # Free tier for testing (shared cluster)
mongodb_version          = "8.0"
mongodb_atlas_region     = "US_EAST_1"
mongodb_num_replicas     = 1
enable_mongodb_backup    = false # Backups not available for M0
enable_mongodb_pit       = false # PIT not available for M0

# Lambda - POC Configuration
lambda_runtime    = "nodejs20.x"
enable_lambda_dlq = false # Simplified error handling via CloudWatch Logs only

# API Gateway
api_throttle_burst_limit = 500
api_throttle_rate_limit  = 1000
cors_allow_origins       = ["*"] # Allow all for testing

# Storage
s3_versioning_enabled        = false # Cost savings for test
s3_lifecycle_noncurrent_days = 7
enable_cloudfront            = true # Required for product image delivery (S3 is private)
cloudfront_price_class       = "PriceClass_100"

# Security
enable_waf = false # Cost savings for test

# Observability
log_retention_days         = 3 # Shorter retention for test
enable_xray_tracing        = true
enable_cloudwatch_alarms   = false # Cost savings for test
alarm_email_endpoints      = []    # Add emails if needed
alarm_error_rate_threshold = 10

# Frontend ECS
enable_frontend_ecs             = true
frontend_cpu                    = 256 # 0.25 vCPU
frontend_memory                 = 512 # 512 MB
frontend_desired_count          = 1   # Single task for test
frontend_min_capacity           = 1
frontend_max_capacity           = 2
enable_frontend_cloudfront      = false # Cost savings for test
frontend_cloudfront_price_class = "PriceClass_100"

# Secrets - MUST be provided via environment variables:
# TF_VAR_jwt_secret
# TF_VAR_mongodb_uri (optional - JSON format with host, username, password, database)
#   Example: '{"host":"cluster.mongodb.net","username":"user","password":"pass","database":"carparts"}'
#   If not provided, will be auto-generated from MongoDB Atlas module
# TF_VAR_mongodb_atlas_public_key
# TF_VAR_mongodb_atlas_private_key

# =============================================================================
# DNS / CUSTOM DOMAIN (test)
# =============================================================================
#
# Target URLs (test environment):
#   App: https://app.test.car-parts.thrivy.co.ke
#   API: https://api.test.car-parts.thrivy.co.ke
#
# Steps to activate:
#   1. Register "car-parts" project in thrivy-infrastructure (if not done):
#        cd thrivy-infrastructure/environments/production
#        # Add car-parts project for thrivy.co.ke and run: terraform apply
#   2. Get the ACM cert ARN:
#        terraform output -json | jq '.project.value["car-parts"].regional_certificate_arn'
#   3. Fill in the ARNs below and set enable_custom_domain = true
#   4. Run terraform apply (deploy workflow)
#   5. Get CNAME values: terraform output -json cpanel_cname_records
#   6. Add those CNAMEs manually in CPanel Zone Editor
# =============================================================================

enable_custom_domain = false   # Set true once ACM ARNs are filled in
dns_mode             = "cname" # thrivy.co.ke is CPanel-managed (not Route 53)
dns_domain_name      = "thrivy.co.ke"
dns_project_name     = "car-parts"
# dns_zone_id                  = ""  # Not needed for cname mode
# api_acm_certificate_arn      = ""  # Regional cert ARN from thrivy-infrastructure output
# frontend_acm_certificate_arn = ""  # Regional cert ARN from thrivy-infrastructure output
