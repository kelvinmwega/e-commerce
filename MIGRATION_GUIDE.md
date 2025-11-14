# Monorepo Migration Guide

> Complete guide for the Car Parts E-Commerce monorepo migration

---

## ✅ Migration Complete

Your Car Parts E-Commerce project has been successfully converted from separate repositories into a **modern monorepo** with best practices.

---

## 📊 What Changed

### Before (Multi-Repo)

```
e-commerce-app/
├── car-parts-e-commerce/              # Separate backend repo
│   └── .git/
└── car-parts-e-commerce-front-end/    # Separate frontend repo
    └── .git/
```

### After (Monorepo)

```
car-parts-ecommerce/                   # Single monorepo
├── apps/
│   ├── backend/                       # @car-parts/backend
│   └── frontend/                      # @car-parts/frontend
├── packages/
│   ├── shared-types/                  # @car-parts/shared-types ✨ NEW
│   ├── config-eslint/                 # Shared ESLint ✨ NEW
│   └── config-typescript/             # Base TS config ✨ NEW
├── infrastructure/                    # Centralized Terraform
├── .github/workflows/                 # CI/CD for monorepo
├── package.json                       # Root workspace manager
├── CLAUDE.md                          # Consolidated guide ✨ NEW
└── README.md                          # Monorepo docs ✨ NEW
```

---

## 🎯 Key Improvements

### 1. Shared Type System

**Before**: Types duplicated between frontend and backend
**After**: Single source of truth in `@car-parts/shared-types`

```typescript
// Both apps import from the same package
import { User, Product, Category } from '@car-parts/shared-types';
```

**Benefits**:

- ✅ No type duplication
- ✅ Guaranteed type consistency
- ✅ Refactor types in one place
- ✅ Compile-time safety across the stack

### 2. Unified Tooling

**Before**: Separate ESLint, Prettier, TypeScript configs in each repo
**After**: Shared configurations inherited from root

**Benefits**:

- ✅ Consistent code style
- ✅ Single source of configuration
- ✅ Easier to maintain

### 3. Simplified Workflow

**Before**:

```bash
cd car-parts-e-commerce
npm install
npm test

cd ../car-parts-e-commerce-front-end
npm install
npm test
```

**After**:

```bash
npm install    # Installs all workspaces
npm test       # Tests all workspaces
npm run build  # Builds everything
```

**Benefits**:

- ✅ Atomic commits across frontend + backend
- ✅ Single CI/CD pipeline
- ✅ Coordinated releases
- ✅ Faster dependency installation

### 4. Centralized Infrastructure

**Before**: Terraform in backend repo
**After**: Infrastructure at root level

**Benefits**:

- ✅ Clear separation of concerns
- ✅ Infrastructure visible to all developers
- ✅ Easier to manage multi-environment deployments

---

## 🗂️ File Structure Changes

### Apps Directory

| Old Path                           | New Path          |
| ---------------------------------- | ----------------- |
| `car-parts-e-commerce/*`           | `apps/backend/*`  |
| `car-parts-e-commerce-front-end/*` | `apps/frontend/*` |
| `car-parts-e-commerce/deployment/` | `infrastructure/` |

### Package Names

| Old Name                     | New Name                     |
| ---------------------------- | ---------------------------- |
| `car-parts-e-commerce`       | `@car-parts/backend`         |
| `car-parts-ecommerce-nextjs` | `@car-parts/frontend`        |
| N/A                          | `@car-parts/shared-types` ✨ |

### Configuration Files

| Old Location                                   | New Location                                 |
| ---------------------------------------------- | -------------------------------------------- |
| `car-parts-e-commerce/tsconfig.json`           | `apps/backend/tsconfig.json` (extends base)  |
| `car-parts-e-commerce-front-end/tsconfig.json` | `apps/frontend/tsconfig.json` (extends base) |
| N/A                                            | `tsconfig.base.json` ✨ (root)               |

---

## 🚀 Getting Started

### First-Time Setup

