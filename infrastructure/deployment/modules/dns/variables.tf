# =============================================================================
# DNS Module — Variables
# =============================================================================
# This module wires custom domain names (e.g. api.car-parts.thrivy.co.ke)
# to the project's API Gateway and frontend ALB/CloudFront.
#
# It does NOT create the Route 53 hosted zone or ACM certificates —
# those are managed centrally in the thrivy-infrastructure repo.
# This module only creates the API Gateway custom domain mapping and
# optional Route 53 CNAME/alias records (for full-delegation domains).
# =============================================================================

variable "enabled" {
  description = "Set to false to skip all DNS resources (e.g. test env without a domain)"
  type        = bool
  default     = false
}

variable "project_name" {
  description = "Project name, used to build subdomain FQDNs (e.g. 'car-parts')"
  type        = string
}

variable "domain_name" {
  description = "Root domain (e.g. 'thrivy.co.ke')"
  type        = string
  default     = ""
}

variable "zone_id" {
  description = <<-EOT
    Route 53 hosted zone ID for the domain.
    Required when dns_mode = "full".
    In "cname" mode this is unused — CPanel manages routing.
  EOT
  type        = string
  default     = ""
}

variable "dns_mode" {
  description = <<-EOT
    DNS delegation strategy — must match the domain config in thrivy-infrastructure:
      "full"  — Route 53 is authoritative. This module creates A alias records.
      "cname" — CPanel is authoritative. This module outputs the CNAME values
                you must add manually in CPanel Zone Editor.
                No Route 53 routing records are created.
  EOT
  type        = string
  default     = "cname"

  validation {
    condition     = contains(["full", "cname"], var.dns_mode)
    error_message = "dns_mode must be \"full\" or \"cname\"."
  }
}

# ── API Gateway ──────────────────────────────────────────────────────────────

variable "api_gateway_id" {
  description = "API Gateway REST API ID"
  type        = string
  default     = ""
}

variable "api_gateway_stage" {
  description = "API Gateway stage name (e.g. 'prod', 'v1')"
  type        = string
  default     = ""
}

variable "api_acm_certificate_arn" {
  description = <<-EOT
    ACM certificate ARN covering api.<project>.<domain>.
    Must be in the same region as the API Gateway (regional cert).
    Obtain the ARN from thrivy-infrastructure outputs.
  EOT
  type        = string
  default     = ""
}

# ── Frontend ALB ─────────────────────────────────────────────────────────────

variable "alb_dns_name" {
  description = "ALB DNS name for the frontend ECS service"
  type        = string
  default     = ""
}

variable "alb_zone_id" {
  description = "ALB hosted zone ID (used for Route 53 alias records in full mode)"
  type        = string
  default     = ""
}

variable "frontend_acm_certificate_arn" {
  description = <<-EOT
    ACM certificate ARN covering app.<project>.<domain>.
    Must be in the same region as the ALB (regional cert).
    Obtain the ARN from thrivy-infrastructure outputs.
  EOT
  type        = string
  default     = ""
}

variable "environment" {
  description = "Environment name used in resource tags"
  type        = string
}

variable "tags" {
  description = "Common tags applied to all resources"
  type        = map(string)
  default     = {}
}
