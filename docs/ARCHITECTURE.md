# Architecture

The reference view of the platform as it was deployed: the system diagram, the monorepo layout, the technology choices, the Terraform modules and environments, and the authentication flow. The decisions behind it are in [ADR-001](ADR-001-SERVERLESS-INFRASTRUCTURE.md) (serverless backend) and [ADR-002](ADR-002-AWS-FRONTEND-HOSTING.md) (frontend from Vercel to ECS Fargate).

### System Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                         INTERNET                             │
└──────────────────────────────────────────────────────────────┘
                              │
              ┌───────────────┴───────────────┐
              ▼                               ▼
   ┌─────────────────────┐        ┌─────────────────────────┐
   │  CloudFront (CDN)   │        │  CloudFront (CDN)       │
   │  Static Assets /    │        │  Frontend SSR           │
   │  Product Images     │        │  /_next/static cached   │
   └─────────────────────┘        └─────────────────────────┘
              │                               │
              ▼                               ▼
   ┌─────────────────────┐        ┌─────────────────────────┐
   │   S3 Bucket         │        │  Application Load       │
   │   Product Images    │        │  Balancer (ALB)         │
   └─────────────────────┘        └─────────────────────────┘
                                              │
                              ┌───────────────┴───────────────┐
                              ▼                               ▼
                 ┌────────────────────┐          ┌────────────────────┐
                 │  ECS Fargate Task  │          │  ECS Fargate Task  │
                 │  Next.js :3000     │          │  Next.js :3000     │
                 │  (AZ-a)            │          │  (AZ-b)            │
                 └────────────────────┘          └────────────────────┘
                              │
                              ▼
              ┌───────────────────────────────┐
              │   API Gateway (HTTP API)      │
              │   JWT Authorizer              │
              └───────────────────────────────┘
                              │
        ┌─────────────────────┼─────────────────────┐
        ▼                     ▼                     ▼
 ┌─────────────┐      ┌─────────────┐      ┌─────────────┐
 │ λ Auth      │      │ λ Products  │      │ λ Users     │
 │ λ Health    │      │ λ Categories│      │             │
 └─────────────┘      └─────────────┘      └─────────────┘
        │                     │                     │
        └─────────────────────┼─────────────────────┘
                              ▼
              ┌───────────────────────────────┐
              │  Shared Lambda Layer           │
              │  (DB, Logger, JWT, Validation) │
              └───────────────────────────────┘
                              │
        ┌─────────────────────┼─────────────────────┐
        ▼                     ▼                     ▼
 ┌─────────────┐      ┌─────────────┐      ┌─────────────┐
 │ MongoDB     │      │ Secrets     │      │ CloudWatch  │
 │ Atlas       │      │ Manager     │      │ + X-Ray     │
 └─────────────┘      └─────────────┘      └─────────────┘
```

### Monorepo Structure

```
e-commerce-app/
├── apps/
│   ├── backend/                    # Serverless API — AWS Lambda + API Gateway
│   │   ├── src/lambdas/            # 5 Lambda function handlers
│   │   │   ├── auth/               # POST /auth/signup, /auth/signin
│   │   │   ├── users/              # GET, PUT /users/:id
│   │   │   ├── products/           # GET /products, POST /product/create (S3 upload)
│   │   │   ├── categories/         # GET, POST /categories
│   │   │   └── health/             # GET /health
│   │   ├── layers/shared/          # Lambda Layer — shared utilities
│   │   │   ├── db-client.ts        # MongoDB connection pool
│   │   │   ├── http.ts             # Response helpers (ok, created, badRequest…)
│   │   │   ├── logger.ts           # Pino structured logging
│   │   │   ├── jwt.ts              # Token sign/verify
│   │   │   ├── bcrypt.ts           # Password hashing
│   │   │   ├── s3-utils.ts         # S3 image upload/download
│   │   │   ├── secrets.ts          # Secrets Manager client
│   │   │   └── validation.ts       # Zod wrapper + error formatting
│   │   └── scripts/
│   │       ├── build-all.sh        # Build layer + all Lambdas
│   │       ├── build-lambdas.sh    # esbuild compile → dist/lambdas/*.zip
│   │       └── build-layer.sh      # Package layer → dist/shared-layer.zip
│   │
│   └── frontend/                   # Next.js 15 SSR — AWS ECS Fargate
│       ├── src/
│       │   ├── app/                # App Router
│       │   │   ├── (auth)/         # signin, signup (public)
│       │   │   ├── (dashboard)/    # user, admin (protected)
│       │   │   ├── products/       # product pages
│       │   │   └── api/            # NextAuth route + /api/health
│       │   ├── components/         # auth/, layout/, products/, ui/ (shadcn)
│       │   ├── hooks/              # Custom React hooks
│       │   └── lib/
│       │       ├── api.ts          # Axios API client (auth interceptors)
│       │       ├── auth.ts         # NextAuth.js config
│       │       └── validations.ts  # Zod schemas
│       ├── Dockerfile              # 3-stage build: deps → builder → runner
│       └── next.config.ts          # output: 'standalone' (container mode)
│
├── packages/
│   ├── shared-types/               # @car-parts/shared-types (User, Product…)
│   ├── config-eslint/              # Shared ESLint rules
│   └── config-typescript/          # Shared tsconfig base
│
├── infrastructure/
│   └── deployment/                 # Terraform root module
│       ├── main.tf                 # Module orchestration
│       ├── variables.tf
│       ├── outputs.tf
│       ├── backend.tf              # S3 + DynamoDB state
│       ├── environments/
│       │   ├── test.tfvars         # develop branch → test env
│       │   └── prod.tfvars         # main branch → prod env
│       ├── modules/
│       │   ├── networking/         # VPC, subnets, NAT Gateway
│       │   ├── security/           # IAM, Secrets Manager, KMS, WAF
│       │   ├── lambda/             # Lambda function (reusable module)
│       │   ├── api-gateway/        # HTTP API + JWT authorizer
│       │   ├── mongodb-atlas/      # MongoDB Atlas cluster
│       │   ├── storage/            # S3 (product images)
│       │   ├── observability/      # CloudWatch dashboards, alarms, X-Ray
│       │   ├── ecr/                # ECR repository for frontend images
│       │   ├── ecs-cluster/        # ECS cluster + Container Insights
│       │   ├── ecs-service/        # ECS task definition + service + autoscaling
│       │   ├── frontend-alb/       # Application Load Balancer
│       │   └── frontend-cloudfront/# CloudFront distribution (origin = ALB)
│       └── scripts/
│           ├── init.sh             # Terraform init wrapper
│           ├── apply.sh            # Terraform apply wrapper
│           └── cleanup-secrets.sh  # Pre-destroy Secrets Manager cleanup
│
└── .github/
    └── workflows/
        ├── deploy.yml              # CI/CD — lint → test → build → deploy
        └── destroy.yml             # Manual infrastructure teardown
