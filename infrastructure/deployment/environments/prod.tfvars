# =============================================================================
# PRODUCTION ENVIRONMENT CONFIGURATION
# =============================================================================
# DEPLOYMENT PHASE: POC (Proof of Concept)
# - Using cost-optimized settings for initial validation
# - Free/minimal tier resources where possible
# - Security features enabled but simplified
# POST-POC: Scale up to production-grade resources (see inline comments)
# =============================================================================

# =============================================================================
# GENERAL CONFIGURATION
# =============================================================================

environment = "prod"
aws_region  = "us-east-1"

# =============================================================================
# NETWORKING
# =============================================================================

vpc_cidr           = "10.0.0.0/16"
enable_nat_gateway = false # POC: Disabled for cost savings (no private subnets needed without VPC peering)

# VPC Peering to MongoDB Atlas
enable_mongodb_vpc_peering = false # Not available for M0 free tier
# POST-POC: Enable for enhanced security with M10+ cluster
# mongodb_atlas_vpc_cidr = "192.168.0.0/16"

# =============================================================================
# MONGODB ATLAS
# =============================================================================

mongodb_atlas_project_id = "638a74d62ed2477a79dabaf3" # Replace with actual project ID

# POC Phase: M0 Free Tier (Shared Cluster)
# ⚠️ IMPORTANT: M0 clusters CANNOT be created via Terraform API
# You must manually create the cluster in MongoDB Atlas UI first, then import it:
# 1. Create M0 cluster named "carparts-prod" in MongoDB Atlas UI
# 2. Import: terraform import 'module.mongodb_atlas.mongodbatlas_cluster.main' '638a74d62ed2477a79dabaf3-carparts-prod'
# 3. Run terraform apply
#
# For paid accounts: Upgrade to M10+ for full Terraform automation + production features
mongodb_cluster_tier  = "M0"  # 512MB storage, shared resources
mongodb_version       = "8.0" # Stable production version
mongodb_atlas_region  = "US_EAST_1"
mongodb_num_replicas  = 1     # Single replica for M0
enable_mongodb_backup = false # Not available for M0
enable_mongodb_pit    = false # Point-in-time recovery not available for M0

# POST-POC: Production Tier Configuration
# Upgrade to paid tier after POC validation for production features:
# mongodb_cluster_tier     = "M10"     # Minimum production tier ($0.08/hr)
# mongodb_num_replicas     = 3         # Multi-region replica set
# enable_mongodb_backup    = true      # Automated daily backups
# enable_mongodb_pit       = true      # Point-in-time recovery
# enable_mongodb_vpc_peering = true    # Private network connectivity
#
# M10+ Benefits:
# - Dedicated resources (not shared with other tenants)
# - Auto-scaling storage (up to 16GB on M10)
# - Multi-region replica sets for high availability
# - Automated backups with 24-hour point-in-time recovery
# - Enhanced performance SLA
# - VPC peering support

# =============================================================================
# LAMBDA CONFIGURATION
# =============================================================================

lambda_runtime    = "nodejs20.x"
enable_lambda_dlq = false # POC: Simplified error handling (CloudWatch Logs only)

# POC Phase: Simplified Lambda Configuration
# - No reserved concurrency (uses account-level pool)
# - No provisioned concurrency (cold starts acceptable)
# - No DLQ (errors logged to CloudWatch only)
# - 128 MB memory per function (configured in main.tf)
#
# POST-POC Scaling Recommendations:
# - Enable DLQ for production error tracking
# - Monitor CloudWatch metrics (memory usage, duration, throttles)
# - Scale memory to 256-512 MB for high-traffic functions
# - Add provisioned concurrency for latency-sensitive endpoints
# - Consider function-level concurrency limits if needed

# =============================================================================
# API GATEWAY
# =============================================================================

# Throttling Configuration
api_throttle_burst_limit = 5000  # Maximum concurrent requests
api_throttle_rate_limit  = 10000 # Steady-state requests per second

# CORS Configuration
cors_allow_origins = ["*"] # POC: Allow all origins for testing
# POST-POC: Restrict to specific domains
# cors_allow_origins = [
#   "https://carparts.com",
#   "https://www.carparts.com",
#   "https://app.carparts.com"
# ]

# Custom Domain (Optional)
# Requires ACM certificate in us-east-1
# custom_domain_name  = "api.carparts.com"
# acm_certificate_arn = "arn:aws:acm:us-east-1:ACCOUNT_ID:certificate/CERT_ID"

# =============================================================================
# STORAGE (S3 + CloudFront)
# =============================================================================

# S3 Configuration
s3_versioning_enabled        = true # Keep previous versions of uploaded images
s3_lifecycle_noncurrent_days = 30   # Delete old versions after 30 days

# CloudFront CDN
enable_cloudfront      = true             # Enable CDN for global image delivery
cloudfront_price_class = "PriceClass_All" # Use all edge locations worldwide
# POST-POC: Restrict to specific regions for cost optimization
# cloudfront_price_class = "PriceClass_100" # US, Canada, Europe only

# CloudFront Custom Domain (Optional)
# cloudfront_custom_domain = "cdn.carparts.com"
# acm_certificate_arn      = "arn:aws:acm:us-east-1:ACCOUNT_ID:certificate/CERT_ID"

# =============================================================================
# SECURITY
# =============================================================================

# AWS WAF (Web Application Firewall)
enable_waf = true # POC: Enabled for basic protection against common attacks
# Includes: SQL injection, XSS, rate limiting, geo-blocking

# KMS Encryption
# Managed automatically by security module:
# - Secrets Manager: KMS-encrypted secrets
# - S3: Server-side encryption with KMS
# - CloudWatch Logs: Encrypted at rest

