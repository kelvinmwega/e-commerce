# CLAUDE.md — Car Parts E-Commerce Monorepo

> **AI Development Guide**: This document defines the architecture, coding standards, and best practices for AI-assisted development of the Car Parts E-Commerce platform.

---

## 📋 Project Overview

### Mission

**Car Parts E-Commerce Platform** - A production-ready, cloud-native e-commerce system for selling automotive parts online. Built as a **monorepo** housing both serverless backend API and modern web frontend, this project demonstrates industry best practices for AI-assisted full-stack development.

### Core Objectives

1. **Full-Stack E-Commerce**: Complete online store with customer storefront and admin back-office
2. **Cloud-Native Architecture**: Serverless backend (AWS Lambda) + modern frontend (Next.js 15)
3. **Type Safety**: Shared TypeScript types between frontend and backend
4. **AI-First Development**: Leverage Claude Code for architecture, implementation, and testing
5. **Production Ready**: Scalable, secure, and maintainable codebase

---

## 🏗️ Monorepo Architecture

### Structure

```
car-parts-ecommerce/                    # Root monorepo
├── apps/
│   ├── backend/                        # @car-parts/backend
│   │   ├── src/lambdas/               # AWS Lambda handlers
│   │   ├── layers/shared/             # Lambda Layer utilities
│   │   ├── scripts/                   # Build scripts
│   │   └── package.json               # Backend dependencies
│   │
│   └── frontend/                       # @car-parts/frontend
│       ├── src/
│       │   ├── app/                   # Next.js App Router
│       │   ├── components/            # React components
│       │   ├── lib/                   # Utilities (API client, auth)
│       │   └── types/                 # Frontend-specific types
│       └── package.json               # Frontend dependencies
│
├── packages/
│   ├── shared-types/                  # @car-parts/shared-types
│   │   └── src/                       # Shared TS types (User, Product, etc.)
│   ├── config-eslint/                 # Shared ESLint config
│   └── config-typescript/             # Shared TypeScript config
│
├── infrastructure/                     # Terraform IaC
│   ├── modules/                       # Reusable TF modules
│   ├── environments/                  # Environment configs
│   └── main.tf                        # Main orchestration
│
├── .github/workflows/                 # CI/CD pipelines
├── package.json                       # Root workspace manager
├── tsconfig.base.json                 # Base TypeScript config
└── CLAUDE.md                          # This file
```

### Technology Stack

#### Backend (@car-parts/backend)

- **Runtime**: Node.js 20.x (ESM modules)
- **Language**: TypeScript 5.7
- **Architecture**: AWS Lambda + API Gateway (serverless)
- **Database**: MongoDB Atlas
- **Infrastructure**: Terraform (AWS)
- **Middleware**: Middy
- **Validation**: Zod
- **Logging**: Pino

#### Frontend (@car-parts/frontend)

- **Framework**: Next.js 15.1.4 (App Router + RSC)
- **Language**: TypeScript 5.7 (strict mode)
- **UI**: React 19 + Tailwind CSS + shadcn/ui
- **Authentication**: NextAuth.js 4.24.11
- **Forms**: React Hook Form + Zod
- **State**: Zustand (client) + RSC (server)
- **Testing**: Jest + Playwright

#### Shared Packages

- **@car-parts/shared-types**: TypeScript type definitions shared between apps
- **@car-parts/config-eslint**: Unified linting configuration
- **@car-parts/config-typescript**: Base TypeScript configuration

---

## 🚀 Getting Started

### Prerequisites

- **Node.js**: 20+ (LTS)
- **npm**: 10+
- **AWS CLI**: For backend deployment
- **Terraform**: 1.6+ for infrastructure

### Initial Setup

```bash
# Clone the repository
git clone <repo-url>
cd car-parts-ecommerce

# Install all dependencies (uses npm workspaces)
npm install

# Build shared types
npm run build -w packages/shared-types

# Set up environment variables
cp apps/frontend/.env.example apps/frontend/.env.local
cp apps/backend/.env.example apps/backend/.env
```

### Development Workflow

