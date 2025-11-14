# Infrastructure Deployment

> Serverless AWS infrastructure for Car Parts E-Commerce POC

## Overview

This Terraform configuration deploys a fully serverless API backend with separate **test** and **prod** environments. The infrastructure is production-ready and has been validated through both local deployments and CI/CD automation.

```mermaid
graph TB
    subgraph "Infrastructure Modules"
        NET[Networking<br/>VPC, Subnets]
        SEC[Security<br/>Secrets, IAM, WAF]
        MONGO[MongoDB Atlas<br/>Database Cluster]
        LAMBDA[Lambda<br/>5 Functions + Layer]
        API[API Gateway<br/>HTTP API + Auth]
        STORE[Storage<br/>S3 + CloudFront]
        OBS[Observability<br/>CloudWatch, X-Ray]
    end

    NET --> LAMBDA
    SEC --> LAMBDA
    MONGO --> LAMBDA
    LAMBDA --> API
    LAMBDA --> STORE
    LAMBDA --> OBS

    style LAMBDA fill:#FF9900
    style MONGO fill:#47A248
    style API fill:#FF4F8B
```

## Environment Configuration

### Test Environment (`test.tfvars`)

- **MongoDB**: M0 free tier (shared cluster)
- **Lambda**: No provisioned concurrency
- **Networking**: No NAT gateway or VPC peering
- **Storage**: S3 only (no CloudFront)
- **Security**: WAF disabled
- **Logs**: 3-day retention
- **Cost**: ~$0-5/month

### Production Environment (`prod.tfvars`)

- **MongoDB**: M0 free tier (POC phase, upgrade to M10+ post-POC)
- **Lambda**: Provisioned concurrency disabled for faster deployments
- **Networking**: VPC ready (peering disabled for M0)
- **Storage**: S3 + CloudFront enabled
- **Security**: WAF enabled
- **Logs**: 7-day retention
- **Cost**: ~$10-30/month (POC), $50-200/month (production tier)

```mermaid
flowchart LR
    subgraph TEST["Test Environment"]
        T1[M0 MongoDB]
        T2[5 Lambdas]
        T3[API Gateway]
        T4[S3 Only]
    end

    subgraph PROD["Prod Environment"]
        P1[M0 MongoDB*]
        P2[5 Lambdas]
        P3[API Gateway]
        P4[S3 + CloudFront]
        P5[WAF]
    end

    style TEST fill:#E3F2FD
    style PROD fill:#FFF3E0
```

\*POC phase uses M0. Upgrade to M10+ for dedicated resources and backups.

## Prerequisites

### Tools Required

```bash
# Terraform 1.6+
brew install terraform

# AWS CLI 2.x
brew install awscli

# Node.js 20.x (for Lambda builds)
brew install node@20
```

### AWS Setup

1. Configure AWS credentials:

```bash
aws configure
# Region: us-east-1
```

2. Run initial backend setup (first time only):

```bash
cd deployment
bash scripts/init.sh
```

This creates:

- S3 bucket: `carparts-terraform-state-{ACCOUNT_ID}`
- DynamoDB table: `terraform-state-lock`

### MongoDB Atlas Setup

