# CLAUDE.md — Car Parts E-Commerce Monorepo

> AI context file. See child CLAUDE.md files in `apps/backend/`, `apps/frontend/`, `infrastructure/`, `.github/` for domain-specific guidance.

## Project Overview

**Car Parts E-Commerce Platform** - a cloud-native e-commerce proof of concept for automotive parts, built as an AWS learning project. Monorepo with a serverless backend and a Next.js frontend. The AWS stack was torn down in March 2026; deploys are manual-dispatch only.

## Quick Reference

| Component      | Location                     | Stack                             |
| -------------- | ---------------------------- | --------------------------------- |
| Backend API    | `apps/backend/`              | Node.js 20, Lambda, MongoDB Atlas |
| Frontend       | `apps/frontend/`             | Next.js 15, React 19, shadcn/ui   |
| Shared Types   | `packages/shared-types/`     | TypeScript types                  |
| Infrastructure | `infrastructure/deployment/` | Terraform (AWS)                   |
| CI/CD          | `.github/workflows/`         | GitHub Actions                    |

## Commands

```bash
# Development
npm install                    # Install all workspaces
npm run dev                    # Start all apps
npm run dev:frontend           # Frontend only (localhost:3000)
npm run dev:backend            # Backend only

# Build & Test
npm run build                  # Build all
npm run test                   # Test all
npm run lint                   # Lint all
npm run type-check             # TypeScript check

# Shared types (rebuild after changes)
npm run build -w packages/shared-types
```

## Architecture

```
apps/
├── backend/         → AWS Lambda handlers + Layer
├── frontend/        → Next.js App Router
packages/
├── shared-types/    → @car-parts/shared-types (User, Product, etc.)
├── config-eslint/   → Shared ESLint
infrastructure/
└── deployment/      → Terraform modules
```

## Shared Types Usage

```typescript
// Import in any app
import { User, Product, Category, AuthResponse } from '@car-parts/shared-types';
```

## Auth Flow

- **Backend**: JWT tokens (bcrypt hashing)
- **Frontend**: NextAuth.js (Credentials Provider)
- **Roles**: `USER=0` (customer), `ADMIN=1` (administrator)

## Environment Setup

```bash
# Frontend
cp apps/frontend/.env.example apps/frontend/.env.local

# Backend
cp apps/backend/.env.example apps/backend/.env
```

## Key Documentation

- `apps/backend/CLAUDE.md` - Lambda patterns, layer usage
- `apps/frontend/CLAUDE.md` - Next.js patterns, UI components
- `infrastructure/CLAUDE.md` - Terraform modules, deployment
- `.github/CLAUDE.md` - CI/CD workflows, secrets
- `docs/README.md` - map of every document in the repository

---

**Maintainer**: Kelvin Mwega | **Updated**: 2026-09-18