```bash
# Start both apps in development
npm run dev                    # Runs dev in all workspaces

# Or run individually
npm run dev:frontend          # Next.js dev server (localhost:3000)
npm run dev:backend           # Backend (Lambda local testing)

# Build everything
npm run build                 # Builds all workspaces

# Run tests
npm run test                  # Tests in all workspaces
npm run test:frontend         # Frontend tests only
npm run test:backend          # Backend tests only

# Linting & Formatting
npm run lint                  # Lint all workspaces
npm run format                # Format all files
npm run type-check            # TypeScript validation
```

---

## 📦 Workspace Commands

### Global Commands (from root)

```bash
npm run dev              # Start all apps
npm run build            # Build all workspaces
npm run test             # Test all workspaces
npm run lint             # Lint all code
npm run format           # Format all files
npm run clean            # Clean all build artifacts
```

### Backend Commands

```bash
npm run build:backend           # Build Lambda functions
npm run test:backend            # Run backend tests
npm run deploy:backend          # Deploy to AWS

# Or from apps/backend/
cd apps/backend
npm run build:lambdas          # Build Lambda functions only
npm run build:layer            # Build Lambda Layer only
npm test                       # Run tests
```

### Frontend Commands

```bash
npm run dev:frontend           # Start Next.js dev server
npm run build:frontend         # Production build
npm run test:frontend          # Run tests

# Or from apps/frontend/
cd apps/frontend
npm run dev                   # Start dev server
npm run build                 # Build for production
npm run test:e2e             # Playwright E2E tests
```

---

## 🔐 Authentication & Authorization

### Architecture

- **Backend**: JWT-based authentication (bcrypt password hashing)
- **Frontend**: NextAuth.js (Credentials Provider) with HTTP-only cookies
- **Flow**: Sign in → Backend issues JWT → Frontend stores in session → JWT sent on protected requests

### User Roles

```typescript
enum UserRole {
  USER = 0, // Regular customer
  ADMIN = 1 // Administrator
}
```

### Protected Routes (Frontend)

| Route                     | Access        | Middleware Logic                       |
| ------------------------- | ------------- | -------------------------------------- |
| `/`, `/signin`, `/signup` | Public        | No auth required                       |
| `/user/*`                 | Authenticated | Redirect to `/signin` if not logged in |
| `/admin/*`                | Admin only    | Redirect to `/` if not admin           |

### Backend Lambda Security

- **JWT Verification**: All protected endpoints verify token
- **IAM Least Privilege**: Each Lambda has minimal permissions
- **Secrets Manager**: Credentials stored securely (no hardcoded secrets)
- **Input Validation**: Zod schemas validate all requests

---

## 🎨 Shared Types System

### Purpose

The `@car-parts/shared-types` package provides type-safe contracts between backend and frontend, eliminating duplication and ensuring consistency.

### Available Types

```typescript
// Import in backend
import { User, Product, Category, AuthResponse } from '@car-parts/shared-types';

// Import in frontend
import { Product, UserPublic, APIResponse } from '@car-parts/shared-types';
```

### Type Categories

- **User** (`user.ts`): User accounts, roles, sign-up/sign-in data
- **Product** (`product.ts`): Product catalog, creation, updates
- **Category** (`category.ts`): Product categories
- **Auth** (`auth.ts`): JWT payload, auth responses, session
- **API** (`api.ts`): Generic API responses, errors, pagination
- **Order** (`order.ts`): Order management (placeholder for future)

### Adding New Types

```bash
# 1. Add to packages/shared-types/src/
# 2. Export from packages/shared-types/src/index.ts
# 3. Build the package
npm run build -w packages/shared-types

# 4. Use in apps (types are auto-linked via npm workspaces)
import { NewType } from '@car-parts/shared-types';
```

---

## 🏗️ Backend Architecture

### Serverless Principles

1. **Serverless-First**: Pure AWS Lambda (no containers)
2. **Domain Isolation**: One Lambda per domain (auth, users, products, etc.)
3. **Shared Utilities**: Lambda Layer for common code
4. **Infrastructure as Code**: 100% Terraform
5. **Event-Driven**: Stateless Lambda handlers

