# =============================================================================
# MongoDB Atlas Cluster - M0 Free Tier Configuration
# =============================================================================
# This configuration uses M0 (free tier) for both test and prod during POC phase.
# M0 clusters are shared/multi-tenant clusters managed by MongoDB Atlas.
#
# M0 Free Tier Limitations:
# - Shared infrastructure (TENANT provider with backing provider)
# - No custom replication configuration (Atlas manages automatically)
# - No cloud backup or point-in-time recovery
# - No auto-scaling
# - 512 MB storage limit
# - Shared RAM and vCPU
#
# Future Upgrade Path: After POC, upgrade to M10+ for production features
# See commented configuration below for paid tier setup with replica sets.
# =============================================================================

resource "mongodbatlas_cluster" "main" {
  project_id = var.mongodb_atlas_project_id
  name       = "${var.project_name}-${var.environment}"

  # M0 Free Tier Provider Settings
  # TENANT = shared/multi-tenant cluster infrastructure
  # backing_provider_name = actual cloud provider hosting the infrastructure
  provider_name               = "TENANT"
  backing_provider_name       = "AWS"
  provider_region_name        = var.aws_region
  provider_instance_size_name = "M0"

  # MongoDB Version
  # For M0 clusters: version is set on initial creation but cannot be updated via API
  # MongoDB Atlas manages M0 version upgrades automatically
  mongo_db_major_version = var.mongodb_version

  # Note: M0 clusters do NOT support:
  # - cluster_type configuration (automatically managed)
  # - replication_specs (automatically configured by Atlas)
  # - cloud_backup (not available on free tier)
  # - auto_scaling_disk_gb_enabled (not available on free tier)
  # - pit_enabled (not available on free tier)

  tags {
    key   = "Environment"
    value = var.environment
  }

  tags {
    key   = "ManagedBy"
    value = "Terraform"
  }

  tags {
    key   = "Tier"
    value = "M0-Free"
  }

  # ==========================================================================
  # LIFECYCLE MANAGEMENT FOR M0 FREE TIER
  # ==========================================================================
  # M0 clusters have API limitations: they cannot be updated via public API
  # (error: TENANT_CLUSTER_UPDATE_UNSUPPORTED)
  #
  # Behavior:
  # - On initial creation: Uses the version specified in var.mongodb_version
  # - On subsequent applies: Ignores version changes to prevent API errors
  # - Version upgrades: MongoDB Atlas manages M0 upgrades automatically
  #
  # This ensures:
  # 1. Fresh deployments get the latest version (8.0)
  # 2. Existing clusters don't fail on terraform apply
  # 3. Other infrastructure changes can be applied without errors
  # ==========================================================================
  lifecycle {
    ignore_changes = [
      # MongoDB version: M0 clusters cannot be updated via API
      # Version is set on initial deploy, then managed by MongoDB Atlas
      mongo_db_major_version,

      # Disk size: Fixed for M0 clusters (512 MB)
      disk_size_gb,

      # Auto-scaling: Not available for M0 clusters
      provider_auto_scaling_compute_max_instance_size,
      provider_auto_scaling_compute_min_instance_size,
      auto_scaling_compute_enabled,
      auto_scaling_compute_scale_down_enabled,
    ]
  }
}

# =============================================================================
# FUTURE: Paid Tier Configuration (M10+) - TO BE IMPLEMENTED AFTER POC
# =============================================================================
# Uncomment and modify the configuration below when upgrading to paid tier.
# This provides multi-region replica sets, backups, and auto-scaling.
#
# Steps to upgrade from M0 to M10+:
# 1. Change provider_name from "TENANT" to "AWS" (or "GCP", "AZURE")
# 2. Remove backing_provider_name
# 3. Change provider_instance_size_name to desired tier (e.g., "M10")
# 4. Add cluster_type = "REPLICASET"
# 5. Uncomment and configure replication_specs block below
# 6. Enable cloud_backup = true
# 7. Configure auto_scaling if desired
#
# Example Paid Tier Configuration:
# =============================================================================
#
# resource "mongodbatlas_cluster" "main" {
#   project_id = var.mongodb_atlas_project_id
#   name       = "${var.project_name}-${var.environment}"
#
#   # Paid Tier Provider Settings
#   provider_name               = "AWS"  # Direct provider (not TENANT)
#   provider_region_name        = var.aws_region
#   provider_instance_size_name = var.cluster_tier  # e.g., "M10", "M20", "M30"
#
#   # MongoDB Version
#   mongo_db_major_version = var.mongodb_version
#
#   # Cluster Type for Paid Tiers
#   cluster_type = "REPLICASET"
#
#   # Replica Set Configuration (Paid Tiers M10+)
#   # This provides high availability with configurable replica nodes
#   replication_specs {
#     num_shards = 1
#     regions_config {
#       region_name     = var.aws_region
#       electable_nodes = var.num_replicas  # 3, 5, or 7
#       priority        = 7
#       read_only_nodes = 0
#     }
#   }
#
#   # Multi-Region Configuration (Optional)
#   # Uncomment to add additional regions for geographic distribution
#   # replication_specs {
#   #   num_shards = 1
#   #   regions_config {
#   #     region_name     = "US_WEST_1"
#   #     electable_nodes = 2
#   #     priority        = 6
#   #     read_only_nodes = 0
#   #   }
#   # }
#
#   # Backup Configuration (Paid Tiers M10+)
#   cloud_backup = var.backup_enabled
#
#   # Auto-Scaling (Paid Tiers M10+)
#   auto_scaling_disk_gb_enabled = var.environment == "prod" ? true : false
#
#   tags {
#     key   = "Environment"
#     value = var.environment
#   }
#
#   tags {
#     key   = "ManagedBy"
#     value = "Terraform"
#   }
#
#   tags {
#     key   = "Tier"
#     value = var.cluster_tier
#   }
# }
# =============================================================================

# Generate random password for MongoDB user
resource "random_password" "mongodb_password" {
  length  = 32
  special = true
  # Avoid special characters that might cause issues in connection strings
  override_special = "!#$%&*()-_=+[]{}<>:?"
}

# Database User
resource "mongodbatlas_database_user" "app_user" {
  username           = "${var.project_name}_user_${var.environment}"
  password           = random_password.mongodb_password.result
  project_id         = var.mongodb_atlas_project_id
  auth_database_name = "admin"

  roles {
    role_name     = "readWrite"
    database_name = var.project_name
  }

  scopes {
    name = mongodbatlas_cluster.main.name
    type = "CLUSTER"
  }

  lifecycle {
    ignore_changes = [password]
  }
}

# IP Access List
resource "mongodbatlas_project_ip_access_list" "app" {
  for_each = toset(var.ip_access_list)

  project_id = var.mongodb_atlas_project_id
  cidr_block = each.value
  comment    = "Access from ${each.value}"
}
