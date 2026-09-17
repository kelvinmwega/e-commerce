# Car Parts E-Commerce API

> Serverless e-commerce backend built with AWS Lambda, TypeScript, and MongoDB Atlas

[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![AWS Lambda](https://img.shields.io/badge/AWS-Lambda-FF9900?logo=amazon-aws)](https://aws.amazon.com/lambda/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb)](https://www.mongodb.com/atlas)
[![Terraform](https://img.shields.io/badge/Terraform-1.6+-7B42BC?logo=terraform)](https://www.terraform.io/)

## Overview

A production-ready serverless REST API for automotive parts e-commerce. Built with zero server management overhead, automatic scaling, and full infrastructure-as-code automation.

**Key Features:**

- 🔐 JWT authentication with bcrypt password hashing
- 📦 Product catalog with S3 image storage
- 🏷️ Category management
- 👤 User management with role-based access
- 🚀 Auto-scaling serverless architecture
- 💰 Cost-optimized (pay only for usage)

## Architecture

```mermaid
graph TB
    Client[Client App]

    subgraph AWS["AWS Cloud"]
        GW[API Gateway<br/>HTTP API]
        AUTH[Authorizer<br/>JWT Validation]

        subgraph Lambdas["Lambda Functions"]
            L1[auth]
            L2[users]
            L3[products]
            L4[categories]
            L5[health]
        end

        LAYER[Shared Layer<br/>DB, Logger, Utils]
        S3[S3 Bucket<br/>Product Images]
        SECRETS[Secrets Manager<br/>JWT + MongoDB URI]
        CW[CloudWatch<br/>Logs & Metrics]
    end

    MONGO[(MongoDB Atlas<br/>Database)]

    Client -->|HTTPS| GW
    GW --> AUTH
    AUTH --> L1 & L2 & L3 & L4 & L5
    L1 & L2 & L3 & L4 & L5 --> LAYER
    LAYER --> SECRETS
    LAYER --> MONGO
    L3 --> S3
    L1 & L2 & L3 & L4 & L5 --> CW

    style L1 fill:#FF9900
    style L2 fill:#FF9900
    style L3 fill:#FF9900
    style L4 fill:#FF9900
    style L5 fill:#FF9900
    style MONGO fill:#47A248
```

## Quick Start

### Prerequisites

```bash
# Install tools
brew install node@20 terraform awscli

# Configure AWS
aws configure
```

### Local Development

1. **Clone and install dependencies:**

```bash
git clone <repo-url>
cd car-parts-e-commerce
npm install
cd layers/shared && npm install && cd ../..
```

2. **Set environment variables:**

```bash
export JWT_SECRET="your-secret-key"
export MONGODB_URI="mongodb+srv://..."
```

3. **Run tests:**

```bash
npm test                 # Unit tests
npm run test:e2e         # E2E tests
```

4. **Build Lambda code:**

```bash
npm run build            # Build all
npm run build:layer      # Build shared layer
npm run build:lambdas    # Build Lambda functions
```

### Deployment

See [deployment/README.md](../../infrastructure/deployment/README.md) for infrastructure deployment.

## Project Structure

```
car-parts-e-commerce/
├── src/
│   └── lambdas/           # Lambda function handlers
│       ├── auth/          # Authentication (signup, signin)
│       ├── users/         # User management
│       ├── products/      # Product CRUD + images
│       ├── categories/    # Category management
│       └── health/        # Health check endpoint
├── layers/
│   └── shared/            # Shared Lambda layer
│       ├── db-client.ts   # MongoDB connection
│       ├── logger.ts      # Pino logger
│       ├── jwt.ts         # JWT utilities
│       ├── bcrypt.ts      # Password hashing
│       ├── s3-utils.ts    # S3 operations
│       ├── secrets.ts     # Secrets Manager
│       └── validation.ts  # Zod schemas
├── deployment/            # Terraform infrastructure
│   ├── main.tf
│   ├── modules/           # Modular infrastructure
│   └── environments/      # test.tfvars, prod.tfvars
├── tests/
│   └── e2e/              # End-to-end API tests
└── scripts/              # Build automation
```

## API Endpoints

```mermaid
flowchart LR
    subgraph Public["🌐 Public Endpoints"]
        A[POST /auth/signup]
        B[POST /auth/signin]
        C[GET /health]
    end

    subgraph Protected["🔒 Protected Endpoints"]
        D[GET /users/me]
        E[PATCH /users/me]
        F[GET/POST /products]
        G[PUT/DELETE /products/:id]
        H[GET/POST /categories]
    end

    Public --> JWT[JWT Token]
    JWT --> Protected
```

### Authentication

**Sign Up**

```bash
POST /auth/signup
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securePassword123",
  "name": "John Doe"
}
```

**Sign In**

```bash
POST /auth/signin
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securePassword123"
}

# Response
{
  "token": "eyJhbGc...",
  "user": { "id": "...", "email": "...", "name": "..." }
}
```

### Protected Endpoints

All protected endpoints require:

```bash
Authorization: Bearer <token>
```

**Products**

```bash
# List products
GET /products

# Create product (with image)
POST /products
Content-Type: multipart/form-data

name=Brake Pad&price=49.99&category=brakes&file=@image.jpg

# Update product
PUT /products/:id

# Delete product
DELETE /products/:id
```

**Categories**

```bash
GET /categories      # List all
POST /categories     # Create
PUT /categories/:id  # Update
DELETE /categories/:id
```

**Users**

```bash
GET /users/me        # Get current user profile
PATCH /users/me      # Update profile
```

## Development

### Running Tests

```bash
# Unit tests
npm test

# Watch mode
npm run test:watch

# Coverage report
npm run test:cov

# E2E tests (requires deployed API)
npm run test:e2e:test   # Against test environment
npm run test:e2e:prod   # Against production
```

### Build Process

```mermaid
flowchart TD
    A[npm run build] --> B[Build Shared Layer]
    B --> C[Bundle with esbuild]
    C --> D[Create dist/shared-layer.zip]

    A --> E[Build Lambda Functions]
    E --> F[Bundle each handler]
    F --> G[Create dist/lambdas/*.zip]

    D --> H[Ready for Deployment]
    G --> H
```

The build process uses `esbuild` for fast TypeScript compilation and bundling.

### Environment Variables

#### Local Development

```bash
export JWT_SECRET="your-jwt-secret-min-32-chars"
export MONGODB_URI="mongodb+srv://user:pass@cluster.mongodb.net/carparts"
export AWS_REGION="us-east-1"
export S3_BUCKET_NAME="carparts-images-test"
```

#### Lambda (Auto-injected by Terraform)

- `JWT_SECRET` - Retrieved from Secrets Manager
- `MONGODB_URI` - Retrieved from Secrets Manager
- `S3_BUCKET_NAME` - Injected by Terraform
- `ENVIRONMENT` - test/prod
- `AWS_REGION` - us-east-1

## CI/CD Pipeline

```mermaid
flowchart LR
    A[Push to develop] --> B[GitHub Actions]
    B --> C[Install & Test]
    C --> D[Build Lambdas]
    D --> E[Terraform Plan]
    E --> F[Terraform Apply]
    F --> G[Deploy to Test]

    H[Push to main] --> I[GitHub Actions]
    I --> J[Install & Test]
    J --> K[Build Lambdas]
    K --> L[Terraform Plan]
    L --> M[Terraform Apply]
    M --> N[Deploy to Prod]

    style G fill:#E3F2FD
    style N fill:#FFF3E0
```

### Automated Deployments

- **develop** branch → test environment
- **main** branch → production environment

### Manual Deployment

Trigger via GitHub Actions UI with environment selection.

## Testing

### E2E Test Flow

```mermaid
sequenceDiagram
    participant Test
    participant API
    participant DB

    Test->>API: POST /auth/signup
    API->>DB: Create user
    DB-->>API: User created
    API-->>Test: Token + user

    Test->>API: POST /categories (with token)
    API->>DB: Create category
    DB-->>API: Category created
    API-->>Test: Category data

    Test->>API: POST /products (with token + image)
    API->>DB: Create product
    API->>S3: Upload image
    DB-->>API: Product created
    API-->>Test: Product data

    Test->>API: GET /products
    API->>DB: Query products
    DB-->>API: Product list
    API-->>Test: Products with image URLs
```

### Test Configuration

Configure test targets in `tests/e2e/config.ts`:

```typescript
export const config = {
  test: {
    baseUrl: 'https://test-api.execute-api.us-east-1.amazonaws.com'
  },
  prod: {
    baseUrl: 'https://prod-api.execute-api.us-east-1.amazonaws.com'
  }
};
```

Run tests:

```bash
TEST_ENV=test npm run test:e2e    # Test environment
TEST_ENV=prod npm run test:e2e    # Production
```

## Monitoring

### CloudWatch Logs

View Lambda logs:

```bash
# List log groups
aws logs describe-log-groups --log-group-name-prefix /aws/lambda/carparts

# Tail logs
aws logs tail /aws/lambda/carparts-auth-test --follow
```

### Metrics

Key metrics tracked:

- Lambda invocations
- Error rates
- Duration (cold/warm starts)
- API Gateway 4xx/5xx errors
- DLQ message count

### X-Ray Tracing

All Lambda functions have X-Ray tracing enabled for request flow analysis.

## Cost Estimate

### Test Environment

- **Monthly**: ~$3-5
- **Usage**: Light testing traffic
- **MongoDB**: M0 free tier

### Production (POC)

- **Monthly**: ~$15-30
- **Usage**: Moderate traffic (10k requests/day)
- **MongoDB**: M0 free tier

### Production (Scale)

- **Monthly**: ~$100-200
- **Usage**: High traffic (100k+ requests/day)
- **MongoDB**: M10+ tier with backups

## Troubleshooting

### Lambda Cold Starts

- **Symptom**: First request slow (~2-3s)
- **Solution**: Enable provisioned concurrency for critical functions

### MongoDB Connection Issues

- **Symptom**: Connection timeout
- **Solution**: Add 0.0.0.0/0 to MongoDB IP whitelist

### S3 Upload Failures

- **Symptom**: 403 Forbidden on image upload
- **Solution**: Check Lambda IAM role has s3:PutObject permission

### JWT Invalid

- **Symptom**: 401 Unauthorized on protected routes
- **Solution**: Verify JWT_SECRET matches between environments

## Security

- ✅ JWT-based authentication
- ✅ Password hashing with bcrypt (10 rounds)
- ✅ Secrets stored in AWS Secrets Manager
- ✅ S3 server-side encryption (KMS)
- ✅ API throttling (500 burst, 1000 req/sec)
- ✅ WAF protection (prod only)
- ✅ HTTPS only
- ✅ Least privilege IAM roles

## Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## Documentation

- [Infrastructure Deployment](../../infrastructure/deployment/README.md) - Terraform setup and deployment
- [ADR-001: Serverless Architecture](../../docs/ADR-001-SERVERLESS-INFRASTRUCTURE.md) - Architecture decisions
- [Claude AI Context](CLAUDE.md) - AI assistant context

## License

MIT

## Maintainer

Kelvin Mwega - [kmwega@thrivy.co.ke](mailto:kmwega@thrivy.co.ke)
