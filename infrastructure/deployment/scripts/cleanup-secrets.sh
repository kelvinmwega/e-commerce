#!/usr/bin/env bash
# =============================================================================
# Cleanup AWS Secrets Manager - Recover and Delete Secrets
# =============================================================================
# This script removes secrets that are scheduled for deletion, allowing
# Terraform to recreate them without conflicts.
#
# Usage:
#   ./scripts/cleanup-secrets.sh [PROJECT_NAME] [ENVIRONMENT] [AWS_REGION]
#
# Example:
#   ./scripts/cleanup-secrets.sh carparts prod us-east-1
#   ./scripts/cleanup-secrets.sh carparts test us-east-1
# =============================================================================

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
PROJECT_NAME="${1:-carparts}"
ENVIRONMENT="${2:-test}"
AWS_REGION="${3:-us-east-1}"

echo -e "${YELLOW}========================================${NC}"
echo -e "${YELLOW}AWS Secrets Cleanup Script${NC}"
echo -e "${YELLOW}========================================${NC}"
echo -e "Project: ${GREEN}${PROJECT_NAME}${NC}"
echo -e "Environment: ${GREEN}${ENVIRONMENT}${NC}"
echo -e "Region: ${GREEN}${AWS_REGION}${NC}"
echo ""

# List of secrets to cleanup
SECRETS=("jwt_secret" "mongodb_uri")

for SECRET in "${SECRETS[@]}"; do
    SECRET_NAME="${PROJECT_NAME}/${ENVIRONMENT}/${SECRET}"

    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${YELLOW}Processing secret: ${SECRET_NAME}${NC}"

    # Check if secret exists and is scheduled for deletion
    SECRET_STATUS=$(aws secretsmanager describe-secret \
        --secret-id "${SECRET_NAME}" \
        --region "${AWS_REGION}" \
        2>&1 || echo "NOT_FOUND")

    if echo "${SECRET_STATUS}" | grep -q "ResourceNotFoundException"; then
        echo -e "${GREEN}✓ Secret does not exist (already deleted or never created)${NC}"
        echo -e "${GREEN}  Ready for Terraform to create${NC}"
        continue
    fi

    if echo "${SECRET_STATUS}" | grep -q "DeletionDate"; then
        echo -e "${YELLOW}⚠ Secret is scheduled for deletion${NC}"

        # Extract deletion date for logging
        DELETION_DATE=$(echo "${SECRET_STATUS}" | grep -o "DeletionDate.*" | head -1)
        echo -e "${YELLOW}  ${DELETION_DATE}${NC}"

        echo -e "${YELLOW}  Step 1: Restoring secret...${NC}"
        if aws secretsmanager restore-secret \
            --secret-id "${SECRET_NAME}" \
            --region "${AWS_REGION}" \
            > /dev/null 2>&1; then
            echo -e "${GREEN}  ✓ Secret restored${NC}"
        else
            echo -e "${RED}  ✗ Failed to restore secret${NC}"
            continue
        fi

        # Wait for AWS to process restoration
        echo -e "${YELLOW}  Waiting for AWS to process...${NC}"
        sleep 3

        echo -e "${YELLOW}  Step 2: Force deleting immediately...${NC}"
        if aws secretsmanager delete-secret \
            --secret-id "${SECRET_NAME}" \
            --force-delete-without-recovery \
            --region "${AWS_REGION}" \
            > /dev/null 2>&1; then
            echo -e "${GREEN}  ✓ Secret deleted immediately (no recovery window)${NC}"
        else
            echo -e "${RED}  ✗ Failed to delete secret${NC}"
        fi
    else
        echo -e "${YELLOW}⚠ Secret exists and is active${NC}"
        echo -e "${YELLOW}  Force deleting immediately...${NC}"

        if aws secretsmanager delete-secret \
            --secret-id "${SECRET_NAME}" \
            --force-delete-without-recovery \
            --region "${AWS_REGION}" \
            > /dev/null 2>&1; then
            echo -e "${GREEN}  ✓ Secret deleted immediately (no recovery window)${NC}"
        else
            echo -e "${RED}  ✗ Failed to delete secret${NC}"
        fi
    fi

    echo ""
done

echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}Cleanup completed!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo -e "${YELLOW}You can now run 'terraform apply' again.${NC}"