```

---

## Technology Stack

### Frontend

| Technology          | Version | Purpose                                       |
| ------------------- | ------- | --------------------------------------------- |
| **Next.js**         | 15.1.4  | React framework — App Router, SSR, API routes |
| **React**           | 19.0.0  | UI library with Server Components             |
| **TypeScript**      | 5.7.3   | Type-safe JavaScript across the stack         |
| **Tailwind CSS**    | 3.4.17  | Utility-first CSS                             |
| **shadcn/ui**       | Latest  | Accessible component library (Radix UI)       |
| **NextAuth.js**     | 4.24.11 | Authentication (Credentials provider → JWT)   |
| **React Hook Form** | 7.65.0  | Form state management                         |
| **Zod**             | 3.25.x  | Schema validation (shared with backend)       |
| **Zustand**         | 5.0.2   | Lightweight client-side state                 |
| **Lucide React**    | 0.468.0 | Icon library                                  |

### Backend

| Technology        | Version    | Purpose                      |
| ----------------- | ---------- | ---------------------------- |
| **AWS Lambda**    | Node.js 20 | Serverless compute           |
| **API Gateway**   | HTTP API   | REST API management          |
| **Middy**         | 5.4.0      | Lambda middleware engine     |
| **MongoDB**       | 6.10.0     | NoSQL driver                 |
| **MongoDB Atlas** | M0 / M10   | Managed database             |
| **jsonwebtoken**  | 9.0.2      | JWT auth                     |
| **bcrypt**        | 5.1.1      | Password hashing             |
| **Pino**          | 9.5.0      | Structured logging           |
| **Sharp**         | 0.33.5     | Server-side image processing |
| **AWS SDK v3**    | 3.679.x    | S3, Secrets Manager          |

### Infrastructure

| Technology              | Version | Purpose                                  |
| ----------------------- | ------- | ---------------------------------------- |
| **Terraform**           | 1.10.3  | Infrastructure as Code                   |
| **AWS ECS Fargate**     | —       | Containerised frontend hosting           |
| **AWS CloudFront**      | —       | CDN — static asset caching + SSR proxy   |
| **AWS ALB**             | —       | Load balancer for ECS tasks              |
| **AWS ECR**             | —       | Docker image registry                    |
| **AWS S3**              | —       | Product image storage                    |
| **AWS Secrets Manager** | —       | JWT secret, MongoDB URI, NextAuth secret |
| **AWS KMS**             | —       | Encryption at rest                       |
| **AWS WAF**             | —       | Web application firewall (prod)          |
| **AWS CloudWatch**      | —       | Logs, dashboards, alarms                 |
| **AWS X-Ray**           | —       | Distributed tracing                      |

### Development Tooling

| Tool               | Purpose                     |
| ------------------ | --------------------------- |
| **npm workspaces** | Monorepo package management |
| **ESLint**         | Code linting                |
| **Prettier**       | Code formatting             |
| **Jest**           | Unit testing                |
| **Playwright**     | E2E testing                 |
| **Husky**          | Git hooks                   |
| **lint-staged**    | Pre-commit linting          |

---

## Infrastructure

All AWS resources are provisioned and managed with Terraform 1.10. State is stored in S3 with DynamoDB locking.

### Environments

| Configuration             | Test                     | Production               |
| ------------------------- | ------------------------ | ------------------------ |
| **Branch**                | `develop`                | `main`                   |
| **State file**            | `car-parts-test.tfstate` | `car-parts-prod.tfstate` |
| **MongoDB Atlas**         | M0 (free shared)         | M0 (POC) → M10 (prod)    |
| **NAT Gateway**           | Disabled                 | Disabled (POC)           |
| **WAF**                   | Disabled                 | Enabled                  |
| **CloudFront (frontend)** | Optional                 | Enabled                  |
| **ECS desired count**     | 1                        | 2 (multi-AZ)             |
| **Container Insights**    | Disabled                 | Enabled                  |
| **CloudWatch retention**  | 3 days                   | 30 days                  |
| **S3 versioning**         | No                       | Yes                      |
| **X-Ray tracing**         | Yes                      | Yes                      |

### Terraform Modules

| Module                | Provisions                                                                            |
| --------------------- | ------------------------------------------------------------------------------------- |
| `networking`          | VPC, 2× public + 2× private subnets, NAT Gateway (optional), VPC peering to Atlas     |
| `security`            | IAM roles, Secrets Manager (jwt, mongodb_uri, nextauth_secret), KMS keys, WAF Web ACL |
| `lambda`              | Reusable module — one Lambda function per call (code, env vars, IAM, VPC, X-Ray)      |
| `api-gateway`         | HTTP API, 5 routes, Lambda integrations, JWT authorizer, CloudWatch logging           |
| `mongodb-atlas`       | Atlas cluster, database user, IP access list, backups (M10+)                          |
| `storage`             | S3 bucket for product images (CORS, encryption, versioning)                           |
| `observability`       | CloudWatch dashboards, log groups, alarms (error rate, throttles), X-Ray, SNS         |
| `ecr`                 | ECR repository, image scan on push, lifecycle policy, KMS encryption                  |
| `ecs-cluster`         | ECS cluster with configurable Container Insights, CloudWatch log groups               |
| `ecs-service`         | ECS task definition, service, auto-scaling (CPU/memory), ECS Exec                     |
| `frontend-alb`        | Internet-facing ALB, target group, listener, security groups, ACM cert (optional)     |
| `frontend-cloudfront` | CloudFront distribution (origin = ALB), cache behaviours, WAF, custom headers         |

### Frontend Container Architecture

The Next.js frontend runs as a Docker container on ECS Fargate:

```
Internet → CloudFront → ALB → ECS Task (Next.js :3000)
                                     │
                              ECR (Docker image)
                              Secrets Manager (NEXTAUTH_SECRET)
                              CloudWatch (container logs)
