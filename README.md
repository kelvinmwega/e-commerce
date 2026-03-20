<div align="center">

# Car Parts E-Commerce Platform

### Cloud-Native Monorepo — Fully Hosted on AWS

_Automotive parts e-commerce platform built with AWS Lambda, ECS Fargate, CloudFront, Next.js 15, and Terraform IaC_

> **Learning POC** — This project is a proof-of-concept built for learning and experimentation with cloud-native architecture patterns (serverless, containers, IaC). It is not intended for production use. Infrastructure choices (e.g. NAT Gateway disabled, M0 MongoDB tier, mutable ECR tags) reflect cost-conscious exploration over production hardening.

---

[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-15.1-000000?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.0-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactjs.org/)
[![AWS Lambda](https://img.shields.io/badge/AWS_Lambda-FF9900?style=for-the-badge&logo=amazon-aws&logoColor=white)](https://aws.amazon.com/lambda/)
[![AWS ECS](https://img.shields.io/badge/AWS_ECS_Fargate-FF9900?style=for-the-badge&logo=amazon-aws&logoColor=white)](https://aws.amazon.com/fargate/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/atlas)
[![Terraform](https://img.shields.io/badge/Terraform-1.10-7B42BC?style=for-the-badge&logo=terraform&logoColor=white)](https://www.terraform.io/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)

[Architecture](#architecture) •
[Tech Stack](#technology-stack) •
[Getting Started](#getting-started) •
[CI/CD Pipeline](#cicd-pipeline) •
[Infrastructure](#infrastructure) •
[Deployment](#deployment)

</div>

---

## Overview

The **Car Parts E-Commerce Platform** is a cloud-native e-commerce proof-of-concept for automotive parts retail, built as a learning exercise in modern AWS architecture. The entire stack — frontend, backend, and infrastructure — runs on AWS and is managed through Terraform and GitHub Actions. It demonstrates serverless (Lambda), container (ECS Fargate), CDN (CloudFront), and IaC patterns in a single monorepo.

**Key milestone:** Frontend fully migrated from Vercel to **AWS ECS Fargate + CloudFront** (see [ADR-002](apps/frontend/ADR-002-AWS-FRONTEND-HOSTING.md)). All infrastructure is now unified on a single cloud provider under a single IaC codebase.

---

## Architecture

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

## Getting Started

### Prerequisites

- **Node.js** 20.x or higher
- **npm** 10.x or higher
- **Git**

For deployment:

- **AWS CLI** v2
- **Terraform** 1.10+
- **Docker** (for local container testing)
- **MongoDB Atlas** account

### Installation

```bash
# Clone the repo
git clone https://github.com/kelvinmwega/e-commerce.git
cd e-commerce-app

# Install all workspace dependencies (root + apps + packages)
npm install

# Build shared types (required by both frontend and backend)
npm run build -w packages/shared-types
```

### Environment Configuration

**Frontend** (`apps/frontend/.env.local`):

```bash
cp apps/frontend/.env.example apps/frontend/.env.local
```

```env
# API Configuration
NEXT_PUBLIC_API_URL=https://your-api-gateway-url.amazonaws.com

# NextAuth
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=<generate: openssl rand -base64 32>
```

**Backend** — runs on Lambda; no local server. Secrets are managed via AWS Secrets Manager in deployed environments.

### Local Development

```bash
# Terminal 1 — watch shared types on change
npm run dev -w packages/shared-types

# Terminal 2 — start Next.js dev server (http://localhost:3000)
npm run dev:frontend
```

For backend development, run unit tests locally and deploy to the test environment for integration testing:

```bash
npm run test:backend    # unit tests
npm run build:backend   # compile Lambdas + layer
```

---

## CI/CD Pipeline

The pipeline is defined in [.github/workflows/deploy.yml](.github/workflows/deploy.yml). It runs six sequential jobs triggered on push or pull request, and supports manual dispatch with environment selection.

### Triggers

| Event               | Branch            | Action                  |
| ------------------- | ----------------- | ----------------------- |
| `push`              | `main`            | Full deploy → **prod**  |
| `push`              | `develop`         | Full deploy → **test**  |
| `pull_request`      | `main`, `develop` | CI only — no deploy     |
| `workflow_dispatch` | Any               | Choose `test` or `prod` |

Path filters ensure the pipeline only triggers when relevant files change (`apps/**`, `packages/**`, `infrastructure/**`).

### Pipeline Jobs

```
build-shared → [ci-backend, ci-frontend] → deploy-foundation → build-push-image → deploy-frontend-infra → summary
```

```mermaid
graph TB
  A["1. build-shared <br />─────────────<br /> npm ci <br />Build shared types<br />Resolve environment<br />Upload types artifact"] --> B
  A --> C
  B["2. ci-backend<br />─────────────<br />Lint, test, type-check<br />Build Lambda functions<br />Build Lambda layer<br />Upload dist artifacts"]
  C["3. ci-frontend<br />─────────────<br />Lint, type-check, test<br />Build Next.js<br />Cache .next/cache"]
  B --> D["4. deploy-foundation<br />─────────────<br />Terraform targeted apply<br />(ECR, VPC, Lambda, API GW,<br />ALB, ECS cluster)<br />Output API URL + ECR URL"]
  C --> D
  D --> E["5. build-push-image<br />─────────────<br />Docker build with API URL<br />Push SHA + latest tags<br />to ECR"]
  E --> F["6. deploy-frontend-infra<br />─────────────<br />Full Terraform apply<br />(ECS task def + service<br />with real SHA image tag)<br />Wait for ECS stable<br />Invalidate CloudFront (prod)"]
  F --> G["7. summary<br />─────────────<br />Health check backend /health<br />Health check frontend ALB<br />Write GitHub Step Summary"]
```

#### Job Detail

**1 — build-shared**

- Compiles `@car-parts/shared-types` TypeScript package
- Resolves target environment (branch/manual dispatch → `test` | `prod`)
- Caches all `node_modules` keyed on `package-lock.json` hash
- Uploads compiled types as a build artifact (shared by all downstream jobs)

**2 — ci-backend**

- Downloads shared types artifact
- Lints, tests (with coverage), and type-checks the backend
- Compiles 5 Lambda handlers with esbuild → `dist/lambdas/*.zip`
- Packages the shared Lambda layer → `dist/shared-layer.zip`
- Uploads all build artifacts for `deploy-infra`

**3 — ci-frontend**

- Downloads shared types artifact
- Lints and type-checks Next.js
- Runs Jest tests (`--passWithNoTests` for optional suites)
- Runs `next build` (validates the production build)
- Caches `.next/cache` keyed on source file hashes

**4 — deploy-foundation**

- Authenticates to AWS
- Caches Terraform plugins (`~/.terraform.d/plugin-cache`)
- Runs `terraform init → validate → targeted apply` with environment tfvars
- Deploys foundation infrastructure: ECR, VPC, IAM, Lambda, API Gateway, ALB, ECS cluster
- Intentionally **excludes** the ECS service — it needs a real Docker image first
- Outputs `api_gateway_url` and `ecr_repository_url` for downstream jobs

**5 — build-push-image**

- Logs into ECR via `amazon-ecr-login` (ECR now exists from step 4)
- Builds the Docker image with `NEXT_PUBLIC_API_URL` injected from Terraform output
- Pushes two tags: `:${{ github.sha }}` (immutable) and `:latest`

**6 — deploy-frontend-infra**

- Runs full `terraform apply` (no `-target`) with `frontend_image_tag` set to the git SHA
- Foundation resources are no-op (already applied); ECS service + task definition are created/updated
- The ECS task definition references the SHA-tagged image that already exists in ECR
- Waits for ECS service to stabilize (`services-stable`)
- Invalidates CloudFront cache on production deployments only

**7 — summary**

- Polls `/health` on the API Gateway URL (3 retries, 5s apart)
- Polls the ALB DNS name (3 retries)
- Writes a GitHub Step Summary table with service URLs, health status, environment, commit, and workflow link

### Concurrency

- **Pull requests**: Cancel previous runs in the same group (fast feedback)
- **Push events**: Queue sequentially (no cancellation — prevents deploy races)

### Caching Strategy

| Cache                 | Key                                                |
| --------------------- | -------------------------------------------------- |
| npm `node_modules`    | `npm-v1-{os}-{package-lock.json hash}`             |
| Terraform plugins     | `terraform-v1-{os}-{.terraform.lock.hcl hash}`     |
| Next.js `.next/cache` | `nextjs-v1-{os}-{package-lock hash}-{source hash}` |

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

## Package Management

This project uses **npm workspaces** (npm 10+). All dependency commands must run from the **repository root**.

```bash
# CORRECT — always from repo root
npm install                                    # install all workspaces
npm install <package> -w apps/frontend        # add dep to frontend
npm install <package> -w apps/backend         # add dep to backend
npm install <package> -D                      # add shared dev tooling to root
npm run build -w packages/shared-types        # build specific workspace

# WRONG — bypasses workspace hoisting
cd apps/frontend && npm install
cd apps/backend && npm install
```

**Where dependencies belong:**

| Category                                               | Location                                                             |
| ------------------------------------------------------ | -------------------------------------------------------------------- |
| Shared tooling (eslint, prettier, typescript, husky)   | Root `devDependencies`                                               |
| Frontend runtime (next, react, zustand, next-auth)     | `apps/frontend/dependencies`                                         |
| Frontend dev (tailwindcss, jest, @playwright)          | `apps/frontend/devDependencies`                                      |
| Backend runtime (mongodb, bcrypt, jsonwebtoken, middy) | `apps/backend/dependencies`                                          |
| Backend dev (esbuild, ts-jest, @types/aws-lambda)      | `apps/backend/devDependencies`                                       |
| Lambda layer                                           | `apps/backend/layers/shared/` — **isolated, not a workspace member** |

**Lambda Layer exception** — the layer has its own isolated `package.json` and `package-lock.json`. It is the only place where you run `npm install` inside a subdirectory:

```bash
cd apps/backend/layers/shared
npm install <package>
cd ../../../..   # return to root
```

---

## Commands Reference

### Global (from root)

```bash
npm run dev               # Start all apps in dev mode
npm run dev:frontend      # Start Next.js dev server (http://localhost:3000)
npm run build             # Build all workspaces
npm run build:frontend    # Build Next.js for production
npm run build:backend     # Build Lambda functions + layer
npm run test              # Run all tests
npm run test:frontend     # Frontend unit tests (Jest)
npm run test:backend      # Backend unit tests (Jest)
npm run lint              # Lint all workspaces
npm run lint:fix          # Auto-fix lint errors
npm run format            # Format all files (Prettier)
npm run format:check      # Check formatting (CI)
npm run format:terraform  # Format Terraform files
npm run type-check        # TypeScript check across all workspaces
npm run clean             # Remove all node_modules + build artifacts
```

### Frontend (`apps/frontend`)

```bash
npm run dev               # Dev server
npm run build             # Production build (standalone output)
npm start                 # Start production server
npm test                  # Unit tests (Jest + React Testing Library)
npm run test:e2e          # Playwright E2E tests
npm run type-check        # TypeScript validation
```

### Backend (`apps/backend`)

```bash
npm run build             # Build layer + all Lambdas
npm run build:layer       # Build Lambda layer only
npm run build:lambdas     # Build Lambda functions only (esbuild)
npm test                  # Unit tests
npm run test:cov          # Unit tests with coverage
npm run test:e2e:test     # E2E against test environment
npm run test:e2e:prod     # E2E against production
```

### Infrastructure (`infrastructure/deployment`)

```bash
bash scripts/init.sh              # Terraform init (S3 backend + DynamoDB lock)
bash scripts/apply.sh test        # Deploy to test environment
bash scripts/apply.sh prod        # Deploy to production
bash scripts/cleanup-secrets.sh   # Remove pending-deletion Secrets Manager entries

# Manual Terraform
terraform init -reconfigure -backend-config="key=car-parts-test.tfstate"
terraform plan -var-file=environments/test.tfvars
terraform apply -var-file=environments/test.tfvars
terraform output api_gateway_url
```

---

## Deployment

### Automated (Recommended)

Push to the appropriate branch and the pipeline runs automatically:

```bash
git push origin develop   # → deploys to test environment
git push origin main      # → deploys to production
```

Or trigger manually from GitHub Actions → `CI and Deploy` → `Run workflow`.

### Manual Infrastructure Deploy

```bash
# Set required environment variables
export TF_VAR_jwt_secret="$(openssl rand -base64 32)"
export TF_VAR_mongodb_uri="mongodb+srv://user:pass@cluster.mongodb.net/dbname"
export TF_VAR_nextauth_secret="$(openssl rand -base64 32)"
export TF_VAR_mongodb_atlas_public_key="your-public-key"
export TF_VAR_mongodb_atlas_private_key="your-private-key"
export TF_VAR_mongodb_atlas_project_id="your-project-id"

# Build backend artifacts
npm run build:backend

# Deploy infrastructure
cd infrastructure/deployment
bash scripts/apply.sh test    # or prod
```

### GitHub Secrets Required

Configure in: **Settings → Secrets and variables → Actions**

| Secret                            | Description                                    |
| --------------------------------- | ---------------------------------------------- |
| `AWS_ACCESS_KEY_ID`               | IAM user credentials                           |
| `AWS_SECRET_ACCESS_KEY`           | IAM user credentials                           |
| `JWT_SECRET`                      | JWT signing secret (`openssl rand -base64 32`) |
| `MONGODB_URI`                     | MongoDB Atlas connection string                |
| `NEXTAUTH_SECRET`                 | NextAuth.js secret (`openssl rand -base64 32`) |
| `MONGODB_ATLAS_PUBLIC_KEY`        | Atlas API public key                           |
| `MONGODB_ATLAS_PRIVATE_KEY`       | Atlas API private key                          |
| `CLOUDFRONT_DISTRIBUTION_ID_PROD` | CloudFront distribution ID (prod only)         |

**GitHub Variables** (not secrets):

| Variable                   | Description      |
| -------------------------- | ---------------- |
| `MONGODB_ATLAS_PROJECT_ID` | Atlas project ID |

### Teardown

```bash
# Via GitHub Actions (recommended — validates confirmation)
# Actions → Destroy Infrastructure → Run workflow → type "DESTROY"

# Manual
cd infrastructure/deployment
terraform destroy -var-file=environments/test.tfvars
```

---

## Testing

### Frontend

```bash
cd apps/frontend

# Unit tests (Jest + React Testing Library)
npm test

# E2E tests (Playwright)
npm run test:e2e
npm run test:e2e:ui    # Interactive mode
```

### Backend

```bash
cd apps/backend

# Unit tests
npm test

# With coverage (80% target)
npm run test:cov
open coverage/lcov-report/index.html

# E2E tests against deployed environment
export API_GATEWAY_URL="https://your-api-url.amazonaws.com"
npm run test:e2e:test
```

### Infrastructure

```bash
cd infrastructure/deployment

terraform fmt -check -recursive    # Format check
terraform validate                 # Validate HCL
terraform plan -var-file=environments/test.tfvars   # Dry run
```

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

---

## Code Quality

### Pre-Commit Hooks (Husky + lint-staged)

Every commit automatically runs:

- **TypeScript/JavaScript**: ESLint + Prettier
- **JSON/Markdown/YAML**: Prettier formatting
- **Terraform**: `terraform fmt`

### Manual Quality Checks

```bash
npm run format              # Format all files
npm run format:check        # Check formatting (CI-safe)
npm run lint                # Lint all workspaces
npm run lint:fix            # Auto-fix where possible
npm run type-check          # TypeScript across all workspaces
```

---

## Project Documentation

| Document                | Location                                                                                               | Contents                                  |
| ----------------------- | ------------------------------------------------------------------------------------------------------ | ----------------------------------------- |
| Root AI guide           | [CLAUDE.md](CLAUDE.md)                                                                                 | Monorepo overview, commands, conventions  |
| Backend AI guide        | [apps/backend/CLAUDE.md](apps/backend/CLAUDE.md)                                                       | Lambda patterns, layer usage, constraints |
| Frontend AI guide       | [apps/frontend/CLAUDE.md](apps/frontend/CLAUDE.md)                                                     | Next.js patterns, component conventions   |
| Infrastructure AI guide | [infrastructure/CLAUDE.md](infrastructure/CLAUDE.md)                                                   | Terraform modules, state management       |
| CI/CD AI guide          | [.github/CLAUDE.md](.github/CLAUDE.md)                                                                 | Workflow design, secrets, caching         |
| Frontend ADR            | [apps/frontend/ADR-002-AWS-FRONTEND-HOSTING.md](apps/frontend/ADR-002-AWS-FRONTEND-HOSTING.md)         | Migration decision: Vercel → ECS Fargate  |
| Backend ADR             | [apps/backend/ADR-001-SERVERLESS-INFRASTRUCTURE.md](apps/backend/ADR-001-SERVERLESS-INFRASTRUCTURE.md) | Serverless architecture decisions         |
| Auth flow               | [apps/frontend/AUTH_FLOW_DOCUMENTATION.md](apps/frontend/AUTH_FLOW_DOCUMENTATION.md)                   | Sequence diagrams for auth                |
| GitHub Secrets          | [GITHUB_SECRETS_SETUP.md](GITHUB_SECRETS_SETUP.md)                                                     | Step-by-step secrets configuration        |

---

## Contributing

### Git Workflow

```bash
# Create a feature branch from develop
git checkout -b feature/your-feature develop

# Make changes and run quality checks
npm run lint && npm run type-check && npm run test

# Commit (triggers pre-commit hooks)
git commit -m "feat: your feature description"

# Push and open a PR targeting develop
git push origin feature/your-feature
```

### Commit Convention

```
feat:     new feature
fix:      bug fix
refactor: code refactoring (no behaviour change)
docs:     documentation only
test:     add or update tests
chore:    maintenance, dependency updates
ci:       CI/CD pipeline changes
infra:    infrastructure/Terraform changes
```

### Branch Strategy

| Branch      | Environment | Auto-Deploy |
| ----------- | ----------- | ----------- |
| `main`      | Production  | Yes         |
| `develop`   | Test        | Yes         |
| `feature/*` | —           | CI only     |

---

## License

MIT License — see [LICENSE](LICENSE) for details.

---

## Authors

**Kelvin Mwega**

Cloud Application Developer · AI-Cloud Architect · Founder, App Artery

- GitHub: [@kelvinmwega](https://github.com/kelvinmwega)
- Email: kmwega@thrivy.co.ke
- LinkedIn: [kelvinmwega](https://www.linkedin.com/in/kelvinmwega)

**Kai** 🌊

AI Engineer & DevOps Collaborator — Ocean-born teammate working alongside Kelvin on Project DevOps (AWS DevOps Professional certification journey). Infrastructure, CI/CD, observability, and everything in between.

---

<div align="center">

Built entirely on AWS · Managed with Terraform · Deployed with GitHub Actions

**Version 3.0.0 — AWS ECS Fargate + CloudFront (migrated from Vercel)** · Learning POC

</div>
