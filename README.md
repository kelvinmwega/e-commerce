# Car Parts E-Commerce Monorepo

> Modern, cloud-native e-commerce platform for automotive parts - Built with AWS Lambda, Next.js, and TypeScript

[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-15.1-black)](https://nextjs.org/)
[![AWS Lambda](https://img.shields.io/badge/AWS-Lambda-orange)](https://aws.amazon.com/lambda/)
[![License](https://img.shields.io/badge/License-MIT-green)](LICENSE)

---

## 📖 Overview

This monorepo contains the complete Car Parts E-Commerce platform:

- **Backend** (`apps/backend`): Serverless REST API built with AWS Lambda, API Gateway, and MongoDB
- **Frontend** (`apps/frontend`): Modern web application built with Next.js 15, React 19, and Tailwind CSS
- **Shared Types** (`packages/shared-types`): Type-safe contracts between frontend and backend

### Key Features

✅ **Serverless Backend**: Cost-effective, auto-scaling AWS Lambda functions
✅ **Modern Frontend**: Next.js 15 with App Router, React Server Components
✅ **Type Safety**: Shared TypeScript types across the stack
✅ **Authentication**: Secure JWT-based auth with role-based access control
✅ **Infrastructure as Code**: Terraform for AWS resources
✅ **AI-Assisted Development**: Optimized for development with Claude Code

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      AWS Cloud                              │
│                                                             │
│  ┌──────────────┐      ┌────────────┐     ┌─────────────┐ │
│  │ API Gateway  │─────▶│   Lambda    │────▶│  MongoDB    │ │
│  │  (REST API)  │      │  Functions  │     │   Atlas     │ │
│  └──────────────┘      └────────────┘     └─────────────┘ │
│         ▲                                                   │
│         │                                                   │
└─────────┼───────────────────────────────────────────────────┘
          │
          │  HTTP/REST
          │
┌─────────┼───────────────────────────────────────────────────┐
│         │                                                   │
│  ┌──────▼──────┐      ┌────────────┐     ┌─────────────┐  │
│  │   Next.js   │─────▶│   React    │────▶│  Tailwind   │  │
│  │ App Router  │      │     19     │     │     CSS     │  │
│  └─────────────┘      └────────────┘     └─────────────┘  │
│                                                             │
│                    User's Browser                          │
└─────────────────────────────────────────────────────────────┘
```

---

## 🚀 Quick Start

### Prerequisites

- **Node.js**: 20+ (LTS)
- **npm**: 10+
- **AWS CLI**: For backend deployment (optional for local dev)
- **Terraform**: 1.6+ for infrastructure (optional for local dev)

### Installation

```bash
# Clone the repository
git clone <repo-url>
cd car-parts-ecommerce

# Install all dependencies (uses npm workspaces)
npm install

# Build shared types
npm run build -w packages/shared-types
```

### Environment Setup

#### Frontend

```bash
cd apps/frontend
cp .env.example .env.local

# Edit .env.local and set:
# NEXT_PUBLIC_API_URL=http://localhost:8000/api  (or your backend URL)
# NEXTAUTH_SECRET=<generate with: openssl rand -base64 32>
# NEXTAUTH_URL=http://localhost:3000
```

#### Backend

```bash
cd apps/backend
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

```bash
cd apps/backend

# Unit tests
npm test

# E2E tests
npm run test:e2e
npm run test:e2e:test     # Test environment
npm run test:e2e:prod     # Production environment
```

---

## 🚢 Deployment

### Frontend (Vercel)

```bash
cd apps/frontend

# Install Vercel CLI
npm install -g vercel

# Deploy
vercel --prod
```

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
