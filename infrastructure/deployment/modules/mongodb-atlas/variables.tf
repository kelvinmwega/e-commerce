variable "project_name" {
  description = "Project name"
  type        = string
}

variable "environment" {
  description = "Environment"
  type        = string
}

variable "mongodb_atlas_project_id" {
  description = "MongoDB Atlas project ID"
  type        = string
}

# =============================================================================
# M0 Free Tier Configuration Variables
# =============================================================================
# These variables are configured for M0 free tier usage during POC phase.
# Most advanced features are not available on M0.

variable "cluster_tier" {
  description = "MongoDB Atlas cluster tier (M0 for free tier during POC)"
  type        = string
  default     = "M0"
}

variable "aws_region" {
  description = "AWS region in Atlas format (e.g., US_EAST_1, US_WEST_1, EU_CENTRAL_1)"
  type        = string
  default     = "US_EAST_1"
}

variable "mongodb_version" {
  description = "MongoDB major version (set on initial creation, cannot be updated on M0 via API)"
  type        = string
  default     = "8.0"
}

variable "ip_access_list" {
  description = "List of CIDR blocks for IP access whitelist"
  type        = list(string)
  default     = []
}

variable "tags" {
  description = "Additional tags for resources"
  type        = map(string)
  default     = {}
}

# =============================================================================
# FUTURE: Paid Tier Variables (M10+) - NOT USED IN M0 FREE TIER
# =============================================================================
# The following variables are for paid tier features (M10+) and are not
# applicable to M0 free tier. Keep these for future upgrade after POC.

variable "num_replicas" {
  description = "Number of replica set members (only for paid tiers M10+, not used in M0)"
  type        = number
  default     = 3
  # Valid values: 3, 5, or 7 for paid tiers
  # M0 automatically manages replication
}

variable "backup_enabled" {
  description = "Enable cloud backups (only for paid tiers M10+, not available in M0)"
  type        = bool
  default     = false
  # M0 does not support cloud backup
  # Set to true when upgrading to M10+
}

variable "pit_enabled" {
  description = "Enable point-in-time recovery (only for paid tiers M10+, not available in M0)"
  type        = bool
  default     = false
  # M0 does not support point-in-time recovery
  # Set to true when upgrading to M10+ with cloud backup
}
