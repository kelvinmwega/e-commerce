# Next Phase Plan: Serverless Optimization & Enterprise Readiness

> **Phase**: 2.0 - Production Hardening & DynamoDB Migration
> **Timeline**: February - March 2025 (6-8 weeks)
> **Status**: 📋 Planning
> **Prerequisites**: ✅ POC Complete (Phase 1.0)

---

## Executive Summary

This document outlines the **complete roadmap** for transitioning the Car Parts E-Commerce serverless application from **POC to enterprise-ready production**. The plan encompasses:

1. **DynamoDB Migration**: Replace MongoDB Atlas with DynamoDB (91% cost reduction)
2. **Environment Isolation**: Separate AWS accounts for test/prod (security + compliance)
3. **IaC Flexibility**: Support Terraform OR AWS CDK deployment (developer choice)
4. **Security Hardening**: Lambda authorizer, WAF rules, encryption at rest/transit
5. **Observability**: CloudWatch dashboards, X-Ray tracing, automated alarms

**Expected Outcomes**:

- ✅ **$72/month cost reduction** (MongoDB $57 + optimization $15)
- ✅ **99.99% SLA** (multi-AZ deployment, DynamoDB global tables)
- ✅ **10x faster deployment** (CDK option for TypeScript developers)
- ✅ **Enterprise security** (least privilege IAM, secret rotation, audit logs)

---

## Table of Contents

