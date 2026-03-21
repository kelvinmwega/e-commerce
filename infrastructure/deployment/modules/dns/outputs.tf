# =============================================================================
# DNS Module — Outputs
# =============================================================================

output "api_fqdn" {
  description = "Fully-qualified domain name for the API (e.g. api.car-parts.thrivy.co.ke)"
  value       = local.api_fqdn
}

output "app_fqdn" {
  description = "Fully-qualified domain name for the frontend app (e.g. app.car-parts.thrivy.co.ke)"
  value       = local.app_fqdn
}

output "api_gateway_target" {
  description = <<-EOT
    The internal AWS domain name that API Gateway assigned to your custom domain.
    In cname mode: add a CNAME record in CPanel pointing api.<project>.<domain> → this value.
    In full mode: Route 53 alias record created automatically.
  EOT
  value       = local.create_api ? aws_api_gateway_domain_name.api[0].regional_domain_name : null
}

output "cpanel_cname_records" {
  description = <<-EOT
    CPanel CNAME records to add manually when dns_mode = "cname".
    Go to CPanel → Zone Editor → Add Record for each entry below.

    Format: { "hostname" => "points_to" }
  EOT
  value = var.dns_mode == "cname" ? {
    for k, v in {
      (local.api_fqdn) = local.create_api ? aws_api_gateway_domain_name.api[0].regional_domain_name : null
      (local.app_fqdn) = local.create_app ? var.alb_dns_name : null
    } : k => v if v != null
  } : {}
}

output "dns_mode" {
  description = "DNS mode in use for this deployment"
  value       = var.dns_mode
}

output "enabled" {
  description = "Whether DNS customisation is enabled for this environment"
  value       = var.enabled
}