### Lambda Handler Pattern

```typescript
import { APIGatewayProxyEventV2, APIGatewayProxyResultV2, Context } from 'aws-lambda';
import middy from '@middy/core';
import { getMongoClient } from '@layer/db-client';
import { ok, badRequest, serverError } from '@layer/http';
import { createContextLogger } from '@layer/logger';
import { Product } from '@car-parts/shared-types';

const baseHandler = async (
  event: APIGatewayProxyEventV2,
  context: Context
): Promise<APIGatewayProxyResultV2> => {
  const log = createContextLogger(context);
  const db = await getMongoClient();

  try {
    const products = await db.collection<Product>('products').find().toArray();
    return ok({ products });
  } catch (error) {
    log.error({ error }, 'Handler error');
    return serverError('Failed to fetch products');
  }
};

export const handler = middy(baseHandler).use(httpJsonBodyParser()).use(httpErrorHandler());
```

### Lambda Layers

All shared utilities live in `apps/backend/layers/shared/`:

- **db-client.ts**: MongoDB connection pooling
- **http.ts**: Standardized HTTP responses
- **logger.ts**: Pino structured logging
- **validation.ts**: Zod validation helpers
- **jwt.ts**: JWT sign/verify
- **bcrypt.ts**: Password hashing
- **s3-utils.ts**: S3 upload/delete + image processing
- **secrets.ts**: AWS Secrets Manager integration

### Build Process

```bash
cd apps/backend

# Build Lambda functions (esbuild → zip)
npm run build:lambdas

# Build Lambda Layer (esbuild → nodejs/ structure → zip)
npm run build:layer

# Build everything
npm run build

# Output: dist/lambdas/*.zip + dist/shared-layer.zip
```

### Deployment

```bash
# Deploy infrastructure (from root)
cd infrastructure
terraform init
terraform plan -var-file=environments/test.tfvars
terraform apply -var-file=environments/test.tfvars

# Or use npm scripts
npm run deploy:backend
```

---

## 🎨 Frontend Architecture

### Next.js App Router Patterns

- **Server Components (default)**: Data fetching, SEO, static content
- **Client Components (`"use client"`)**: Interactivity, hooks, browser APIs
- **Route Groups**: `(auth)/`, `(dashboard)/` for shared layouts
- **Middleware**: Route protection based on auth status

### API Integration

Centralized API client in `apps/frontend/src/lib/api.ts`:

```typescript
import { getProducts, createProduct } from '@/lib/api';
import { Product, CreateProductData } from '@car-parts/shared-types';

// Fetch products
const products: Product[] = await getProducts({ limit: 20 });

// Create product (admin only)
const formData = new FormData();
formData.append('name', 'Brake Pads');
const newProduct: Product = await createProduct(formData, token);
```

### Form Handling

Standard pattern using React Hook Form + Zod:

```typescript
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { signInSchema } from '@/lib/validations';
import { SignInData } from '@car-parts/shared-types';

const form = useForm<SignInData>({
  resolver: zodResolver(signInSchema),
  defaultValues: { email: '', password: '' }
});

async function onSubmit(values: SignInData) {
  try {
    await signIn('credentials', values);
    router.push('/user');
  } catch (error) {
    toast({ title: 'Error', description: error.message });
  }
}
```

### UI Components (shadcn/ui)

```bash
# Add new components
npx shadcn-ui@latest add button
npx shadcn-ui@latest add card

# Available in apps/frontend/src/components/ui/
```

---

## 🧪 Testing Strategy

### Backend Tests

```bash
cd apps/backend

# Unit tests (Jest)
npm test                     # Run all tests
npm run test:watch          # Watch mode
npm run test:cov            # Coverage report

# E2E tests
npm run test:e2e            # E2E tests (local environment)
npm run test:e2e:test       # Test environment
npm run test:e2e:prod       # Production environment
```

### Frontend Tests