1. [Phase Overview](#phase-overview)
2. [Environment Isolation Strategy](#environment-isolation-strategy)
3. [Infrastructure as Code Flexibility](#infrastructure-as-code-flexibility)
4. [DynamoDB Migration](#dynamodb-migration)
5. [Security Enhancements](#security-enhancements)
6. [Observability & Monitoring](#observability--monitoring)
7. [Performance Optimization](#performance-optimization)
8. [CI/CD Pipeline Enhancements](#cicd-pipeline-enhancements)
9. [Timeline & Milestones](#timeline--milestones)
10. [Risk Management](#risk-management)

---

## Phase Overview

### Current State (Phase 1.0 - POC Complete)

| Aspect         | Status                                   |
| -------------- | ---------------------------------------- |
| Architecture   | ✅ Serverless (Lambda + API Gateway)     |
| Database       | ⚠️ MongoDB Atlas M0/M10 ($57/month)      |
| Infrastructure | ✅ Terraform (modular design)            |
| CI/CD          | ✅ GitHub Actions (auto-deploy)          |
| Environments   | ⚠️ Shared AWS account (test + prod)      |
| Authentication | ⚠️ JWT (no API Gateway authorizer)       |
| Monitoring     | ⚠️ Basic CloudWatch logs                 |
| Cost           | $77.80/month (prod) + $2.45/month (test) |

### Target State (Phase 2.0 - Production Ready)

| Aspect         | Target                                   |
| -------------- | ---------------------------------------- |
| Architecture   | ✅ Serverless (optimized)                |
| Database       | ✅ DynamoDB ($5/month)                   |
| Infrastructure | ✅ Terraform OR CDK (user choice)        |
| CI/CD          | ✅ GitHub Actions (enhanced)             |
| Environments   | ✅ Separate AWS accounts (isolated)      |
| Authentication | ✅ Lambda authorizer (API Gateway)       |
| Monitoring     | ✅ X-Ray tracing + CloudWatch dashboards |
| Cost           | $10.00/month (prod) + $2.50/month (test) |

**Cost Savings**: $72.75/month (87% reduction)

---

## Environment Isolation Strategy

### Problem Statement

**Current Issue**: Test and production environments share the same AWS account, creating risks:

- ❌ **Accidental deletion**: Engineer deletes prod resource thinking it's test
- ❌ **IAM conflicts**: Same role names cause deployment failures
- ❌ **Security risk**: Test credentials can access prod data
- ❌ **Cost tracking**: Difficult to separate test vs. prod costs
- ❌ **Compliance**: SOC2/HIPAA require environment isolation

### Solution: AWS Organizations Multi-Account Strategy

**Architecture**:

```
AWS Organization (Root Account)
├── Management Account (billing, root users)
├── Test Account (AWS Account ID: 111111111111)
│   ├── Lambda functions (carparts-*-test)
│   ├── DynamoDB table (carparts-data-test)
│   ├── S3 bucket (carparts-images-test-111111111111)
│   └── API Gateway (https://test-api.example.com)
└── Production Account (AWS Account ID: 222222222222)
    ├── Lambda functions (carparts-*-prod)
    ├── DynamoDB table (carparts-data-prod)
    ├── S3 bucket (carparts-images-prod-222222222222)
    └── API Gateway (https://api.example.com)
```

### Implementation Steps

#### 1. Create AWS Organization

**Management Account Setup**:

```bash
# Enable AWS Organizations
aws organizations create-organization --feature-set ALL

# Create Organizational Units (OUs)
aws organizations create-organizational-unit \
  --parent-id r-xxxx \
  --name "Workloads"

aws organizations create-organizational-unit \
  --parent-id ou-xxxx \
  --name "Development"

aws organizations create-organizational-unit \
  --parent-id ou-xxxx \
  --name "Production"
```

#### 2. Create Member Accounts

**Test Account**:

```bash
aws organizations create-account \
  --email carparts-test@example.com \
  --account-name "CarParts Test" \
  --role-name OrganizationAccountAccessRole
```

**Production Account**:

```bash
aws organizations create-account \
  --email carparts-prod@example.com \
  --account-name "CarParts Production" \
  --role-name OrganizationAccountAccessRole
```

#### 3. Cross-Account IAM Roles

**GitHub Actions Role (Test Account)**:

```hcl
# deployment/modules/security/github-actions-role.tf

resource "aws_iam_role" "github_actions" {
  name = "GitHubActionsDeploymentRole"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Principal = {
          AWS = "arn:aws:iam::MANAGEMENT_ACCOUNT_ID:root"
        }
        Action = "sts:AssumeRole"
        Condition = {
          StringEquals = {
            "sts:ExternalId" = var.github_oidc_subject
          }
        }
      }
    ]
  })

  managed_policy_arns = [
    "arn:aws:iam::aws:policy/PowerUserAccess",  # Deploy infrastructure
    aws_iam_policy.deploy_lambda.arn
  ]
}

resource "aws_iam_policy" "deploy_lambda" {
  name = "DeployLambdaPolicy"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "lambda:*",
          "apigateway:*",
          "dynamodb:*",
          "s3:*",
          "secretsmanager:*",
          "kms:*",
          "cloudwatch:*",
          "logs:*",
          "xray:*"
        ]
        Resource = "*"
      }
    ]
  })
}
```

#### 4. Update CI/CD Pipeline

**GitHub Actions Workflow** (`.github/workflows/build-deploy.yml`):

```yaml
jobs:
  deploy:
    name: Deploy to ${{ matrix.environment }}
    runs-on: ubuntu-latest
    strategy:
      matrix:
        include:
          - environment: test
            aws_account_id: '111111111111'
            role_name: GitHubActionsDeploymentRole
          - environment: prod
            aws_account_id: '222222222222'
            role_name: GitHubActionsDeploymentRole

    steps:
      - name: Configure AWS credentials (Assume Role)
        uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: arn:aws:iam::${{ matrix.aws_account_id }}:role/${{ matrix.role_name }}
          role-session-name: GitHubActions-${{ github.run_id }}
          aws-region: us-east-1

      - name: Terraform Apply
        working-directory: ./deployment
        env:
          TF_VAR_environment: ${{ matrix.environment }}
          TF_VAR_aws_account_id: ${{ matrix.aws_account_id }}
        run: |
          terraform apply -auto-approve \
            -var-file="environments/${{ matrix.environment }}.tfvars"
```

#### 5. Terraform Backend Separation

**Separate State Buckets per Account**:

```hcl
# deployment/backend.tf

terraform {
  backend "s3" {
    # Test account: carparts-terraform-state-111111111111
    # Prod account: carparts-terraform-state-222222222222
    bucket         = "carparts-terraform-state-${data.aws_caller_identity.current.account_id}"
    key            = "terraform.tfstate"
    region         = "us-east-1"
    encrypt        = true
    dynamodb_table = "carparts-terraform-locks"
  }
}
```

#### 6. Cost Allocation Tags

**Tag All Resources**:

```hcl
locals {
  common_tags = {
    Project     = "CarParts"
    Environment = var.environment
    ManagedBy   = "Terraform"
    CostCenter  = var.environment == "prod" ? "Production" : "Development"
    Owner       = "kelvin@appartery.com"
  }
}
```

**Cost Allocation Reports**:

```bash
# Enable cost allocation tags
aws ce get-cost-and-usage \
  --time-period Start=2025-02-01,End=2025-02-28 \
  --granularity MONTHLY \
  --metrics "UnblendedCost" \
  --group-by Type=TAG,Key=Environment
```

### Migration Checklist

- [ ] Create AWS Organization
- [ ] Create test AWS account
- [ ] Create prod AWS account
- [ ] Configure cross-account IAM roles
- [ ] Update GitHub Actions workflows (assume role)
- [ ] Create separate Terraform state buckets
- [ ] Deploy infrastructure to test account
- [ ] Validate test environment isolation
- [ ] Deploy infrastructure to prod account
- [ ] Update DNS records (test-api.example.com, api.example.com)
- [ ] Verify cost allocation tags
- [ ] Document runbook for account access

---

## Infrastructure as Code Flexibility

### Problem Statement

**Current**: Only Terraform supported. Developers comfortable with TypeScript may prefer AWS CDK.

**Goal**: Support **both Terraform AND AWS CDK**, allowing users to choose their preferred IaC tool.

### Solution: Dual IaC Support

**GitHub Actions Workflow Input**:

```yaml
on:
  workflow_dispatch:
    inputs:
      iac_tool:
        description: 'Infrastructure as Code tool'
        required: true
        type: choice
        options:
          - terraform
          - cdk
        default: terraform
```

### Terraform vs. CDK Comparison

| Feature               | Terraform                  | AWS CDK                             |
| --------------------- | -------------------------- | ----------------------------------- |
| **Language**          | HCL (HashiCorp)            | TypeScript, Python, Java, Go        |
| **Learning Curve**    | Moderate (new syntax)      | Low (familiar programming language) |
| **Multi-Cloud**       | ✅ Yes (AWS, GCP, Azure)   | ❌ AWS only                         |
| **State Management**  | S3 + DynamoDB              | CloudFormation                      |
| **Type Safety**       | ❌ No                      | ✅ Yes (TypeScript)                 |
| **Community**         | Large (mature)             | Growing (newer)                     |
| **IDE Support**       | Basic                      | Excellent (IntelliSense)            |
| **Abstraction Level** | Low-level (explicit)       | High-level (constructs)             |
| **Deployment Speed**  | Fast (parallel operations) | Moderate (CloudFormation limits)    |
| **Cost**              | Free (open-source)         | Free (open-source)                  |

**Recommendation**:

- **Choose Terraform** if: Multi-cloud, mature tooling, HCL expertise
- **Choose CDK** if: TypeScript developers, AWS-only, rapid prototyping

### CDK Implementation

#### Project Structure

```
infrastructure/
├── terraform/           # Existing Terraform code
│   ├── main.tf
│   ├── variables.tf
│   └── modules/
└── cdk/                 # New CDK code
    ├── bin/
    │   └── app.ts       # CDK app entry point
    ├── lib/
    │   ├── lambda-stack.ts
    │   ├── dynamodb-stack.ts
    │   ├── api-gateway-stack.ts
    │   └── storage-stack.ts
    ├── cdk.json
    ├── package.json
    └── tsconfig.json
```

#### CDK Stack Example

**Lambda Stack** (`infrastructure/cdk/lib/lambda-stack.ts`):

```typescript
import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';

export class LambdaStack extends cdk.Stack {
  public readonly authFunction: lambda.Function;
  public readonly usersFunction: lambda.Function;

  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const environment = this.node.tryGetContext('environment') || 'test';

    // Shared Lambda Layer
    const sharedLayer = new lambda.LayerVersion(this, 'SharedLayer', {
      code: lambda.Code.fromAsset('../dist/shared-layer.zip'),
      compatibleRuntimes: [lambda.Runtime.NODEJS_20_X],
      description: 'Shared utilities: DB client, HTTP, validation, JWT'
    });

    // Auth Lambda
    this.authFunction = new lambda.Function(this, 'AuthFunction', {
      functionName: `carparts-auth-${environment}`,
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('../dist/lambdas/auth.zip'),
      memorySize: 128,
      timeout: cdk.Duration.seconds(10),
      layers: [sharedLayer],
      environment: {
        NODE_ENV: environment,
        LOG_LEVEL: environment === 'prod' ? 'info' : 'debug',
        TABLE_NAME: cdk.Fn.importValue('DynamoDBTableName')
      },
      tracing: lambda.Tracing.ACTIVE // X-Ray enabled
    });

    // Grant DynamoDB access
    const tableArn = cdk.Fn.importValue('DynamoDBTableArn');
    this.authFunction.addToRolePolicy(
      new iam.PolicyStatement({
        effect: iam.Effect.ALLOW,
        actions: ['dynamodb:GetItem', 'dynamodb:PutItem', 'dynamodb:Query'],
        resources: [tableArn, `${tableArn}/index/*`]
      })
    );

    // Output function ARN
    new cdk.CfnOutput(this, 'AuthFunctionArn', {
      value: this.authFunction.functionArn,
      exportName: 'AuthFunctionArn'
    });
  }
}
```

**DynamoDB Stack** (`infrastructure/cdk/lib/dynamodb-stack.ts`):

```typescript
import * as cdk from 'aws-cdk-lib';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import { Construct } from 'constructs';

export class DynamoDBStack extends cdk.Stack {
  public readonly table: dynamodb.Table;

  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const environment = this.node.tryGetContext('environment') || 'test';

    this.table = new dynamodb.Table(this, 'DataTable', {
      tableName: `carparts-data-${environment}`,
      partitionKey: { name: 'PK', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'SK', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      encryption: dynamodb.TableEncryption.AWS_MANAGED,
      pointInTimeRecovery: environment === 'prod',
      removalPolicy:
        environment === 'prod'
          ? cdk.RemovalPolicy.RETAIN
          : cdk.RemovalPolicy.DESTROY
    });

    // GSI1: Email Lookup
    this.table.addGlobalSecondaryIndex({
      indexName: 'GSI1-Email',
      partitionKey: { name: 'Email', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'EntityType', type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL
    });

    // GSI2: Product Search
    this.table.addGlobalSecondaryIndex({
      indexName: 'GSI2-ProductSearch',
      partitionKey: { name: 'EntityType', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'ProductName', type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.KEYS_ONLY
    });

    // Outputs
    new cdk.CfnOutput(this, 'TableName', {
      value: this.table.tableName,
      exportName: 'DynamoDBTableName'
    });

    new cdk.CfnOutput(this, 'TableArn', {
      value: this.table.tableArn,
      exportName: 'DynamoDBTableArn'
    });
  }
}
```

**CDK App** (`infrastructure/cdk/bin/app.ts`):

```typescript
#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { DynamoDBStack } from '../lib/dynamodb-stack';
import { LambdaStack } from '../lib/lambda-stack';
import { ApiGatewayStack } from '../lib/api-gateway-stack';
import { StorageStack } from '../lib/storage-stack';

const app = new cdk.App();

const environment = app.node.tryGetContext('environment') || 'test';
const awsEnv = {
  account: process.env.CDK_DEFAULT_ACCOUNT,
  region: process.env.CDK_DEFAULT_REGION || 'us-east-1'
};

// Stack dependencies
const dynamodbStack = new DynamoDBStack(
  app,
  `CarPartsDynamoDB-${environment}`,
  {
    env: awsEnv,
    stackName: `carparts-dynamodb-${environment}`
  }
);

const lambdaStack = new LambdaStack(app, `CarPartsLambda-${environment}`, {
  env: awsEnv,
  stackName: `carparts-lambda-${environment}`
});

const apiStack = new ApiGatewayStack(app, `CarPartsAPI-${environment}`, {
  env: awsEnv,
  stackName: `carparts-api-${environment}`,
  authFunction: lambdaStack.authFunction,
  usersFunction: lambdaStack.usersFunction
});

const storageStack = new StorageStack(app, `CarPartsStorage-${environment}`, {
  env: awsEnv,
  stackName: `carparts-storage-${environment}`
});

app.synth();
```

#### GitHub Actions CDK Deployment

**Workflow** (`.github/workflows/deploy-cdk.yml`):

```yaml
name: Deploy with CDK

on:
  workflow_dispatch:
    inputs:
      environment:
        type: choice
        options: [test, prod]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 20

      - name: Install CDK
        run: npm install -g aws-cdk

      - name: Install dependencies
        working-directory: ./infrastructure/cdk
        run: npm ci

      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: arn:aws:iam::${{ secrets.AWS_ACCOUNT_ID }}:role/GitHubActionsDeploymentRole
          aws-region: us-east-1

      - name: CDK Bootstrap (first-time setup)
        working-directory: ./infrastructure/cdk
        run: |
          cdk bootstrap aws://${{ secrets.AWS_ACCOUNT_ID }}/us-east-1 \
            --context environment=${{ github.event.inputs.environment }}

      - name: CDK Deploy
        working-directory: ./infrastructure/cdk
        run: |
          cdk deploy --all \
            --context environment=${{ github.event.inputs.environment }} \
            --require-approval never
```

### Migration Path

**Existing Terraform Users**: No changes required (keep using Terraform)

**New CDK Users**:

1. Initialize CDK: `cd infrastructure/cdk && npm install`
2. Bootstrap: `cdk bootstrap`
3. Deploy: `cdk deploy --all --context environment=test`

---

## DynamoDB Migration

**See [DYNAMODB-MIGRATION-PLAN.md](DYNAMODB-MIGRATION-PLAN.md) for complete details.**

### Summary

**Timeline**: 3-4 weeks

**Phases**:

1. **Week 1**: Dual-write (MongoDB + DynamoDB)
2. **Week 2**: Backfill historical data
3. **Week 3**: Switch to DynamoDB reads
4. **Week 4**: Decommission MongoDB

**Cost Savings**: $57/month → $5/month (91% reduction)

**Risk Mitigation**:

- Dual-write pattern (zero downtime)
- Phased rollout (easy rollback)
- Data validation (compare MongoDB vs. DynamoDB)
- Full backups (safety net)

---

## Security Enhancements

### 1. Lambda Authorizer Implementation

**Purpose**: Protect API routes with JWT verification at API Gateway level.

**Architecture**:

```
User Request
  ↓
API Gateway
  ↓ (Authorization: Bearer <token>)
Lambda Authorizer
  ↓ (Verify JWT, check expiration)
  ↓ (Return IAM policy: Allow/Deny)
API Gateway
  ↓ (If allowed)
Lambda Function (Auth, Users, Products)
```

**Implementation** ([src/lambdas/authorizer/handler.ts](src/lambdas/authorizer/handler.ts)):

```typescript
import {
  APIGatewayAuthorizerResult,
  APIGatewayTokenAuthorizerEvent,
  Context
} from 'aws-lambda';
import { verifyToken } from '@layer/jwt';
import { createContextLogger } from '@layer/logger';

export async function handler(
  event: APIGatewayTokenAuthorizerEvent,
  context: Context
): Promise<APIGatewayAuthorizerResult> {
  const log = createContextLogger(context);

  try {
    // Extract token from Authorization header
    const token = event.authorizationToken.replace('Bearer ', '');

    // Verify JWT
    const payload = await verifyToken(token);

    log.info({ userId: payload.sub }, 'Token verified');

    // Return Allow policy
    return {
      principalId: payload.sub,
      policyDocument: {
        Version: '2012-10-17',
        Statement: [
          {
            Action: 'execute-api:Invoke',
            Effect: 'Allow',
            Resource: event.methodArn
          }
        ]
      },
      context: {
        userId: payload.sub,
        email: payload.email,
        role: payload.role
      }
    };
  } catch (error) {
    log.error({ error }, 'Token verification failed');

    // Return Deny policy
    return {
      principalId: 'unauthorized',
      policyDocument: {
        Version: '2012-10-17',
        Statement: [
          {
            Action: 'execute-api:Invoke',
            Effect: 'Deny',
            Resource: event.methodArn
          }
        ]
      }
    };
  }
}
```

**API Gateway Configuration**:

```hcl
resource "aws_apigatewayv2_authorizer" "jwt" {
  api_id           = aws_apigatewayv2_api.api.id
  authorizer_type  = "REQUEST"
  authorizer_uri   = module.lambda_authorizer.function_invoke_arn
  identity_sources = ["$request.header.Authorization"]
  name             = "jwt-authorizer"

  authorizer_payload_format_version = "2.0"
  enable_simple_responses           = false
  authorizer_result_ttl_in_seconds  = 300  # Cache for 5 minutes
}
```

### 2. Secrets Rotation

**AWS Secrets Manager Automatic Rotation**:

```hcl
resource "aws_secretsmanager_secret_rotation" "jwt" {
  secret_id           = aws_secretsmanager_secret.jwt_secret.id
  rotation_lambda_arn = aws_lambda_function.rotate_secret.arn

  rotation_rules {
    automatically_after_days = 30
  }
}
```

### 3. WAF Rules (API Gateway Protection)

**Web Application Firewall**:

```hcl
resource "aws_wafv2_web_acl" "api" {
  name  = "${var.project_name}-api-waf-${var.environment}"
  scope = "REGIONAL"

  default_action {
    allow {}
  }

  # Rate limiting: 100 requests per 5 minutes per IP
  rule {
    name     = "RateLimitRule"
    priority = 1

    action {
      block {}
    }

    statement {
      rate_based_statement {
        limit              = 100
        aggregate_key_type = "IP"
      }
    }

    visibility_config {
      cloudwatch_metrics_enabled = true
      metric_name                = "RateLimitRule"
      sampled_requests_enabled   = true
    }
  }

  # Block known bad IPs
  rule {
    name     = "AWSManagedRulesAmazonIpReputationList"
    priority = 2

    override_action {
      none {}
    }

    statement {
      managed_rule_group_statement {
        name        = "AWSManagedRulesAmazonIpReputationList"
        vendor_name = "AWS"
      }
    }

    visibility_config {
      cloudwatch_metrics_enabled = true
      metric_name                = "AWSManagedRulesAmazonIpReputationList"
      sampled_requests_enabled   = true
    }
  }
}
```

---

## Observability & Monitoring

### 1. X-Ray Tracing

**Enable Distributed Tracing**:

```typescript
// All Lambda functions already have X-Ray enabled
environment_variables = {
  AWS_XRAY_TRACING_NAME = '${var.project_name}-${each.value.name}'
};

enable_xray = true;
```

**X-Ray Service Map** (automatic):

```
User → API Gateway → Lambda Authorizer → Auth Lambda → DynamoDB
                                       ↓
                                     Secrets Manager
```

### 2. CloudWatch Dashboards

**Create Dashboard** ([deployment/modules/observability/dashboard.tf](deployment/modules/observability/dashboard.tf)):

```hcl
resource "aws_cloudwatch_dashboard" "main" {
  dashboard_name = "${var.project_name}-${var.environment}"

  dashboard_body = jsonencode({
    widgets = [
      {
        type = "metric"
        properties = {
          metrics = [
            ["AWS/Lambda", "Invocations", { stat = "Sum" }],
            [".", "Errors", { stat = "Sum" }],
            [".", "Duration", { stat = "Average" }]
          ]
          period = 300
          stat   = "Average"
          region = var.aws_region
          title  = "Lambda Metrics"
        }
      },
      {
        type = "metric"
        properties = {
          metrics = [
            ["AWS/DynamoDB", "ConsumedReadCapacityUnits", { stat = "Sum" }],
            [".", "ConsumedWriteCapacityUnits", { stat = "Sum" }]
          ]
          period = 300
          stat   = "Sum"
          region = var.aws_region
          title  = "DynamoDB Capacity"
        }
      }
    ]
  })
}
```

### 3. CloudWatch Alarms

**Lambda Error Rate Alarm**:

```hcl
resource "aws_cloudwatch_metric_alarm" "lambda_errors" {
  alarm_name          = "${var.project_name}-lambda-errors-${var.environment}"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 2
  metric_name         = "Errors"
  namespace           = "AWS/Lambda"
  period              = 300
  statistic           = "Sum"
  threshold           = 10  # Alert if > 10 errors in 5 minutes
  alarm_description   = "Lambda errors exceeded threshold"
  alarm_actions       = [aws_sns_topic.alerts.arn]
}
```

---

## Performance Optimization

### 1. Provisioned Concurrency

**Eliminate Cold Starts for Critical Functions**:

```hcl
resource "aws_lambda_provisioned_concurrency_config" "auth" {
  function_name                     = module.lambda_functions["auth"].function_name
  provisioned_concurrent_executions = 2  # Keep 2 instances warm

  qualifier = aws_lambda_alias.live.name
}
```

**Cost**: $8.64/month (2 instances × 128MB × $0.0000041667 per GB-second)

**Benefit**: 0ms cold start latency for auth operations

### 2. Lambda@Edge (Future)

**Geo-Distributed API**:

```hcl
resource "aws_cloudfront_distribution" "api" {
  enabled = true

  origin {
    domain_name = aws_apigatewayv2_api.api.api_endpoint
    origin_id   = "APIGateway"
  }

  default_cache_behavior {
    allowed_methods        = ["GET", "HEAD", "OPTIONS", "PUT", "POST", "PATCH", "DELETE"]
    cached_methods         = ["GET", "HEAD", "OPTIONS"]
    target_origin_id       = "APIGateway"
    viewer_protocol_policy = "redirect-to-https"

    lambda_function_association {
      event_type   = "viewer-request"
      lambda_arn   = aws_lambda_function.edge_auth.qualified_arn
      include_body = false
    }
  }
}
```

---

## CI/CD Pipeline Enhancements

### 1. IaC Tool Selection Input

**Workflow Enhancement**:

```yaml
on:
  workflow_dispatch:
    inputs:
      iac_tool:
        description: 'Infrastructure tool'
        type: choice
        options:
          - terraform
          - cdk
      environment:
        type: choice
        options:
          - test
          - prod

jobs:
  deploy-terraform:
    if: github.event.inputs.iac_tool == 'terraform'
    # ... existing Terraform deployment

  deploy-cdk:
    if: github.event.inputs.iac_tool == 'cdk'
    # ... CDK deployment steps
```

### 2. Automated Rollback

**Deployment Validation**:

```yaml
- name: Run E2E Tests
  id: e2e-tests
  run: npm run test:e2e
  continue-on-error: true

- name: Rollback on Failure
  if: steps.e2e-tests.outcome == 'failure'
  run: |
    echo "E2E tests failed, rolling back deployment"
    terraform apply -auto-approve -var-file=previous-state.tfvars
```

---

## Timeline & Milestones

### Week 1-2: Environment Isolation

- [ ] Create AWS Organization
- [ ] Create test and prod AWS accounts
- [ ] Configure cross-account IAM roles
- [ ] Update CI/CD pipelines for multi-account deployment
- [ ] Deploy infrastructure to both accounts
- [ ] Validate cost allocation tags

### Week 3-4: DynamoDB Migration (Test Environment)

- [ ] Create DynamoDB table (test)
- [ ] Implement `dynamodb-client.ts` layer module
- [ ] Update Lambda functions (dual-write pattern)
- [ ] Backfill historical data
- [ ] Switch to DynamoDB reads
- [ ] Stop MongoDB writes
- [ ] Delete MongoDB cluster (test)

### Week 5-6: DynamoDB Migration (Production Environment)

- [ ] Create DynamoDB table (prod)
- [ ] Deploy updated Lambda functions (dual-write)
- [ ] Backfill production data
- [ ] Switch to DynamoDB reads (gradual rollout)
- [ ] Monitor for 1 week
- [ ] Stop MongoDB writes
- [ ] Delete MongoDB cluster (prod)

### Week 7-8: Security & Observability

- [ ] Implement Lambda authorizer
- [ ] Configure WAF rules
- [ ] Enable X-Ray tracing
- [ ] Create CloudWatch dashboards
- [ ] Configure CloudWatch alarms
- [ ] Implement secret rotation
- [ ] Security audit

### Week 9 (Optional): CDK Implementation

- [ ] Implement CDK stacks (DynamoDB, Lambda, API Gateway, Storage)
- [ ] Create CDK deployment workflow
- [ ] Test CDK deployment in test environment
- [ ] Document CDK usage in README

---

## Risk Management

### Identified Risks

| Risk                           | Probability | Impact | Mitigation                                 |
| ------------------------------ | ----------- | ------ | ------------------------------------------ |
| DynamoDB migration data loss   | Low         | High   | Dual-write pattern, backups, validation    |
| Account isolation breaks CI/CD | Medium      | Medium | Test in sandbox account first              |
| Cold start latency increases   | Low         | Medium | Provisioned concurrency for critical paths |
| Cost overruns                  | Low         | Low    | CloudWatch billing alarms, budget alerts   |
| Security vulnerability         | Low         | High   | Security audit, penetration testing        |

### Rollback Strategies

**DynamoDB Migration**:

- Phase 1-3: Revert to MongoDB reads (< 5 min downtime)
- Phase 4: Restore MongoDB cluster from backup (30 min downtime)

**Environment Isolation**:

- Revert to shared account deployment (redeploy with original Terraform backend)

**CDK Deployment**:

- Use CloudFormation rollback (automatic on failure)

---

## Conclusion

This comprehensive plan transforms the Car Parts E-Commerce application from **POC to enterprise-ready production** with:

✅ **91% database cost reduction** (DynamoDB migration)
✅ **Enhanced security** (Lambda authorizer, WAF, secret rotation)
✅ **Complete environment isolation** (separate AWS accounts)
✅ **Developer flexibility** (Terraform OR CDK support)
✅ **Production-grade observability** (X-Ray, CloudWatch, alarms)

**Estimated Timeline**: 6-8 weeks (Feb-Mar 2025)

**Total Cost After Migration**:

- Test: $2.50/month
- Prod: $10.00/month
- **Total**: $12.50/month (85% reduction from current $80/month)

**Next Steps**:

1. Review and approve plan
2. Create GitHub project board for tracking
3. Start with Week 1: Environment Isolation
4. Execute DynamoDB migration (Week 3-6)
5. Security hardening (Week 7-8)
6. Optional: CDK implementation (Week 9)

---

**Maintained by**: Kelvin Mwega (App Artery)
**Last Updated**: January 2025
**Status**: 📋 Ready for Execution
**Related Documents**:

- [POC-LEARNINGS.md](POC-LEARNINGS.md) - Phase 1 learnings
- [DYNAMODB-MIGRATION-PLAN.md](DYNAMODB-MIGRATION-PLAN.md) - Detailed migration guide
- [CLAUDE.md](CLAUDE.md) - Development guide
