# Vercel Deployment Guide

> **Complete guide for deploying the Car Parts E-Commerce frontend to Vercel with GitHub Actions integration**

---

## 📋 Table of Contents

1. [Prerequisites](#prerequisites)
2. [Vercel Project Setup](#vercel-project-setup)
3. [Environment Variables Configuration](#environment-variables-configuration)
4. [GitHub Secrets Setup](#github-secrets-setup)
5. [Deployment Process](#deployment-process)
6. [Troubleshooting](#troubleshooting)
7. [Best Practices](#best-practices)

---

## Prerequisites

Before you begin, ensure you have:

- ✅ A Vercel account ([sign up here](https://vercel.com/signup))
- ✅ A GitHub repository with your frontend code
- ✅ Backend API deployed and accessible
- ✅ Admin access to your GitHub repository (for setting secrets)

---

## Vercel Project Setup

### 1. Create a New Vercel Project

1. **Log in to Vercel Dashboard**
   - Go to [vercel.com/dashboard](https://vercel.com/dashboard)

2. **Import Git Repository**
   - Click "Add New..." → "Project"
   - Select your GitHub repository
   - **Important**: Select `apps/frontend` as the root directory
   - Framework Preset: Next.js (auto-detected)
   - Build Command: `npm run build` (auto-detected)
   - Output Directory: `.next` (auto-detected)

3. **Don't Deploy Yet**
   - Click "Configure Project" to set environment variables first
   - Or skip deployment and configure env vars in project settings

### 2. Get Vercel Project IDs

You'll need these IDs for GitHub Actions integration:

```bash
# Install Vercel CLI globally
npm install -g vercel@latest

# Log in to Vercel
vercel login

# Link your local project to Vercel (run in apps/frontend/)
cd apps/frontend
vercel link

# This will create .vercel/project.json with your IDs
```

**Extract the IDs**:

- Open `.vercel/project.json`
- Copy `orgId` (Vercel Organization ID)
- Copy `projectId` (Vercel Project ID)

**Note**: The `.vercel/` directory is git-ignored. You'll use these IDs in GitHub Secrets.

---

## Environment Variables Configuration

### Required Environment Variables

Configure these in **Vercel Dashboard** → **Project Settings** → **Environment Variables**:

| Variable              | Environment           | Value                                       | Description                              |
| --------------------- | --------------------- | ------------------------------------------- | ---------------------------------------- |
| `NEXTAUTH_SECRET`     | Production, Preview   | _Generate with `openssl rand -base64 32`_   | **REQUIRED** - Secret for JWT encryption |
| `NEXT_PUBLIC_API_URL` | Production            | `https://your-api-gateway-url.com/prod/api` | Backend API URL for production           |
| `NEXT_PUBLIC_API_URL` | Preview               | `https://your-api-gateway-url.com/test/api` | Backend API URL for preview/staging      |
| `NEXTAUTH_URL`        | Production (optional) | `https://your-custom-domain.com`            | **OPTIONAL** - Auto-detected if not set  |

### How to Add Environment Variables

1. **Navigate to Project Settings**
   - Go to Vercel Dashboard → Your Project → Settings → Environment Variables

2. **Add NEXTAUTH_SECRET**

   ```bash
   # Generate a secure secret (run locally)
   openssl rand -base64 32
   ```

   - Click "Add New"
   - Name: `NEXTAUTH_SECRET`
   - Value: _Paste the generated secret_
   - Environments: Check **Production** and **Preview**
   - Click "Save"

3. **Add NEXT_PUBLIC_API_URL (Production)**
   - Name: `NEXT_PUBLIC_API_URL`
   - Value: `https://your-backend-api.com/api`
   - Environments: Check **Production** only
   - Click "Save"

4. **Add NEXT_PUBLIC_API_URL (Preview)**
   - Name: `NEXT_PUBLIC_API_URL`
   - Value: `https://your-backend-api-test.com/api`
   - Environments: Check **Preview** only
   - Click "Save"

5. **(Optional) Add NEXTAUTH_URL for Production**
   - Only needed if you have a custom domain
   - Name: `NEXTAUTH_URL`
   - Value: `https://your-custom-domain.com`
   - Environments: Check **Production** only
   - Click "Save"

### Important Notes

- **NEXTAUTH_URL for Preview**: DO NOT set this. NextAuth will auto-detect the Vercel deployment URL.
- **NEXTAUTH_SECRET**: Use the same secret for all environments OR use different secrets for better security isolation.
- **NEXT_PUBLIC_API_URL**: Will be overridden by GitHub Actions to use the backend deployed in the same workflow.

---

## GitHub Secrets Setup

### Required GitHub Secrets

Configure these in your GitHub repository:

| Secret Name         | Value            | How to Get                                        |
| ------------------- | ---------------- | ------------------------------------------------- |
| `VERCEL_TOKEN`      | Vercel API Token | [Create token](https://vercel.com/account/tokens) |
| `VERCEL_ORG_ID`     | Organization ID  | From `.vercel/project.json` → `orgId`             |
| `VERCEL_PROJECT_ID` | Project ID       | From `.vercel/project.json` → `projectId`         |

### How to Add GitHub Secrets

1. **Create Vercel Access Token**
   - Go to [Vercel Account Settings → Tokens](https://vercel.com/account/tokens)
   - Click "Create Token"
   - Name: `GitHub Actions`
   - Scope: Full Account
   - Expiration: No Expiration (or set as needed)
   - Copy the token (you'll only see it once!)

2. **Add Secrets to GitHub**
   - Go to GitHub Repository → Settings → Secrets and variables → Actions
   - Click "New repository secret"

3. **Add Each Secret**:

   **VERCEL_TOKEN**:
   - Name: `VERCEL_TOKEN`
   - Secret: _Paste the Vercel access token_
   - Click "Add secret"

   **VERCEL_ORG_ID**:
   - Name: `VERCEL_ORG_ID`
   - Secret: _Paste the `orgId` from `.vercel/project.json`_
   - Click "Add secret"

   **VERCEL_PROJECT_ID**:
   - Name: `VERCEL_PROJECT_ID`
   - Secret: _Paste the `projectId` from `.vercel/project.json`_
   - Click "Add secret"

---

## Deployment Process

### Automatic Deployment via GitHub Actions

The CI/CD workflow automatically deploys when you push to `main` or `develop` branches.

**Workflow Stages**:

```mermaid
graph LR
    A[Push to main/develop] --> B[Build Shared Types]
    B --> C[Test Backend]
    B --> D[Test Frontend]
    C --> E[Deploy Backend]
    D --> E
    E --> F[Deploy Frontend]
    F --> G{Environment}
    G -->|main| H[Production]
    G -->|develop| I[Preview]
```

**Deployment Flow**:

1. **Backend Deployment**:
   - Deploys to AWS via Terraform
   - Outputs `api_url` (e.g., `https://api.execute-api.us-east-1.amazonaws.com/test`)

2. **Frontend Deployment**:
   - Downloads environment variables from Vercel (`vercel pull`)
   - Overrides `NEXT_PUBLIC_API_URL` with backend URL from step 1
   - Builds the frontend (`vercel build --prod` or `vercel build`)
   - Deploys to Vercel (`vercel deploy --prebuilt --prod` or `vercel deploy --prebuilt`)

3. **Environment Detection**:
   - **main branch** → Production deployment
   - **develop branch** → Preview deployment

### Manual Deployment (Emergency)

If GitHub Actions fails, you can deploy manually:

```bash
# 1. Navigate to frontend directory
cd apps/frontend

# 2. Set environment variables locally
export VERCEL_ORG_ID="your-org-id"
export VERCEL_PROJECT_ID="your-project-id"
export VERCEL_TOKEN="your-vercel-token"
export NEXT_PUBLIC_API_URL="https://your-backend-api.com/api"

# 3. Pull Vercel environment (downloads NEXTAUTH_SECRET, etc.)
vercel pull --yes --environment=production

# 4. Build the project
vercel build --prod

# 5. Deploy to production
vercel deploy --prebuilt --prod

# OR for preview
vercel pull --yes --environment=preview
vercel build
vercel deploy --prebuilt
```

---

## Troubleshooting

### Issue: "Max Redirects" on Signin/Signup Pages

**Symptoms**:

- Infinite redirect loop on `/signin` or `/signup`
- Browser shows "ERR_TOO_MANY_REDIRECTS"

**Root Cause**:

- Static `NEXTAUTH_URL` doesn't match the actual deployment URL
- Missing `trustHost: true` in NextAuth configuration

**Solution**:

1. **Ensure `trustHost: true` is set** in `src/lib/auth.ts` (already configured)
2. **Do NOT set NEXTAUTH_URL in Vercel** - it's only needed during build
3. **Enable System Environment Variables** in Vercel Project Settings
4. **Redeploy** the application

The `trustHost: true` setting tells NextAuth to use the request's host header instead of a static NEXTAUTH_URL, which automatically handles:

- Production deployments (custom domains or vercel.app)
- Preview deployments (dynamic Vercel URLs like `*-git-branch-*.vercel.app`)

### Issue: Build Fails with "TypeError: Invalid URL"

**Symptoms**:

- Build fails during "Generating static pages" phase
- Error: `TypeError: Invalid URL` with `input: ''`

**Root Cause**:

- NextAuth requires NEXTAUTH_URL during build for static page generation
- But at runtime, we need it to be dynamic (for Vercel previews)

**Solution** (already implemented):

1. **Set NEXTAUTH_URL during build** to a valid placeholder (e.g., `http://localhost:3000`)
2. **Use `trustHost: true`** in authOptions (configured in `src/lib/auth.ts`)
3. At runtime, `trustHost` overrides the placeholder with the actual deployment URL

This approach satisfies both requirements:

- ✅ Build validation passes (has a valid URL)
- ✅ Runtime works correctly (uses actual deployment URL)

### Issue: "NEXTAUTH_SECRET must be at least 32 characters"

**Symptoms**:

- Build fails with validation error
- Application crashes on startup

**Solution**:

1. Generate a secure secret:
   ```bash
   openssl rand -base64 32
   ```
2. Add it to Vercel Dashboard → Environment Variables
3. Redeploy

### Issue: API Calls Return 404 or CORS Errors

**Symptoms**:

- Products don't load
- Network tab shows 404 or CORS errors

**Root Cause**:

- `NEXT_PUBLIC_API_URL` is incorrect or missing

**Solution**:

1. Verify backend is deployed and accessible
2. Check `NEXT_PUBLIC_API_URL` in Vercel Dashboard
3. Ensure URL ends with `/api` (e.g., `https://example.com/test/api`)
4. Verify backend CORS allows your Vercel domain

### Issue: Environment Variables Not Updating

**Symptoms**:

- Changed env vars in Vercel Dashboard but app still uses old values

**Solution**:

1. Environment variables are cached during build
2. **Redeploy** the application:

   ```bash
   # Via GitHub Actions
   git commit --allow-empty -m "Trigger redeploy"
   git push

   # Or via Vercel Dashboard
   # Go to Deployments → ⋯ → Redeploy
   ```

### Issue: Build Fails with "Module not found"

**Symptoms**:

- Build fails with import errors

**Solution**:

1. Ensure `shared-types` package is built:
   ```bash
   npm run build -w packages/shared-types
   ```
2. Check `package.json` dependencies are correct
3. Clear Vercel cache and redeploy

---

## Best Practices

### Security

1. **Never Commit Secrets**
   - Keep `.env.local` git-ignored
   - Use Vercel Dashboard for production secrets
   - Use GitHub Secrets for CI/CD tokens

2. **Use Different Secrets Per Environment**
   - Production: Unique `NEXTAUTH_SECRET`
   - Preview: Different `NEXTAUTH_SECRET`
   - This limits blast radius if one is compromised

3. **Rotate Secrets Regularly**
   - Rotate `NEXTAUTH_SECRET` every 90 days
   - Rotate `VERCEL_TOKEN` if compromised

### Performance

1. **Use Environment-Specific API URLs**
   - Production frontend → Production backend
   - Preview frontend → Test/staging backend

2. **Enable Vercel Edge Network**
   - Static assets are automatically CDN-cached
   - API routes benefit from Edge Functions (if needed)

3. **Monitor Build Times**
   - Keep build under 5 minutes for faster deployments
   - Use caching strategies in GitHub Actions

### Deployment

1. **Use Preview Deployments for Testing**
   - Every `develop` branch push creates a preview
   - Test thoroughly before merging to `main`

2. **Monitor Deployments**
   - Check Vercel Dashboard → Deployments for status
   - Review build logs for errors

3. **Set Up Custom Domain (Production)**
   - Vercel Dashboard → Domains → Add Domain
   - Update `NEXTAUTH_URL` to match custom domain

---

## Deployment Checklist

Before pushing to production:

- [ ] Backend API is deployed and accessible
- [ ] `NEXTAUTH_SECRET` is set in Vercel (32+ characters)
- [ ] `NEXT_PUBLIC_API_URL` is set for Production and Preview
- [ ] GitHub Secrets are configured (`VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`)
- [ ] Local build succeeds (`npm run build`)
- [ ] Environment validation passes (check `src/lib/env.ts`)
- [ ] Backend CORS allows Vercel domain
- [ ] Custom domain is configured (if using)
- [ ] SSL certificate is active (Vercel auto-provisions)

---

## Additional Resources

- [Vercel Documentation](https://vercel.com/docs)
- [NextAuth.js Deployment Guide](https://next-auth.js.org/deployment)
- [Next.js Environment Variables](https://nextjs.org/docs/basic-features/environment-variables)
- [GitHub Actions Secrets](https://docs.github.com/en/actions/security-guides/encrypted-secrets)

---

## Support

**Issues?**

- Check [Vercel Status](https://www.vercel-status.com/)
- Review [GitHub Actions logs](https://github.com/your-repo/actions)
- Contact support: kmwega@thrivy.co.ke

---

**Last Updated**: 2025-01-16
**Vercel CLI Version**: Latest
**Next.js Version**: 15.1.4
