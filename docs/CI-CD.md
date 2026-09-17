# CI/CD and deployment

How the pipeline is put together, how a deploy is run, what secrets it needs, and how the stack is torn down.

## CI/CD Pipeline

The pipeline is defined in [.github/workflows/deploy.yml](../.github/workflows/deploy.yml). Every push and pull request runs the four CI jobs. The four deploy jobs run only when the workflow is started by hand from the Actions tab, so a merge can never rebuild infrastructure by accident. The AWS stack this pipeline targeted was destroyed on 26 March 2026; the pipeline is kept intact as the reference for how it was deployed.

### Triggers

| Event               | Branch            | Action                          |
| ------------------- | ----------------- | ------------------------------- |
| `push`              | `main`, `develop` | CI only (jobs 1–4)              |
| `pull_request`      | `main`, `develop` | CI only (jobs 1–4)              |
| `workflow_dispatch` | Any               | CI + deploy to `test` or `prod` |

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

## Deployment

### From GitHub Actions

Deploys are opt-in. Open **Actions → CI and Deploy → Run workflow**, choose `test` or `prod`, and run it. Pushes to `main` and `develop` only run CI.

The workflow authenticates with a static IAM access-key pair held in repository secrets. That was a shortcut for a proof of concept; OIDC federation with a scoped deploy role is the shape to copy for anything real.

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
