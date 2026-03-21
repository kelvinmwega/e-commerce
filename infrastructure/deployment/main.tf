# =============================================================================
# MAIN TERRAFORM CONFIGURATION
# Car Parts E-Commerce - Serverless Infrastructure
# =============================================================================

# Data Sources
data "aws_caller_identity" "current" {}
data "aws_region" "current" {}

# Local Variables
locals {
  project_name = var.project_name
  common_tags = merge(
    var.additional_tags,
    {
      Project     = "CarParts"
      Environment = var.environment
      Repository  = "car-parts-e-commerce"
    }
  )

  # Validate custom domain prerequisites at plan time.
  # Terraform will error with a clear message rather than creating broken resources.
  _dns_domain_required = var.enable_custom_domain && var.custom_domain_name == "" ? tobool(
    "enable_custom_domain = true requires custom_domain_name to be set."
  ) : true

  _dns_zone_required = var.enable_custom_domain && var.dns_mode == "full" && var.dns_zone_id == "" ? tobool(
    "dns_mode = \"full\" requires dns_zone_id to be set (Route 53 hosted zone ID from thrivy-infrastructure)."
  ) : true

  # Lambda function configurations
  lambda_functions = {
    auth = {
      name        = "auth"
      memory_size = 128
      timeout     = 10
      handler     = "index.handler"
    }
    users = {
      name        = "users"
      memory_size = 128
      timeout     = 10
      handler     = "index.handler"
    }
    products = {
      name        = "products"
      memory_size = 512
      timeout     = 30
      handler     = "index.handler"
    }
    categories = {
      name        = "categories"
      memory_size = 128
      timeout     = 10
      handler     = "index.handler"
    }
    health = {
      name        = "health"
      memory_size = 128
      timeout     = 5
      handler     = "index.handler"
    }
  }
}

# =============================================================================
# NETWORKING MODULE
# =============================================================================

module "networking" {
  source = "./modules/networking"

  project_name       = local.project_name
  environment        = var.environment
  aws_region         = var.aws_region
  vpc_cidr           = var.vpc_cidr
  availability_zones = ["${var.aws_region}a", "${var.aws_region}b"]

  enable_nat_gateway     = var.enable_nat_gateway
  enable_vpc_peering     = var.enable_mongodb_vpc_peering
  mongodb_atlas_vpc_cidr = var.mongodb_atlas_vpc_cidr

  tags = local.common_tags
}

# =============================================================================
# SECURITY MODULE
# =============================================================================

module "security" {
  source = "./modules/security"

  project_name = local.project_name
  environment  = var.environment
  aws_region   = var.aws_region

  # Secrets
  secrets = {
    jwt_secret = {
      description = "JWT signing secret for authentication"
      value       = var.jwt_secret
    }
    mongodb_uri = {
      description = "MongoDB Atlas credentials (JSON format)"
      value       = var.mongodb_uri != "" ? var.mongodb_uri : module.mongodb_atlas.credentials_json
    }
    nextauth_secret = {
      description = "NextAuth.js secret for JWT session encryption"
      value       = var.nextauth_secret
    }
  }

  # WAF Configuration
  enable_waf          = var.enable_waf
  rate_limit_per_5min = 10000
  blocked_countries   = [] # Add countries to block if needed

  tags = local.common_tags

  depends_on = [module.mongodb_atlas]
}

# =============================================================================
# MONGODB ATLAS MODULE
# =============================================================================

module "mongodb_atlas" {
  source = "./modules/mongodb-atlas"

  project_name             = local.project_name
  environment              = var.environment
  mongodb_atlas_project_id = var.mongodb_atlas_project_id
  cluster_tier             = var.mongodb_cluster_tier
  aws_region               = var.mongodb_atlas_region
  mongodb_version          = var.mongodb_version
  num_replicas             = var.mongodb_num_replicas
  backup_enabled           = var.enable_mongodb_backup
  pit_enabled              = var.enable_mongodb_pit

  ip_access_list = var.enable_mongodb_vpc_peering ? [] : ["0.0.0.0/0"]

  tags = local.common_tags
}

# =============================================================================
# STORAGE MODULE (S3 + CloudFront)
# =============================================================================

module "storage" {
  source = "./modules/storage"

  project_name              = local.project_name
  environment               = var.environment
  enable_versioning         = var.s3_versioning_enabled
  kms_key_id                = module.security.kms_s3_key_id
  lifecycle_noncurrent_days = var.s3_lifecycle_noncurrent_days
  cors_allowed_origins      = var.cors_allow_origins
  force_destroy             = var.environment != "prod"

  # CloudFront Configuration
  enable_cloudfront        = var.enable_cloudfront
  cloudfront_price_class   = var.cloudfront_price_class
  cloudfront_custom_domain = var.cloudfront_custom_domain
  acm_certificate_arn      = var.acm_certificate_arn

