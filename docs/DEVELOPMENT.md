# Development

Everything needed to work on the repository locally: setup, the workspace rules that trip people up, the command reference, quality gates, testing (and what testing there is not), and the contribution flow.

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
cd e-commerce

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

**Backend** — the API is a set of Lambda handlers with no local server, so the storefront needs a deployed API to talk to. Point `NEXT_PUBLIC_API_URL` at a test environment of your own (see [CI-CD.md](CI-CD.md)); without one the catalogue pages render their loading and error states. Secrets live in AWS Secrets Manager in deployed environments.

### Local Development

```bash
# Terminal 1 — watch shared types on change
npm run dev -w packages/shared-types

# Terminal 2 — start Next.js dev server (http://localhost:3000)
npm run dev:frontend
```

For backend development, build the Lambdas and layer locally, then deploy to the test environment and run the end-to-end suite against it. On macOS and Windows the layer build runs `npm install` inside a Docker container so that `sharp` gets Linux binaries for the Lambda runtime, so **Docker must be running** or `npm run build:backend` stops at step 1:

```bash
npm run build:backend   # compile Lambdas + layer
```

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

## Testing

There are **no unit tests** in this repository. `npm test` runs Jest in each workspace and exits non-zero because it finds nothing to run; that is the true state of the project, not a broken configuration. A green build proves the code compiles, lints and bundles, not that it behaves.

The one automated suite is the backend end-to-end run, which exercises the public, user and admin flows against a **deployed** API:

```bash
cd apps/backend
export API_GATEWAY_URL="https://your-api-url.amazonaws.com"
npm run test:e2e:test     # or test:e2e:prod
```

The frontend has a Playwright configuration (`npm run test:e2e` in `apps/frontend`) but no specs were written against it.

Infrastructure is checked statically in CI and can be checked locally:

```bash
cd infrastructure/deployment
terraform fmt -check -recursive
terraform validate
terraform plan -var-file=environments/test.tfvars   # needs AWS credentials
```

---

## Contributing

### Git Workflow

```bash
# Create a feature branch from develop
git checkout -b feature/your-feature develop

# Make changes and run quality checks
npm run lint && npm run type-check && npm run check:docs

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

| Branch      | Environment | On push                            |
| ----------- | ----------- | ---------------------------------- |
| `main`      | Production  | CI only; deploy by manual dispatch |
| `develop`   | Test        | CI only; deploy by manual dispatch |
| `feature/*` | —           | CI only                            |
