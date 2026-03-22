# =============================================================================
# DNS Module — Custom Domain Wiring
# =============================================================================
#
# WHAT THIS MODULE DOES
# ─────────────────────
# Connects your AWS services to friendly domain names.
#
# Without this module:
#   API  → https://abc123.execute-api.us-east-1.amazonaws.com/prod
#   App  → http://carparts-fe-test-1234567890.us-east-1.elb.amazonaws.com
#
# With this module:
#   API  → https://api.car-parts.thrivy.co.ke
#   App  → https://app.car-parts.thrivy.co.ke
#
# HOW IT WORKS (two-step process)
# ────────────────────────────────
# Step 1 — API Gateway custom domain:
#   AWS creates an internal endpoint: d-xxxxxx.execute-api.amazonaws.com
#   We tell API Gateway "when traffic arrives for api.car-parts.thrivy.co.ke,
#   route it to the 'prod' stage of this API".
#
# Step 2 — DNS routing (depends on dns_mode):
#   "full"  → We create Route 53 alias A records. Route 53 IS your DNS.
#   "cname" → We output the CNAME values. You add them in CPanel manually.
#             (thrivy.co.ke is managed by CPanel, not Route 53)
#
# =============================================================================

locals {
  # Build the FQDNs using environment-scoped subdomains.
  #
  # Naming convention:
  #   prod:  api.car-parts.thrivy.co.ke         (no env prefix — clean prod URLs)
  #   test:  api.test.car-parts.thrivy.co.ke    (env prefix keeps envs isolated)
  #
  # Structure: {service}.{env?}.{project}.{domain}
  #
  env_prefix = var.environment == "prod" ? "" : "${var.environment}."

  api_fqdn = var.enabled && var.domain_name != "" ? "api.${local.env_prefix}${var.project_name}.${var.domain_name}" : ""
  app_fqdn = var.enabled && var.domain_name != "" ? "app.${local.env_prefix}${var.project_name}.${var.domain_name}" : ""

  create_api     = var.enabled && local.api_fqdn != "" && var.api_gateway_id != "" && var.api_acm_certificate_arn != ""
  create_app     = var.enabled && local.app_fqdn != "" && var.alb_dns_name != "" && var.frontend_acm_certificate_arn != ""
  create_route53 = var.dns_mode == "full" && var.zone_id != ""
}

# =============================================================================
# API GATEWAY — Custom Domain Name
# =============================================================================
# This resource tells API Gateway to listen on our custom domain.
# Uses a REGIONAL endpoint — the ACM certificate must be in the same
# region as the API Gateway (not us-east-1 unless that is your region).

resource "aws_api_gateway_domain_name" "api" {
  count = local.create_api ? 1 : 0

  domain_name              = local.api_fqdn
  regional_certificate_arn = var.api_acm_certificate_arn

  endpoint_configuration {
    types = ["REGIONAL"]
  }

  tags = merge(var.tags, {
    Name = "${var.project_name}-api-domain"
  })
}

# Base path mapping — connects the custom domain to the API Gateway stage.
# "" means requests to api.car-parts.thrivy.co.ke/ map to the stage root.
resource "aws_api_gateway_base_path_mapping" "api" {
  count = local.create_api ? 1 : 0

  api_id      = var.api_gateway_id
  stage_name  = var.api_gateway_stage
  domain_name = aws_api_gateway_domain_name.api[0].domain_name
}

# =============================================================================
# ROUTE 53 RECORDS — Full delegation mode only
# =============================================================================
# In "full" mode, Route 53 IS the DNS authority. We create alias A records
# pointing at the API Gateway and ALB internal endpoints.
#
# In "cname" mode, CPanel is the DNS authority. We skip Route 53 records
# and output the CNAME values for you to add in CPanel Zone Editor.

# API subdomain record (api.car-parts.domain.com → API Gateway)
resource "aws_route53_record" "api" {
  count = local.create_api && local.create_route53 ? 1 : 0

  zone_id = var.zone_id
  name    = local.api_fqdn
  type    = "A"

  alias {
    name                   = aws_api_gateway_domain_name.api[0].regional_domain_name
    zone_id                = aws_api_gateway_domain_name.api[0].regional_zone_id
    evaluate_target_health = false
  }
}

# App subdomain record (app.car-parts.domain.com → ALB)
resource "aws_route53_record" "app" {
  count = local.create_app && local.create_route53 ? 1 : 0

  zone_id = var.zone_id
  name    = local.app_fqdn
  type    = "A"

  alias {
    name                   = var.alb_dns_name
    zone_id                = var.alb_zone_id
    evaluate_target_health = true
  }
}