```bash
cd apps/frontend

# Unit tests (Jest + RTL)
npm test                    # Run unit tests
npm run test:watch         # Watch mode

# E2E tests (Playwright)
npm run test:e2e           # Run E2E tests
npm run test:e2e:ui        # Interactive UI mode
```

### Testing Checklist

- [ ] TypeScript compiles (`npm run type-check`)
- [ ] Linting passes (`npm run lint`)
- [ ] Unit tests pass (`npm test`)
- [ ] E2E tests pass (for critical flows)
- [ ] Manual testing in dev environment

---

## 🔧 Coding Standards

### TypeScript

- **Strict mode**: Enabled in frontend, relaxed in backend (Lambda constraints)
- **Type imports**: Use `import type` for type-only imports
- **Shared types**: Always use `@car-parts/shared-types` for domain models
- **No `any`**: Avoid using `any` type; use `unknown` if type is truly unknown

### Naming Conventions

| Type                 | Convention       | Example                               |
| -------------------- | ---------------- | ------------------------------------- |
| **Files**            | kebab-case       | `user-service.ts`, `product-grid.tsx` |
| **Components**       | PascalCase       | `ProductGrid`, `SignInForm`           |
| **Functions**        | camelCase        | `getProducts`, `validateUser`         |
| **Constants**        | UPPER_SNAKE_CASE | `API_URL`, `MAX_RETRIES`              |
| **Types/Interfaces** | PascalCase       | `Product`, `AuthResponse`             |
| **Packages**         | @car-parts/scope | `@car-parts/backend`                  |

### Import Order

1. External dependencies
2. Shared types (`@car-parts/shared-types`)
3. Internal utilities (`@/lib/*` or `@layer/*`)
4. Components
5. Types (type-only imports)

### Code Style

- **Prettier**: Auto-format on save
- **ESLint**: Enforce code quality rules
- **No console.log**: Use structured logging (Pino for backend, debug for frontend)
- **Error handling**: Always handle errors gracefully

---

## 🚦 Environment Configuration

### Backend (.env)

```bash
# AWS Configuration
AWS_REGION=us-east-1
AWS_ACCOUNT_ID=123456789012

# MongoDB Atlas
MONGODB_URI_SECRET=arn:aws:secretsmanager:...

# JWT
JWT_SECRET_ARN=arn:aws:secretsmanager:...

# S3
S3_BUCKET_NAME=carparts-products-prod
```

### Frontend (.env.local)

```bash
# Backend API
NEXT_PUBLIC_API_URL=http://localhost:8000/api  # Local
# NEXT_PUBLIC_API_URL=https://api.carparts.com  # Production

# NextAuth
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=<generate with: openssl rand -base64 32>

# Environment
NODE_ENV=development
```

---

## 📊 Infrastructure (Terraform)

### Structure

```
infrastructure/
├── modules/
│   ├── lambda/            # Lambda function module
│   ├── api-gateway/       # API Gateway + authorizer
│   ├── networking/        # VPC, subnets
│   ├── security/          # IAM, Secrets Manager
│   ├── storage/           # S3, CloudFront
│   └── observability/     # CloudWatch, X-Ray
├── environments/
│   ├── test.tfvars       # Test config
│   └── prod.tfvars       # Production config
├── main.tf               # Main orchestration
└── variables.tf          # Input variables
```

### Deployment

```bash
cd infrastructure

# Initialize
terraform init

# Plan changes
terraform plan -var-file=environments/test.tfvars

# Apply
terraform apply -var-file=environments/test.tfvars

# Destroy (careful!)
terraform destroy -var-file=environments/test.tfvars
```

---

## 🎓 AI-Assisted Development Guidelines

### Working with Claude Code

This monorepo is designed for AI-assisted development. Follow these principles:

1. **Architecture First**: Design before coding (discuss patterns, data models, API contracts)
2. **Type Safety**: Define shared types in `@car-parts/shared-types` first
3. **Incremental Development**: Build small, test frequently, refactor confidently
4. **Documentation**: Keep CLAUDE.md and code comments updated
5. **Best Practices**: Follow SOLID, DRY, KISS principles

