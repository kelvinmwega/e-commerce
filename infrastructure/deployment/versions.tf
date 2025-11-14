# Terraform version and provider requirements
# Updated: 2025-01-01
terraform {
  required_version = ">= 1.10.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.82"
    }
    mongodbatlas = {
      source  = "mongodb/mongodbatlas"
      version = "~> 1.21"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }
}

# AWS Provider Configuration
provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Project     = "CarParts"
      Environment = var.environment
      ManagedBy   = "Terraform"
      Owner       = "AppArtery"
      CostCenter  = "Engineering"
      Repository  = "car-parts-e-commerce"
    }
  }
}

# MongoDB Atlas Provider Configuration
provider "mongodbatlas" {
  public_key  = var.mongodb_atlas_public_key
  private_key = var.mongodb_atlas_private_key
}

# Random Provider (for generating secure passwords)
provider "random" {}
