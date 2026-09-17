# CI/CD CLAUDE.md — GitHub Actions

> Automated workflows for Car Parts E-Commerce monorepo

## Workflows

| Workflow       | Trigger                        | Purpose                            |
| -------------- | ------------------------------ | ---------------------------------- |
| `deploy.yml`   | Push/PR + manual dispatch      | CI on push/PR; deploy on dispatch  |
| `destroy.yml`  | Manual only                    | Teardown all infrastructure        |

## Deploy Pipeline (`deploy.yml`)

### Triggers

- **Push** to `main`, `develop` → CI only (jobs 1–4); deploys run only from `workflow_dispatch`
- **Pull request** to `main`, `develop` → CI only
- **Manual** (`workflow_dispatch`) → select environment, component, skip_tests

### Job Flow (Sequential)

```
1. build-shared       # Build @car-parts/shared-types, resolve env
       ↓
2. ci-backend         # Lint, test, type-check, build lambdas
       ↓
3. ci-frontend        # Lint, test, type-check, build Next.js
       ↓
4. deploy-infra       # Terraform plan + apply (skipped for PRs)
       ↓
5. deploy-frontend    # Docker → ECR → ECS Fargate (skipped for PRs)
       ↓
6. summary            # Health checks, URLs, deploy status
```

### Manual Dispatch Inputs

| Input        | Options         | Default |
| ------------ | --------------- | ------- |
| environment  | `test` / `prod` | test    |
| skip_tests   | boolean         | false   |

### Environment Resolution

| Branch    | Environment |
| --------- | ----------- |
| `main`    | `prod`      |
| `develop` | `test`      |
| `feat/*`  | `test`      |
| PR        | `test` (CI only, no deploy) |
| Manual    | User choice |

## Destroy Pipeline (`destroy.yml`)

Single job: validates confirmation → init Terraform → cleanup secrets → destroy all infra → cleanup ECR.

```bash
gh workflow run destroy.yml -f environment=test -f confirm_destroy=DESTROY
```

## Required Secrets

### AWS

```
AWS_ACCESS_KEY_ID
AWS_SECRET_ACCESS_KEY
```

### Application

```
JWT_SECRET
MONGODB_URI
MONGODB_ATLAS_PUBLIC_KEY
MONGODB_ATLAS_PRIVATE_KEY
```

### GitHub Variables

```
MONGODB_ATLAS_PROJECT_ID
```

### Frontend (optional)

```
CLOUDFRONT_DISTRIBUTION_ID_PROD
NEXT_PUBLIC_API_URL
```

## Environment Variables

```yaml
NODE_VERSION: 20
AWS_REGION: us-east-1
TF_VERSION: 1.10.3
CACHE_VERSION: v1
```

## Caching Strategy

- **npm**: Keyed on `package-lock.json`, shared across jobs
- **Terraform**: Keyed on `.terraform.lock.hcl`, includes plugin cache
- **Next.js**: Keyed on frontend source files
- **Docker**: GitHub Actions cache (`type=gha`)

## Concurrency

```yaml
# Deploy: cancel in-progress for PRs, queue for pushes
concurrency:
  group: deploy-${{ github.ref }}
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}

# Destroy: never cancel
concurrency:
  group: destroy-${{ github.event.inputs.environment }}
  cancel-in-progress: false
```

## Troubleshooting

| Issue           | Solution                           |
| --------------- | ---------------------------------- |
| Cache miss      | Check `package-lock.json` changed  |
| Terraform drift | Run `terraform plan` locally first |
| Build failure   | Check Node version matches (20)    |
| Secret errors   | Verify secrets in repo settings    |
| State locked    | Destroy workflow auto-unlocks      |