### Example Prompts

```
"Add a new Product domain type to shared-types with price and inventory fields"
"Create a Lambda handler for updating user profiles with Zod validation"
"Build a Next.js product detail page with image gallery and add-to-cart"
"Review the checkout flow for security vulnerabilities"
"Generate E2E tests for the admin product creation workflow"
```

### AI Collaboration Patterns

- **Code Reviews**: Ask Claude to review for security, performance, accessibility
- **Debugging**: Provide error messages, stack traces, context
- **Refactoring**: Request code quality improvements
- **Documentation**: Generate/update docs, diagrams, API specs
- **Testing**: Co-create tests, edge cases, mocks

---

## 🐛 Troubleshooting

### Monorepo Issues

**Issue**: Types not found after adding to shared-types
**Fix**:

```bash
npm run build -w packages/shared-types  # Rebuild types
npm install                              # Re-link workspaces
```

**Issue**: Dependency version conflicts
**Fix**: Use `npm install --legacy-peer-deps` or update conflicting packages

### Backend Issues

**Issue**: Lambda import errors (`Cannot find module '@layer/*'`)
**Fix**: Verify tsconfig.json paths and rebuild layer

**Issue**: MongoDB connection timeout
**Fix**: Check VPC peering, security groups, NAT Gateway

### Frontend Issues

**Issue**: `NEXTAUTH_SECRET` warning
**Fix**: Set in `.env.local` (use `openssl rand -base64 32`)

**Issue**: API calls fail with CORS
**Fix**: Verify backend CORS settings allow frontend URL

---

## 📚 Learning Resources

### Official Documentation

- [Next.js 15 Docs](https://nextjs.org/docs)
- [AWS Lambda Best Practices](https://docs.aws.amazon.com/lambda/latest/dg/best-practices.html)
- [Terraform AWS Provider](https://registry.terraform.io/providers/hashicorp/aws/latest/docs)
- [Monorepo with npm Workspaces](https://docs.npmjs.com/cli/v10/using-npm/workspaces)
- [TypeScript Documentation](https://www.typescriptlang.org/docs)

### Project Documentation

- **apps/backend/CLAUDE.md**: Backend-specific guide
- **apps/frontend/CLAUDE.md**: Frontend-specific guide
- **apps/backend/ADR-001-SERVERLESS-INFRASTRUCTURE.md**: Architecture decisions
- **apps/frontend/AUTH_FLOW_DOCUMENTATION.md**: Authentication flow diagrams

---

## 🚀 Roadmap

### Phase 1: Core Platform (In Progress)

- [x] Monorepo setup with shared types
- [x] Backend serverless architecture (AWS Lambda)
- [x] Frontend (Next.js 15 + React 19)
- [x] Authentication & authorization
- [x] Product catalog
- [ ] Shopping cart
- [ ] Checkout flow
- [ ] Order management

### Phase 2: Enhanced Features

- [ ] Admin dashboard (inventory, orders, analytics)
- [ ] Search & filtering
- [ ] Product reviews & ratings
- [ ] Email notifications
- [ ] Payment integration (Stripe)

### Phase 3: Scale & Optimization

- [ ] Redis caching
- [ ] CDN for images
- [ ] Performance monitoring (Sentry, LogRocket)
- [ ] Load testing & optimization

---

## 🤝 Contributing

### Git Workflow

```bash
# Create feature branch
git checkout -b feature/product-reviews

# Make changes, test, commit
npm run type-check && npm run lint && npm test
git add .
git commit -m "feat: Add product reviews feature"

# Push
git push origin feature/product-reviews
```

### Commit Message Convention

```
feat: Add new feature
fix: Fix bug
docs: Update documentation
refactor: Refactor code
test: Add tests
chore: Update dependencies
```

---

## 📞 Support

**Maintainer**: Kelvin Mwega (App Artery)
**Email**: kmwega@thrivy.co.ke
**Company**: App Artery - AI-powered dev studio

---

**Last Updated**: 2025-11-14
**Version**: 1.0.0 (Monorepo)
**Status**: Active Development