  tags = local.common_tags
}

# =============================================================================
# LAMBDA LAYER - Shared Dependencies
# =============================================================================

resource "aws_lambda_layer_version" "shared" {
  filename            = "${path.module}/../../apps/backend/dist/shared-layer.zip"
  layer_name          = "${local.project_name}-shared-${var.environment}"
  compatible_runtimes = [var.lambda_runtime]
  source_code_hash    = try(filebase64sha256("${path.module}/../../apps/backend/dist/shared-layer.zip"), null)

  description = "Shared dependencies: DB client, HTTP utils, logger, validation, JWT, S3 utils"
}

# =============================================================================
# LAMBDA AUTHORIZER
# =============================================================================
# TODO: Implement authorizer handler at src/lambdas/authorizer/handler.ts
# For now, using NONE authorization on all routes to unblock deployment

# module "lambda_authorizer" {
#   source = "./modules/lambda"
#
#   function_name = "${local.project_name}-authorizer-${var.environment}"
#   handler       = "index.handler"
#   runtime       = var.lambda_runtime
#   memory_size   = 128 # Minimum for POC - scale to 256+ MB post-POC based on CloudWatch metrics
#   timeout       = 5
#
#   # Built by GitHub Actions workflow
#   source_path = "${path.module}/../../apps/backend/dist/lambdas/authorizer.zip"
#
#   environment_variables = {
#     NODE_ENV       = var.environment
#     LOG_LEVEL      = var.environment == "prod" ? "info" : "debug"
#     JWT_SECRET_ARN = module.security.secret_arns["jwt_secret"]
#   }
#
#   layers = [aws_lambda_layer_version.shared.arn]
#
#   assume_role_policy = module.security.lambda_assume_role_policy
#
#   iam_policy_statements = [
#     {
#       effect = "Allow"
#       actions = [
#         "secretsmanager:GetSecretValue"
#       ]
#       resources = [module.security.secret_arns["jwt_secret"]]
#     },
#     {
#       effect = "Allow"
#       actions = [
#         "logs:CreateLogGroup",
#         "logs:CreateLogStream",
#         "logs:PutLogEvents"
#       ]
#       resources = ["arn:aws:logs:${var.aws_region}:${data.aws_caller_identity.current.account_id}:*"]
#     }
#   ]
#
#   enable_xray        = var.enable_xray_tracing
#   log_retention_days = var.log_retention_days
#   enable_vpc_config  = false
#
#   tags = local.common_tags
# }

# =============================================================================
# LAMBDA FUNCTIONS (One per module)
# =============================================================================

module "lambda_functions" {
  source   = "./modules/lambda"
  for_each = local.lambda_functions

  function_name = "${local.project_name}-${each.value.name}-${var.environment}"
  handler       = each.value.handler
  runtime       = var.lambda_runtime
  memory_size   = each.value.memory_size
  timeout       = each.value.timeout

  # Built by GitHub Actions workflow
  source_path = "${path.module}/../../apps/backend/dist/lambdas/${each.value.name}.zip"

  # Environment variables
  environment_variables = merge(
    {
      NODE_ENV                            = var.environment
      LOG_LEVEL                           = var.environment == "prod" ? "info" : "debug"
      MONGODB_URI_SECRET                  = module.security.secret_arns["mongodb_uri"]
      AWS_NODEJS_CONNECTION_REUSE_ENABLED = "1"
    },
    # Auth, users, products, and categories all need JWT secret for signing/verifying
    contains(["auth", "users", "products", "categories"], each.value.name) ? {
      JWT_SECRET_ARN = module.security.secret_arns["jwt_secret"]
      JWT_EXPIRATION = "7d"
    } : {},
    each.value.name == "products" ? {
      S3_BUCKET_NAME    = module.storage.s3_bucket_name
      S3_REGION         = var.aws_region
      CLOUDFRONT_DOMAIN = module.storage.cloudfront_domain_name
    } : {}
  )

  layers = [aws_lambda_layer_version.shared.arn]

  assume_role_policy = module.security.lambda_assume_role_policy

