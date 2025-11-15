# ADR-001: Serverless Infrastructure for Car Parts E-Commerce Platform

## Metadata

| Attribute           | Value                                                  |
| ------------------- | ------------------------------------------------------ |
| **Status**          | Proposed                                               |
| **Date**            | 2025-10-31                                             |
| **Decision Makers** | Kelvin (Cloud Application Developer), App Artery Team  |
| **Stakeholders**    | Development Team, DevOps, Security Team, Finance       |
| **Revisit Date**    | 2026-04-30 (6 months post-deployment)                  |
| **Supersedes**      | N/A                                                    |
| **Related ADRs**    | ADR-002 (Database Migration), ADR-003 (CI/CD Pipeline) |

---

## Executive Summary

This Architecture Decision Record (ADR) documents the infrastructure decisions for migrating the Car Parts E-Commerce NestJS application from a traditional monolithic server deployment to a production-ready serverless architecture on AWS. The decision encompasses compute (AWS Lambda), API management (API Gateway), storage (S3), security (Secrets Manager, IAM), networking (VPC Peering), and observability (CloudWatch, X-Ray).

**Key Decision**: Adopt a fully serverless architecture using AWS Lambda, API Gateway, and managed services, provisioned via Terraform for Infrastructure as Code (IaC).

---

## Table of Contents

