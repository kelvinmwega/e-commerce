#!/bin/bash
###############################################################################
# Terraform Apply Script
# Applies Terraform configuration for specified environment
###############################################################################

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Check arguments
if [ $# -eq 0 ]; then
    echo -e "${RED}Error: No environment specified${NC}"
    echo "Usage: ./apply.sh <environment>"
    echo "Example: ./apply.sh test"
    echo "         ./apply.sh prod"
    exit 1
fi

ENV=$1
TFVARS_FILE="environments/${ENV}.tfvars"
STATE_KEY="car-parts-${ENV}.tfstate"

# Validate environment
if [ ! -f "$TFVARS_FILE" ]; then
    echo -e "${RED}Error: Environment file not found: ${TFVARS_FILE}${NC}"
    exit 1
fi

echo -e "${GREEN}================================================${NC}"
echo -e "${GREEN}Deploying to ${ENV} environment${NC}"
echo -e "${GREEN}================================================${NC}"
echo ""
echo "State file: ${STATE_KEY}"
echo ""

# Check required environment variables
REQUIRED_VARS=("TF_VAR_jwt_secret" "TF_VAR_mongodb_atlas_public_key" "TF_VAR_mongodb_atlas_private_key")
for var in "${REQUIRED_VARS[@]}"; do
    if [ -z "${!var}" ]; then
        echo -e "${RED}Error: Required environment variable ${var} is not set${NC}"
        exit 1
    fi
done

# Navigate to deployment directory
cd "$(dirname "$0")/.."

# Initialize Terraform with environment-specific state key
echo -e "${YELLOW}Initializing Terraform backend for ${ENV}...${NC}"
terraform init -reconfigure -backend-config="key=${STATE_KEY}"
echo ""

# Format check
echo -e "${YELLOW}Checking Terraform formatting...${NC}"
terraform fmt -check || (echo -e "${YELLOW}Running terraform fmt...${NC}" && terraform fmt)
echo ""

# Validate
echo -e "${YELLOW}Validating configuration...${NC}"
terraform validate
echo ""

# Plan (without saving to file to avoid variable conflicts)
echo -e "${YELLOW}Creating execution plan...${NC}"
terraform plan -var-file="${TFVARS_FILE}"
echo ""

# Confirm apply
if [ "${ENV}" == "prod" ]; then
    echo -e "${RED}⚠️  You are about to apply changes to PRODUCTION${NC}"
    read -p "Are you sure you want to continue? (yes/no): " -r
    echo ""
    if [[ ! $REPLY =~ ^yes$ ]]; then
        echo -e "${YELLOW}Apply cancelled.${NC}"
        exit 0
    fi
fi

# Apply (direct apply to avoid saved plan variable conflicts)
echo -e "${YELLOW}Applying changes...${NC}"
terraform apply -auto-approve -var-file="${TFVARS_FILE}"

echo ""
echo -e "${GREEN}================================================${NC}"
echo -e "${GREEN}Deployment complete!${NC}"
echo -e "${GREEN}================================================${NC}"
echo ""

# Show outputs
echo -e "${YELLOW}Infrastructure Outputs:${NC}"
terraform output

echo ""
echo -e "${GREEN}Next steps:${NC}"
echo "1. Build Lambda functions: npm run build"
echo "2. Deploy Lambda code: aws lambda update-function-code ..."
echo "3. Test API endpoints"
echo ""