  iam_policy_statements = concat(
    [
      {
        effect = "Allow"
        actions = [
          "secretsmanager:GetSecretValue"
        ]
        resources = [
          module.security.secret_arns["mongodb_uri"]
        ]
      },
      {
        effect = "Allow"
        actions = [
          "kms:Decrypt",
          "kms:DescribeKey"
        ]
        resources = [module.security.kms_secrets_key_arn]
      },
      {
        effect = "Allow"
        actions = [
          "logs:CreateLogGroup",
          "logs:CreateLogStream",
          "logs:PutLogEvents"
        ]
        resources = ["arn:aws:logs:${var.aws_region}:${data.aws_caller_identity.current.account_id}:*"]
      },
      {
        effect = "Allow"
        actions = [
          "xray:PutTraceSegments",
          "xray:PutTelemetryRecords"
        ]
        resources = ["*"]
      }
    ],
    # Auth, users, products, categories - JWT secret access
    contains(["auth", "users", "products", "categories"], each.value.name) ? [{
      effect = "Allow"
      actions = [
        "secretsmanager:GetSecretValue"
      ]
      resources = [module.security.secret_arns["jwt_secret"]]
    }] : [],
    # Products Lambda - S3 access
    each.value.name == "products" ? [{
      effect = "Allow"
      actions = [
        "s3:PutObject",
        "s3:GetObject",
        "s3:DeleteObject",
        "s3:PutObjectAcl"
      ]
      resources = ["${module.storage.s3_bucket_arn}/*"]
    }] : []
  )

  # POC Configuration - Simplified settings
  enable_xray        = var.enable_xray_tracing
  log_retention_days = var.log_retention_days

  tags = local.common_tags
}

# =============================================================================
# API GATEWAY
# =============================================================================

module "api_gateway" {
  source = "./modules/api-gateway"

  api_name    = "${local.project_name}-api-${var.environment}"
  environment = var.environment

  # Lambda Authorizer - Temporarily disabled until authorizer handler is implemented
  authorizer_lambda_arn        = null # module.lambda_authorizer.function_arn
  authorizer_lambda_invoke_arn = null # module.lambda_authorizer.function_invoke_arn
  authorizer_ttl               = 300  # 5 minutes

  # Routes - Using NONE authorization temporarily
  routes = [
    {
      path              = "auth"
      lambda_name       = module.lambda_functions["auth"].function_name
      lambda_arn        = module.lambda_functions["auth"].function_arn
      lambda_invoke_arn = module.lambda_functions["auth"].function_invoke_arn
      authorization     = "NONE"
    },
    {
      path              = "users"
      lambda_name       = module.lambda_functions["users"].function_name
      lambda_arn        = module.lambda_functions["users"].function_arn
      lambda_invoke_arn = module.lambda_functions["users"].function_invoke_arn
      authorization     = "NONE" # TODO: Change to "CUSTOM" when authorizer is implemented
    },
    {
      path              = "products"
      lambda_name       = module.lambda_functions["products"].function_name
      lambda_arn        = module.lambda_functions["products"].function_arn
      lambda_invoke_arn = module.lambda_functions["products"].function_invoke_arn
      authorization     = "NONE" # TODO: Change to "CUSTOM" when authorizer is implemented
    },
    {
      path              = "categories"
      lambda_name       = module.lambda_functions["categories"].function_name
      lambda_arn        = module.lambda_functions["categories"].function_arn
      lambda_invoke_arn = module.lambda_functions["categories"].function_invoke_arn
      authorization     = "NONE" # TODO: Change to "CUSTOM" when authorizer is implemented
    },
    {
      path              = "health"
      lambda_name       = module.lambda_functions["health"].function_name
      lambda_arn        = module.lambda_functions["health"].function_arn
      lambda_invoke_arn = module.lambda_functions["health"].function_invoke_arn
      authorization     = "NONE"
    }
  ]

  log_retention_days = var.log_retention_days

  tags = local.common_tags
}

# =============================================================================
# OBSERVABILITY
# =============================================================================

module "observability" {
  source = "./modules/observability"

  project_name = local.project_name
  environment  = var.environment
  aws_region   = var.aws_region

  lambda_function_names = [
    for k, v in module.lambda_functions : v.function_name
  ]

  create_dlq            = var.enable_lambda_dlq
  create_alarms         = var.enable_cloudwatch_alarms
  alarm_email_endpoints = var.alarm_email_endpoints
  error_rate_threshold  = var.alarm_error_rate_threshold

  tags = local.common_tags
}

# =============================================================================
# FRONTEND INFRASTRUCTURE (ECS Fargate + CloudFront)
# =============================================================================

# --- ECR Repository ---
module "ecr" {
  count  = var.enable_frontend_ecs ? 1 : 0
  source = "./modules/ecr"

  project_name = local.project_name
  environment  = var.environment
  kms_key_arn  = module.security.kms_s3_key_arn

  tags = local.common_tags
}

# --- ECS Cluster ---
module "ecs_cluster" {
  count  = var.enable_frontend_ecs ? 1 : 0
  source = "./modules/ecs-cluster"

  project_name              = local.project_name
  environment               = var.environment
  enable_container_insights = var.environment == "prod"
  log_retention_days        = var.log_retention_days

  tags = local.common_tags
}

# --- Application Load Balancer ---
module "frontend_alb" {
  count  = var.enable_frontend_ecs ? 1 : 0
  source = "./modules/frontend-alb"

