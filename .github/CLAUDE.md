# CI/CD CLAUDE.md — GitHub Actions

> Automated workflows for Car Parts E-Commerce monorepo

## Workflows

| Workflow              | Trigger                  | Purpose                  |
| --------------------- | ------------------------ | ------------------------ |
| `ci-and-deploy.yml`   | Push/PR to main, develop | Full CI + deployment     |
| `backend-deploy.yml`  | Manual                   | Backend-only deployment  |
| `frontend-deploy.yml` | Manual                   | Frontend-only deployment |
| `destroy.yml`         | Manual                   | Teardown infrastructure  |

## Main CI/CD Pipeline (`ci-and-deploy.yml`)

### Triggers

```yaml
on:
  push:
    branches: [main, develop, 'feature/**']
    paths: [apps/**, packages/**, package.json, .github/workflows/**]
  pull_request:
    branches: [main, develop]
```

### Job Flow

```
build-shared          # Build @car-parts/shared-types
    ↓
┌───┴───┐
│       │
test-backend    test-frontend    # Parallel: lint, test, build
│       │
└───┬───┘
    ↓
deploy-backend        # Deploy Lambda + Terraform (main only)
    ↓
deploy-frontend       # Deploy to Vercel (main only)
```

### Jobs

#### 1. build-shared

- Builds `packages/shared-types`
- Uploads artifact for other jobs

#### 2. test-backend

- Lint (`npm run lint -w apps/backend`)
- Type check
- Unit tests with coverage
- Build Lambda functions + layer

#### 3. test-frontend

- Lint (`npm run lint -w apps/frontend`)
- Type check
- Unit tests
- Build Next.js app

#### 4. deploy-backend (main branch only)

- Configure AWS credentials
- Terraform init + plan + apply
- Upload Lambda zips to S3
- Update Lambda functions

#### 5. deploy-frontend (main branch only)

- Deploy to Vercel
- Environment variables from secrets

## Required Secrets

### AWS

```
AWS_ACCESS_KEY_ID        # IAM user access key
AWS_SECRET_ACCESS_KEY    # IAM user secret key
AWS_REGION               # us-east-1
```

### Application

```
JWT_SECRET               # JWT signing secret
MONGODB_URI              # MongoDB Atlas connection string
```

### Frontend (Vercel)

```
VERCEL_TOKEN             # Vercel API token
VERCEL_ORG_ID            # Organization ID
VERCEL_PROJECT_ID        # Project ID
NEXTAUTH_SECRET          # NextAuth secret
NEXT_PUBLIC_API_URL      # Backend API URL
```

## Environment Variables

### Backend Build

```yaml
env:
  NODE_VERSION: 20
  AWS_REGION: us-east-1
  TF_VERSION: 1.10.3
```

### Terraform

```yaml
env:
  TF_VAR_jwt_secret: ${{ secrets.JWT_SECRET }}
  TF_VAR_mongodb_uri: ${{ secrets.MONGODB_URI }}
  TF_VAR_environment: ${{ github.ref == 'refs/heads/main' && 'prod' || 'test' }}
```

## Caching Strategy

```yaml
# Node modules cache
- uses: actions/cache@v4
  with:
    path: |
      node_modules
      apps/backend/node_modules
      apps/frontend/node_modules
      packages/*/node_modules
    key: npm-${{ runner.os }}-${{ hashFiles('**/package-lock.json') }}

# Terraform cache
- uses: actions/cache@v4
  with:
    path: infrastructure/deployment/.terraform
    key: terraform-${{ hashFiles('**/*.tf') }}
```

## Artifact Sharing

```yaml
# Upload shared types
- uses: actions/upload-artifact@v4
  with:
    name: shared-types-${{ github.sha }}
    path: packages/shared-types/dist/

# Download in dependent job
- uses: actions/download-artifact@v4
  with:
    name: shared-types-${{ github.sha }}
    path: packages/shared-types/dist/
```

## Concurrency Control

```yaml
concurrency:
  group: ci-deploy-${{ github.ref }}
  cancel-in-progress: true
```

## Manual Deployments

### Backend Only

```bash
gh workflow run backend-deploy.yml -f environment=test
gh workflow run backend-deploy.yml -f environment=prod
```

### Frontend Only

```bash
gh workflow run frontend-deploy.yml -f environment=preview
gh workflow run frontend-deploy.yml -f environment=production
```

### Destroy Infrastructure

```bash
gh workflow run destroy.yml -f environment=test -f confirm=true
```

## Adding New Workflows

1. Create `.github/workflows/{name}.yml`
2. Follow existing patterns for caching and artifacts
3. Use reusable actions where possible
4. Add required secrets to repository settings

## Troubleshooting

| Issue           | Solution                           |
| --------------- | ---------------------------------- |
| Cache miss      | Check `package-lock.json` changed  |
| Terraform drift | Run `terraform plan` locally first |
| Build failure   | Check Node version matches (20)    |
| Secret errors   | Verify secrets in repo settings    |

---

See `GITHUB_SECRETS_SETUP.md` for secrets configuration guide.