```

**Dockerfile** — 3-stage build:

| Stage     | Base             | Purpose                                                        |
| --------- | ---------------- | -------------------------------------------------------------- |
| `deps`    | `node:20-alpine` | `npm ci` — install all workspace deps                          |
| `builder` | `node:20-alpine` | Transpile shared types, `next build` with `output: standalone` |
| `runner`  | `node:20-alpine` | Non-root user, copy standalone output, expose `:3000`          |

Build arg `NEXT_PUBLIC_API_URL` is injected at build time from the Terraform `api_gateway_url` output.

Health check: `wget http://localhost:3000/api/health` every 30s, start-period 60s.

### Backend Lambda Architecture

Each Lambda function is bundled independently with esbuild and deployed as a ZIP:

```
dist/
├── lambdas/
│   ├── auth.zip        → POST /auth/signup, /auth/signin
│   ├── users.zip       → GET, PUT /users/:id
│   ├── products.zip    → GET /products, POST /product/create
│   ├── categories.zip  → GET, POST /categories
│   └── health.zip      → GET /health
└── shared-layer.zip    → Lambda Layer (db-client, http, jwt, bcrypt, s3, secrets, logger)
```

Lambda configuration defaults:

| Property     | Value                              |
| ------------ | ---------------------------------- |
| Runtime      | `nodejs20.x`                       |
| Architecture | `x86_64`                           |
| Memory       | 512 MB (configurable per function) |
| Timeout      | 30s                                |
| Tracing      | Active (X-Ray)                     |
| VPC          | Private subnets + security group   |

---

## Authentication

### Flow

```
User → Frontend (Next.js)
     → POST /auth/signin (API Gateway → Lambda)
     → Lambda validates credentials (bcrypt)
     → Returns JWT
     → NextAuth stores JWT in HTTP-only session cookie
     → Subsequent requests include JWT in Authorization header
     → Backend validates JWT per-request
```

### Roles

| Role  | Value | Access                                 |
| ----- | ----- | -------------------------------------- |
| User  | `0`   | Browse products, manage own account    |
| Admin | `1`   | Manage products, categories, all users |

Middleware enforces role-based route protection at the Next.js edge layer before any request reaches a protected page.