# IAM Policies
# Least-privilege access configured per Lambda:
# - auth: Secrets Manager (JWT + MongoDB)
# - users/categories: Secrets Manager (MongoDB only)
# - products: Secrets Manager (MongoDB) + S3 (full access to product images)
# - health: CloudWatch Logs only (no sensitive data access)

# =============================================================================
# OBSERVABILITY
# =============================================================================

# CloudWatch Logs
log_retention_days = 30 # Retain logs for compliance/debugging (30 days minimum recommended)

# AWS X-Ray Tracing
enable_xray_tracing = true # Distributed tracing for performance analysis

# CloudWatch Alarms
enable_cloudwatch_alarms   = false # POC: Disabled for cost savings
alarm_error_rate_threshold = 5     # Alert if error rate > 5%
alarm_email_endpoints      = []    # Add emails when enabling alarms
# POST-POC: Enable monitoring
# enable_cloudwatch_alarms = true
# alarm_email_endpoints = ["devops@carparts.com", "alerts@carparts.com"]

# =============================================================================
# FRONTEND ECS (Next.js on Fargate)
# =============================================================================

enable_frontend_ecs             = true
frontend_cpu                    = 512  # 0.5 vCPU
frontend_memory                 = 1024 # 1 GB
frontend_desired_count          = 2    # Multi-AZ for availability
frontend_min_capacity           = 2
frontend_max_capacity           = 10
enable_frontend_cloudfront      = true
frontend_cloudfront_price_class = "PriceClass_100" # US, Canada, Europe

# POST-POC: Add custom domain + ACM cert
# frontend_acm_certificate_arn = "arn:aws:acm:us-east-1:ACCOUNT:certificate/CERT_ID"
# frontend_domain_aliases      = ["app.carparts.example.com"]
# frontend_url                 = "https://app.carparts.example.com"

# Metrics to Monitor (POST-POC):
# - Lambda: Invocations, Errors, Duration, Throttles, Concurrent Executions
# - API Gateway: Request count, 4XX/5XX errors, Latency
# - MongoDB Atlas: Connection pool size, Query performance, Disk usage
# - S3: Request metrics, Bucket size, 4XX/5XX errors

# =============================================================================
# SECRETS MANAGEMENT
# =============================================================================
# All secrets MUST be provided via environment variables (never commit to Git)
#
# Required environment variables:
# - TF_VAR_jwt_secret              : JWT signing secret (use strong random string)
# - TF_VAR_mongodb_atlas_public_key : MongoDB Atlas API public key
# - TF_VAR_mongodb_atlas_private_key: MongoDB Atlas API private key
#
# Optional (auto-generated if not provided):
# - TF_VAR_mongodb_uri : MongoDB credentials JSON
#   Format: {"host":"cluster.mongodb.net","username":"user","password":"pass","database":"carparts"}
#   If omitted, will be auto-generated from MongoDB Atlas module
#
# Example setup:
# export TF_VAR_jwt_secret="$(openssl rand -base64 32)"
# export TF_VAR_mongodb_atlas_public_key="your-atlas-public-key"
# export TF_VAR_mongodb_atlas_private_key="your-atlas-private-key"
# =============================================================================

# =============================================================================
# TAGS
# =============================================================================
# Default tags applied to all resources (defined in main.tf):
# - Project: CarParts
# - Environment: prod
# - Repository: car-parts-e-commerce
#
# Additional custom tags can be added via additional_tags variable if needed
# =============================================================================

# =============================================================================
# COST OPTIMIZATION SUMMARY (POC Phase)
# =============================================================================
# Estimated monthly costs:
# - Lambda: ~$5-10 (128MB, no provisioned concurrency, 1M requests)
# - API Gateway: ~$3.50 (1M requests)
# - S3 + CloudFront: ~$5-15 (depends on storage + bandwidth)
# - MongoDB Atlas M0: FREE (512MB storage, shared cluster)
# - CloudWatch Logs: ~$1-2 (30-day retention)
# - Secrets Manager: ~$1 (2 secrets)
# - WAF: ~$5-10 (basic rules, 1M requests)
# - KMS: ~$1 (2 keys)
# - ECS Fargate: ~$30 (2 tasks × 0.5 vCPU × 1GB)
# - ALB: ~$20 (1 ALB + LCUs)
# - CloudFront (frontend): ~$10 (100GB transfer)
# - ECR: ~$1 (10GB storage)
# TOTAL POC COST: ~$85-110/month (with frontend ECS)
#
# POST-POC Production Costs (with M10 MongoDB + Provisioned Concurrency):
# - Lambda: ~$40-60 (provisioned concurrency + higher memory)
# - API Gateway: ~$10-20 (higher traffic)
# - S3 + CloudFront: ~$30-100 (more storage + bandwidth)
# - MongoDB Atlas M10: ~$57/month (dedicated cluster)
# - Other services: ~$10-20
# TOTAL PRODUCTION COST: ~$150-270/month (scales with traffic)
# =============================================================================

# =============================================================================
# DNS / CUSTOM DOMAIN (prod)
# =============================================================================
#
# Target URLs (prod environment):
#   App: https://app.car-parts.thrivy.co.ke
#   API: https://api.car-parts.thrivy.co.ke
#
# Same steps as test — just different ACM cert ARN (prod cert from
# thrivy-infrastructure if you have per-env certs, otherwise same cert).
# =============================================================================

enable_custom_domain = false # Set true once ACM ARNs are filled in
dns_mode             = "cname"
dns_domain_name      = "thrivy.co.ke"
dns_project_name     = "car-parts"
# dns_zone_id                  = ""
# api_acm_certificate_arn      = ""
# frontend_acm_certificate_arn = ""