1. Create account at [cloud.mongodb.com](https://cloud.mongodb.com)
2. Generate API keys: Organization → Access Manager → API Keys
3. Copy your Project ID from the URL

## Deployment

### Test Environment

```bash
cd deployment

# Initialize (first time only)
terraform init

# Review changes
terraform plan -var-file=environments/test.tfvars

# Deploy
terraform apply -var-file=environments/test.tfvars
```

### Production Environment

```bash
cd deployment

# Review changes
terraform plan -var-file=environments/prod.tfvars

# Deploy
terraform apply -var-file=environments/prod.tfvars
```

### Required Secrets

Set these environment variables before deploying:

```bash
export TF_VAR_mongodb_atlas_public_key="your-public-key"
export TF_VAR_mongodb_atlas_private_key="your-private-key"
export TF_VAR_jwt_secret="your-jwt-secret"
```

## CI/CD Automation

GitHub Actions automatically deploys on push:

- `develop` branch → test environment
- `main` branch → prod environment

Secrets are stored in GitHub repository secrets and passed to Terraform during deployment.

## Infrastructure Outputs

After deployment, Terraform outputs:

- API Gateway endpoint URL
- Lambda function ARNs
- S3 bucket name
- MongoDB connection details
- CloudFront distribution URL (prod only)

View outputs:

```bash
terraform output -json
```

## Cost Summary

| Component       | Test/Month | Prod/Month (POC) | Prod/Month (Scale) |
| --------------- | ---------- | ---------------- | ------------------ |
| MongoDB Atlas   | $0 (M0)    | $0 (M0)          | $57+ (M10+)        |
| Lambda          | ~$0        | ~$1-5            | ~$10-50            |
| API Gateway     | ~$0        | ~$1-5            | ~$10-30            |
| S3 + CloudFront | ~$0        | ~$2-5            | ~$5-20             |
| Secrets Manager | ~$0.80     | ~$0.80           | ~$0.80             |
| CloudWatch      | ~$2        | ~$3              | ~$10-30            |
| WAF             | $0         | ~$5              | ~$10-20            |
| **Total**       | **~$3**    | **~$15**         | **~$100-200**      |

## Module Structure

```
deployment/
├── main.tf              # Root configuration
├── variables.tf         # Input variables
├── outputs.tf          # Output values
├── backend.tf          # S3 state backend
├── environments/
│   ├── test.tfvars    # Test config
│   └── prod.tfvars    # Prod config
└── modules/
    ├── networking/     # VPC, subnets
    ├── security/       # Secrets, IAM, WAF
    ├── mongodb-atlas/  # Database cluster
    ├── lambda/         # Lambda functions
    ├── api-gateway/    # HTTP API
    ├── storage/        # S3, CloudFront
    └── observability/  # Logs, metrics, tracing
```

## AWS Secrets Manager Lifecycle

### Understanding Secret Deletion

AWS Secrets Manager uses **soft deletion** with a recovery window (7-30 days by default). When Terraform destroys secrets, they are **scheduled for deletion** rather than immediately deleted.

**This causes deployment errors** like:

```
Error: creating Secrets Manager Secret (carparts/prod/jwt_secret):
operation error Secrets Manager: CreateSecret, https response error
StatusCode: 400, InvalidRequestException: You can't create this secret
because a secret with this name is already scheduled for deletion.
```

### Automated Solution (Recommended)

Both GitHub Actions workflows automatically handle secret cleanup:

**Build & Deploy Workflow** ([build-deploy.yml](../.github/workflows/build-deploy.yml)):

- Runs cleanup **before** `terraform apply`
- Enabled by default (can be disabled via `cleanup_secrets: false` input)
- Safe to run (idempotent - won't fail if secrets don't exist)

**Destroy Workflow** ([destroy.yml](../.github/workflows/destroy.yml)):

- Runs cleanup **before** `terraform destroy`
- Ensures clean state for subsequent deployments

### Manual Cleanup

If deploying locally after a destroy, run the cleanup script:

```bash
# Syntax: ./scripts/cleanup-secrets.sh [PROJECT] [ENVIRONMENT] [REGION]

# Test environment
cd deployment
bash scripts/cleanup-secrets.sh carparts test us-east-1

# Production environment
bash scripts/cleanup-secrets.sh carparts prod us-east-1
```

**What the script does:**

1. Lists all secrets matching `carparts/{environment}/*`
2. For secrets **scheduled for deletion**:
   - Restores the secret (cancels deletion)
   - Force deletes immediately (no recovery window)
3. For **active secrets**:
   - Force deletes immediately
4. Confirms secrets are ready for Terraform to recreate

### Recovery Window Configuration

Configured in [modules/security/main.tf:54](modules/security/main.tf#L54):

```hcl
resource "aws_secretsmanager_secret" "this" {
  # ...
  recovery_window_in_days = var.environment == "prod" ? 30 : 0
  force_overwrite_replica_secret = true
}
```

- **Test environment**: `recovery_window_in_days = 0` (immediate deletion)
- **Production**: `recovery_window_in_days = 30` (30-day recovery window)

### Common Scenarios

**Scenario 1: Fresh Deploy After Destroy**

```bash
cd deployment

# Step 1: Cleanup orphaned secrets
bash scripts/cleanup-secrets.sh carparts test us-east-1

# Step 2: Deploy infrastructure
terraform apply -var-file=environments/test.tfvars
```

**Scenario 2: GitHub Actions Deploy Fails**

1. Go to **Actions** → **Build and Deploy**
2. Click **Run workflow**
3. Set `cleanup_secrets: true` (default)
4. Workflow will automatically clean up before applying

**Scenario 3: Check Secret Status Manually**

```bash
# List all secrets for environment
aws secretsmanager list-secrets \
  --query "SecretList[?starts_with(Name, 'carparts/prod/')].{Name:Name,Status:DeletedDate}" \
  --region us-east-1 \
  --output table

# Restore a specific secret
aws secretsmanager restore-secret \
  --secret-id carparts/prod/jwt_secret \
  --region us-east-1

# Force delete without recovery
aws secretsmanager delete-secret \
  --secret-id carparts/prod/jwt_secret \
  --force-delete-without-recovery \
  --region us-east-1
```

### Secret Naming Convention

All secrets follow this pattern:

```
{project_name}/{environment}/{secret_key}
```

Examples:

- `carparts/test/jwt_secret`
- `carparts/test/mongodb_uri`
- `carparts/prod/jwt_secret`
- `carparts/prod/mongodb_uri`

### Best Practices

✅ **Do:**

- Run cleanup script before local deployments after destroy
- Use GitHub Actions workflows (cleanup is automated)
- Check secret status if deployment fails with "already scheduled for deletion"
- Set `recovery_window_in_days = 0` for test environments (faster cleanup)

❌ **Don't:**

- Manually delete secrets from AWS Console (use Terraform or cleanup script)
- Skip cleanup after destroy (will cause deployment failures)
- Use `force-unlock` on Terraform state without investigating lock cause
- Hardcode secrets in code (always use Secrets Manager)

## Troubleshooting

### Secrets Already Scheduled for Deletion

**Error**: `You can't create this secret because a secret with this name is already scheduled for deletion`

**Solution**:

```bash
cd deployment
bash scripts/cleanup-secrets.sh carparts <environment> us-east-1
terraform apply -var-file=environments/<environment>.tfvars
```

### State Locking Issues

```bash
# Force unlock (use with caution)
terraform force-unlock <LOCK_ID>
```

### MongoDB Connection Failures

- Verify API keys are correct
- Check MongoDB Atlas IP whitelist (should allow 0.0.0.0/0 for AWS Lambda)

### Lambda Deployment Timeouts

- Increase timeout in provider configuration
- Check build artifacts exist in `dist/` directory

## Cleanup

To destroy all infrastructure:

```bash
# Test environment
terraform destroy -var-file=environments/test.tfvars

# Production environment
terraform destroy -var-file=environments/prod.tfvars
```

**⚠️ Warning**: This will delete all data, including MongoDB databases and S3 objects!
