# =============================================================================
# API GATEWAY OUTPUTS
# =============================================================================

output "api_gateway_url" {
  description = "API Gateway invoke URL"
  value       = module.api_gateway.invoke_url
}

output "api_gateway_id" {
  description = "API Gateway REST API ID"
  value       = module.api_gateway.api_id
}

output "api_gateway_stage" {
  description = "API Gateway stage name"
  value       = module.api_gateway.stage_name
}

output "api_gateway_custom_domain" {
  description = "API Gateway custom domain name (if configured)"
  value       = var.custom_domain_name != "" ? var.custom_domain_name : null
}

# =============================================================================
# LAMBDA OUTPUTS
# =============================================================================

output "lambda_function_names" {
  description = "Names of all Lambda functions"
  value = {
    auth       = module.lambda_functions["auth"].function_name
    users      = module.lambda_functions["users"].function_name
    products   = module.lambda_functions["products"].function_name
    categories = module.lambda_functions["categories"].function_name
    health     = module.lambda_functions["health"].function_name
    # authorizer = module.lambda_authorizer.function_name # TODO: Uncomment when authorizer is implemented
  }
}

output "lambda_function_arns" {
  description = "ARNs of all Lambda functions"
  value = {
    for k, v in module.lambda_functions : k => v.function_arn
  }
}

# =============================================================================
# STORAGE OUTPUTS
# =============================================================================

output "s3_bucket_name" {
  description = "S3 bucket name for product images"
  value       = module.storage.s3_bucket_name
}

output "s3_bucket_arn" {
  description = "S3 bucket ARN"
  value       = module.storage.s3_bucket_arn
}

output "cloudfront_distribution_id" {
  description = "CloudFront distribution ID"
  value       = var.enable_cloudfront ? module.storage.cloudfront_distribution_id : null
}

output "cloudfront_domain_name" {
  description = "CloudFront distribution domain name"
  value       = var.enable_cloudfront ? module.storage.cloudfront_domain_name : null
}

# =============================================================================
# MONGODB OUTPUTS
# =============================================================================

output "mongodb_connection_string" {
  description = "MongoDB Atlas connection string"
  value       = module.mongodb_atlas.connection_string
  sensitive   = true
}

output "mongodb_cluster_name" {
  description = "MongoDB Atlas cluster name"
  value       = module.mongodb_atlas.cluster_name
}

# =============================================================================
# NETWORKING OUTPUTS
# =============================================================================

output "vpc_id" {
  description = "VPC ID"
  value       = module.networking.vpc_id
}

output "private_subnet_ids" {
  description = "Private subnet IDs"
  value       = module.networking.private_subnet_ids
}

# =============================================================================
# SECURITY OUTPUTS
# =============================================================================

output "secrets_manager_arns" {
  description = "Secrets Manager secret ARNs"
  value       = module.security.secret_arns
  sensitive   = true
}

# =============================================================================
# OBSERVABILITY OUTPUTS
# =============================================================================

output "cloudwatch_dashboard_name" {
  description = "CloudWatch dashboard name"
  value       = module.observability.dashboard_name
}

output "cloudwatch_log_groups" {
  description = "CloudWatch Log Group names"
  value       = module.observability.log_group_names
}

# =============================================================================
# FRONTEND INFRASTRUCTURE OUTPUTS
# =============================================================================

output "ecr_repository_url" {
  description = "ECR repository URL for frontend Docker images"
  value       = var.enable_frontend_ecs ? module.ecr[0].repository_url : null
}

output "ecs_cluster_name" {
  description = "ECS cluster name for frontend"
  value       = var.enable_frontend_ecs ? module.ecs_cluster[0].cluster_name : null
}

output "ecs_service_name" {
  description = "ECS service name for frontend"
  value       = var.enable_frontend_ecs ? module.ecs_service[0].service_name : null
}

output "frontend_alb_dns_name" {
  description = "Frontend ALB DNS name"
  value       = var.enable_frontend_ecs ? module.frontend_alb[0].alb_dns_name : null
}

output "frontend_cloudfront_domain_name" {
  description = "Frontend CloudFront distribution domain name"
  value       = var.enable_frontend_ecs && var.enable_frontend_cloudfront ? module.frontend_cloudfront[0].distribution_domain_name : null
}

output "frontend_cloudfront_distribution_id" {
  description = "Frontend CloudFront distribution ID (for cache invalidation)"
  value       = var.enable_frontend_ecs && var.enable_frontend_cloudfront ? module.frontend_cloudfront[0].distribution_id : null
}

# =============================================================================
# SUMMARY OUTPUT
# =============================================================================

output "deployment_summary" {
  description = "Deployment summary information"
  value = {
    environment             = var.environment
    region                  = var.aws_region
    api_url                 = module.api_gateway.invoke_url
    s3_bucket               = module.storage.s3_bucket_name
    mongodb_cluster         = module.mongodb_atlas.cluster_name
    lambda_count            = 5 # auth, users, products, categories, health (authorizer not yet implemented)
    cloudfront_enabled      = var.enable_cloudfront
    vpc_peering_enabled     = var.enable_mongodb_vpc_peering
    frontend_ecs_enabled    = var.enable_frontend_ecs
    frontend_alb_url        = var.enable_frontend_ecs ? "http://${module.frontend_alb[0].alb_dns_name}" : null
    frontend_cloudfront_url = var.enable_frontend_ecs && var.enable_frontend_cloudfront ? "https://${module.frontend_cloudfront[0].distribution_domain_name}" : null
  }
}

# =============================================================================
# DNS / CUSTOM DOMAIN OUTPUTS
# =============================================================================

output "api_custom_domain" {
  description = "Custom domain for the API (e.g. api.car-parts.thrivy.co.ke). Only set when the API Gateway custom domain resource was actually created."
  value       = module.dns.api_fqdn != "" && module.dns.api_gateway_target != null ? "https://${module.dns.api_fqdn}" : null
}

output "app_custom_domain" {
  description = "Custom domain for the frontend app (e.g. app.car-parts.thrivy.co.ke). Only set when the ALB is running and a custom domain is configured."
  value       = module.dns.app_fqdn != "" && var.enable_frontend_ecs ? "https://${module.dns.app_fqdn}" : null
}

output "cpanel_cname_records" {
  description = <<-EOT
    CNAME records to add in CPanel Zone Editor when dns_mode = "cname".
    After Terraform apply, run:
      terraform output -json cpanel_cname_records
    to get the exact hostnames and values to enter in CPanel.
  EOT
  value       = module.dns.cpanel_cname_records
}

output "dns_setup_instructions" {
  description = "Post-deploy DNS setup instructions"
  value       = module.dns.enabled && module.dns.dns_mode == "cname" ? "CNAME mode: add the records from 'cpanel_cname_records' output in CPanel Zone Editor. DNS propagation takes 5-30 minutes." : null
}