```bash
# 1. Install all dependencies
npm install

# 2. Build shared types
npm run build -w packages/shared-types

# 3. Set up environment variables
cp apps/frontend/.env.example apps/frontend/.env.local
cp apps/backend/.env.example apps/backend/.env

# 4. Update .env files with your configuration

# 5. Start development
npm run dev:frontend    # Frontend at http://localhost:3000
npm run dev:backend     # Backend (serverless - deploy to AWS)
```

Or use the setup script:

```bash
bash scripts/setup.sh
```

### Daily Development

```bash
# Start both apps
npm run dev

# Or run individually
npm run dev:frontend
npm run dev:backend

# Run tests
npm run test              # All workspaces
npm run test:frontend     # Frontend only
npm run test:backend      # Backend only

# Lint and format
npm run lint             # Lint all code
npm run format           # Format all files
npm run type-check       # TypeScript validation
```

---

## 📝 Updated Commands

### Global Commands (from root)

| Command              | Description                        |
| -------------------- | ---------------------------------- |
| `npm install`        | Install all workspace dependencies |
| `npm run dev`        | Start all apps in dev mode         |
| `npm run build`      | Build all workspaces               |
| `npm run test`       | Test all workspaces                |
| `npm run lint`       | Lint all code                      |
| `npm run format`     | Format all files                   |
| `npm run type-check` | TypeScript validation              |
| `npm run clean`      | Clean all build artifacts          |

### Backend Commands

| Old Command                              | New Command                            |
| ---------------------------------------- | -------------------------------------- |
| `cd car-parts-e-commerce && npm install` | `npm install` (from root)              |
| `npm run build`                          | `npm run build:backend` (from root)    |
| `npm test`                               | `npm run test:backend` (from root)     |
| `cd deployment && terraform apply`       | `cd infrastructure && terraform apply` |

### Frontend Commands

| Old Command                                        | New Command                          |
| -------------------------------------------------- | ------------------------------------ |
| `cd car-parts-e-commerce-front-end && npm install` | `npm install` (from root)            |
| `npm run dev`                                      | `npm run dev:frontend` (from root)   |
| `npm run build`                                    | `npm run build:frontend` (from root) |
| `npm test`                                         | `npm run test:frontend` (from root)  |

---

## 🔄 Git Workflow Changes

### Before

```bash
# Two separate repos
cd car-parts-e-commerce
git commit -m "Update backend"
git push

cd ../car-parts-e-commerce-front-end
git commit -m "Update frontend"
git push
```

### After

```bash
# Single repo, atomic commits
git add .
git commit -m "feat: Add product reviews (backend + frontend)"
git push
```

**Benefits**:

- Atomic commits across the stack
- No version drift between frontend/backend
- Easier code reviews
- Simplified release management

---

## 🎨 Using Shared Types

### Adding New Types

1. **Create type in shared package**:

```bash
# Add to packages/shared-types/src/review.ts
export interface Review {
  _id: string;
  productId: string;
  userId: string;
  rating: number;
  comment: string;
  createdAt: Date;
}
```

2. **Export from index**:

```typescript
// packages/shared-types/src/index.ts
export * from './review';
```

3. **Build the package**:

```bash
npm run build -w packages/shared-types
```

4. **Use in apps**:

```typescript
// apps/backend/src/lambdas/reviews/handler.ts
import { Review } from '@car-parts/shared-types';

const review: Review = await db.collection<Review>('reviews').findOne({ _id });

// apps/frontend/src/components/reviews/review-card.tsx
import { Review } from '@car-parts/shared-types';

interface ReviewCardProps {
  review: Review;
}
```

### Updating Existing Types

```bash
# 1. Edit type in packages/shared-types/src/
# 2. Rebuild
npm run build -w packages/shared-types

# 3. TypeScript will catch any breaking changes in apps
npm run type-check
```

---

## 🛠️ Infrastructure Changes

### Terraform Location

| Before                             | After             |
| ---------------------------------- | ----------------- |
| `car-parts-e-commerce/deployment/` | `infrastructure/` |

### Deployment Scripts

**Backend** (`apps/backend/package.json`):

