#!/bin/bash
###############################################################################
# Terraform Destroy Script
# Destroys Terraform-managed infrastructure for specified environment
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
    echo "Usage: ./destroy.sh <environment>"
    echo "Example: ./destroy.sh test"
    echo "         ./destroy.sh prod"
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

echo -e "${RED}================================================${NC}"
echo -e "${RED}⚠️  DESTROY ${ENV} INFRASTRUCTURE ⚠️${NC}"
echo -e "${RED}================================================${NC}"
echo ""
echo "State file: ${STATE_KEY}"
echo ""
echo -e "${RED}This will DELETE all infrastructure resources for ${ENV}!${NC}"
echo ""

# Extra confirmation for production
if [ "${ENV}" == "prod" ]; then
    echo -e "${RED}⚠️  WARNING: You are about to DESTROY PRODUCTION!${NC}"
    echo -e "${RED}This action is IRREVERSIBLE and will result in DATA LOSS!${NC}"
    echo ""
    read -p "Type 'DELETE PRODUCTION' to confirm: " -r
    echo ""
    if [[ ! $REPLY == "DELETE PRODUCTION" ]]; then
        echo -e "${YELLOW}Destroy cancelled.${NC}"
        exit 0
    fi
fi

# Regular confirmation
read -p "Are you absolutely sure you want to destroy ${ENV}? (yes/no): " -r
echo ""
if [[ ! $REPLY =~ ^yes$ ]]; then
    echo -e "${YELLOW}Destroy cancelled.${NC}"
    exit 0
fi

# Navigate to deployment directory
cd "$(dirname "$0")/.."

# Initialize Terraform with environment-specific state key
echo -e "${YELLOW}Initializing Terraform backend for ${ENV}...${NC}"
terraform init -reconfigure -backend-config="key=${STATE_KEY}"
echo ""

# Destroy
echo -e "${YELLOW}Destroying infrastructure...${NC}"
terraform destroy -var-file="${TFVARS_FILE}" -auto-approve

echo ""
echo -e "${GREEN}================================================${NC}"
echo -e "${GREEN}Infrastructure destroyed${NC}"
echo -e "${GREEN}================================================${NC}"
echo ""
