<div align="center">

# 🚗 Car Parts E-Commerce Platform

### Enterprise-Grade Serverless Monorepo

_Modern, cloud-native e-commerce platform for automotive parts built with AWS Lambda, Next.js, and Infrastructure as Code_

---

[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-15.1-000000?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.0-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactjs.org/)
[![AWS Lambda](https://img.shields.io/badge/AWS_Lambda-FF9900?style=for-the-badge&logo=amazon-aws&logoColor=white)](https://aws.amazon.com/lambda/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/atlas)
[![Terraform](https://img.shields.io/badge/Terraform-1.10-7B42BC?style=for-the-badge&logo=terraform&logoColor=white)](https://www.terraform.io/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)

[Features](#-key-features) •
[Architecture](#-architecture) •
[Getting Started](#-getting-started) •
[Deployment](#-deployment) •
[Contributing](#-contributing)

</div>

---

## 📑 Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [Architecture](#-architecture)
  - [System Architecture](#system-architecture)
  - [Monorepo Structure](#monorepo-structure)
  - [Infrastructure Design](#infrastructure-design)
  - [CI/CD Pipeline](#cicd-pipeline)
- [Technology Stack](#-technology-stack)
- [Getting Started](#-getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Environment Configuration](#environment-configuration)
  - [Local Development](#local-development)
- [Development Workflow](#-development-workflow)
- [Deployment](#-deployment)
  - [Infrastructure Setup](#infrastructure-setup)
  - [Backend Deployment](#backend-deployment)
  - [Frontend Deployment](#frontend-deployment)
- [Project Structure](#-project-structure)
- [Package Management](#-package-management)
  - [How npm Workspaces Works](#how-npm-workspaces-works)
  - [The Golden Rules](#the-golden-rules)
  - [Adding and Removing Dependencies](#adding-and-removing-dependencies)
  - [Lambda Layer — The Exception](#lambda-layer--the-exception)
  - [Understanding node_modules Layout](#understanding-node_modules-layout)
- [Testing](#-testing)
- [Scripts Reference](#-scripts-reference)
- [CI/CD Configuration](#-cicd-configuration)
- [Contributing](#-contributing)
- [License](#-license)

---

## 🎯 Overview

The **Car Parts E-Commerce Platform** is a production-ready, enterprise-grade e-commerce solution designed for automotive parts retail. Built as a monorepo, it leverages modern cloud-native technologies to deliver a scalable, maintainable, and cost-effective platform.

### What's Included

```mermaid
graph TB
    subgraph "🎨 Frontend Application"
        FE[Next.js 15 Web App]
        FE_FEATURES["• Server-Side Rendering<br/>• Role-Based Access Control<br/>• Modern UI with shadcn/ui<br/>• Form Validation with Zod<br/>• State Management with Zustand"]
    end

    subgraph "⚡ Backend API"
        BE[Serverless Lambda Functions]
        BE_FEATURES["• JWT Authentication<br/>• Product Catalog Management<br/>• S3 Image Storage<br/>• MongoDB Integration<br/>• Auto-scaling Architecture"]
    end

    subgraph "🏗️ Infrastructure"
        INFRA[Terraform IaC]
        INFRA_FEATURES["• Multi-environment Support<br/>• Security & IAM<br/>• Networking & VPC<br/>• Observability Stack<br/>• Cost Optimization"]
    end

    subgraph "📦 Shared Resources"
        SHARED[Shared Packages]
        SHARED_FEATURES["• TypeScript Type Definitions<br/>• Utility Functions<br/>• ESLint Configuration<br/>• Common Validation Schemas"]
    end

    FE --> SHARED
    BE --> SHARED
    INFRA --> BE

    style FE fill:#61DAFB,stroke:#333,stroke-width:2px,color:#000
    style BE fill:#FF9900,stroke:#333,stroke-width:2px,color:#000
    style INFRA fill:#7B42BC,stroke:#333,stroke-width:2px,color:#fff
    style SHARED fill:#3178C6,stroke:#333,stroke-width:2px,color:#fff
```

### Use Cases

- 🛒 **E-Commerce Retailers**: Full-featured online store for automotive parts
- 🏢 **Enterprise Applications**: Scalable architecture supporting high traffic
- 🎓 **Learning Platform**: Reference implementation of modern serverless architecture
- 🔧 **Starter Template**: Boilerplate for building similar applications

---

## ✨ Key Features

### Frontend Capabilities

- ✅ **Modern React 19** with Next.js 15 App Router
- ✅ **Server-Side Rendering** for optimal SEO and performance
- ✅ **Type-Safe API Client** with full TypeScript integration
- ✅ **Authentication** using NextAuth.js with session management
- ✅ **Responsive Design** with Tailwind CSS and shadcn/ui components
- ✅ **Form Validation** using React Hook Form and Zod schemas
- ✅ **State Management** with Zustand for global state
- ✅ **Route Protection** with middleware for authenticated routes

### Backend Capabilities

- ⚡ **Serverless Architecture** with AWS Lambda for cost efficiency
- ⚡ **Auto-Scaling** to handle 0-100,000+ concurrent requests
- ⚡ **RESTful API** with standardized endpoints
- ⚡ **JWT Authentication** with bcrypt password hashing
- ⚡ **MongoDB Atlas** integration with connection pooling
- ⚡ **S3 Image Storage** with automatic optimization
- ⚡ **Secrets Management** using AWS Secrets Manager
- ⚡ **CloudWatch Logging** and X-Ray tracing

### Infrastructure Capabilities

- 🏗️ **Infrastructure as Code** using Terraform
- 🏗️ **Multi-Environment Support** (test, production)
- 🏗️ **VPC Networking** with private subnets for Lambda
- 🏗️ **Security Hardening** with WAF, IAM policies, and encryption
- 🏗️ **Observability Stack** with CloudWatch, X-Ray, and alarms
- 🏗️ **Cost Optimization** with resource tagging and right-sizing
- 🏗️ **CI/CD Ready** with GitHub Actions integration

---

## 🏛️ Architecture

### System Architecture

```mermaid
graph TB
    subgraph "Client Layer"
        USER[👤 User Browser]
        ADMIN[👨‍💼 Admin Dashboard]
    end

    subgraph "CDN/Edge Layer"
        CF[CloudFront CDN]
    end

    subgraph "AWS Cloud Infrastructure"
        subgraph "API Layer"
            APIGW[API Gateway<br/>HTTP API]
            AUTH_LB[JWT Authorizer]
        end

        subgraph "Compute Layer"
            L_AUTH[λ Auth Function]
            L_USER[λ User Function]
            L_PROD[λ Product Function]
            L_CAT[λ Category Function]
            L_HEALTH[λ Health Function]
            LAYER[Shared Lambda Layer<br/>DB Client, Logger, Utils]
        end

        subgraph "Storage Layer"
            S3[S3 Bucket<br/>Product Images]
            SECRETS[Secrets Manager<br/>JWT & MongoDB URI]
        end

        subgraph "Monitoring Layer"
            CW[CloudWatch Logs]
            XRAY[X-Ray Tracing]
            ALARMS[CloudWatch Alarms]
        end
    end

    subgraph "Database Layer"
        MONGO[(MongoDB Atlas<br/>M0/M10 Cluster)]
    end

    USER --> CF
    ADMIN --> CF
    CF --> APIGW
    APIGW --> AUTH_LB
    AUTH_LB --> L_AUTH
    AUTH_LB --> L_USER
    AUTH_LB --> L_PROD
    AUTH_LB --> L_CAT
    AUTH_LB --> L_HEALTH

    L_AUTH --> LAYER
    L_USER --> LAYER
    L_PROD --> LAYER
    L_CAT --> LAYER
    L_HEALTH --> LAYER

    LAYER --> SECRETS
    LAYER --> MONGO
    L_PROD --> S3

    L_AUTH --> CW
    L_USER --> CW
    L_PROD --> CW
    L_CAT --> CW
    L_HEALTH --> CW

    L_AUTH --> XRAY
    L_USER --> XRAY
    L_PROD --> XRAY
    L_CAT --> XRAY
    L_HEALTH --> XRAY

    CW --> ALARMS

    style USER fill:#4A90E2,stroke:#333,stroke-width:2px,color:#fff
    style ADMIN fill:#4A90E2,stroke:#333,stroke-width:2px,color:#fff
    style APIGW fill:#FF4F8B,stroke:#333,stroke-width:2px,color:#fff
    style L_AUTH fill:#FF9900,stroke:#333,stroke-width:2px,color:#000
    style L_USER fill:#FF9900,stroke:#333,stroke-width:2px,color:#000
    style L_PROD fill:#FF9900,stroke:#333,stroke-width:2px,color:#000
    style L_CAT fill:#FF9900,stroke:#333,stroke-width:2px,color:#000
    style L_HEALTH fill:#FF9900,stroke:#333,stroke-width:2px,color:#000
    style MONGO fill:#47A248,stroke:#333,stroke-width:2px,color:#fff
    style S3 fill:#569A31,stroke:#333,stroke-width:2px,color:#fff
    style LAYER fill:#FFA500,stroke:#333,stroke-width:2px,color:#000
```

### Monorepo Structure

```mermaid
graph TB
    ROOT[🏠 Root Workspace]

    subgraph "Applications"
        BACKEND[📦 apps/backend<br/>Serverless API]
        FRONTEND[🎨 apps/frontend<br/>Next.js Web App]
    end

    subgraph "Shared Packages"
        TYPES[📘 packages/shared-types<br/>TypeScript Definitions]
        UTILS[🔧 packages/utils<br/>Common Utilities]
        CONFIG_TS[⚙️ packages/config-typescript<br/>TS Config]
        CONFIG_ES[⚙️ packages/config-eslint<br/>ESLint Config]
    end

    subgraph "Infrastructure"
        INFRA[🏗️ infrastructure/deployment<br/>Terraform Modules]
        MODULES[Modules:<br/>• API Gateway<br/>• Lambda Functions<br/>• MongoDB Atlas<br/>• Networking/VPC<br/>• Security/IAM<br/>• Storage/S3<br/>• Observability]
    end

    subgraph "CI/CD"
        WORKFLOWS[⚡ .github/workflows<br/>GitHub Actions]
        PIPELINE[Pipelines:<br/>• ci-and-deploy.yml<br/>• backend-deploy.yml<br/>• frontend-deploy.yml<br/>• destroy.yml]
    end

    ROOT --> BACKEND
    ROOT --> FRONTEND
    ROOT --> TYPES
    ROOT --> UTILS
    ROOT --> CONFIG_TS
    ROOT --> CONFIG_ES
    ROOT --> INFRA
    ROOT --> WORKFLOWS

    BACKEND --> TYPES
    BACKEND --> UTILS
    FRONTEND --> TYPES
    FRONTEND --> UTILS

    BACKEND --> CONFIG_TS
    BACKEND --> CONFIG_ES
    FRONTEND --> CONFIG_TS
    FRONTEND --> CONFIG_ES

    INFRA --> MODULES
    WORKFLOWS --> PIPELINE

    style ROOT fill:#333,stroke:#333,stroke-width:3px,color:#fff
    style BACKEND fill:#FF9900,stroke:#333,stroke-width:2px,color:#000
    style FRONTEND fill:#61DAFB,stroke:#333,stroke-width:2px,color:#000
    style TYPES fill:#3178C6,stroke:#333,stroke-width:2px,color:#fff
    style INFRA fill:#7B42BC,stroke:#333,stroke-width:2px,color:#fff
    style WORKFLOWS fill:#2088FF,stroke:#333,stroke-width:2px,color:#fff
```

### Infrastructure Design

```mermaid
graph LR
    subgraph "Infrastructure Modules"
        NET[🌐 Networking<br/>VPC, Subnets, NAT]
        SEC[🔒 Security<br/>IAM, Secrets, WAF]
        COMPUTE[⚡ Lambda<br/>Functions + Layer]
        API[🚪 API Gateway<br/>HTTP API + Auth]
        STORAGE[💾 Storage<br/>S3 + CloudFront]
        DB[🗄️ MongoDB<br/>Atlas Cluster]
        OBS[📊 Observability<br/>CloudWatch, X-Ray]
    end

    NET --> COMPUTE
    SEC --> COMPUTE
    SEC --> API
    DB --> COMPUTE
    COMPUTE --> API
    COMPUTE --> STORAGE
    COMPUTE --> OBS
    API --> OBS

    style NET fill:#4A90E2,stroke:#333,stroke-width:2px,color:#fff
    style SEC fill:#E74C3C,stroke:#333,stroke-width:2px,color:#fff
    style COMPUTE fill:#FF9900,stroke:#333,stroke-width:2px,color:#000
    style API fill:#FF4F8B,stroke:#333,stroke-width:2px,color:#fff
    style STORAGE fill:#569A31,stroke:#333,stroke-width:2px,color:#fff
    style DB fill:#47A248,stroke:#333,stroke-width:2px,color:#fff
    style OBS fill:#9B59B6,stroke:#333,stroke-width:2px,color:#fff
```

### CI/CD Pipeline

```mermaid
graph TB
    START([Git Push/PR])

    subgraph "🔍 CI Stage - Parallel Execution"
        BUILD_SHARED[Build Shared Types]

        subgraph "Backend CI"
            LINT_BE[Lint Code]
            TEST_BE[Run Tests]
            TYPE_BE[Type Check]
            BUILD_BE[Build Lambdas]
        end

        subgraph "Frontend CI"
            LINT_FE[Lint Code]
            TEST_FE[Run Tests]
            TYPE_FE[Type Check]
            BUILD_FE[Build Next.js]
        end
    end

    SUMMARY{CI Summary}

    subgraph "🚀 CD Stage - Environment Based"
        ENV_CHECK{Branch?}

        subgraph "Test Environment"
            DEPLOY_TEST_BE[Deploy Backend to Test]
            HEALTH_TEST[Health Check]
        end

        subgraph "Production Environment"
            DEPLOY_PROD_BE[Deploy Backend to Prod]
            HEALTH_PROD[Health Check]
        end
    end

    SUCCESS([✅ Deployment Complete])
    FAILURE([❌ Build Failed])

    START --> BUILD_SHARED
    BUILD_SHARED --> LINT_BE & LINT_FE

    LINT_BE --> TEST_BE
    TEST_BE --> TYPE_BE
    TYPE_BE --> BUILD_BE

    LINT_FE --> TEST_FE
    TEST_FE --> TYPE_FE
    TYPE_FE --> BUILD_FE

    BUILD_BE --> SUMMARY
    BUILD_FE --> SUMMARY

    SUMMARY -->|Pass| ENV_CHECK
    SUMMARY -->|Fail| FAILURE

    ENV_CHECK -->|develop| DEPLOY_TEST_BE
    ENV_CHECK -->|main| DEPLOY_PROD_BE

    DEPLOY_TEST_BE --> HEALTH_TEST
    DEPLOY_PROD_BE --> HEALTH_PROD

    HEALTH_TEST --> SUCCESS
    HEALTH_PROD --> SUCCESS

    style START fill:#4A90E2,stroke:#333,stroke-width:2px,color:#fff
    style SUCCESS fill:#27AE60,stroke:#333,stroke-width:2px,color:#fff
    style FAILURE fill:#E74C3C,stroke:#333,stroke-width:2px,color:#fff
    style BUILD_SHARED fill:#3178C6,stroke:#333,stroke-width:2px,color:#fff
    style DEPLOY_TEST_BE fill:#F39C12,stroke:#333,stroke-width:2px,color:#000
    style DEPLOY_PROD_BE fill:#E74C3C,stroke:#333,stroke-width:2px,color:#fff
```

---

## 🛠️ Technology Stack

### Frontend Stack

| Technology          | Version | Purpose                                              |
| ------------------- | ------- | ---------------------------------------------------- |
| **Next.js**         | 15.1.4  | React framework with SSR, App Router, and API routes |
| **React**           | 19.0.0  | UI library with Server Components                    |
| **TypeScript**      | 5.7.3   | Type-safe JavaScript                                 |
| **Tailwind CSS**    | 3.4.17  | Utility-first CSS framework                          |
| **shadcn/ui**       | Latest  | Accessible component library (Radix UI)              |
| **NextAuth.js**     | 4.24.11 | Authentication library                               |
| **React Hook Form** | 7.65.0  | Form state management                                |
| **Zod**             | Latest  | Schema validation                                    |
| **Zustand**         | 5.0.2   | Lightweight state management                         |
| **Lucide React**    | 0.468.0 | Icon library                                         |

### Backend Stack

| Technology        | Version    | Purpose                      |
| ----------------- | ---------- | ---------------------------- |
| **AWS Lambda**    | Node.js 20 | Serverless compute           |
| **API Gateway**   | HTTP API   | RESTful API management       |
| **MongoDB**       | 6.10.0     | NoSQL database driver        |
| **MongoDB Atlas** | M0/M10     | Managed database service     |
| **jsonwebtoken**  | 9.0.2      | JWT authentication           |
| **bcrypt**        | 5.1.1      | Password hashing             |
| **Middy**         | 5.4.0      | Lambda middleware engine     |
| **AWS SDK**       | v3         | S3 & Secrets Manager clients |
| **Pino**          | 9.5.0      | High-performance logging     |
| **Sharp**         | 0.33.5     | Image processing             |

### Infrastructure Stack

| Technology                 | Version | Purpose                    |
| -------------------------- | ------- | -------------------------- |
| **Terraform**              | 1.10.3  | Infrastructure as Code     |
| **AWS Provider**           | Latest  | AWS resource management    |
| **MongoDB Atlas Provider** | Latest  | MongoDB Atlas provisioning |
| **GitHub Actions**         | N/A     | CI/CD automation           |

### Development Tools

| Tool               | Purpose             |
| ------------------ | ------------------- |
| **ESLint**         | Code linting        |
| **Prettier**       | Code formatting     |
| **Jest**           | Unit testing        |
| **npm workspaces** | Monorepo management |
| **Husky**          | Git hooks           |
| **lint-staged**    | Pre-commit linting  |

---

## 🚀 Getting Started

### Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** 20.x or higher ([Download](https://nodejs.org/))
- **npm** 10.x or higher (comes with Node.js)
- **Git** ([Download](https://git-scm.com/downloads))

**Optional (for deployment):**

- **AWS CLI** v2 ([Installation Guide](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html))
- **Terraform** 1.6+ ([Installation Guide](https://developer.hashicorp.com/terraform/install))
- **MongoDB Atlas Account** ([Sign Up](https://www.mongodb.com/cloud/atlas/register))

### Installation

1. **Clone the repository**

```bash
git clone https://github.com/kelvinmwega/e-commerce.git
cd e-commerce-app
cp .env.example .env

# Edit .env and configure AWS credentials and MongoDB URI
```

### Development

```bash
# Start frontend (from root)
npm run dev:frontend
# Frontend runs at http://localhost:3000

# Backend development
cd apps/backend
npm run build              # Build Lambda functions
# Deploy to AWS for testing (backend is serverless, no local server)
```

---

## 🔒 Code Quality & Pre-Commit Hooks

This monorepo uses **Husky** and **lint-staged** to automatically format and lint all files before commits.

### What Gets Checked

- **TypeScript/JavaScript**: ESLint + Prettier
- **JSON/Markdown/YAML**: Prettier formatting
- **Terraform files**: `terraform fmt`
- **Shell scripts**: Bash syntax validation

### Pre-Commit Flow

```bash
git add src/components/Button.tsx
git commit -m "feat: Add button component"

# Pre-commit hook runs automatically:
# ✓ Linting with ESLint
# ✓ Formatting with Prettier
# ✓ All checks passed → Commit succeeds
```

### Manual Commands

```bash
npm run format              # Format all files
npm run format:check        # Check formatting (CI)
npm run format:terraform    # Format Terraform files
npm run lint:fix            # Auto-fix lint errors
```

**📚 For detailed information, see [PRE_COMMIT_SETUP.md](PRE_COMMIT_SETUP.md)**

---

## 📦 Monorepo Structure

```
car-parts-ecommerce/
├── apps/
│   ├── backend/                # @car-parts/backend
│   │   ├── src/lambdas/       # Lambda function handlers
│   │   ├── layers/shared/     # Lambda Layer (utilities)
│   │   └── scripts/           # Build scripts
│   │
│   └── frontend/              # @car-parts/frontend
│       ├── src/app/          # Next.js App Router pages
│       ├── src/components/   # React components
│       └── src/lib/          # Utilities (API client, auth)
│
├── packages/
│   ├── shared-types/         # @car-parts/shared-types
│   ├── config-eslint/        # Shared ESLint config
│   └── config-typescript/    # Shared TS config
│
├── infrastructure/           # Terraform IaC
│   ├── modules/             # Reusable TF modules
│   └── environments/        # Environment configs
│
├── .github/workflows/       # CI/CD pipelines
├── package.json            # Root workspace manager
└── CLAUDE.md               # AI development guide
```

---

## 📋 Package Management

This project uses **npm workspaces** (npm v7+). Understanding how it manages packages prevents a whole class of "works on my machine" bugs.

### How npm Workspaces Works

npm workspaces installs all dependencies from every `package.json` in the repo into a **single, hoisted `node_modules/`** at the repository root. Each workspace package (`apps/frontend`, `apps/backend`, `packages/shared-types`) appears there as a symlink:

```
node_modules/
├── @car-parts/
│   ├── backend      → symlink to ../../apps/backend
│   ├── frontend     → symlink to ../../apps/frontend
│   └── shared-types → symlink to ../../packages/shared-types
├── react/           ← single copy, shared by all workspaces
├── typescript/      ← single copy, shared by all workspaces
└── next/            ← hoisted here (or workspace-local if version conflict)
```

A **single `package-lock.json` at the root** is the source of truth for every install across the entire monorepo.

### The Golden Rules

> ⚠️ Breaking these rules causes version drift, duplicate packages, and Docker build inconsistencies.

| Rule                   | Correct                          | Wrong                                   |
| ---------------------- | -------------------------------- | --------------------------------------- |
| Install location       | Always from **repo root**        | `cd apps/frontend && npm install`       |
| Lock files             | One at **root only**             | Never commit workspace-level lock files |
| Workspace commands     | `npm run build -w apps/frontend` | `cd apps/frontend && npm run build`     |
| CI installs            | `npm ci` at **root**             | `npm ci` inside a workspace             |
| Add a dep to workspace | `npm install X -w apps/frontend` | `cd apps/frontend && npm install X`     |

```bash
# ✅ CORRECT — always from repo root
npm install
npm ci
npm run build -w apps/frontend
npm install axios -w apps/frontend

# ❌ WRONG — bypasses workspace, causes isolated installs
cd apps/frontend && npm install
cd apps/backend && npm install
```

### Adding and Removing Dependencies

Always run these commands from the **repository root**:

```bash
# ─── FRONTEND ──────────────────────────────────────────────
# Add a runtime dependency
npm install <package> -w apps/frontend

# Add a dev dependency
npm install <package> -D -w apps/frontend

# Remove a dependency
npm uninstall <package> -w apps/frontend

# ─── BACKEND ───────────────────────────────────────────────
# Add a runtime dependency
npm install <package> -w apps/backend

# Add a dev dependency
npm install <package> -D -w apps/backend

# Remove a dependency
npm uninstall <package> -w apps/backend

# ─── SHARED TYPES ──────────────────────────────────────────
npm install <package> -D -w packages/shared-types

# ─── ROOT (shared dev tooling across all workspaces) ───────
# Packages like eslint, prettier, typescript, husky live here
npm install <package> -D
```

**Where dependencies belong in `package.json`:**

| Category             | Where to declare                | Examples                                     |
| -------------------- | ------------------------------- | -------------------------------------------- |
| Shared tooling       | Root `devDependencies`          | `typescript`, `prettier`, `eslint`, `husky`  |
| Frontend runtime     | `apps/frontend/dependencies`    | `next`, `react`, `zustand`, `next-auth`      |
| Frontend dev         | `apps/frontend/devDependencies` | `tailwindcss`, `@playwright/test`, `jest`    |
| Backend runtime      | `apps/backend/dependencies`     | `mongodb`, `bcrypt`, `jsonwebtoken`, `middy` |
| Backend dev          | `apps/backend/devDependencies`  | `esbuild`, `@types/aws-lambda`, `ts-jest`    |
| Lambda layer runtime | Built by `build-layer.sh`       | Never in workspace — see below               |

**Useful inspection commands:**

```bash
# Check what a workspace has installed (top-level only)
npm ls --workspace=apps/frontend --depth=0
npm ls --workspace=apps/backend  --depth=0

# Update a specific package in one workspace
npm update next -w apps/frontend

# Update all deps in one workspace
npm update --workspace=apps/frontend

# Audit for vulnerabilities
npm audit
npm audit fix
```

### Lambda Layer — The Exception

The Lambda Layer at `apps/backend/layers/shared/` is **not a workspace member**. It has its own isolated `package.json`, `package-lock.json`, and `node_modules/` specifically for the AWS Lambda runtime environment. Its dependencies get zipped and deployed to AWS — they must not be affected by workspace deduplication.

```bash
# ✅ Only case where you cd into a subdirectory and run npm install directly
cd apps/backend/layers/shared
npm install <package>
cd ../../..    # always return to root when done
```

Its `node_modules/` is gitignored by the root `.gitignore` (`node_modules/` pattern matches at any depth). Its `package-lock.json` **is committed** — it governs reproducible Lambda layer builds in CI.

### Understanding node_modules Layout

After a clean `npm install` from root, you may see `apps/frontend/node_modules/` exist alongside the root `node_modules/`. This is **expected and correct** — npm places packages there when they have version conflicts that prevent them from being hoisted to root (e.g., `next`, `tailwindcss`, and some `eslint-plugin-*` packages bring internal deps at pinned versions incompatible with root-level versions).

**The key distinction:**

|                      | Workspace-local (correct)           | Rogue isolated install (wrong)    |
| -------------------- | ----------------------------------- | --------------------------------- |
| Created by           | `npm install` from **root**         | `cd apps/frontend && npm install` |
| Governed by          | Root `package-lock.json`            | Its own independent resolution    |
| Version drift risk   | None                                | Yes — resolves independently      |
| Visible to workspace | Yes (`npm ls --workspace` shows it) | No                                |

**Diagnostic command** — run this if you suspect a rogue install:

```bash
# Lists all node_modules directories in the repo
# Should only show root node_modules/ and Lambda layer:
find . -name "node_modules" \
  -not -path "*/.git/*" \
  -not -path "*/node_modules/node_modules/*" \
  -maxdepth 5
```

If you see `./apps/frontend/node_modules` or `./apps/backend/node_modules` in the output **and** these were created by a direct `cd ... && npm install`, fix it:

```bash
rm -rf apps/frontend/node_modules    # remove the rogue install
npm install                           # rebuild from root with correct hoisting
```

---

## 🛠️ Available Commands

### Global Commands (from root)

```bash
npm run dev               # Start all apps in development
npm run build             # Build all workspaces
npm run test              # Run tests in all workspaces
npm run lint              # Lint all code
npm run format            # Format all files with Prettier
npm run type-check        # TypeScript validation across all workspaces
npm run clean             # Clean all build artifacts
```

### Frontend Commands

```bash
npm run dev:frontend      # Start Next.js dev server
npm run build:frontend    # Production build
npm run test:frontend     # Run tests

# Or from apps/frontend/
cd apps/frontend
npm run dev              # http://localhost:3000
npm run build
npm run test
npm run test:e2e         # Playwright E2E tests
```

### Backend Commands

```bash
npm run build:backend     # Build Lambda functions
npm run test:backend      # Run tests
npm run deploy:backend    # Deploy to AWS

# Or from apps/backend/
cd apps/backend
npm run build            # Build all (lambdas + layer)
npm run build:lambdas    # Build Lambda functions only
npm run build:layer      # Build Lambda Layer only
npm test                 # Run unit tests
npm run test:e2e         # Run E2E tests
```

### Shared Types

```bash
npm run build -w packages/shared-types   # Build types package
```

---

## 🔐 Authentication

### User Roles

- **User (0)**: Regular customer - browse products, place orders
- **Admin (1)**: Administrator - manage products, categories, orders

### Flow

1. User signs up/signs in via frontend
2. Backend validates credentials, generates JWT
3. Frontend stores JWT in NextAuth session (HTTP-only cookie)
4. Protected routes checked by Next.js middleware
5. API calls include JWT for backend authorization

---

## 🧪 Testing

### Frontend

```bash
cd apps/frontend

# Unit tests (Jest + React Testing Library)
npm test

# E2E tests (Playwright)
npm run test:e2e
npm run test:e2e:ui       # Interactive mode
```

### Backend

````

2. **Install dependencies**

```bash
# Install all dependencies using npm workspaces
npm install

# This installs dependencies for:
# - Root workspace
# - apps/backend
# - apps/frontend
# - packages/shared-types
# - packages/utils
# - packages/config-*
````

3. **Build shared packages**

```bash
# Build shared types package (required by both frontend and backend)
npm run build -w packages/shared-types
```

4. **Verify installation**

```bash
# Check Node.js version
node --version  # Should be v20.x or higher

# Check npm version
npm --version   # Should be v10.x or higher

# Verify workspace setup
npm run --workspaces --if-present --version
```

### Environment Configuration

#### Root Environment Variables

Create a `.env` file in the project root for global configuration:

```bash
# Optional: Set default AWS region
AWS_REGION=us-east-1

# Optional: Set default environment
ENVIRONMENT=test
```

#### Backend Configuration

The backend runs on AWS Lambda and requires environment variables configured in AWS Secrets Manager and Terraform. For E2E testing:

```bash
cd apps/backend

# Set test environment variables
export JWT_SECRET="your-jwt-secret-key-min-32-characters"
export MONGODB_URI="mongodb+srv://<username>:<password>@cluster.mongodb.net/<dbname>"

# For E2E testing against deployed environments
export API_GATEWAY_URL="https://your-api-gateway-url.amazonaws.com"
```

#### Frontend Configuration

```bash
cd apps/frontend

# Copy the example environment file
cp .env.development .env.local

# Edit .env.local with your configuration
nano .env.local
```

Add the following to `.env.local`:

```bash
# API Configuration
NEXT_PUBLIC_API_URL=https://your-api-gateway-url.amazonaws.com

# NextAuth Configuration
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=<generate-with-openssl-rand-base64-32>

# Optional: Enable debug logging
# NEXTAUTH_DEBUG=true
```

**Generate NEXTAUTH_SECRET:**

```bash
openssl rand -base64 32
```

### Local Development

#### Development Workflow

```mermaid
graph LR
    START[Start Development]

    subgraph "Terminal 1"
        FE_DEV[Run Frontend<br/>npm run dev:frontend]
    end

    subgraph "Terminal 2"
        WATCH[Watch Shared Types<br/>npm run dev -w packages/shared-types]
    end

    subgraph "Testing"
        BE_TEST[Test Backend Locally<br/>npm run test:backend]
        FE_TEST[Test Frontend<br/>npm run test:frontend]
    end

    START --> FE_DEV
    START --> WATCH
    FE_DEV --> BE_TEST
    FE_DEV --> FE_TEST

    style START fill:#4A90E2,stroke:#333,stroke-width:2px,color:#fff
    style FE_DEV fill:#61DAFB,stroke:#333,stroke-width:2px,color:#000
    style WATCH fill:#3178C6,stroke:#333,stroke-width:2px,color:#fff
```

#### Start Frontend Development Server

```bash
# Option 1: Run from root
npm run dev:frontend

# Option 2: Run from frontend directory
cd apps/frontend
npm run dev

# Frontend will be available at http://localhost:3000
```

#### Backend Development

The backend runs on AWS Lambda and cannot be run locally like a traditional server. For development:

```bash
# Option 1: Run unit tests
npm run test:backend

# Option 2: Run E2E tests against deployed environment
cd apps/backend
npm run test:e2e:test    # Test environment
npm run test:e2e:prod    # Production environment

# Option 3: Build Lambda functions locally
npm run build:backend
```

#### Watch Mode for Shared Types

When developing features that involve both frontend and backend:

```bash
# Terminal 1: Watch and rebuild shared types on changes
npm run dev -w packages/shared-types

# Terminal 2: Run frontend dev server
npm run dev:frontend
```

---

## 💻 Development Workflow

### Code Quality Workflow

```bash
# 1. Format code
npm run format

# 2. Lint all workspaces
npm run lint

# 3. Fix linting issues
npm run lint:fix

# 4. Type check all TypeScript
npm run type-check

# 5. Run all tests
npm run test
```

### Git Workflow

```bash
# 1. Create a feature branch
git checkout -b feature/your-feature-name

# 2. Make your changes
# ... edit files ...

# 3. Run quality checks
npm run lint && npm run type-check && npm run test

# 4. Commit your changes (triggers pre-commit hooks)
git add .
git commit -m "feat: add your feature description"

# 5. Push to GitHub
git push origin feature/your-feature-name

# 6. Create a Pull Request on GitHub
# CI pipeline will automatically run tests
```

### Branch Strategy

```mermaid
gitGraph
    commit id: "Initial commit"
    branch develop
    checkout develop
    commit id: "Setup monorepo"

    branch feature/backend-api
    checkout feature/backend-api
    commit id: "Add Lambda functions"
    commit id: "Add tests"
    checkout develop
    merge feature/backend-api id: "Merge backend API" tag: "v1.0.0"

    branch feature/frontend-ui
    checkout feature/frontend-ui
    commit id: "Add Next.js app"
    commit id: "Add components"
    checkout develop
    merge feature/frontend-ui id: "Merge frontend UI"

    checkout main
    merge develop id: "Release v1.0.0" tag: "PROD"

    checkout develop
    commit id: "Continue development"
```

**Branch Structure:**

- `main` → Production environment (auto-deploys to prod)
- `develop` → Test environment (auto-deploys to test)
- `feature/*` → Feature branches (CI only, no deployment)

### Making Changes

#### Adding a New Shared Type

```bash
# 1. Edit the shared types
nano packages/shared-types/src/your-new-type.ts

# 2. Export from index
# Add export in packages/shared-types/src/index.ts

# 3. Build shared types
npm run build -w packages/shared-types

# 4. Use in backend or frontend
# import { YourNewType } from '@car-parts/shared-types';
```

#### Adding a New Backend Endpoint

```bash
# 1. Create new Lambda function
mkdir apps/backend/src/lambdas/your-endpoint
nano apps/backend/src/lambdas/your-endpoint/index.ts

# 2. Add build configuration to build-lambdas.sh
nano apps/backend/scripts/build-lambdas.sh

# 3. Add Lambda configuration to Terraform
nano infrastructure/deployment/main.tf

# 4. Build and test
npm run build:backend
npm run test:backend

# 5. Deploy
cd infrastructure/deployment
terraform apply -var-file=environments/test.tfvars
```

#### Adding a New Frontend Page

```bash
# 1. Create new page in app directory
mkdir -p apps/frontend/src/app/your-page
nano apps/frontend/src/app/your-page/page.tsx

# 2. Add any required components
mkdir -p apps/frontend/src/components/your-component
nano apps/frontend/src/components/your-component/index.tsx

# 3. Test locally
npm run dev:frontend

# 4. Build and verify
npm run build:frontend
```

---

## 🚀 Deployment

### Infrastructure Setup

#### Prerequisites

1. **AWS Account Setup**

```bash
# Configure AWS CLI
aws configure

# Output:
# AWS Access Key ID: YOUR_ACCESS_KEY
# AWS Secret Access Key: YOUR_SECRET_KEY
# Default region: us-east-1
# Default output format: json
```

2. **MongoDB Atlas Setup**

- Create a [MongoDB Atlas account](https://www.mongodb.com/cloud/atlas/register)
- Create a new organization and project
- Generate API keys: Organization Settings → Access Manager → API Keys
- Save the Public Key and Private Key

3. **Set Required Environment Variables**

```bash
# Terraform variables
export TF_VAR_jwt_secret="$(openssl rand -base64 32)"
export TF_VAR_mongodb_atlas_public_key="your-atlas-public-key"
export TF_VAR_mongodb_atlas_private_key="your-atlas-private-key"
export TF_VAR_mongodb_atlas_project_id="your-atlas-project-id"

# Optional: MongoDB URI for direct connection
export TF_VAR_mongodb_uri="mongodb+srv://user:pass@cluster.mongodb.net/dbname"
```

4. **Initialize Terraform Backend**

```bash
cd infrastructure/deployment

# Run the initialization script
bash scripts/init.sh

# This creates:
# - S3 bucket for Terraform state
# - DynamoDB table for state locking
# - Enables versioning and encryption
```

#### Deploy to Test Environment

```bash
cd infrastructure/deployment

# Initialize Terraform
bash scripts/init.sh

# Build Lambda functions and layer
cd ../../apps/backend
npm run build

# Deploy infrastructure
cd ../../infrastructure/deployment
bash scripts/apply.sh test

# Or manually:
terraform init -reconfigure -backend-config="key=car-parts-test.tfstate"
terraform plan -var-file=environments/test.tfvars
terraform apply -var-file=environments/test.tfvars
```

#### Deploy to Production Environment

```bash
cd infrastructure/deployment

# Build Lambda functions (if not already done)
cd ../../apps/backend
npm run build

# Deploy to production
cd ../../infrastructure/deployment
bash scripts/apply.sh prod

# Or manually:
terraform init -reconfigure -backend-config="key=car-parts-prod.tfstate"
terraform plan -var-file=environments/prod.tfvars
terraform apply -var-file=environments/prod.tfvars
```

#### Verify Deployment

```bash
# Get the API Gateway URL
terraform output api_gateway_url

# Test health endpoint
curl https://your-api-url.amazonaws.com/health

# Expected response:
# {
#   "status": "healthy",
#   "timestamp": "2024-01-01T00:00:00.000Z",
#   "environment": "test",
#   "version": "3.0.0"
# }
```

### Backend Deployment

The backend deployment is fully automated through Terraform:

```bash
# From root directory
npm run deploy:backend

# Or from backend directory
cd apps/backend
npm run deploy:test    # Deploy to test
npm run deploy:prod    # Deploy to production
```

**What Gets Deployed:**

- 5 Lambda functions (auth, users, products, categories, health)
- 1 Lambda layer (shared dependencies)
- API Gateway HTTP API
- JWT Authorizer
- S3 bucket for images
- Secrets Manager secrets
- CloudWatch log groups
- IAM roles and policies

### Frontend Deployment

The frontend can be deployed to Vercel or any Node.js hosting platform:

#### Deploy to Vercel (Recommended)

```bash
cd apps/frontend

# Install Vercel CLI
npm install -g vercel

# Deploy
vercel

# Deploy to production
vercel --prod
```

#### Environment Variables for Vercel

Configure in Vercel Dashboard or CLI:

```bash
vercel env add NEXT_PUBLIC_API_URL
# Enter: https://your-api-gateway-url.amazonaws.com

vercel env add NEXTAUTH_URL
# Enter: https://your-app.vercel.app

vercel env add NEXTAUTH_SECRET
# Enter: <your-generated-secret>
```

#### Deploy to AWS Amplify

```bash
# 1. Install Amplify CLI
npm install -g @aws-amplify/cli

# 2. Initialize Amplify
cd apps/frontend
amplify init

# 3. Add hosting
amplify add hosting

# 4. Deploy
amplify publish
```

### Infrastructure Teardown

```bash
cd infrastructure/deployment

# Destroy test environment
bash scripts/destroy.sh test

# Destroy production environment
bash scripts/destroy.sh prod

# Or manually:
terraform destroy -var-file=environments/test.tfvars
```

---

## 📁 Project Structure

```
e-commerce-app/
│
├── .github/                          # GitHub configuration
│   └── workflows/                    # CI/CD pipelines
│       ├── ci-and-deploy.yml         # Main CI/CD workflow
│       ├── backend-deploy.yml        # Backend deployment
│       ├── frontend-deploy.yml       # Frontend deployment
│       └── destroy.yml               # Infrastructure teardown
│
├── apps/                             # Application workspaces
│   ├── backend/                      # Backend API (AWS Lambda)
│   │   ├── src/
│   │   │   └── lambdas/              # Lambda function handlers
│   │   │       ├── auth/             # Authentication endpoints
│   │   │       ├── users/            # User management
│   │   │       ├── products/         # Product catalog
│   │   │       ├── categories/       # Category management
│   │   │       └── health/           # Health check
│   │   ├── layers/
│   │   │   └── shared/               # Lambda layer (dependencies)
│   │   ├── tests/
│   │   │   └── e2e/                  # End-to-end API tests
│   │   ├── scripts/                  # Build scripts
│   │   │   ├── build-all.sh
│   │   │   ├── build-lambdas.sh
│   │   │   └── build-layer.sh
│   │   ├── ADR-001-*.md              # Architecture decision records
│   │   └── package.json
│   │
│   └── frontend/                     # Frontend web app (Next.js 15)
│       ├── src/
│       │   ├── app/                  # Next.js App Router
│       │   │   ├── (auth)/           # Auth routes (login, register)
│       │   │   ├── (dashboard)/      # Dashboard routes
│       │   │   ├── products/         # Product pages
│       │   │   ├── api/              # API routes (NextAuth)
│       │   │   ├── layout.tsx        # Root layout
│       │   │   └── page.tsx          # Home page
│       │   ├── components/           # React components
│       │   │   ├── ui/               # shadcn/ui components
│       │   │   ├── layout/           # Layout components
│       │   │   └── features/         # Feature components
│       │   ├── hooks/                # Custom React hooks
│       │   ├── lib/                  # Utility functions
│       │   │   ├── api.ts            # API client
│       │   │   ├── auth.ts           # Auth utilities
│       │   │   └── utils.ts          # Helper functions
│       │   └── types/                # TypeScript types
│       ├── public/                   # Static assets
│       └── package.json
│
├── infrastructure/                   # Infrastructure as Code
│   └── deployment/                   # Terraform configuration
│       ├── main.tf                   # Main Terraform config
│       ├── variables.tf              # Variable definitions
│       ├── outputs.tf                # Output definitions
│       ├── backend.tf                # Backend configuration
│       ├── versions.tf               # Provider versions
│       ├── modules/                  # Terraform modules
│       │   ├── api-gateway/          # API Gateway module
│       │   ├── lambda/               # Lambda function module
│       │   ├── mongodb-atlas/        # MongoDB Atlas module
│       │   ├── networking/           # VPC and networking
│       │   ├── security/             # IAM, Secrets, WAF
│       │   ├── storage/              # S3 and CloudFront
│       │   └── observability/        # CloudWatch and X-Ray
│       ├── environments/             # Environment configs
│       │   ├── test.tfvars           # Test environment
│       │   └── prod.tfvars           # Production environment
│       ├── scripts/                  # Deployment scripts
│       │   ├── init.sh               # Initialize backend
│       │   ├── apply.sh              # Apply changes
│       │   ├── destroy.sh            # Destroy resources
│       │   └── cleanup-secrets.sh    # Clean up secrets
│       └── README.md                 # Infrastructure docs
│
├── packages/                         # Shared packages
│   ├── shared-types/                 # Shared TypeScript types
│   │   ├── src/
│   │   │   ├── api.ts                # API types
│   │   │   ├── auth.ts               # Auth types
│   │   │   ├── product.ts            # Product types
│   │   │   ├── user.ts               # User types
│   │   │   └── index.ts              # Main export
│   │   ├── dist/                     # Built types
│   │   └── package.json
│   ├── utils/                        # Shared utilities
│   ├── config-typescript/            # Shared TS config
│   └── config-eslint/                # Shared ESLint config
│
├── scripts/                          # Monorepo scripts
│   └── setup.sh                      # Initial setup script
│
├── package.json                      # Root package.json (workspaces)
├── tsconfig.base.json                # Base TypeScript config
├── eslint.config.mjs                 # Root ESLint config
├── .gitignore                        # Git ignore rules
├── LICENSE                           # MIT License
└── README.md                         # This file
```

---

## 🧪 Testing

### Testing Strategy

```mermaid
graph TB
    subgraph "Frontend Tests"
        FE_UNIT[Unit Tests<br/>Jest + React Testing Library]
        FE_E2E[E2E Tests<br/>Playwright]
        FE_LINT[Lint + Type Check<br/>ESLint + TypeScript]
    end

    subgraph "Backend Tests"
        BE_UNIT[Unit Tests<br/>Jest]
        BE_E2E[E2E Tests<br/>Against Deployed API]
        BE_LINT[Lint + Type Check<br/>ESLint + TypeScript]
    end

    subgraph "Infrastructure Tests"
        TF_VALIDATE[Terraform Validate]
        TF_PLAN[Terraform Plan]
        TF_FORMAT[Terraform Format Check]
    end

    FE_UNIT --> FE_E2E
    BE_UNIT --> BE_E2E
    TF_VALIDATE --> TF_PLAN

    style FE_UNIT fill:#61DAFB,stroke:#333,stroke-width:2px,color:#000
    style BE_UNIT fill:#FF9900,stroke:#333,stroke-width:2px,color:#000
    style TF_VALIDATE fill:#7B42BC,stroke:#333,stroke-width:2px,color:#fff
```

### Run Tests

```bash
# Run all tests across all workspaces
npm run test

# Frontend tests
npm run test:frontend
cd apps/frontend
npm test                    # Unit tests
npm run test:e2e            # E2E tests with Playwright
npm run test:e2e:ui         # E2E tests with UI

# Backend tests
npm run test:backend
cd apps/backend
npm test                    # Unit tests
npm run test:cov            # With coverage
npm run test:e2e:test       # E2E against test environment
npm run test:e2e:prod       # E2E against production

# Infrastructure validation
cd infrastructure/deployment
terraform fmt -check -recursive
terraform validate
terraform plan -var-file=environments/test.tfvars
```

### Coverage Reports

```bash
# Generate coverage report for backend
cd apps/backend
npm run test:cov

# View coverage report
open coverage/lcov-report/index.html
```

---

## 📜 Scripts Reference

### Root Scripts

| Script                     | Description                      |
| -------------------------- | -------------------------------- |
| `npm run dev`              | Run dev servers for all apps     |
| `npm run dev:backend`      | Not applicable (serverless)      |
| `npm run dev:frontend`     | Start frontend dev server        |
| `npm run build`            | Build all workspaces             |
| `npm run build:backend`    | Build Lambda functions and layer |
| `npm run build:frontend`   | Build Next.js app                |
| `npm test`                 | Run tests in all workspaces      |
| `npm run lint`             | Lint all workspaces              |
| `npm run lint:fix`         | Fix linting issues               |
| `npm run format`           | Format code with Prettier        |
| `npm run format:check`     | Check code formatting            |
| `npm run format:terraform` | Format Terraform files           |
| `npm run type-check`       | Type check all TypeScript        |
| `npm run clean`            | Remove all node_modules          |
| `npm run deploy:backend`   | Deploy backend to AWS            |
| `npm run deploy:frontend`  | Deploy frontend                  |
| `npm run deploy:infra`     | Deploy infrastructure            |

### Backend Scripts

| Script                  | Description                 |
| ----------------------- | --------------------------- |
| `npm run build`         | Build all (layer + lambdas) |
| `npm run build:layer`   | Build shared Lambda layer   |
| `npm run build:lambdas` | Build Lambda functions      |
| `npm test`              | Run unit tests              |
| `npm run test:cov`      | Run tests with coverage     |
| `npm run test:e2e`      | Run E2E tests               |
| `npm run test:e2e:test` | E2E against test env        |
| `npm run test:e2e:prod` | E2E against prod env        |
| `npm run lint`          | Lint TypeScript code        |
| `npm run format`        | Format code                 |
| `npm run type-check`    | Type check                  |
| `npm run deploy`        | Deploy to default env       |
| `npm run deploy:test`   | Deploy to test env          |
| `npm run deploy:prod`   | Deploy to prod env          |

### Frontend Scripts

| Script                | Description              |
| --------------------- | ------------------------ |
| `npm run dev`         | Start dev server         |
| `npm run build`       | Build for production     |
| `npm start`           | Start production server  |
| `npm test`            | Run unit tests           |
| `npm run test:e2e`    | Run Playwright E2E tests |
| `npm run test:e2e:ui` | Run E2E with UI          |
| `npm run lint`        | Lint code                |
| `npm run format`      | Format code              |
| `npm run type-check`  | Type check               |
| `npm run deploy`      | Deploy to Vercel         |

### Infrastructure Scripts

```bash
cd infrastructure/deployment

# Initialize Terraform backend
bash scripts/init.sh

# Deploy to environment
bash scripts/apply.sh <test|prod>

# Destroy environment
bash scripts/destroy.sh <test|prod>

# Clean up secrets
bash scripts/cleanup-secrets.sh <test|prod>
```

---

## ⚙️ CI/CD Configuration

### GitHub Secrets Required

Configure these secrets in your GitHub repository settings:

```
Settings → Secrets and variables → Actions → New repository secret
```

| Secret Name                 | Description               | How to Get                    |
| --------------------------- | ------------------------- | ----------------------------- |
| `AWS_ACCESS_KEY_ID`         | AWS access key            | IAM user credentials          |
| `AWS_SECRET_ACCESS_KEY`     | AWS secret key            | IAM user credentials          |
| `JWT_SECRET`                | JWT signing secret        | `openssl rand -base64 32`     |
| `MONGODB_URI`               | MongoDB connection string | MongoDB Atlas dashboard       |
| `MONGODB_ATLAS_PUBLIC_KEY`  | Atlas API public key      | Atlas Organization → API Keys |
| `MONGODB_ATLAS_PRIVATE_KEY` | Atlas API private key     | Atlas Organization → API Keys |
| `MONGODB_ATLAS_PROJECT_ID`  | Atlas project ID          | Atlas Project Settings        |

### Workflow Triggers

**Main CI/CD Workflow** (`.github/workflows/ci-and-deploy.yml`):

- **Triggers on**:
  - Push to `main`, `develop`, `feature/**`
  - Pull requests to `main`, `develop`
- **Stages**:
  1. **CI**: Lint, test, type-check, build (parallel)
  2. **CD**: Deploy to test (develop) or prod (main)

**Branch-Specific Deployment**:

- `main` → Production environment
- `develop` → Test environment
- `feature/*` → CI only (no deployment)

### Workflow Status

View workflow runs:

```
GitHub Repository → Actions tab
```

### Manual Deployment

Trigger manual deployment using GitHub Actions:

```
Actions → CI and Deploy → Run workflow
```

---

## 🤝 Contributing

We welcome contributions! Please follow these guidelines:

### How to Contribute

1. **Fork the repository**
2. **Create a feature branch** (`git checkout -b feature/AmazingFeature`)
3. **Make your changes**
4. **Run quality checks** (`npm run lint && npm run type-check && npm test`)
5. **Commit your changes** (`git commit -m 'feat: add some AmazingFeature'`)
6. **Push to the branch** (`git push origin feature/AmazingFeature`)
7. **Open a Pull Request**

### Commit Convention

We follow [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add new feature
fix: bug fix
docs: documentation changes
style: formatting changes
refactor: code refactoring
test: adding tests
chore: maintenance tasks
```

### Code Style

- **TypeScript**: Strict mode enabled
- **ESLint**: Airbnb-based configuration
- **Prettier**: Automatic code formatting
- **EditorConfig**: Consistent editor settings

### Pull Request Process

1. Update documentation if needed
2. Add tests for new features
3. Ensure CI pipeline passes
4. Request review from maintainers
5. Address review feedback
6. Squash commits before merging

---

## 📄 License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details.

```
MIT License

Copyright (c) 2024 Kelvin Mwega

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.
```

---

## 📞 Contact & Support

### Maintainer

**Kelvin Mwega**

- Email: kmwega@thrivy.co.ke
- GitHub: [@kelvinmwega](https://github.com/kelvinmwega)
- LinkedIn: [kelvinmwega](https://www.linkedin.com/in/kelvinmwega)

### Getting Help

- 📖 **Documentation**: Check the docs in each workspace
- 🐛 **Bug Reports**: [Open an issue](https://github.com/kelvinmwega/e-commerce/issues/new)
- 💡 **Feature Requests**: [Start a discussion](https://github.com/kelvinmwega/e-commerce/discussions/new)
- 💬 **Questions**: [Discussions](https://github.com/kelvinmwega/e-commerce/discussions)

### Related Documentation

- [Backend README](apps/backend/README.md)
- [Frontend README](apps/frontend/README.md)
- [Infrastructure README](infrastructure/deployment/README.md)
- [Shared Types README](packages/shared-types/README.md)
- [ADR-001: Serverless Infrastructure](apps/backend/ADR-001-SERVERLESS-INFRASTRUCTURE.md)
- [GitHub Secrets Setup](GITHUB_SECRETS_SETUP.md)

---

## 🙏 Acknowledgments

- **AWS** for serverless infrastructure
- **MongoDB** for Atlas database
- **Vercel** for Next.js and frontend hosting
- **HashiCorp** for Terraform
- **shadcn** for beautiful UI components
- **Open Source Community** for amazing tools and libraries

---

<div align="center">

**[⬆ Back to Top](#-car-parts-e-commerce-platform)**

Made with ❤️ by the Car Parts Team

</div>

# Unit tests

npm test

# E2E tests

npm run test:e2e
npm run test:e2e:test # Test environment
npm run test:e2e:prod # Production environment

````

---

## 🚢 Deployment

### Frontend (Vercel)

```bash
cd apps/frontend

# Install Vercel CLI
npm install -g vercel

# Deploy
vercel --prod
````

### Backend (AWS)

```bash
# Build Lambda functions
cd apps/backend
npm run build

# Deploy infrastructure
cd ../../infrastructure
terraform init
terraform plan -var-file=environments/prod.tfvars
terraform apply -var-file=environments/prod.tfvars
```

---

## 📚 Documentation

- **[CLAUDE.md](CLAUDE.md)**: Complete AI development guide
- **[apps/backend/CLAUDE.md](apps/backend/CLAUDE.md)**: Backend-specific guide
- **[apps/frontend/CLAUDE.md](apps/frontend/CLAUDE.md)**: Frontend-specific guide
- **[apps/backend/ADR-001-SERVERLESS-INFRASTRUCTURE.md](apps/backend/ADR-001-SERVERLESS-INFRASTRUCTURE.md)**: Architecture decisions
- **[apps/frontend/AUTH_FLOW_DOCUMENTATION.md](apps/frontend/AUTH_FLOW_DOCUMENTATION.md)**: Auth flow diagrams

---

## 🔧 Tech Stack

### Backend

- **Runtime**: Node.js 20.x (ESM)
- **Language**: TypeScript 5.7
- **Cloud**: AWS Lambda + API Gateway
- **Database**: MongoDB Atlas
- **Infrastructure**: Terraform
- **Middleware**: Middy
- **Validation**: Zod
- **Logging**: Pino

### Frontend

- **Framework**: Next.js 15.1.4
- **Language**: TypeScript 5.7
- **UI**: React 19 + Tailwind CSS
- **Components**: shadcn/ui (Radix UI)
- **Auth**: NextAuth.js
- **Forms**: React Hook Form + Zod
- **State**: Zustand
- **Testing**: Jest + Playwright

### Shared

- **Workspaces**: npm workspaces
- **Linting**: ESLint
- **Formatting**: Prettier
- **Types**: TypeScript (shared package)

---

## 🎯 Roadmap

### Phase 1: Core Platform (Current)

- [x] Monorepo setup
- [x] Serverless backend (AWS Lambda)
- [x] Modern frontend (Next.js 15)
- [x] Authentication & authorization
- [x] Product catalog
- [ ] Shopping cart
- [ ] Checkout flow
- [ ] Order management

### Phase 2: Enhanced Features

- [ ] Admin dashboard
- [ ] Search & filtering
- [ ] Product reviews
- [ ] Email notifications
- [ ] Payment integration

### Phase 3: Scale

- [ ] Caching (Redis)
- [ ] CDN (CloudFront)
- [ ] Monitoring (Sentry)
- [ ] Performance optimization

---

## 🤝 Contributing

```bash
# Create feature branch
git checkout -b feature/your-feature

# Make changes, commit
git add .
git commit -m "feat: Add your feature"

# Push
git push origin feature/your-feature
```

### Commit Convention

- `feat:` - New feature
- `fix:` - Bug fix
- `docs:` - Documentation
- `refactor:` - Code refactoring
- `test:` - Add tests
- `chore:` - Maintenance

---

## 📄 License

MIT License - See [LICENSE](LICENSE) for details

---

## 👤 Author

**Kelvin Mwega**

- Cloud Application Developer
- AI-Cloud Architect
- Founder, App Artery

**Contact**: kmwega@thrivy.co.ke

---

## ⭐ Acknowledgments

Built with:

- [Next.js](https://nextjs.org/)
- [AWS Lambda](https://aws.amazon.com/lambda/)
- [MongoDB Atlas](https://www.mongodb.com/atlas)
- [Terraform](https://www.terraform.io/)
- [shadcn/ui](https://ui.shadcn.com)
- [Claude Code](https://claude.com/code)

---

**Version**: 1.0.0 (Monorepo)
**Last Updated**: 2025-11-14
**Status**: Active Development 🚀
