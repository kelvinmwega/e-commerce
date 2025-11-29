# Copilot Instructions — Car Parts E-Commerce

## Architecture Overview

This is a **serverless monorepo** for an automotive e-commerce platform:

- **Backend** (`apps/backend/`): AWS Lambda functions (Node.js 20, ESM) with MongoDB Atlas
- **Frontend** (`apps/frontend/`): Next.js 15 App Router with React 19 and shadcn/ui
- **Shared Types** (`packages/shared-types/`): Cross-app TypeScript types (`@car-parts/shared-types`)
- **Infrastructure** (`infrastructure/deployment/`): Terraform modules for AWS

## Essential Commands

```bash
npm install                           # Install all workspaces
npm run dev:frontend                  # Frontend (localhost:3000)
npm run build -w packages/shared-types # Rebuild shared types after changes
npm run test -w apps/backend          # Backend tests
npm run type-check                    # Full TypeScript check
```

## Backend Patterns (Lambda)

### Handler Structure

All handlers use Middy middleware + Zod validation. Follow `apps/backend/src/lambdas/auth/handler.ts`:

```typescript
import middy from '@middy/core';
import { validateBody, isValidationError } from '@layer/validation';
import { ok, badRequest, serverError } from '@layer/http';

const baseHandler = async (event, context) => {
  const validated = validateBody(Schema, event.body);
  if (isValidationError(validated)) return validated;
  // ... logic
  return ok(data);
};
export const handler = middy(baseHandler).use(httpJsonBodyParser());
```

### Layer Imports

Use `@layer/*` alias for shared utilities. See `layers/shared/`:

- `@layer/db-client` — MongoDB connection (cached)
- `@layer/http` — Response helpers: `ok()`, `badRequest()`, `unauthorized()`
- `@layer/validation` — Zod schemas + `validateBody()`
- `@layer/jwt`, `@layer/bcrypt` — Auth utilities

### Constraints

- **No Express/NestJS** — pure Lambda handlers only
- **No hardcoded secrets** — use AWS Secrets Manager via `@layer/secrets`
- **No `any` types** — strict TypeScript required
- **AWS SDK v3** — modular imports only

## Frontend Patterns (Next.js)

### Server vs Client Components

Default to Server Components for data fetching. Add `"use client"` only for interactivity:

```typescript
// Server Component (default)
export default async function Page() {
  const products = await getProducts();
  return <ProductGrid products={products} />;
}

// Client Component
"use client";
export function SignInForm() { /* hooks, forms */ }
```

### Auth & Roles

- Roles: `USER=0` (customer), `ADMIN=1` (administrator)
- Route protection in `src/middleware.ts`
- Session: `getServerSession(authOptions)` (server) or `useSession()` (client)

### Forms

Always use React Hook Form + Zod resolver. See `src/lib/validations.ts` for existing schemas.

### UI Components

Use shadcn/ui from `src/components/ui/`. Add new: `npx shadcn-ui@latest add [component]`

## Shared Types

Import from `@car-parts/shared-types`:

```typescript
import { User, Product, Category, AuthResponse, UserRole } from '@car-parts/shared-types';
```

After modifying `packages/shared-types/src/`, run: `npm run build -w packages/shared-types`

## API Endpoints

| Route                          | Method | Auth  | Notes           |
| ------------------------------ | ------ | ----- | --------------- |
| `/auth/signup`, `/auth/signin` | POST   | No    | JWT returned    |
| `/products`                    | GET    | No    | Public catalog  |
| `/product/create`              | POST   | Admin | Requires role=1 |
| `/categories`                  | GET    | No    | Public          |
| `/health`                      | GET    | No    | Health check    |

## Infrastructure (Terraform)

Modules in `infrastructure/deployment/modules/`: networking, security, lambda, api-gateway, storage, observability

```bash
cd infrastructure/deployment
terraform plan -var-file=environments/test.tfvars
```

## CI/CD

GitHub Actions in `.github/workflows/`:

- `ci-and-deploy.yml` — main pipeline (build → test → deploy on main)
- Shared types built first, then backend/frontend in parallel
- Deployments: Lambda via Terraform, Frontend via Vercel