  project_name        = local.project_name
  environment         = var.environment
  vpc_id              = module.networking.vpc_id
  public_subnet_ids   = module.networking.public_subnet_ids
  acm_certificate_arn = var.frontend_acm_certificate_arn

  tags = local.common_tags
}

# --- ECS Service (Next.js Frontend) ---
module "ecs_service" {
  count  = var.enable_frontend_ecs ? 1 : 0
  source = "./modules/ecs-service"

  project_name       = local.project_name
  environment        = var.environment
  aws_region         = var.aws_region
  vpc_id             = module.networking.vpc_id
  ecs_cluster_id     = module.ecs_cluster[0].cluster_id
  ecs_cluster_name   = module.ecs_cluster[0].cluster_name
  ecr_repository_url = module.ecr[0].repository_url
  image_tag          = var.frontend_image_tag
  cpu                = var.frontend_cpu
  memory             = var.frontend_memory
  desired_count      = var.frontend_desired_count
  min_capacity       = var.frontend_min_capacity
  max_capacity       = var.frontend_max_capacity
  # Without a NAT gateway, ECS tasks in private subnets have no internet access and
  # cannot reach the API Gateway invoke URL. Use public subnets + public IP instead.
  subnet_ids            = var.enable_nat_gateway ? module.networking.private_subnet_ids : module.networking.public_subnet_ids
  assign_public_ip      = !var.enable_nat_gateway
  target_group_arn      = module.frontend_alb[0].target_group_arn
  alb_security_group_id = module.frontend_alb[0].security_group_id
  api_url               = module.api_gateway.invoke_url
  frontend_url          = var.frontend_url != "" ? var.frontend_url : "http://${module.frontend_alb[0].alb_dns_name}"
  enable_ecs_exec       = var.environment != "prod"
  log_retention_days    = var.log_retention_days

  secrets = [
    {
      name      = "NEXTAUTH_SECRET"
      valueFrom = module.security.secret_arns["nextauth_secret"]
    }
  ]
  secrets_arns = [
    module.security.secret_arns["jwt_secret"],
    module.security.secret_arns["nextauth_secret"]
  ]
  kms_secrets_key_arn = module.security.kms_secrets_key_arn

  tags = local.common_tags

  depends_on = [module.frontend_alb]
}

# --- CloudFront CDN (Optional) ---
module "frontend_cloudfront" {
  count  = var.enable_frontend_ecs && var.enable_frontend_cloudfront ? 1 : 0
  source = "./modules/frontend-cloudfront"

  project_name               = local.project_name
  environment                = var.environment
  alb_dns_name               = module.frontend_alb[0].alb_dns_name
  price_class                = var.frontend_cloudfront_price_class
  domain_aliases             = var.frontend_domain_aliases
  acm_certificate_arn        = var.frontend_acm_certificate_arn
  origin_protocol_policy     = var.frontend_acm_certificate_arn != "" ? "https-only" : "http-only"
  origin_custom_header_value = "carparts-${var.environment}"
  waf_web_acl_arn            = var.enable_waf ? module.security.waf_web_acl_arn : ""

  tags = local.common_tags

  depends_on = [module.frontend_alb]
}

# =============================================================================
# DNS — Custom Domain Wiring
# =============================================================================
# Connects api.<project>.<domain> → API Gateway
# and      app.<project>.<domain> → ALB (frontend)
#
# Certificates and the Route 53 hosted zone are managed centrally in the
# thrivy-infrastructure repo. Provide the ARNs and zone_id as tfvars.
#
# dns_mode = "cname" (default for thrivy.co.ke):
#   Route 53 records are NOT created. Instead, Terraform outputs the
#   CNAME values you need to add manually in CPanel Zone Editor.
#
# dns_mode = "full" (e.g. app-artery.com):
#   Route 53 alias A records are created automatically.

module "dns" {
  source = "./modules/dns"

  enabled      = var.enable_custom_domain
  project_name = local.project_name
  domain_name  = var.custom_domain_name != "" ? join(".", slice(split(".", var.custom_domain_name), 1, length(split(".", var.custom_domain_name)))) : ""
  zone_id      = var.dns_zone_id
  dns_mode     = var.dns_mode
  environment  = var.environment

  # API Gateway
  api_gateway_id          = module.api_gateway.api_id
  api_gateway_stage       = module.api_gateway.stage_name
  api_acm_certificate_arn = var.api_acm_certificate_arn

  # Frontend ALB
  alb_dns_name                 = var.enable_frontend_ecs ? module.frontend_alb[0].alb_dns_name : ""
  alb_zone_id                  = var.enable_frontend_ecs ? module.frontend_alb[0].alb_zone_id : ""
  frontend_acm_certificate_arn = var.frontend_acm_certificate_arn

  tags = local.common_tags
}
