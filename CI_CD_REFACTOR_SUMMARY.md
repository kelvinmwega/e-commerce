# CI/CD Pipeline Refactor - Summary

> **Completed**: 2025-01-16
> **Issue**: Max redirects on signin/signup pages in Vercel deployment
> **Root Cause**: Static `NEXTAUTH_URL` set during build causing conflicts with actual deployment URL

---

## 🎯 Problem Statement

### Before Refactor

The CI/CD pipeline was setting `NEXTAUTH_URL` to a static value during the build process:

```yaml
# ❌ WRONG - Caused infinite redirects
env:
  NEXTAUTH_URL: https://e-commerce-frontend-sandy-sigma.vercel.app
  NEXTAUTH_SECRET: ${{ secrets.NEXTAUTH_SECRET }}
```

**Issues**:

1. Preview deployments get unique URLs (e.g., `*-git-develop-*.vercel.app`)
2. Static URL doesn't match actual deployment URL → redirect loop
3. NextAuth v4.24+ can auto-detect URLs when `NEXTAUTH_URL` is not set
4. Environment variables were mixed between GitHub Actions and Vercel

---

## ✅ Solution Implemented

### 1. Updated CI/CD Workflow (`.github/workflows/ci-and-deploy.yml`)

**Key Changes**:

#### Frontend Build Step (Line 225-233)

```yaml
# For CI testing only - minimal values
env:
  NEXT_PUBLIC_API_URL: http://localhost:8000/api
  NEXTAUTH_SECRET: build-time-secret-for-ci-validation-only-min-32-chars
# NEXTAUTH_URL: Not set - will be auto-detected
```

#### Vercel Deployment Build Step (Line 534-562)

```yaml
# ✅ CORRECT - Let Vercel handle environment variables
- name: Pull Vercel Environment Information
  run: vercel pull --yes --environment=production # or preview

- name: Build Project Artifacts
  env:
    # Only override API URL (public var, safe to set)
    NEXT_PUBLIC_API_URL: ${{ needs.deploy-backend.outputs.api_url }}
    # NEXTAUTH_SECRET: Comes from Vercel (via vercel pull)
    # NEXTAUTH_URL: Not set - auto-detected at runtime
  run: vercel build --prod
```

**Benefits**:

- `vercel pull` downloads environment variables from Vercel project
- `NEXTAUTH_SECRET` is securely managed in Vercel Dashboard
- `NEXTAUTH_URL` is auto-detected for each deployment
- Only `NEXT_PUBLIC_API_URL` is overridden (to use backend from same workflow)

### 2. Updated Environment Validation (`apps/frontend/src/lib/env.ts`)

**Changes**:

- Made `NEXTAUTH_SECRET` **required** (was optional)
- Kept `NEXTAUTH_URL` **optional** with auto-detection support
- Added helpful error messages for missing secrets
- Improved logging for development mode

**Before**:

```typescript
NEXTAUTH_SECRET: z.string().min(32).optional();
NEXTAUTH_URL: z.union([z.string().url(), z.literal(''), z.undefined()]).optional();
```

**After**:

```typescript
NEXTAUTH_SECRET: z.string()
  .min(32, 'NEXTAUTH_SECRET must be at least 32 characters for security')
  .describe('Secret for encrypting JWT tokens and session cookies');

NEXTAUTH_URL: z.union([z.string().url(), z.literal(''), z.undefined()])
  .optional()
  .transform((val) => {
    // Allow empty string or undefined (NextAuth will auto-detect in production)
    if (!val || val === '') return undefined;
    return val;
  })
  .describe('Base URL of your Next.js app (optional - auto-detected on Vercel)');
```

### 3. Created Comprehensive Documentation

**New Files**:

1. **`VERCEL_DEPLOYMENT_GUIDE.md`** (root directory)
   - Step-by-step Vercel project setup
   - Environment variables configuration guide
   - GitHub Secrets setup instructions
   - Troubleshooting common issues
   - Best practices and security recommendations

2. **Updated `apps/frontend/.env.example`**
   - Added Vercel deployment notes
   - Clarified that `NEXTAUTH_URL` is optional
   - Referenced the deployment guide

---

## 🚀 Deployment Flow (After Refactor)

### Automatic Deployment via GitHub Actions

```mermaid
graph TD
    A[Push to main/develop] --> B[Build & Test]
    B --> C[Deploy Backend to AWS]
    C --> D[Get Backend API URL]
    D --> E[Pull Vercel Env Vars]
    E --> F[Build Frontend with API URL]
    F --> G[Deploy to Vercel]
    G --> H{Environment}
    H -->|main| I[Production]
    H -->|develop| J[Preview]
    I --> K[NextAuth Auto-detects URL]
    J --> K
```

**Environment Variable Sources**:

