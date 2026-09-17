# Terraform Remote State Configuration
#
# Backend resources created by: ./scripts/init.sh
# - S3 Bucket: carparts-terraform-state-<AWS_ACCOUNT_ID>  (replace with your own)
# - DynamoDB Table: terraform-state-lock
#
# PARTIAL CONFIGURATION:
# The 'key' parameter is intentionally omitted to support multiple environments.
# It is provided during 'terraform init' via -backend-config flag:
#   - For test: terraform init -backend-config="key=car-parts-test.tfstate"
#   - For prod: terraform init -backend-config="key=car-parts-prod.tfstate"
#
# This approach ensures:
# - Local and CI/CD share the same state files
# - Each environment has isolated state
# - No hardcoded environment-specific values in version control

terraform {
  backend "s3" {
    # S3 bucket for state storage (includes AWS account ID for global uniqueness)
    bucket = "carparts-terraform-state-<AWS_ACCOUNT_ID>" # replace with your own state bucket

    # State file path - PROVIDED AT RUNTIME via -backend-config
    # Do not hardcode here to maintain environment flexibility

    # AWS region for the backend
    region = "us-east-1"

    # Enable encryption at rest
    encrypt = true

    # DynamoDB table for state locking (prevents concurrent modifications)
    dynamodb_table = "terraform-state-lock"

    # KMS key for encryption (optional, but recommended for production)
    # kms_key_id = "arn:aws:kms:us-east-1:<AWS_ACCOUNT_ID>:key/KEY_ID"
  }
}