1. [Context](#context)
2. [Decision Drivers](#decision-drivers)
3. [Options Considered](#options-considered)
4. [Decision Outcome](#decision-outcome)
5. [Architecture Design](#architecture-design)
6. [Consequences](#consequences)
7. [Infrastructure Implementation](#infrastructure-implementation)
8. [Security Architecture](#security-architecture)
9. [Network Architecture](#network-architecture)
10. [Monitoring & Observability](#monitoring--observability)
11. [Cost Analysis](#cost-analysis)
12. [Risks & Mitigation](#risks--mitigation)
13. [Compliance & Governance](#compliance--governance)
14. [References](#references)

---

## Context

### Current State

The Car Parts E-Commerce application currently runs as a monolithic NestJS application deployed on a traditional server infrastructure:

**Technology Stack:**

- **Runtime**: NestJS (Node.js 20.x) on Express HTTP Server
- **Database**: MongoDB (Mongoose ORM)
- **File Storage**: Local filesystem for product images
- **Deployment**: Single server instance (likely EC2 or similar)
- **Modules**: Auth, Users, Products, Categories, Health

**Current Pain Points:**

1. **Scalability**: Manual scaling required; cannot handle traffic spikes efficiently
2. **Availability**: Single point of failure; downtime during deployments
3. **Cost Efficiency**: Server runs 24/7 regardless of actual usage
4. **Operational Overhead**: Manual server management, patching, monitoring
5. **Resource Utilization**: Poor resource utilization during low-traffic periods
6. **Deployment Complexity**: Downtime required for updates
7. **Global Performance**: No CDN; slow load times for geographically distant users

### Business Context

**Business Drivers:**

- Growing customer base requiring elastic scalability
- Need for 99.9% availability SLA
- Cost optimization initiatives (reduce infrastructure spend by ~30%)
- Faster time-to-market for new features
- Support for global expansion (multi-region strategy)
- Compliance requirements (SOC 2, PCI-DSS for payment data)

**Technical Constraints:**

- Must maintain backward compatibility with existing API contracts
- Zero data loss during migration
- Minimal downtime (< 1 hour) during cutover
- Support for existing MongoDB data model
- Preserve JWT-based authentication mechanism

---

## Decision Drivers

The following factors influenced the infrastructure architecture decision:

### Functional Requirements

1. **Elastic Scalability**: Handle 0 to 100,000+ concurrent requests without manual intervention
2. **High Availability**: 99.9% uptime SLA with automatic failover
3. **Geographic Distribution**: Low latency for users across multiple regions
4. **Security**: End-to-end encryption, secrets management, least privilege access
5. **Data Integrity**: ACID transactions for critical operations

### Non-Functional Requirements

1. **Performance**:
   - API response time < 500ms (p95)
   - Cold start < 1 second
   - Image load time < 2 seconds (via CDN)

2. **Cost Efficiency**:
   - Pay-per-use pricing model
   - Target: 40-50% cost reduction vs. current infrastructure
   - Predictable cost scaling with usage

3. **Operational Excellence**:
   - Zero server management
   - Automated deployments
   - Infrastructure as Code (IaC)
   - Self-healing capabilities

4. **Observability**:
   - Centralized logging
   - Distributed tracing
   - Real-time alerting
   - Performance metrics

5. **Developer Experience**:
   - Fast development cycles
   - Easy local testing
   - Clear separation of concerns
   - Minimal boilerplate

---

## Options Considered

### Option 1: AWS Serverless (Lambda + API Gateway) ⭐ **SELECTED**

**Description**: Full serverless architecture with Lambda functions, API Gateway, S3, and managed services.

**Architecture Components**:

- AWS Lambda (Node.js 20.x) for compute
- API Gateway (REST API) for HTTP routing
- Lambda Authorizer for JWT authentication
- MongoDB Atlas for database (VPC peered)
- S3 + CloudFront for static assets
- Secrets Manager for credentials
- CloudWatch + X-Ray for observability
- Terraform for IaC

**Pros**:

- ✅ **Zero server management**: No OS patching, scaling, or capacity planning
- ✅ **Auto-scaling**: Handles 0 to millions of requests automatically
- ✅ **Cost-effective**: Pay only for actual execution time (not idle time)
- ✅ **High availability**: Built-in redundancy across multiple AZs
- ✅ **Fast deployments**: Update individual functions without full redeployment
- ✅ **Ecosystem maturity**: Rich integration with AWS services
- ✅ **Security**: Managed security updates, IAM integration, encryption at rest/transit

**Cons**:

- ❌ **Cold start latency**: 500ms-3s for first invocation (mitigated with provisioned concurrency)
- ❌ **Execution time limits**: 15-minute max per invocation
- ❌ **Vendor lock-in**: Tight coupling to AWS ecosystem
- ❌ **Complexity**: Distributed system debugging challenges
- ❌ **Learning curve**: Team needs serverless expertise

**Cost Estimate**: ~$90-120/month for 1M requests

---

### Option 2: AWS ECS/Fargate Containers

**Description**: Containerized NestJS application deployed on AWS Fargate (serverless containers).

**Architecture Components**:

- ECS Fargate for container orchestration
- Application Load Balancer (ALB)
- ECR for container registry
- MongoDB Atlas or DocumentDB
- S3 + CloudFront for assets
- CloudWatch for monitoring

**Pros**:

- ✅ **Minimal code changes**: Deploy existing NestJS app with minor modifications
- ✅ **No cold starts**: Containers always warm
- ✅ **Flexibility**: Full control over runtime environment
- ✅ **Easier migration**: Closer to current architecture

**Cons**:

- ❌ **Higher baseline cost**: Containers run continuously (~$50-80/month minimum)
- ❌ **Slower scaling**: 30-60 seconds to provision new tasks
- ❌ **Container management**: Need to maintain Docker images, manage versions
- ❌ **Manual scaling policies**: Must configure auto-scaling rules
- ❌ **Health checks**: Need to implement and monitor

**Cost Estimate**: ~$150-200/month (higher baseline, linear scaling)

---

### Option 3: Traditional EC2 with Auto Scaling

**Description**: NestJS application on EC2 instances behind an ALB with auto-scaling groups.

**Architecture Components**:

- EC2 instances (t3.medium or similar)
- Auto Scaling Groups
- Application Load Balancer
- MongoDB on separate EC2 or managed service
- EBS volumes for storage

**Pros**:

- ✅ **Full control**: Complete control over OS, runtime, dependencies
- ✅ **No cold starts**: Always-on instances
- ✅ **Proven model**: Well-understood architecture
- ✅ **Easy debugging**: SSH access for troubleshooting

**Cons**:

- ❌ **High operational overhead**: OS patching, security updates, monitoring
- ❌ **Manual capacity planning**: Risk of over/under-provisioning
- ❌ **Higher costs**: Pay for idle capacity
- ❌ **Slower deployments**: Blue-green or rolling deployments more complex
- ❌ **Scaling latency**: 3-5 minutes to provision new instances
- ❌ **Single points of failure**: Need to implement HA ourselves

**Cost Estimate**: ~$180-250/month (higher operational costs)

---

## Decision Outcome

**Chosen Option**: **Option 1 - AWS Serverless (Lambda + API Gateway)**

### Rationale

The serverless architecture was selected based on the following decision matrix:

| Criteria                 | Weight | Lambda | Fargate | EC2  | Weighted Score   |
| ------------------------ | ------ | ------ | ------- | ---- | ---------------- |
| **Cost Efficiency**      | 25%    | 9/10   | 6/10    | 5/10 | Lambda: 2.25     |
| **Scalability**          | 25%    | 10/10  | 7/10    | 6/10 | Lambda: 2.50     |
| **Operational Overhead** | 20%    | 10/10  | 7/10    | 4/10 | Lambda: 2.00     |
| **Development Velocity** | 15%    | 7/10   | 8/10    | 6/10 | Lambda: 1.05     |
| **Performance**          | 10%    | 6/10   | 9/10    | 8/10 | Lambda: 0.60     |
| **Migration Effort**     | 5%     | 6/10   | 8/10    | 7/10 | Lambda: 0.30     |
| **Total**                | 100%   | -      | -       | -    | **Lambda: 8.70** |

**Key Decision Factors**:

1. **Cost Optimization**: Lambda's pay-per-execution model aligns with business goal of 40% cost reduction
2. **Elastic Scaling**: Automatic scaling to 0 during low traffic and infinite during spikes
3. **Operational Excellence**: Eliminates server management, aligning with team's focus on product development
4. **Business Alignment**: Supports global expansion through CloudFront CDN integration
5. **Modern Stack**: Positions team for future serverless-first initiatives

### Implementation Strategy

**Phased Rollout**:

1. **Phase 1**: Infrastructure provisioning (Terraform) - Week 1-2
2. **Phase 2**: Code transformation (NestJS → Lambda handlers) - Week 3-5
3. **Phase 3**: Testing and validation - Week 5-6
4. **Phase 4**: Blue-green deployment to production - Week 7
5. **Phase 5**: Monitoring and optimization - Week 8-10

---

## Architecture Design

### System Architecture Overview

```mermaid
graph TB
    subgraph "Client Layer"
        Client[Web/Mobile Clients]
        DNS[Route 53 DNS]
    end

    subgraph "CDN & Edge"
        CF[CloudFront CDN<br/>SSL/TLS<br/>DDoS Protection<br/>Edge Caching]
    end

    subgraph "API Layer - us-east-1"
        APIGW[API Gateway REST API<br/>Regional Endpoint<br/>Request Validation<br/>Throttling: 10K req/s]

        subgraph "Authorization"
            AuthZ[Lambda Authorizer<br/>JWT Validation<br/>IAM Policy Generation<br/>TTL: 300s cache]
        end
    end

    subgraph "Compute Layer"
        direction TB
        Lambda1[Auth Lambda<br/>256MB / 10s<br/>Signup/Signin/Signout]
        Lambda2[Users Lambda<br/>256MB / 10s<br/>Profile Management]
        Lambda3[Products Lambda<br/>512MB / 30s<br/>CRUD + S3 Upload]
        Lambda4[Categories Lambda<br/>256MB / 10s<br/>Category Management]
        Lambda5[Health Lambda<br/>128MB / 5s<br/>Health Checks]
    end

    subgraph "Data Layer - Multi-Region"
        direction LR
        subgraph "MongoDB Atlas - M10"
            Primary[(Primary Replica<br/>us-east-1)]
            Secondary1[(Secondary Replica<br/>us-west-2)]
            Secondary2[(Secondary Replica<br/>eu-west-1)]

            Primary -.Replication.-> Secondary1
            Primary -.Replication.-> Secondary2
        end

        S3[S3 Bucket<br/>carparts-products-prod<br/>Versioning Enabled<br/>Encryption: AES-256]
    end

    subgraph "Security & Secrets"
        Secrets[AWS Secrets Manager<br/>JWT_SECRET<br/>MONGO_URI<br/>API_KEYS<br/>Rotation: 90 days]

        subgraph "IAM"
            LambdaRole[Lambda Execution Roles<br/>Least Privilege Policies]
            AuthzRole[Authorizer Invocation Role]
        end
    end

    subgraph "Observability"
        CW[CloudWatch Logs<br/>Log Groups per Lambda<br/>Retention: 30 days]
        XRay[X-Ray Tracing<br/>Distributed Tracing<br/>Service Map]
        Alarms[CloudWatch Alarms<br/>Error Rate<br/>Latency<br/>Throttles]
        SNS[SNS Topics<br/>PagerDuty Integration]
    end

    subgraph "Network"
        VPC[VPC: 10.0.0.0/16]
        PrivSub1[Private Subnet 1<br/>10.0.1.0/24<br/>us-east-1a]
        PrivSub2[Private Subnet 2<br/>10.0.2.0/24<br/>us-east-1b]
        NAT[NAT Gateway<br/>us-east-1a]
        VPCPeer[VPC Peering<br/>AWS VPC ↔ Atlas VPC]
    end

    Client --> DNS
    DNS --> CF
    CF --> APIGW
    APIGW -.Auth Request.-> AuthZ
    AuthZ -.IAM Policy.-> APIGW

    APIGW -->|/auth/*| Lambda1
    APIGW -->|/users/*| Lambda2
    APIGW -->|/products/*| Lambda3
    APIGW -->|/categories/*| Lambda4
    APIGW -->|/health| Lambda5

    Lambda1 --> Primary
    Lambda2 --> Primary
    Lambda3 --> Primary
    Lambda3 --> S3
    Lambda4 --> Primary
    Lambda5 --> Primary

    AuthZ -.Get Secret.-> Secrets
    Lambda1 -.Get Secret.-> Secrets
    Lambda2 -.Get Secret.-> Secrets
    Lambda3 -.Get Secret.-> Secrets
    Lambda4 -.Get Secret.-> Secrets
    Lambda5 -.Get Secret.-> Secrets

    Lambda1 -.Logs & Traces.-> CW
    Lambda2 -.Logs & Traces.-> CW
    Lambda3 -.Logs & Traces.-> CW
    Lambda4 -.Logs & Traces.-> CW
    Lambda5 -.Logs & Traces.-> CW

    Lambda1 -.Traces.-> XRay
    Lambda2 -.Traces.-> XRay
    Lambda3 -.Traces.-> XRay
    Lambda4 -.Traces.-> XRay
    Lambda5 -.Traces.-> XRay

    CW --> Alarms
    Alarms --> SNS

    S3 -.CDN.-> CF

    Lambda3 -.VPC ENI.-> PrivSub1
    PrivSub1 --> NAT
    PrivSub1 -.Peering.-> VPCPeer
    VPCPeer -.Secure Connection.-> Primary

    LambdaRole -.Assumes.-> Lambda1
    LambdaRole -.Assumes.-> Lambda2
    LambdaRole -.Assumes.-> Lambda3
    LambdaRole -.Assumes.-> Lambda4
    LambdaRole -.Assumes.-> Lambda5
    AuthzRole -.Assumes.-> AuthZ

    style Client fill:#e1f5ff,stroke:#01579b,stroke-width:2px
    style CF fill:#ff9800,stroke:#e65100,stroke-width:3px
    style APIGW fill:#ff9800,stroke:#e65100,stroke-width:3px
    style AuthZ fill:#ff6f00,stroke:#e65100,stroke-width:2px
    style Lambda1 fill:#4caf50,stroke:#1b5e20,stroke-width:2px
    style Lambda2 fill:#4caf50,stroke:#1b5e20,stroke-width:2px
    style Lambda3 fill:#4caf50,stroke:#1b5e20,stroke-width:2px
    style Lambda4 fill:#4caf50,stroke:#1b5e20,stroke-width:2px
    style Lambda5 fill:#4caf50,stroke:#1b5e20,stroke-width:2px
    style Primary fill:#13aa52,stroke:#0d7a3a,stroke-width:3px
    style Secondary1 fill:#13aa52,stroke:#0d7a3a,stroke-width:2px
    style Secondary2 fill:#13aa52,stroke:#0d7a3a,stroke-width:2px
    style S3 fill:#569a31,stroke:#3d6e24,stroke-width:2px
    style Secrets fill:#dd344c,stroke:#a11f33,stroke-width:2px
    style CW fill:#ff9900,stroke:#cc7a00,stroke-width:2px
    style XRay fill:#9c27b0,stroke:#6a1b9a,stroke-width:2px
```

### Request Flow Architecture

```mermaid
sequenceDiagram
    participant C as Client
    participant R53 as Route 53
    participant CF as CloudFront
    participant APIGW as API Gateway
    participant Auth as Lambda Authorizer
    participant SM as Secrets Manager
    participant L as Lambda Function
    participant DB as MongoDB Atlas
    participant S3 as S3 Bucket
    participant CW as CloudWatch
    participant XR as X-Ray

    Note over C,XR: Request Flow with Authorization & Observability

    C->>R53: 1. DNS Query (api.carparts.com)
    R53->>C: 2. CloudFront IP

    C->>CF: 3. HTTPS Request + JWT
    Note over CF: Check cache (HIT/MISS)
    CF->>APIGW: 4. Forward to API Gateway

    APIGW->>APIGW: 5. Validate request schema

    alt Protected Endpoint
        APIGW->>Auth: 6. Invoke Authorizer (with JWT)
        activate Auth
        Auth->>SM: 7. Get JWT_SECRET (cached)
        SM-->>Auth: 8. Return secret
        Auth->>Auth: 9. Verify JWT signature
        Auth->>Auth: 10. Validate expiration

        alt Valid Token
            Auth-->>APIGW: 11. Allow (IAM Policy + Context)
            Note over Auth,APIGW: Cache policy for 5 minutes
        else Invalid Token
            Auth-->>APIGW: 12. Deny (403 Forbidden)
            APIGW-->>C: 13. 403 Response
        end
        deactivate Auth
    end

    APIGW->>L: 14. Invoke Lambda (with context)
    activate L
    L->>XR: 15. Start trace segment
    L->>CW: 16. Log invocation

    L->>SM: 17. Get MONGO_URI (if not cached)
    SM-->>L: 18. Return connection string

    L->>DB: 19. Query/Mutation
    activate DB
    DB-->>L: 20. Return data
    deactivate DB

    alt Product Image Upload
        L->>S3: 21. Upload to S3
        S3-->>L: 22. S3 URL
    end

    L->>CW: 23. Log metrics (duration, memory)
    L->>XR: 24. End trace segment
    L-->>APIGW: 25. Return response
    deactivate L

    APIGW-->>CF: 26. Response with CORS headers
    CF->>CF: 27. Cache (if GET)
    CF-->>C: 28. Final response

    Note over CW,XR: Async Observability Processing
    CW->>CW: Generate metrics
    XR->>XR: Build service map
```

---

## Consequences

### Positive Consequences

1. **Cost Reduction**:
   - Estimated 40-50% reduction in infrastructure costs
   - Elimination of idle capacity costs
   - Predictable scaling costs

2. **Scalability**:
   - Automatic scaling from 0 to millions of requests
   - No capacity planning required
   - Regional expansion simplified

3. **Operational Excellence**:
   - Zero server management overhead
   - Automated security patching (managed by AWS)
   - Self-healing infrastructure

4. **Developer Productivity**:
   - Faster deployment cycles (individual function updates)
   - Clear separation of concerns (one Lambda per module)
   - Reduced deployment risk

5. **Reliability**:
   - Built-in high availability across AZs
   - Automatic failover
   - No single points of failure

6. **Security**:
   - Managed encryption at rest and in transit
   - IAM-based access control
   - Secrets rotation via Secrets Manager
   - Network isolation via VPC

### Negative Consequences

1. **Cold Start Latency**:
   - **Impact**: 500ms-3s latency for first request after idle period
   - **Mitigation**:
     - Provisioned concurrency for critical functions (auth, products)
     - Lightweight dependencies (AWS SDK v3)
     - Connection pooling optimization

2. **Vendor Lock-in**:
   - **Impact**: Tight coupling to AWS Lambda, API Gateway
   - **Mitigation**:
     - Abstract business logic into service layer
     - Use standard libraries where possible
     - Document migration path to containers if needed

3. **Distributed System Complexity**:
   - **Impact**: Debugging across multiple Lambda functions harder
   - **Mitigation**:
     - X-Ray distributed tracing
     - Structured logging with correlation IDs
     - Comprehensive integration tests

4. **Execution Time Limits**:
   - **Impact**: 15-minute max execution time per invocation
   - **Mitigation**:
     - Break long-running tasks into smaller chunks
     - Use Step Functions for workflows > 15 minutes
     - Current use case doesn't require long execution

5. **Learning Curve**:
   - **Impact**: Team needs to learn serverless best practices
   - **Mitigation**:
     - Training program (AWS certifications)
     - Pair programming during migration
     - Document patterns and anti-patterns

6. **Testing Complexity**:
   - **Impact**: Local testing requires additional tools (SAM, LocalStack)
   - **Mitigation**:
     - Invest in local testing setup
     - Use mocking for AWS services
     - Comprehensive unit tests

### Neutral Consequences

1. **Terraform State Management**: Need to set up remote state with S3 + DynamoDB
2. **CI/CD Pipeline Changes**: Existing pipeline needs adaptation for Lambda deployments
3. **Monitoring Shift**: Move from server metrics to function-level metrics

---

## Infrastructure Implementation

### Terraform Project Structure

```
infrastructure/
├── main.tf                    # Root module
├── variables.tf               # Input variables
├── outputs.tf                 # Output values
├── terraform.tfvars.example   # Example variable values
├── backend.tf                 # Remote state configuration
├── versions.tf                # Provider version constraints
│
├── environments/
│   ├── dev.tfvars            # Development environment
│   ├── staging.tfvars        # Staging environment
│   └── prod.tfvars           # Production environment
│
├── modules/
│   ├── networking/
│   │   ├── main.tf           # VPC, subnets, peering
│   │   ├── variables.tf
│   │   ├── outputs.tf
│   │   └── README.md
│   │
│   ├── lambda/
│   │   ├── main.tf           # Lambda function, IAM role, policies
│   │   ├── variables.tf
│   │   ├── outputs.tf
│   │   └── README.md
│   │
│   ├── api-gateway/
│   │   ├── main.tf           # REST API, resources, methods
│   │   ├── authorizer.tf     # Lambda authorizer
│   │   ├── variables.tf
│   │   ├── outputs.tf
│   │   └── README.md
│   │
│   ├── storage/
│   │   ├── s3.tf             # S3 buckets
│   │   ├── cloudfront.tf     # CDN distribution
│   │   ├── variables.tf
│   │   ├── outputs.tf
│   │   └── README.md
│   │
│   ├── security/
│   │   ├── secrets.tf        # Secrets Manager
│   │   ├── iam.tf            # IAM policies
│   │   ├── waf.tf            # WAF rules
│   │   ├── variables.tf
│   │   ├── outputs.tf
│   │   └── README.md
│   │
│   └── observability/
│       ├── cloudwatch.tf     # Log groups, dashboards
│       ├── alarms.tf         # Metric alarms
│       ├── xray.tf           # X-Ray configuration
│       ├── variables.tf
│       ├── outputs.tf
│       └── README.md
│
└── scripts/
    ├── init-backend.sh       # Initialize Terraform backend
    ├── plan.sh               # Run terraform plan
    ├── apply.sh              # Run terraform apply
    └── destroy.sh            # Destroy infrastructure
```

### Core Terraform Configuration

#### 1. Backend Configuration (backend.tf)

```hcl
terraform {
  required_version = ">= 1.6.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.40"
    }
    mongodbatlas = {
      source  = "mongodb/mongodbatlas"
      version = "~> 1.15"
    }
  }

  # Remote state configuration
  backend "s3" {
    bucket         = "carparts-terraform-state-prod"
    key            = "serverless/terraform.tfstate"
    region         = "us-east-1"
    encrypt        = true
    dynamodb_table = "terraform-state-lock"

    # State locking
    kms_key_id = "arn:aws:kms:us-east-1:ACCOUNT_ID:key/KEY_ID"
  }
}

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Project     = "CarParts"
      Environment = var.environment
      ManagedBy   = "Terraform"
      Owner       = "AppArtery"
      CostCenter  = "Engineering"
    }
  }
}

provider "mongodbatlas" {
  public_key  = var.mongodb_atlas_public_key
  private_key = var.mongodb_atlas_private_key
}
```

#### 2. Main Configuration (main.tf)

```hcl
# Local variables
locals {
  project_name = "carparts"
  common_tags = {
    Project     = "CarParts"
    Environment = var.environment
    Repository  = "car-parts-e-commerce"
  }

  lambda_functions = {
    auth = {
      name        = "auth"
      memory_size = 256
      timeout     = 10
      handler     = "handler.handler"
    }
    users = {
      name        = "users"
      memory_size = 256
      timeout     = 10
      handler     = "handler.handler"
    }
    products = {
      name        = "products"
      memory_size = 512
      timeout     = 30
      handler     = "handler.handler"
    }
    categories = {
      name        = "categories"
      memory_size = 256
      timeout     = 10
      handler     = "handler.handler"
    }
    health = {
      name        = "health"
      memory_size = 128
      timeout     = 5
      handler     = "handler.handler"
    }
  }
}

# =====================================================
# NETWORKING
# =====================================================

module "networking" {
  source = "./modules/networking"

  project_name = local.project_name
  environment  = var.environment
  vpc_cidr     = var.vpc_cidr

  # MongoDB Atlas VPC Peering
  mongodb_atlas_vpc_cidr    = var.mongodb_atlas_vpc_cidr
  mongodb_atlas_region      = var.mongodb_atlas_region
  enable_vpc_peering        = var.enable_mongodb_vpc_peering

  tags = local.common_tags
}

# =====================================================
# SECURITY
# =====================================================

module "security" {
  source = "./modules/security"

  project_name = local.project_name
  environment  = var.environment

  # Secrets
  secrets = {
    jwt_secret = {
      description = "JWT signing secret for authentication"
      value       = var.jwt_secret
    }
    mongodb_uri = {
      description = "MongoDB Atlas connection URI"
      value       = module.mongodb.connection_string
    }
  }

  # Secret rotation
  enable_secret_rotation = true
  rotation_days          = 90

  # WAF rules
  enable_waf            = var.environment == "prod"
  rate_limit_per_5min   = 10000
  blocked_countries     = ["CN", "RU"] # Example: block high-risk countries

  tags = local.common_tags
}

# =====================================================
# MONGODB ATLAS
# =====================================================

module "mongodb" {
  source = "./modules/mongodb-atlas"

  project_name = local.project_name
  environment  = var.environment

  # Cluster configuration
  cluster_name        = "${local.project_name}-${var.environment}"
  cluster_type        = var.environment == "prod" ? "REPLICASET" : "REPLICASET"
  instance_size       = var.environment == "prod" ? "M10" : "M0" # M0 = free tier for dev
  mongodb_version     = "8.0"
  cloud_provider      = "AWS"
  region              = var.aws_region

  # Replication (production only)
  num_replicas        = var.environment == "prod" ? 3 : 1
  replication_regions = var.environment == "prod" ? ["US_EAST_1", "US_WEST_2", "EU_WEST_1"] : ["US_EAST_1"]

  # Backup
  backup_enabled                = var.environment == "prod"
  pit_enabled                   = var.environment == "prod" # Point-in-time recovery
  cloud_backup_retention_days   = 7

  # Security
  encryption_at_rest_enabled    = true

  # VPC Peering
  vpc_peering_enabled           = var.enable_mongodb_vpc_peering
  aws_vpc_id                    = module.networking.vpc_id
  aws_account_id                = data.aws_caller_identity.current.account_id
  aws_cidr_block                = var.vpc_cidr

  # Database users
  database_users = [
    {
      username      = "app_user"
      password      = random_password.mongodb_password.result
      database_name = "admin"
      roles = [
        {
          role_name     = "readWrite"
          database_name = "carparts"
        }
      ]
    }
  ]

  # IP Access List (if not using VPC peering)
  ip_access_list = var.enable_mongodb_vpc_peering ? [] : [
    {
      cidr_block = "0.0.0.0/0" # For dev/testing only - restrict in production
      comment    = "Allow from anywhere (dev only)"
    }
  ]

  tags = local.common_tags
}

resource "random_password" "mongodb_password" {
  length  = 32
  special = true
}

# =====================================================
# STORAGE (S3 + CloudFront)
# =====================================================

module "storage" {
  source = "./modules/storage"

  project_name = local.project_name
  environment  = var.environment

  # S3 Configuration
  s3_bucket_name              = "${local.project_name}-products-${var.environment}"
  enable_versioning           = true
  enable_encryption           = true
  kms_key_id                  = module.security.s3_kms_key_arn
  lifecycle_noncurrent_days   = 30

  # CORS configuration
  cors_allowed_origins = var.environment == "prod" ? [
    "https://carparts.com",
    "https://www.carparts.com"
  ] : ["*"]

  # CloudFront CDN
  enable_cloudfront          = true
  cloudfront_price_class     = var.environment == "prod" ? "PriceClass_All" : "PriceClass_100"
  cloudfront_ssl_cert_arn    = var.acm_certificate_arn
  cloudfront_custom_domain   = var.environment == "prod" ? "cdn.carparts.com" : null
  geo_restriction_type       = "none"

  # Cache behavior
  default_ttl                = 86400  # 24 hours
  max_ttl                    = 31536000 # 1 year
  min_ttl                    = 0

  tags = local.common_tags
}

# =====================================================
# LAMBDA FUNCTIONS
# =====================================================

# Lambda Layer - Shared Dependencies
resource "aws_lambda_layer_version" "shared" {
  filename            = "${path.module}/../dist/layers/shared.zip"
  layer_name          = "${local.project_name}-shared-${var.environment}"
  compatible_runtimes = ["nodejs20.x"]
  source_code_hash    = filebase64sha256("${path.module}/../dist/layers/shared.zip")

  description = "Shared dependencies: database connection, models, utilities"
}

# Lambda Layer - Sharp (Image Processing)
resource "aws_lambda_layer_version" "sharp" {
  filename            = "${path.module}/../dist/layers/sharp.zip"
  layer_name          = "${local.project_name}-sharp-${var.environment}"
  compatible_runtimes = ["nodejs20.x"]
  source_code_hash    = filebase64sha256("${path.module}/../dist/layers/sharp.zip")

  description = "Sharp library for image processing (compiled for Linux x64)"
}

# Lambda Functions
module "lambda_functions" {
  source   = "./modules/lambda"
  for_each = local.lambda_functions

  function_name = "${local.project_name}-${each.value.name}-${var.environment}"
  handler       = each.value.handler
  runtime       = "nodejs20.x"
  memory_size   = each.value.memory_size
  timeout       = each.value.timeout

  source_path      = "${path.module}/../dist/lambdas/${each.value.name}.zip"
  source_code_hash = filebase64sha256("${path.module}/../dist/lambdas/${each.value.name}.zip")

  # Environment variables
  environment_variables = merge(
    {
      NODE_ENV            = var.environment
      LOG_LEVEL           = var.environment == "prod" ? "info" : "debug"
      MONGODB_URI_SECRET  = module.security.secret_arns["mongodb_uri"]
      AWS_NODEJS_CONNECTION_REUSE_ENABLED = "1" # Keep HTTP connections alive
    },
    each.value.name == "auth" ? {
      JWT_SECRET_ARN      = module.security.secret_arns["jwt_secret"]
      JWT_EXPIRATION      = "7d"
    } : {},
    each.value.name == "products" ? {
      S3_BUCKET_NAME      = module.storage.s3_bucket_name
      S3_REGION           = var.aws_region
      CLOUDFRONT_DOMAIN   = module.storage.cloudfront_domain_name
    } : {}
  )

  # Lambda Layers
  layers = concat(
    [aws_lambda_layer_version.shared.arn],
    each.value.name == "products" ? [aws_lambda_layer_version.sharp.arn] : []
  )

  # VPC Configuration (only for functions needing VPC peering to MongoDB)
  vpc_config = var.enable_mongodb_vpc_peering ? {
    subnet_ids         = module.networking.private_subnet_ids
    security_group_ids = [module.networking.lambda_security_group_id]
  } : null

  # IAM Policies
  iam_policy_statements = concat(
    [
      # Secrets Manager access
      {
        effect = "Allow"
        actions = [
          "secretsmanager:GetSecretValue"
        ]
        resources = [
          module.security.secret_arns["mongodb_uri"]
        ]
      },
      # CloudWatch Logs
      {
        effect = "Allow"
        actions = [
          "logs:CreateLogGroup",
          "logs:CreateLogStream",
          "logs:PutLogEvents"
        ]
        resources = ["arn:aws:logs:${var.aws_region}:${data.aws_caller_identity.current.account_id}:*"]
      },
      # X-Ray
      {
        effect = "Allow"
        actions = [
          "xray:PutTraceSegments",
          "xray:PutTelemetryRecords"
        ]
        resources = ["*"]
      }
    ],
    # Auth Lambda - JWT secret access
    each.value.name == "auth" ? [{
      effect = "Allow"
      actions = [
        "secretsmanager:GetSecretValue"
      ]
      resources = [module.security.secret_arns["jwt_secret"]]
    }] : [],
    # Products Lambda - S3 access
    each.value.name == "products" ? [{
      effect = "Allow"
      actions = [
        "s3:PutObject",
        "s3:GetObject",
        "s3:DeleteObject",
        "s3:PutObjectAcl"
      ]
      resources = ["${module.storage.s3_bucket_arn}/*"]
    }] : [],
    # VPC access (if enabled)
    var.enable_mongodb_vpc_peering ? [{
      effect = "Allow"
      actions = [
        "ec2:CreateNetworkInterface",
        "ec2:DescribeNetworkInterfaces",
        "ec2:DeleteNetworkInterface",
        "ec2:AssignPrivateIpAddresses",
        "ec2:UnassignPrivateIpAddresses"
      ]
      resources = ["*"]
    }] : []
  )

  # Reserved Concurrency (prevent runaway costs)
  reserved_concurrent_executions = var.environment == "prod" ? 100 : 10

  # Provisioned Concurrency (reduce cold starts for critical functions)
  provisioned_concurrent_executions = (
    var.environment == "prod" &&
    contains(["auth", "products"], each.value.name)
  ) ? 2 : 0

  # Dead Letter Queue
  enable_dlq       = true
  dlq_target_arn   = module.observability.dlq_arn

  # Enable X-Ray tracing
  enable_xray = true

  tags = local.common_tags
}

# Lambda Authorizer
module "lambda_authorizer" {
  source = "./modules/lambda"

  function_name = "${local.project_name}-authorizer-${var.environment}"
  handler       = "handler.handler"
  runtime       = "nodejs20.x"
  memory_size   = 256
  timeout       = 5

  source_path      = "${path.module}/../dist/lambdas/authorizer.zip"
  source_code_hash = filebase64sha256("${path.module}/../dist/lambdas/authorizer.zip")

  environment_variables = {
    NODE_ENV        = var.environment
    LOG_LEVEL       = var.environment == "prod" ? "info" : "debug"
    JWT_SECRET_ARN  = module.security.secret_arns["jwt_secret"]
  }

  layers = [aws_lambda_layer_version.shared.arn]

  iam_policy_statements = [
    {
      effect = "Allow"
      actions = [
        "secretsmanager:GetSecretValue"
      ]
      resources = [module.security.secret_arns["jwt_secret"]]
    },
    {
      effect = "Allow"
      actions = [
        "logs:CreateLogGroup",
        "logs:CreateLogStream",
        "logs:PutLogEvents"
      ]
      resources = ["arn:aws:logs:${var.aws_region}:${data.aws_caller_identity.current.account_id}:*"]
    }
  ]

  enable_xray = true

  tags = local.common_tags
}

# =====================================================
# API GATEWAY
# =====================================================

module "api_gateway" {
  source = "./modules/api-gateway"

  api_name     = "${local.project_name}-api-${var.environment}"
  environment  = var.environment

  # Lambda Authorizer
  authorizer_lambda_arn  = module.lambda_authorizer.function_arn
  authorizer_lambda_name = module.lambda_authorizer.function_name
  authorizer_ttl         = 300 # 5 minutes

  # Routes
  routes = [
    {
      path          = "auth"
      lambda_arn    = module.lambda_functions["auth"].function_arn
      lambda_name   = module.lambda_functions["auth"].function_name
      authorization = "NONE"
      methods       = ["GET", "POST"]
    },
    {
      path          = "users"
      lambda_arn    = module.lambda_functions["users"].function_arn
      lambda_name   = module.lambda_functions["users"].function_name
      authorization = "CUSTOM"
      methods       = ["GET", "PUT"]
    },
    {
      path          = "products"
      lambda_arn    = module.lambda_functions["products"].function_arn
      lambda_name   = module.lambda_functions["products"].function_name
      authorization = "CUSTOM"
      methods       = ["GET", "POST", "PUT", "DELETE"]
    },
    {
      path          = "categories"
      lambda_arn    = module.lambda_functions["categories"].function_arn
      lambda_name   = module.lambda_functions["categories"].function_name
      authorization = "CUSTOM"
      methods       = ["GET", "POST", "PUT", "DELETE"]
    },
    {
      path          = "health"
      lambda_arn    = module.lambda_functions["health"].function_arn
      lambda_name   = module.lambda_functions["health"].function_name
      authorization = "NONE"
      methods       = ["GET"]
    }
  ]

  # Throttling
  throttle_burst_limit = var.environment == "prod" ? 5000 : 500
  throttle_rate_limit  = var.environment == "prod" ? 10000 : 1000

  # CORS
  cors_allow_origins = var.environment == "prod" ? [
    "https://carparts.com",
    "https://www.carparts.com"
  ] : ["*"]

  # Custom domain
  custom_domain_name      = var.environment == "prod" ? "api.carparts.com" : null
  acm_certificate_arn     = var.acm_certificate_arn

  # WAF
  web_acl_arn = var.environment == "prod" ? module.security.waf_web_acl_arn : null

  # Logging
  enable_access_logs    = true
  log_retention_days    = var.environment == "prod" ? 30 : 7

  # X-Ray tracing
  enable_xray_tracing   = true

  tags = local.common_tags
}

# =====================================================
# OBSERVABILITY
# =====================================================

module "observability" {
  source = "./modules/observability"

  project_name = local.project_name
  environment  = var.environment

  # CloudWatch Log Groups (created by Lambda module)
  lambda_function_names = values(module.lambda_functions)[*].function_name
  log_retention_days    = var.environment == "prod" ? 30 : 7

  # CloudWatch Dashboard
  create_dashboard = true

  # Alarms
  create_alarms             = true
  alarm_email_endpoints     = var.alarm_email_endpoints
  alarm_slack_webhook_url   = var.alarm_slack_webhook_url

  # Alarm thresholds
  error_rate_threshold      = 5  # %
  latency_threshold_ms      = 3000  # 3s
  throttle_threshold        = 10

  # Dead Letter Queue
  create_dlq                = true

  # X-Ray
  enable_xray_insights      = true

  tags = local.common_tags
}

# =====================================================
# DATA SOURCES
# =====================================================

data "aws_caller_identity" "current" {}
data "aws_region" "current" {}

# =====================================================
# OUTPUTS
# =====================================================

output "api_gateway_url" {
  description = "API Gateway invoke URL"
  value       = module.api_gateway.invoke_url
}

output "api_gateway_custom_domain" {
  description = "API Gateway custom domain (if configured)"
  value       = module.api_gateway.custom_domain_name
}

output "cloudfront_distribution_url" {
  description = "CloudFront CDN URL for static assets"
  value       = module.storage.cloudfront_domain_name
}

output "s3_bucket_name" {
  description = "S3 bucket for product images"
  value       = module.storage.s3_bucket_name
}

output "mongodb_connection_string" {
  description = "MongoDB Atlas connection string (sensitive)"
  value       = module.mongodb.connection_string
  sensitive   = true
}

output "lambda_function_arns" {
  description = "ARNs of all Lambda functions"
  value = {
    for k, v in module.lambda_functions : k => v.function_arn
  }
}

output "cloudwatch_dashboard_url" {
  description = "CloudWatch dashboard URL"
  value       = module.observability.dashboard_url
}
```

---

## Security Architecture

### Defense in Depth Strategy

Our security architecture implements multiple layers of security controls following AWS Well-Architected Framework principles.

```mermaid
graph TB
    subgraph "Layer 1: Edge Security"
        CF[CloudFront<br/>- DDoS Protection (AWS Shield Standard)<br/>- SSL/TLS Termination<br/>- Geo-blocking<br/>- Custom Headers]
        WAF[AWS WAF<br/>- SQL Injection Protection<br/>- XSS Protection<br/>- Rate Limiting<br/>- IP Reputation Lists]
    end

    subgraph "Layer 2: API Gateway Security"
        APIGW[API Gateway<br/>- Request Validation<br/>- Throttling<br/>- API Keys (optional)<br/>- Resource Policies]
        Authz[Lambda Authorizer<br/>- JWT Validation<br/>- Policy Generation<br/>- Context Injection]
    end

    subgraph "Layer 3: Compute Security"
        direction LR
        Lambda[Lambda Functions<br/>- Execution Roles (Least Privilege)<br/>- Environment Encryption<br/>- VPC Isolation<br/>- No SSH Access]
    end

    subgraph "Layer 4: Data Security"
        direction TB
        SM[Secrets Manager<br/>- Encrypted Storage<br/>- Auto-rotation<br/>- Audit Logging]
        S3[S3 Bucket<br/>- Server-side Encryption (SSE-KMS)<br/>- Versioning<br/>- Bucket Policies<br/>- Block Public Access]
        DB[(MongoDB Atlas<br/>- Encryption at Rest<br/>- TLS in Transit<br/>- Network Isolation<br/>- RBAC)]
    end

    subgraph "Layer 5: Network Security"
        VPC[VPC<br/>- Private Subnets<br/>- Security Groups<br/>- NACLs]
        VPCPeer[VPC Peering<br/>- Encrypted Transit<br/>- Private Routing]
    end

    subgraph "Layer 6: Identity & Access"
        IAM[IAM Policies<br/>- Role-based Access<br/>- MFA Enforcement<br/>- SCPs]
        CloudTrail[CloudTrail<br/>- API Audit Logs<br/>- Immutable Logs]
    end

    CF --> WAF
    WAF --> APIGW
    APIGW --> Authz
    Authz --> Lambda

    Lambda --> SM
    Lambda --> S3
    Lambda --> DB
    Lambda --> VPC

    VPC --> VPCPeer
    VPCPeer --> DB

    IAM -.Governs.-> Lambda
    IAM -.Governs.-> APIGW
    CloudTrail -.Audits.-> IAM
    CloudTrail -.Audits.-> Lambda
    CloudTrail -.Audits.-> S3

    style CF fill:#ff9800,stroke:#e65100,stroke-width:2px
    style WAF fill:#dd344c,stroke:#a11f33,stroke-width:2px
    style APIGW fill:#ff9800,stroke:#e65100,stroke-width:2px
    style Authz fill:#ff6f00,stroke:#e65100,stroke-width:2px
    style Lambda fill:#4caf50,stroke:#1b5e20,stroke-width:2px
    style SM fill:#dd344c,stroke:#a11f33,stroke-width:2px
    style S3 fill:#569a31,stroke:#3d6e24,stroke-width:2px
    style DB fill:#13aa52,stroke:#0d7a3a,stroke-width:2px
    style VPC fill:#2196f3,stroke:#1565c0,stroke-width:2px
    style IAM fill:#ffa726,stroke:#f57c00,stroke-width:2px
    style CloudTrail fill:#9c27b0,stroke:#6a1b9a,stroke-width:2px
```

### Security Controls Implementation

#### 1. Authentication & Authorization

**JWT Token Strategy:**

```typescript
// Token Structure
{
  "header": {
    "alg": "HS256",
    "typ": "JWT"
  },
  "payload": {
    "userId": "uuid-v4",
    "email": "user@example.com",
    "role": 0 | 1,  // 0 = user, 1 = admin
    "iat": 1234567890,
    "exp": 1234567890
  }
}
```

**Lambda Authorizer Policy:**

```json
{
  "principalId": "user-uuid",
  "policyDocument": {
    "Version": "2012-10-17",
    "Statement": [
      {
        "Action": "execute-api:Invoke",
        "Effect": "Allow",
        "Resource": "arn:aws:execute-api:*:*:*/*/prod/*"
      }
    ]
  },
  "context": {
    "userId": "user-uuid",
    "email": "user@example.com",
    "role": "admin",
    "roleLevel": "1"
  }
}
```

#### 2. Secrets Management

**Secrets Rotation Strategy:**

- **JWT Secret**: Rotate every 90 days
- **MongoDB Password**: Rotate every 60 days
- **API Keys**: Rotate every 180 days

**Terraform Configuration:**

```hcl
resource "aws_secretsmanager_secret_rotation" "jwt_secret" {
  secret_id           = aws_secretsmanager_secret.jwt_secret.id
  rotation_lambda_arn = aws_lambda_function.secret_rotation.arn

  rotation_rules {
    automatically_after_days = 90
  }
}
```

#### 3. Encryption

| Data Type                        | At Rest                        | In Transit |
| -------------------------------- | ------------------------------ | ---------- |
| **Lambda Environment Variables** | AES-256 (AWS managed)          | N/A        |
| **Secrets Manager**              | AES-256-GCM (KMS)              | TLS 1.3    |
| **S3 Objects**                   | SSE-KMS (Customer managed key) | TLS 1.2+   |
| **MongoDB Atlas**                | AES-256 (Atlas managed)        | TLS 1.2+   |
| **API Gateway**                  | N/A                            | TLS 1.2+   |
| **CloudWatch Logs**              | AES-256 (AWS managed)          | TLS 1.2+   |

#### 4. IAM Policies (Least Privilege)

**Lambda Execution Role (Products Function):**

```hcl
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "secretsmanager:GetSecretValue"
      ],
      "Resource": [
        "arn:aws:secretsmanager:us-east-1:*:secret:carparts/mongodb-uri-*"
      ]
    },
    {
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject",
        "s3:DeleteObject"
      ],
      "Resource": [
        "arn:aws:s3:::carparts-products-prod/*"
      ]
    },
    {
      "Effect": "Allow",
      "Action": [
        "logs:CreateLogStream",
        "logs:PutLogEvents"
      ],
      "Resource": [
        "arn:aws:logs:us-east-1:*:log-group:/aws/lambda/carparts-products-prod:*"
      ]
    },
    {
      "Effect": "Allow",
      "Action": [
        "ec2:CreateNetworkInterface",
        "ec2:DescribeNetworkInterfaces",
        "ec2:DeleteNetworkInterface"
      ],
      "Resource": "*",
      "Condition": {
        "StringEquals": {
          "ec2:Vpc": "arn:aws:ec2:us-east-1:*:vpc/vpc-xxxxx"
        }
      }
    }
  ]
}
```

#### 5. Web Application Firewall (WAF)

**WAF Rules:**

```hcl
# Rate limiting
resource "aws_wafv2_web_acl_rule" "rate_limit" {
  name     = "rate-limit-rule"
  priority = 1

  action {
    block {}
  }

  statement {
    rate_based_statement {
      limit              = 2000  # 2000 requests per 5 minutes per IP
      aggregate_key_type = "IP"
    }
  }
}

# SQL Injection protection
resource "aws_wafv2_web_acl_rule" "sql_injection" {
  name     = "sql-injection-protection"
  priority = 2

  action {
    block {}
  }

  statement {
    managed_rule_group_statement {
      vendor_name = "AWS"
      name        = "AWSManagedRulesSQLiRuleSet"
    }
  }
}

# Geo-blocking (example)
resource "aws_wafv2_web_acl_rule" "geo_block" {
  name     = "geo-blocking"
  priority = 3

  action {
    block {}
  }

  statement {
    geo_match_statement {
      country_codes = ["CN", "RU", "KP"]  # Example: high-risk countries
    }
  }
}
```

---

## Network Architecture

### VPC Design

```mermaid
graph TB
    subgraph "AWS Cloud - us-east-1"
        subgraph "VPC: 10.0.0.0/16"
            direction TB

            subgraph "Availability Zone 1a"
                PubSub1[Public Subnet<br/>10.0.1.0/24<br/>NAT Gateway]
                PrivSub1[Private Subnet<br/>10.0.11.0/24<br/>Lambda ENIs]
            end

            subgraph "Availability Zone 1b"
                PubSub2[Public Subnet<br/>10.0.2.0/24<br/>NAT Gateway (standby)]
                PrivSub2[Private Subnet<br/>10.0.12.0/24<br/>Lambda ENIs]
            end

            subgraph "Availability Zone 1c"
                PrivSub3[Private Subnet<br/>10.0.13.0/24<br/>Lambda ENIs]
            end

            IGW[Internet Gateway]
            NAT1[NAT Gateway<br/>Elastic IP: x.x.x.x]
            NAT2[NAT Gateway<br/>Elastic IP: y.y.y.y]

            subgraph "Route Tables"
                PubRT[Public Route Table<br/>0.0.0.0/0 → IGW]
                PrivRT1[Private Route Table 1<br/>0.0.0.0/0 → NAT1<br/>192.168.0.0/16 → Peering]
                PrivRT2[Private Route Table 2<br/>0.0.0.0/0 → NAT2<br/>192.168.0.0/16 → Peering]
            end

            subgraph "Security Groups"
                LambdaSG[Lambda SG<br/>Outbound:<br/>- 443 → MongoDB Atlas<br/>- 443 → AWS Services<br/>Inbound: None]
            end

            VPCPeer[VPC Peering Connection<br/>pcx-xxxxx]
        end

        PubSub1 --> NAT1
        PubSub2 --> NAT2
        PubSub1 --> PubRT
        PubSub2 --> PubRT
        PubRT --> IGW

        PrivSub1 --> PrivRT1
        PrivSub2 --> PrivRT2
        PrivSub3 --> PrivRT1

        PrivRT1 --> NAT1
        PrivRT2 --> NAT2
        PrivRT1 --> VPCPeer
        PrivRT2 --> VPCPeer

        Lambda[Lambda Functions] --> PrivSub1
        Lambda --> PrivSub2
        Lambda --> PrivSub3
        Lambda --> LambdaSG
    end

    subgraph "MongoDB Atlas - Dedicated VPC"
        direction LR
        AtlasVPC[Atlas VPC<br/>192.168.0.0/16]
        AtlasPrimary[(Primary<br/>192.168.1.10)]
        AtlasSecondary1[(Secondary 1<br/>192.168.2.10)]
        AtlasSecondary2[(Secondary 2<br/>192.168.3.10)]

        AtlasVPC --> AtlasPrimary
        AtlasVPC --> AtlasSecondary1
        AtlasVPC --> AtlasSecondary2
    end

    VPCPeer -.Private Connection.-> AtlasVPC

    Internet[Internet]
    Internet --> IGW

    style IGW fill:#4caf50,stroke:#2e7d32,stroke-width:2px
    style NAT1 fill:#ff9800,stroke:#e65100,stroke-width:2px
    style NAT2 fill:#ff9800,stroke:#e65100,stroke-width:2px
    style Lambda fill:#4caf50,stroke:#1b5e20,stroke-width:2px
    style LambdaSG fill:#dd344c,stroke:#a11f33,stroke-width:2px
    style VPCPeer fill:#2196f3,stroke:#1565c0,stroke-width:3px
    style AtlasVPC fill:#13aa52,stroke:#0d7a3a,stroke-width:2px
    style AtlasPrimary fill:#13aa52,stroke:#0d7a3a,stroke-width:2px
```

### Network Configuration Details

#### VPC Peering to MongoDB Atlas

**Why VPC Peering?**

- ✅ **Security**: Traffic never traverses public internet
- ✅ **Performance**: Lower latency than public connections
- ✅ **Compliance**: Meets regulatory requirements for data in transit
- ✅ **Cost**: No data transfer charges within same region

**Terraform Configuration:**

```hcl
# MongoDB Atlas Network Peering
resource "mongodbatlas_network_peering" "aws" {
  project_id             = mongodbatlas_project.main.id
  container_id           = mongodbatlas_network_container.main.id
  accepter_region_name   = var.aws_region
  provider_name          = "AWS"
  route_table_cidr_block = var.vpc_cidr
  vpc_id                 = module.networking.vpc_id
  aws_account_id         = data.aws_caller_identity.current.account_id
}

# Accept peering connection on AWS side
resource "aws_vpc_peering_connection_accepter" "atlas" {
  vpc_peering_connection_id = mongodbatlas_network_peering.aws.connection_id
  auto_accept               = true

  tags = {
    Name = "VPC Peering to MongoDB Atlas"
  }
}

# Update route tables
resource "aws_route" "atlas_peering" {
  for_each = toset(module.networking.private_route_table_ids)

  route_table_id            = each.value
  destination_cidr_block    = var.mongodb_atlas_vpc_cidr  # 192.168.0.0/16
  vpc_peering_connection_id = mongodbatlas_network_peering.aws.connection_id
}
```

#### Lambda VPC Configuration

**When to use VPC for Lambda:**

- ✅ **Use VPC**: When connecting to MongoDB Atlas via VPC peering
- ❌ **Skip VPC**: When using MongoDB Atlas public endpoint with IP whitelist (dev/testing)

**Trade-offs:**

| Aspect          | VPC Lambda                            | Non-VPC Lambda         |
| --------------- | ------------------------------------- | ---------------------- |
| **Cold Start**  | +2-3 seconds (ENI creation)           | +0.5-1 second          |
| **Security**    | Private network, no public IP         | Public internet        |
| **Cost**        | NAT Gateway ($0.045/hour = $32/month) | $0                     |
| **Complexity**  | Higher (VPC, subnets, routes)         | Lower                  |
| **Performance** | Better (direct connection)            | Good (public internet) |

**Recommendation:**

- **Production**: Use VPC with peering (security > cost)
- **Development**: Use public endpoint with IP whitelist (cost > security)

---

## Monitoring & Observability

### Observability Strategy

```mermaid
graph TB
    subgraph "Metrics Collection"
        Lambda[Lambda Functions]
        APIGW[API Gateway]
        S3[S3 Bucket]
        MongoDB[MongoDB Atlas]

        Lambda -.Metrics.-> CWMetrics[CloudWatch Metrics]
        APIGW -.Metrics.-> CWMetrics
        S3 -.Metrics.-> CWMetrics
        MongoDB -.Custom Metrics.-> CWMetrics
    end

    subgraph "Logging"
        Lambda -.Logs.-> CWLogs[CloudWatch Logs]
        APIGW -.Access Logs.-> CWLogs
        CloudTrail[CloudTrail] -.Audit Logs.-> S3Logs[S3 Logs Bucket]
    end

    subgraph "Tracing"
        Lambda -.Traces.-> XRay[AWS X-Ray]
        APIGW -.Traces.-> XRay
        XRay --> ServiceMap[Service Map]
        XRay --> TraceAnalysis[Trace Analysis]
    end

    subgraph "Alerting"
        CWMetrics --> Alarms[CloudWatch Alarms]
        CWLogs --> LogMetrics[Metric Filters]
        LogMetrics --> Alarms

        Alarms --> SNS[SNS Topic]
        SNS --> Email[Email]
        SNS --> Slack[Slack Webhook]
        SNS --> PagerDuty[PagerDuty]
    end

    subgraph "Visualization"
        CWMetrics --> Dashboard[CloudWatch Dashboard]
        XRay --> Dashboard
        CWLogs --> Insights[CloudWatch Logs Insights]
    end

    style Lambda fill:#4caf50,stroke:#1b5e20,stroke-width:2px
    style APIGW fill:#ff9800,stroke:#e65100,stroke-width:2px
    style CWMetrics fill:#ff9900,stroke:#cc7a00,stroke-width:2px
    style CWLogs fill:#ff9900,stroke:#cc7a00,stroke-width:2px
    style XRay fill:#9c27b0,stroke:#6a1b9a,stroke-width:2px
    style Alarms fill:#dd344c,stroke:#a11f33,stroke-width:2px
    style Dashboard fill:#2196f3,stroke:#1565c0,stroke-width:2px
```

### Key Metrics & Alarms

#### Lambda Function Metrics

| Metric                          | Threshold          | Action                     |
| ------------------------------- | ------------------ | -------------------------- |
| **Invocations**                 | N/A (track trends) | Dashboard                  |
| **Errors**                      | > 10 in 5 min      | Critical alarm → PagerDuty |
| **Throttles**                   | > 5 in 5 min       | Warning alarm → Slack      |
| **Duration (p99)**              | > 3000ms           | Warning alarm → Email      |
| **Concurrent Executions**       | > 80% of limit     | Warning alarm → Slack      |
| **Dead Letter Queue**           | > 0 messages       | Critical alarm → PagerDuty |
| **Iterator Age (if streaming)** | > 60 seconds       | Warning alarm → Email      |

#### API Gateway Metrics

| Metric             | Threshold          | Action                     |
| ------------------ | ------------------ | -------------------------- |
| **4xx Error Rate** | > 10%              | Warning alarm → Slack      |
| **5xx Error Rate** | > 1%               | Critical alarm → PagerDuty |
| **Latency (p95)**  | > 500ms            | Warning alarm → Email      |
| **Count**          | N/A (track trends) | Dashboard                  |
| **CacheHitCount**  | N/A (optimization) | Dashboard                  |

#### CloudWatch Dashboard Configuration

```hcl
resource "aws_cloudwatch_dashboard" "main" {
  dashboard_name = "${var.project_name}-${var.environment}"

  dashboard_body = jsonencode({
    widgets = [
      # Row 1: API Gateway Metrics
      {
        type   = "metric"
        width  = 12
        height = 6
        properties = {
          metrics = [
            ["AWS/ApiGateway", "Count", { stat = "Sum", label = "Total Requests" }],
            [".", "4XXError", { stat = "Sum", label = "Client Errors" }],
            [".", "5XXError", { stat = "Sum", label = "Server Errors" }]
          ]
          period = 300
          stat   = "Sum"
          region = var.aws_region
          title  = "API Gateway - Request Metrics"
          yAxis = {
            left = {
              min = 0
            }
          }
        }
      },
      {
        type   = "metric"
        width  = 12
        height = 6
        properties = {
          metrics = [
            ["AWS/ApiGateway", "Latency", { stat = "Average", label = "Average" }],
            ["...", { stat = "p95", label = "p95" }],
            ["...", { stat = "p99", label = "p99" }]
          ]
          period = 300
          region = var.aws_region
          title  = "API Gateway - Latency"
          yAxis = {
            left = {
              min = 0
              label = "Milliseconds"
            }
          }
        }
      },

      # Row 2: Lambda Metrics (per function)
      {
        type   = "metric"
        width  = 8
        height = 6
        properties = {
          metrics = [
            for func in local.lambda_functions :
            ["AWS/Lambda", "Invocations", { "FunctionName" = "${var.project_name}-${func.name}-${var.environment}", stat = "Sum" }]
          ]
          period = 300
          stat   = "Sum"
          region = var.aws_region
          title  = "Lambda - Invocations by Function"
        }
      },
      {
        type   = "metric"
        width  = 8
        height = 6
        properties = {
          metrics = [
            for func in local.lambda_functions :
            ["AWS/Lambda", "Errors", { "FunctionName" = "${var.project_name}-${func.name}-${var.environment}", stat = "Sum" }]
          ]
          period = 300
          stat   = "Sum"
          region = var.aws_region
          title  = "Lambda - Errors by Function"
          yAxis = {
            left = {
              min = 0
            }
          }
        }
      },
      {
        type   = "metric"
        width  = 8
        height = 6
        properties = {
          metrics = [
            for func in local.lambda_functions :
            ["AWS/Lambda", "Duration", { "FunctionName" = "${var.project_name}-${func.name}-${var.environment}", stat = "Average" }]
          ]
          period = 300
          region = var.aws_region
          title  = "Lambda - Average Duration"
          yAxis = {
            left = {
              min = 0
              label = "Milliseconds"
            }
          }
        }
      },

      # Row 3: Cost Optimization Metrics
      {
        type   = "metric"
        width  = 12
        height = 6
        properties = {
          metrics = [
            for func in local.lambda_functions :
            ["AWS/Lambda", "ConcurrentExecutions", { "FunctionName" = "${var.project_name}-${func.name}-${var.environment}", stat = "Maximum" }]
          ]
          period = 300
          stat   = "Maximum"
          region = var.aws_region
          title  = "Lambda - Concurrent Executions (Cost Tracking)"
        }
      },
      {
        type   = "metric"
        width  = 12
        height = 6
        properties = {
          metrics = [
            ["AWS/S3", "BucketSizeBytes", { "BucketName" = module.storage.s3_bucket_name, "StorageType" = "StandardStorage", stat = "Average" }],
            ["...", { "StorageType" = "IntelligentTieringStorage", stat = "Average" }]
          ]
          period = 86400  # Daily
          region = var.aws_region
          title  = "S3 - Storage Size (Cost Tracking)"
          yAxis = {
            left = {
              min = 0
              label = "Bytes"
            }
          }
        }
      },

      # Row 4: Logs Insights Queries
      {
        type   = "log"
        width  = 24
        height = 6
        properties = {
          query   = <<-EOQ
            SOURCE '/aws/lambda/${var.project_name}-*'
            | fields @timestamp, @message, @logStream
            | filter @message like /ERROR/
            | sort @timestamp desc
            | limit 20
          EOQ
          region  = var.aws_region
          title   = "Recent Errors (All Lambda Functions)"
        }
      }
    ]
  })
}
```

### X-Ray Tracing Configuration

**Enable X-Ray in Lambda:**

```typescript
// Lambda function code
import * as AWSXRay from 'aws-xray-sdk-core';
import { captureAWSv3Client } from 'aws-xray-sdk-core';
import { S3Client } from '@aws-sdk/client-s3';
import { SecretsManagerClient } from '@aws-sdk/client-secrets-manager';

// Wrap AWS SDK clients
const s3Client = captureAWSv3Client(
  new S3Client({ region: process.env.AWS_REGION })
);
const secretsClient = captureAWSv3Client(
  new SecretsManagerClient({ region: process.env.AWS_REGION })
);

export const handler = async (event: APIGatewayProxyEvent) => {
  const segment = AWSXRay.getSegment();

  // Custom subsegment for database query
  const dbSubsegment = segment!.addNewSubsegment('database-query');
  try {
    const result = await ProductModel.find();
    dbSubsegment.close();
    return result;
  } catch (error) {
    dbSubsegment.addError(error as Error);
    dbSubsegment.close();
    throw error;
  }
};
```

---

## Cost Analysis

### Monthly Cost Breakdown (Production)

**Assumptions:**

- **Traffic**: 1 million API requests/month
- **Distribution**: 40% GET (read), 60% POST/PUT/DELETE (write)
- **Average Lambda Duration**: 200ms
- **Average Lambda Memory**: 256MB (except products: 512MB)
- **S3 Storage**: 100GB product images
- **Data Transfer**: 200GB/month

#### Detailed Cost Table

| Service                              | Usage                         | Unit Cost                  | Monthly Cost      | Notes                                |
| ------------------------------------ | ----------------------------- | -------------------------- | ----------------- | ------------------------------------ |
| **API Gateway**                      | 1M requests                   | $3.50 per 1M               | **$3.50**         | REST API requests                    |
| **Lambda - Compute**                 | 200K GB-seconds               | $0.0000166667/GB-sec       | **$3.33**         | (1M requests × 0.2s × 0.256GB)       |
| **Lambda - Requests**                | 1M requests                   | $0.20 per 1M               | **$0.20**         | Request charges                      |
| **Lambda - Provisioned Concurrency** | 2 units × 730 hrs             | $0.0000041667/unit/hr      | **$6.08**         | Auth + Products (reduce cold starts) |
| **CloudWatch Logs**                  | 10GB ingestion + 10GB storage | $0.50/GB + $0.03/GB        | **$5.30**         | Log retention: 30 days               |
| **CloudWatch - Metrics**             | 50 custom metrics             | $0.30 per metric           | **$15.00**        | Custom metrics                       |
| **CloudWatch - Alarms**              | 10 alarms                     | $0.10 per alarm            | **$1.00**         | Metric alarms                        |
| **X-Ray**                            | 1M traces                     | $5.00 per 1M               | **$5.00**         | Distributed tracing                  |
| **S3 - Storage**                     | 100GB                         | $0.023 per GB              | **$2.30**         | Standard storage                     |
| **S3 - Requests (PUT)**              | 100K requests                 | $0.005 per 1K              | **$0.50**         | Image uploads                        |
| **S3 - Requests (GET)**              | 1M requests                   | $0.0004 per 1K             | **$0.40**         | Image retrieval                      |
| **CloudFront - Data Transfer**       | 200GB                         | $0.085 per GB (first 10TB) | **$17.00**        | CDN egress                           |
| **CloudFront - Requests**            | 1M requests                   | $0.0075 per 10K            | **$0.75**         | HTTPS requests                       |
| **Secrets Manager**                  | 5 secrets                     | $0.40 per secret           | **$2.00**         | JWT, MongoDB URI, etc.               |
| **NAT Gateway**                      | 730 hours + 100GB data        | $0.045/hr + $0.045/GB      | **$37.35**        | VPC internet access                  |
| **VPC Peering**                      | Data transfer (same region)   | $0.00                      | **$0.00**         | Free within region                   |
| **MongoDB Atlas M10**                | Shared tier                   | $57.00/month               | **$57.00**        | 3-node replica set                   |
| **Route 53**                         | Hosted zone + queries         | $0.50/zone + $0.40 per 1M  | **$0.90**         | DNS                                  |
| **ACM Certificate**                  | SSL/TLS cert                  | Free                       | **$0.00**         | Managed certificates                 |
| **KMS**                              | 2 keys + 10K requests         | $1.00/key + $0.03          | **$2.03**         | Encryption keys                      |
| **CloudTrail**                       | 1 trail + S3 storage          | Free + $0.023/GB           | **$0.50**         | Audit logging                        |
| **WAF**                              | Web ACL + rules               | $5.00 + $1.00 × 5          | **$10.00**        | DDoS protection                      |
|                                      |                               | **TOTAL**                  | **$169.14/month** |                                      |

#### Cost Comparison

| Infrastructure               | Monthly Cost | Annual Cost    | Notes                          |
| ---------------------------- | ------------ | -------------- | ------------------------------ |
| **Serverless (This Design)** | $169.14      | $2,029.68      | Scales with usage              |
| **ECS Fargate**              | $220.00      | $2,640.00      | 2 tasks × t3.medium equivalent |
| **EC2 (Traditional)**        | $280.00      | $3,360.00      | t3.medium + ALB + EBS + RDS    |
| **Savings vs EC2**           | **-$110.86** | **-$1,330.32** | **40% reduction**              |
| **Savings vs Fargate**       | **-$50.86**  | **-$610.32**   | **23% reduction**              |

#### Cost Optimization Strategies

**Immediate Optimizations:**

1. **Enable S3 Intelligent-Tiering**: Automatically move infrequently accessed images to cheaper storage tiers
   - **Savings**: ~$0.50-1.00/month (5-10% of S3 costs)

2. **API Gateway Caching**: Enable 5-minute TTL for GET /products
   - **Impact**: Reduce Lambda invocations by 40-50%
   - **Cost**: +$3.80/month (0.5GB cache) - **Savings**: ~$15-20/month
   - **Net Savings**: ~$11-16/month

3. **Lambda Memory Optimization**: Use AWS Lambda Power Tuning tool
   - **Impact**: Find optimal memory/cost balance (often 512MB → 256MB)
   - **Savings**: ~$5-10/month

4. **CloudWatch Logs Retention**: Reduce dev/staging to 7 days (keep prod at 30)
   - **Savings**: ~$3-5/month

5. **Remove NAT Gateway (Dev/Staging)**: Use public MongoDB endpoint for non-prod
   - **Savings**: ~$37/month per environment

**Long-term Optimizations:**

1. **Reserved Capacity**: Purchase Savings Plans for predictable workloads (20-40% discount)
2. **Multi-region failover**: Only when needed (adds ~$100/month per region)
3. **DynamoDB migration**: For high-traffic tables (pay-per-request is cheaper at scale)

**Projected Cost at Scale:**

| Traffic Level           | Monthly Cost | Notes                     |
| ----------------------- | ------------ | ------------------------- |
| **100K requests/month** | ~$70         | Low traffic (dev/startup) |
| **1M requests/month**   | ~$169        | **Current estimate**      |
| **10M requests/month**  | ~$580        | Growing business          |
| **100M requests/month** | ~$3,200      | Enterprise scale          |

---

## Risks & Mitigation

### Technical Risks

| Risk                            | Likelihood | Impact   | Mitigation Strategy                                                                                                           |
| ------------------------------- | ---------- | -------- | ----------------------------------------------------------------------------------------------------------------------------- |
| **Cold Start Latency**          | High       | Medium   | • Provisioned concurrency for critical functions<br/>• Minimize dependencies<br/>• Keep functions warm with CloudWatch Events |
| **Vendor Lock-in**              | Medium     | High     | • Abstract business logic from AWS-specific code<br/>• Use standard libraries<br/>• Document migration path to Kubernetes     |
| **VPC ENI Exhaustion**          | Low        | High     | • Monitor ENI usage<br/>• Right-size subnet CIDR blocks<br/>• Use VPC endpoints instead of NAT where possible                 |
| **Lambda Timeout**              | Low        | Medium   | • Set appropriate timeouts per function<br/>• Break long operations into steps<br/>• Use Step Functions for workflows > 15min |
| **Concurrent Execution Limits** | Medium     | High     | • Set reserved concurrency<br/>• Request limit increases proactively<br/>• Implement queue-based processing                   |
| **MongoDB Atlas Outage**        | Low        | Critical | • Enable Point-in-Time Recovery<br/>• Multi-region replication<br/>• Regular backup testing                                   |
| **Secrets Rotation Failure**    | Low        | Medium   | • Automated rotation with Lambda<br/>• Monitoring and alerting<br/>• Manual rollback procedure                                |
| **API Gateway Throttling**      | Medium     | Medium   | • Set appropriate throttle limits<br/>• Implement client-side retry logic<br/>• Use API keys for rate limiting                |

### Security Risks

| Risk                           | Likelihood | Impact   | Mitigation Strategy                                                                                                           |
| ------------------------------ | ---------- | -------- | ----------------------------------------------------------------------------------------------------------------------------- |
| **JWT Token Compromise**       | Medium     | Critical | • Short token expiration (7 days)<br/>• Token rotation<br/>• Secure storage on client<br/>• Revocation mechanism              |
| **S3 Bucket Misconfiguration** | Low        | Critical | • Block all public access<br/>• Bucket policies<br/>• Automated compliance checks (AWS Config)<br/>• Regular audits           |
| **Secrets Manager Access**     | Low        | High     | • Least privilege IAM policies<br/>• CloudTrail monitoring<br/>• MFA for human access                                         |
| **DDoS Attack**                | Medium     | Medium   | • AWS Shield Standard (free)<br/>• WAF rate limiting<br/>• CloudFront geo-blocking<br/>• Upgrade to Shield Advanced if needed |
| **SQL/NoSQL Injection**        | Low        | High     | • Input validation<br/>• Parameterized queries<br/>• WAF rules<br/>• Code scanning (SAST)                                     |

### Operational Risks

| Risk                        | Likelihood | Impact | Mitigation Strategy                                                                                     |
| --------------------------- | ---------- | ------ | ------------------------------------------------------------------------------------------------------- |
| **Failed Deployment**       | Medium     | High   | • Blue-green deployments<br/>• Automated rollback<br/>• Canary releases<br/>• Comprehensive testing     |
| **Insufficient Monitoring** | Low        | High   | • CloudWatch dashboards<br/>• X-Ray tracing<br/>• Anomaly detection<br/>• Runbook documentation         |
| **Team Knowledge Gap**      | High       | Medium | • AWS training/certifications<br/>• Pair programming<br/>• Documentation<br/>• External consulting      |
| **Cost Overrun**            | Medium     | Medium | • Budget alarms<br/>• Cost allocation tags<br/>• Regular cost reviews<br/>• Reserved concurrency limits |

---

## Compliance & Governance

### Regulatory Compliance

| Regulation        | Applicability              | Implementation                                                                                                                          |
| ----------------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| **GDPR**          | Yes (if EU customers)      | • Data encryption at rest/transit<br/>• Right to deletion (S3 lifecycle)<br/>• Audit logging (CloudTrail)<br/>• Data residency controls |
| **PCI-DSS**       | Yes (payment data)         | • No card data in logs<br/>• Tokenization (Stripe/payment processor)<br/>• Network isolation (VPC)<br/>• Regular security audits        |
| **SOC 2 Type II** | Yes (enterprise customers) | • AWS inherits controls<br/>• Access logging<br/>• Encryption<br/>• Incident response plan                                              |
| **HIPAA**         | No (not healthcare)        | N/A                                                                                                                                     |
| **ISO 27001**     | Future                     | • Document security policies<br/>• Risk assessments<br/>• Certification process                                                         |

### Infrastructure Governance

**Terraform State Management:**

- ✅ Remote state in S3 with versioning
- ✅ State locking with DynamoDB
- ✅ State encryption with KMS
- ✅ Access control via IAM
- ✅ State file backup (S3 versioning + replication)

**Change Management:**

- ✅ All infrastructure changes via Terraform
- ✅ Pull request reviews (2 approvers minimum)
- ✅ Automated plan in CI/CD
- ✅ Manual approval for production applies
- ✅ Change log in Git history

**Tagging Strategy:**

```hcl
default_tags {
  tags = {
    Project     = "CarParts"
    Environment = "prod | staging | dev"
    ManagedBy   = "Terraform"
    Owner       = "AppArtery"
    CostCenter  = "Engineering"
    Application = "E-Commerce API"
    Compliance  = "GDPR,PCI-DSS"
  }
}
```

**Cost Allocation:**

- Tag all resources with Environment, CostCenter, Application
- Monthly cost reports by tag
- Budget alerts per environment:
  - Dev: $50/month
  - Staging: $100/month
  - Production: $200/month

---

## References

### AWS Documentation

1. [AWS Lambda Best Practices](https://docs.aws.amazon.com/lambda/latest/dg/best-practices.html)
2. [API Gateway Security Best Practices](https://docs.aws.amazon.com/apigateway/latest/developerguide/security-best-practices.html)
3. [VPC Peering Guide](https://docs.aws.amazon.com/vpc/latest/peering/what-is-vpc-peering.html)
4. [AWS Well-Architected Framework](https://aws.amazon.com/architecture/well-architected/)
5. [Serverless Lens - Well-Architected](https://docs.aws.amazon.com/wellarchitected/latest/serverless-applications-lens/welcome.html)

### Terraform Documentation

1. [Terraform AWS Provider](https://registry.terraform.io/providers/hashicorp/aws/latest/docs)
2. [MongoDB Atlas Provider](https://registry.terraform.io/providers/mongodb/mongodbatlas/latest/docs)
3. [Terraform Best Practices](https://www.terraform-best-practices.com/)

### Third-party Resources

1. [MongoDB Atlas VPC Peering Guide](https://www.mongodb.com/docs/atlas/security-vpc-peering/)
2. [Serverless Framework Best Practices](https://www.serverless.com/blog/serverless-architecture-code-patterns)
3. [AWS Lambda Power Tuning](https://github.com/alexcasalboni/aws-lambda-power-tuning)

### Internal Documentation

1. [SERVERLESS_MIGRATION_GUIDE.md](./SERVERLESS_MIGRATION_GUIDE.md) - Detailed migration roadmap
2. [ADR-002: Database Migration Strategy](./ADR-002-DATABASE-MIGRATION.md) (To be created)
3. [ADR-003: CI/CD Pipeline Design](./ADR-003-CICD-PIPELINE.md) (To be created)

---

## Appendix: Decision Log

| Date       | Decision                                | Rationale                                                   | Stakeholders            |
| ---------- | --------------------------------------- | ----------------------------------------------------------- | ----------------------- |
| 2025-10-31 | Adopt serverless architecture           | Cost optimization, scalability, operational excellence      | Kelvin, App Artery Team |
| 2025-10-31 | Use MongoDB Atlas over DocumentDB       | Easier migration, lower cost for dev tier, team familiarity | Kelvin, DevOps          |
| 2025-10-31 | Enable VPC peering for production       | Security requirement, compliance                            | Kelvin, Security Team   |
| 2025-10-31 | Use Terraform for IaC                   | Version control, reusability, team expertise                | Kelvin, DevOps          |
| 2025-10-31 | Node.js 20.x runtime                    | Latest LTS, performance improvements                        | Kelvin, Dev Team        |
| 2025-10-31 | Provisioned concurrency for 2 functions | Balance cost vs performance for critical paths              | Kelvin, Finance         |

---

## Revision History

| Version | Date       | Author | Changes                                                    |
| ------- | ---------- | ------ | ---------------------------------------------------------- |
| 1.0     | 2025-10-31 | Kelvin | Initial ADR created with comprehensive architecture design |

---

**Status**: ✅ **PROPOSED** - Awaiting team review and approval

**Next Steps**:

1. Team review and feedback (1 week)
2. Security team approval
3. Finance approval (cost estimates)
4. Begin Phase 1: Infrastructure provisioning