| Variable              | Source         | Set Where                   |
| --------------------- | -------------- | --------------------------- |
| `NEXTAUTH_SECRET`     | Vercel Project | Vercel Dashboard            |
| `NEXT_PUBLIC_API_URL` | GitHub Actions | Overridden during build     |
| `NEXTAUTH_URL`        | Auto-detected  | Not set (runtime detection) |

---

## 📋 Action Items for Deployment

### One-Time Setup in Vercel Dashboard

1. **Navigate to Project Settings** → **Environment Variables**

2. **Add `NEXTAUTH_SECRET`**:

   ```bash
   # Generate a secure secret
   openssl rand -base64 32
   ```

   - Add to Vercel with environments: **Production** ✓ **Preview** ✓

3. **Add `NEXT_PUBLIC_API_URL`** (Optional - will be overridden by GitHub Actions):
   - Production: Your production backend URL
   - Preview: Your test/staging backend URL

4. **DO NOT add `NEXTAUTH_URL`** for Preview deployments (auto-detected)
   - Optionally add for Production if using custom domain

### Verify GitHub Secrets

Ensure these are set in **GitHub Repository → Settings → Secrets**:

- ✅ `VERCEL_TOKEN` - Vercel API token
- ✅ `VERCEL_ORG_ID` - From `.vercel/project.json`
- ✅ `VERCEL_PROJECT_ID` - From `.vercel/project.json`
- ✅ `AWS_ACCESS_KEY_ID` - For backend deployment
- ✅ `AWS_SECRET_ACCESS_KEY` - For backend deployment
- ✅ Other backend secrets (MongoDB, JWT, etc.)

---

## 🧪 Testing Checklist

Before deploying to production:

- [ ] Type checking passes: `npm run type-check` ✅ (Verified)
- [ ] Linting passes: `npm run lint`
- [ ] Frontend builds locally: `cd apps/frontend && npm run build`
- [ ] Vercel environment variables are configured
- [ ] GitHub secrets are set
- [ ] Backend is deployed and accessible
- [ ] Test signin/signup flow in preview deployment
- [ ] Verify no redirect loops

---

## 🔧 Troubleshooting

### If You Still Get Max Redirects

1. **Check Vercel Environment Variables**:

   ```bash
   vercel env ls
   ```

   - Ensure `NEXTAUTH_URL` is NOT set for Preview environment
   - For Production, ensure it matches your actual domain

2. **Clear Browser Cookies**:
   - Infinite redirects can be cached
   - Clear cookies for your domain

3. **Verify NEXTAUTH_SECRET**:
   - Must be set in Vercel Dashboard
   - Must be at least 32 characters

4. **Check Deployment Logs**:
   - Vercel Dashboard → Deployments → View Logs
   - Look for NextAuth errors

### If Build Fails

1. **Environment Variable Validation**:

   ```
   ❌ Invalid server environment variables:
   NEXTAUTH_SECRET: Required
   ```

   **Fix**: Add `NEXTAUTH_SECRET` to Vercel Dashboard

2. **Module Not Found**:
   - Ensure `shared-types` is built
   - Clear Vercel cache and redeploy

---

## 📚 References

- **NextAuth.js**: Auto-detects deployment URL in production when `NEXTAUTH_URL` is not set
- **Vercel Environment Variables**: Injected at runtime, not baked into build
- **GitHub Actions**: Should only override public build-time variables

---

## ✨ Benefits of This Refactor

1. **No More Redirect Loops**: NextAuth auto-detects the correct URL
2. **Better Security**: Secrets managed in Vercel, not GitHub Actions logs
3. **Environment Parity**: Preview and production work identically
4. **Simplified Configuration**: Less manual URL management
5. **Clearer Documentation**: Comprehensive guides for setup and troubleshooting

---

## 🎓 Key Learnings

### NextAuth Best Practices

- `NEXTAUTH_URL` is **optional** in production (v4.24+)
- Auto-detection works for most platforms (Vercel, Netlify, AWS Amplify)
- Only set `NEXTAUTH_URL` explicitly if:
  - Using a custom domain
  - Running behind a reverse proxy
  - Experiencing redirect issues

### Vercel + GitHub Actions Integration

- Use `vercel pull` to download environment variables
- Use `vercel build` to build with those variables
- Use `vercel deploy --prebuilt` to deploy the build
- Override only **public** build-time variables (`NEXT_PUBLIC_*`)

### Environment Variable Management

- **Secrets**: Store in Vercel Dashboard (encrypted)
- **Public vars**: Can override in GitHub Actions
- **Runtime vars**: Injected by Vercel at runtime
- **Build vars**: Baked into the build (use sparingly)

---

## 📞 Support

**Questions or Issues?**

- Review `VERCEL_DEPLOYMENT_GUIDE.md`
- Check GitHub Actions logs
- Check Vercel deployment logs
- Contact: kmwega@thrivy.co.ke

---

**Refactored by**: Claude Code with Sequential Thinking
**Date**: 2025-01-16
**Status**: ✅ Complete - Ready for deployment
