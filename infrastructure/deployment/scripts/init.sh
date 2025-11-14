#!/bin/bash
###############################################################################
# Terraform Backend Initialization Script
# This script creates the S3 bucket and DynamoDB table for Terraform state
###############################################################################

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
REGION="us-east-1"
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
BUCKET_NAME="carparts-terraform-state-${ACCOUNT_ID}"
DYNAMODB_TABLE="terraform-state-lock"

echo -e "${GREEN}================================================${NC}"
echo -e "${GREEN}Terraform Backend Initialization${NC}"
echo -e "${GREEN}================================================${NC}"
echo ""
echo "Region: ${REGION}"
echo "Account ID: ${ACCOUNT_ID}"
echo "S3 Bucket: ${BUCKET_NAME}"
echo "DynamoDB Table: ${DYNAMODB_TABLE}"
echo ""

# Check if AWS CLI is configured
if ! aws sts get-caller-identity &>/dev/null; then
    echo -e "${RED}Error: AWS CLI is not configured. Please configure AWS credentials.${NC}"
    exit 1
fi

# Create S3 bucket for Terraform state
echo -e "${YELLOW}Creating S3 bucket...${NC}"
if aws s3 ls "s3://${BUCKET_NAME}" 2>&1 | grep -q 'NoSuchBucket'; then
    aws s3api create-bucket \
        --bucket "${BUCKET_NAME}" \
        --region "${REGION}" 2>/dev/null || true

    # Enable versioning
    aws s3api put-bucket-versioning \
        --bucket "${BUCKET_NAME}" \
        --versioning-configuration Status=Enabled \
        --region "${REGION}"

    # Enable encryption
    aws s3api put-bucket-encryption \
        --bucket "${BUCKET_NAME}" \
        --server-side-encryption-configuration '{
            "Rules": [{
                "ApplyServerSideEncryptionByDefault": {
                    "SSEAlgorithm": "AES256"
                }
            }]
        }' \
        --region "${REGION}"

    # Block public access
    aws s3api put-public-access-block \
        --bucket "${BUCKET_NAME}" \
        --public-access-block-configuration \
            "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true" \
        --region "${REGION}"

    echo -e "${GREEN}✓ S3 bucket created and configured${NC}"
else
    echo -e "${GREEN}✓ S3 bucket already exists${NC}"
fi

# Create DynamoDB table for state locking
echo -e "${YELLOW}Creating DynamoDB table...${NC}"
if ! aws dynamodb describe-table --table-name "${DYNAMODB_TABLE}" --region "${REGION}" &>/dev/null; then
    aws dynamodb create-table \
        --table-name "${DYNAMODB_TABLE}" \
        --attribute-definitions AttributeName=LockID,AttributeType=S \
        --key-schema AttributeName=LockID,KeyType=HASH \
        --provisioned-throughput ReadCapacityUnits=5,WriteCapacityUnits=5 \
        --region "${REGION}" \
        --tags Key=Project,Value=CarParts Key=ManagedBy,Value=Terraform

    echo -e "${YELLOW}Waiting for table to be active...${NC}"
    aws dynamodb wait table-exists --table-name "${DYNAMODB_TABLE}" --region "${REGION}"

    echo -e "${GREEN}✓ DynamoDB table created${NC}"
else
    echo -e "${GREEN}✓ DynamoDB table already exists${NC}"
fi

echo ""
echo -e "${GREEN}================================================${NC}"
echo -e "${GREEN}Backend initialization complete!${NC}"
echo -e "${GREEN}================================================${NC}"
echo ""
echo "Next steps:"
echo "1. Update deployment/backend.tf with the correct bucket name: ${BUCKET_NAME}"
echo "2. Set required environment variables:"
echo "   export TF_VAR_jwt_secret='your-jwt-secret'"
echo "   export TF_VAR_mongodb_atlas_public_key='your-atlas-public-key'"
echo "   export TF_VAR_mongodb_atlas_private_key='your-atlas-private-key'"
echo "3. Run: cd deployment && terraform init"
echo ""
