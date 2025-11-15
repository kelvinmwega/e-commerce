# GitHub Secrets Setup Guide

This document outlines all the GitHub secrets required for the CI/CD pipeline to work correctly.

## Required Secrets

Navigate to your GitHub repository → Settings → Secrets and variables → Actions → New repository secret

### AWS Secrets (Backend Deployment)

| Secret Name                 | Description                      | Example Value                                        |
| --------------------------- | -------------------------------- | ---------------------------------------------------- |
| `AWS_ACCESS_KEY_ID`         | AWS IAM access key ID            | `AKIAIOSFODNN7EXAMPLE`                               |
| `AWS_SECRET_ACCESS_KEY`     | AWS IAM secret access key        | `wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY`           |
| `MONGODB_URI`               | MongoDB Atlas connection string  | `mongodb+srv://user:pass@cluster.mongodb.net/dbname` |
| `JWT_SECRET`                | Secret key for JWT token signing | `your-super-secret-jwt-key-here`                     |
| `MONGODB_ATLAS_PUBLIC_KEY`  | MongoDB Atlas API public key     | `abcdefgh`                                           |
| `MONGODB_ATLAS_PRIVATE_KEY` | MongoDB Atlas API private key    | `12345678-1234-1234-1234-123456789012`               |
| `MONGODB_ATLAS_PROJECT_ID`  | MongoDB Atlas project ID         | `507f1f77bcf86cd799439011`                           |

### Vercel Secrets (Frontend Deployment)

| Secret Name         | Description                               | How to Get                                          | Required? |
| ------------------- | ----------------------------------------- | --------------------------------------------------- | --------- |
| `VERCEL_TOKEN`      | Vercel API token for deployment           | Vercel Dashboard → Settings → Tokens → Create Token | ✅ Yes    |
| `VERCEL_ORG_ID`     | Vercel organization/team ID               | Run `vercel` locally, check `.vercel/project.json`  | ✅ Yes    |
| `VERCEL_PROJECT_ID` | Vercel project ID                         | Run `vercel` locally, check `.vercel/project.json`  | ✅ Yes    |
| `NEXTAUTH_SECRET`   | NextAuth.js secret for session encryption | Generate with: `openssl rand -base64 32`            | ✅ Yes    |

**Note:** `NEXTAUTH_URL` is **NOT** required! Vercel automatically detects the deployment URL at runtime for both production and preview deployments.

## How to Get Vercel Credentials

### 1. Get Vercel Token

1. Go to [Vercel Dashboard](https://vercel.com/account/tokens)
2. Click "Create Token"
3. Give it a name (e.g., "GitHub Actions")
4. Select scope: "Full Account"
5. Click "Create"
6. Copy the token (you won't see it again!)
7. Add to GitHub secrets as `VERCEL_TOKEN`

### 2. Get Vercel Organization and Project IDs

#### Option A: From Vercel Dashboard

1. Go to your project on Vercel
2. Click Settings
3. Scroll down to "Project ID" - copy this value
4. For Organization ID, go to your team/account settings

#### Option B: From Local Development

1. Install Vercel CLI: `npm i -g vercel`
2. Navigate to `apps/frontend/`
3. Run: `vercel link`
4. Follow prompts to link your project
5. Check `.vercel/project.json`:
   ```json
   {
     "orgId": "your-org-id-here",
     "projectId": "your-project-id-here"
   }
   ```
6. Copy these values to GitHub secrets

## How to Generate NextAuth Secret

Run this command in your terminal:

```bash
openssl rand -base64 32
```

Example output: `[REDACTED-ROTATED]`

Use this value for `NEXTAUTH_SECRET`.

## Verifying Your Setup

After adding all secrets, you can verify by:

1. Go to your GitHub repository
2. Navigate to Settings → Secrets and variables → Actions
3. You should see all the secrets listed (values are hidden)
4. Trigger a workflow by pushing to `main` or `develop` branch
5. Check the Actions tab to see if the deployment succeeds

## Troubleshooting

### "Context access might be invalid" warnings

These are TypeScript/linter warnings in the workflow file and can be safely ignored. GitHub Actions will still access the secrets correctly.

### Vercel build fails with "Invalid URL"

This means `NEXT_PUBLIC_API_URL` is not being set correctly. The workflow:

1. Waits for backend deployment to complete
2. Passes environment variables to `vercel build` using `--build-env` flags:
   - `NEXT_PUBLIC_API_URL` from the deployed backend
   - `NEXTAUTH_SECRET` from GitHub Secrets
3. Vercel auto-detects the deployment URL (no `NEXTAUTH_URL` needed!)
4. Next.js uses the build environment variables during the build process

If you see this error, check:

- ✅ Backend deployment completed successfully
- ✅ The backend outputs `api_url` correctly
- ✅ GitHub secret `NEXTAUTH_SECRET` is configured (min 32 characters)
- ✅ The `vercel build` command includes `--build-env` flags in the workflow

### NextAuth errors in production

If you see NextAuth errors:

1. Verify `NEXTAUTH_SECRET` is set and is at least 32 characters
2. Verify `NEXTAUTH_URL_PROD` matches your actual production domain
3. Check browser console for specific error messages

## Security Notes

⚠️ **NEVER commit secrets to your repository**

- All secrets should only exist in:
  - GitHub repository secrets
  - Vercel environment variables (for production)
  - Local `.env.local` files (git-ignored)

- Rotate secrets regularly, especially if:
  - A team member leaves
  - A secret may have been exposed
  - Moving to production

- Use different secrets for production and test environments

## Environment Variables in Vercel (Optional)

The workflow automatically passes environment variables to the build using `--build-env` flags. You **don't need** to configure them in the Vercel Dashboard for deployments, but you can optionally set them for:

1. **Local Development**: Go to Vercel Dashboard → Your Project → Settings → Environment Variables
2. Optionally add:
   - `NEXT_PUBLIC_API_URL` (backend API URL) - **Only needed for local dev**
   - `NEXTAUTH_SECRET` (session encryption key) - **Only needed for local dev**

**Important Notes:**

- ✅ CI/CD deployments use `--build-env` flags (no Vercel Dashboard configuration needed)
- ✅ `NEXTAUTH_URL` is automatically detected by Vercel for all deployments
- ✅ The workflow passes all required variables during the build step

---

**Last Updated**: 2025-11-15
**Related**: [ci-and-deploy.yml](.github/workflows/ci-and-deploy.yml)