```json
{
  "scripts": {
    "deploy": "cd ../../infrastructure && terraform apply",
    "deploy:test": "cd ../../infrastructure && terraform apply -var-file=environments/test.tfvars",
    "deploy:prod": "cd ../../infrastructure && terraform apply -var-file=environments/prod.tfvars"
  }
}
```

**From root**:

```bash
npm run deploy:backend         # Uses default vars
npm run deploy:backend:test    # Test environment
npm run deploy:backend:prod    # Production
```

---

## 🧪 Testing Updates

### Running Tests

```bash
# All tests
npm test

# Specific workspace
npm run test:backend
npm run test:frontend

# Watch mode
npm run test:watch -w apps/backend
npm run test:watch -w apps/frontend

# E2E tests
npm run test:e2e -w apps/frontend
```

### CI/CD Pipeline

New GitHub Actions workflow (`.github/workflows/ci.yml`):

- ✅ Builds shared types first
- ✅ Tests backend and frontend in parallel
- ✅ Runs E2E tests
- ✅ Deploys to AWS (backend) and Vercel (frontend)

---

## 📚 Documentation Updates

### New Documentation

| File                 | Purpose                           |
| -------------------- | --------------------------------- |
| `CLAUDE.md`          | Consolidated AI development guide |
| `README.md`          | Monorepo overview and quick start |
| `MIGRATION_GUIDE.md` | This file                         |

### Existing Documentation (Preserved)

| File               | Location                                            |
| ------------------ | --------------------------------------------------- |
| Backend CLAUDE.md  | `apps/backend/CLAUDE.md`                            |
| Frontend CLAUDE.md | `apps/frontend/CLAUDE.md`                           |
| Backend ADR        | `apps/backend/ADR-001-SERVERLESS-INFRASTRUCTURE.md` |
| Frontend Auth Docs | `apps/frontend/AUTH_FLOW_DOCUMENTATION.md`          |

---

## ⚠️ Breaking Changes

### Import Paths (TypeScript)

**Backend**:

```typescript
// Before
import { User } from './types/user';

// After
import { User } from '@car-parts/shared-types';
```

**Frontend**:

```typescript
// Before
import { Product } from '@/types/product';

// After
import { Product } from '@car-parts/shared-types';
```

### Package Names

If you have references to old package names in documentation or configs, update them:

- `car-parts-e-commerce` → `@car-parts/backend`
- `car-parts-ecommerce-nextjs` → `@car-parts/frontend`

---

## 🔍 Troubleshooting

### Types Not Found

```bash
# Rebuild shared types
npm run build -w packages/shared-types

# Re-install to link workspaces
npm install
```

### Dependency Conflicts

```bash
# Clear all node_modules
npm run clean

# Reinstall
npm install
```

### Git History

Original git histories are preserved in `apps/backend/.git` and `apps/frontend/.git`. To create a unified history:

```bash
# Initialize new monorepo git
git init

# Add all files
git add .

# Create initial commit
git commit -m "chore: Migrate to monorepo structure"

# Add remote and push
git remote add origin <your-monorepo-url>
git push -u origin main
```

---

## 📞 Support

- **Main Documentation**: [CLAUDE.md](CLAUDE.md)
- **Backend Guide**: [apps/backend/CLAUDE.md](apps/backend/CLAUDE.md)
- **Frontend Guide**: [apps/frontend/CLAUDE.md](apps/frontend/CLAUDE.md)
- **Issues**: Create GitHub issue

---

## ✨ Next Steps

1. **Update environment variables**:
   - `apps/frontend/.env.local`
   - `apps/backend/.env`

2. **Test the setup**:

   ```bash
   npm run test
   npm run build
   ```

3. **Start development**:

   ```bash
   npm run dev:frontend
   ```

4. **Deploy**:

   ```bash
   npm run deploy:backend
   npm run deploy:frontend
   ```

5. **Set up CI/CD secrets** (if using GitHub Actions):
   - `AWS_ACCESS_KEY_ID`
   - `AWS_SECRET_ACCESS_KEY`
   - `VERCEL_TOKEN`
   - `NEXTAUTH_SECRET`

---

**Migration Date**: 2025-11-14
**Monorepo Version**: 1.0.0

🎉 **Congratulations! Your monorepo is ready to use.**
