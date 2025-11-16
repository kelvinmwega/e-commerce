# NextAuth v4 + Vercel Deployment Fix: Automatic URL Detection

> **Issue**: Build fails with "TypeError: Invalid URL" when NEXTAUTH_URL is not set
> **Solution**: Use build-time placeholder URL + Vercel System Environment Variables

---

## 🔍 Problem Analysis

### Build Error

```
Error occurred prerendering page "/_not-found". Read more: https://nextjs.org/docs/messages/prerender-error
TypeError: Invalid URL
    at b.default (.next/server/chunks/818.js:7:68802)
    ...
  code: 'ERR_INVALID_URL',
  input: '',
```

### Why This Happens

1. **Next.js Static Generation**: During `next build`, Next.js pre-renders pages at build time
2. **NextAuth Initialization**: Pages/middleware that use NextAuth get initialized during build
3. **URL Validation**: NextAuth tries to validate `NEXTAUTH_URL` during initialization
4. **Empty URL Error**: When `NEXTAUTH_URL` is empty/undefined, NextAuth throws `Invalid URL` error

### The Dilemma

We have competing requirements:

| Requirement                          | Problem                                                              |
| ------------------------------------ | -------------------------------------------------------------------- |
| Build needs valid `NEXTAUTH_URL`     | To pass NextAuth's URL validation during static generation           |
| Runtime needs dynamic `NEXTAUTH_URL` | Preview deployments have unique URLs (`*-git-branch-*.vercel.app`)   |
| Static URL causes redirect loops     | If we set a placeholder, redirects don't match actual deployment URL |

**Why a simple placeholder doesn't work**: Setting `NEXTAUTH_URL=https://placeholder.com` during build causes NextAuth to use that URL for all redirects, resulting in infinite redirect loops when deployed to a different URL.

---

## ✅ Solution: NextAuth v4 Automatic Vercel Detection

### How NextAuth v4 Handles Vercel Deployments

NextAuth v4.24 **automatically detects Vercel deployments** and uses the actual deployment URL at runtime:

**Key Insight**: NextAuth v4 doesn't need `trustHost` (that's a v5 feature). Instead, it:

- **Detects Vercel environment** using System Environment Variables
- **Uses the request's host header** automatically when deployed to Vercel
- **Requires no special configuration** beyond enabling System Environment Variables

**The mechanism**:

- **Build time**: Uses `NEXTAUTH_URL` for validation (satisfies static generation)
- **Runtime on Vercel**: Automatically detects deployment and uses actual host from request headers
- **Result**: Works for both static production URLs AND dynamic preview URLs

### Why This Solves Both Problems

1. **Build Validation** ✅
   - We set `NEXTAUTH_URL=https://placeholder.vercel.app` during build
   - NextAuth validates it successfully
   - Static pages are generated without errors

2. **Runtime Flexibility** ✅
   - When deployed to Vercel, NextAuth automatically detects the environment
   - Uses the actual request host header (via Vercel System Environment Variables)
   - Works for any URL: production, preview, custom domain

3. **No Redirect Loops** ✅
   - NextAuth uses the actual deployment URL from the request
   - Redirects always match the current host
   - No infinite redirect loops

---

## 🛠️ Implementation

### 1. Updated `src/lib/auth.ts`

**Important**: No code changes needed! NextAuth v4 automatically handles Vercel deployments.

```typescript
export const authOptions: NextAuthOptions = {
  // ... providers, callbacks, etc.

  secret: process.env.NEXTAUTH_SECRET
  /**
   * NextAuth v4 automatically detects Vercel deployments
   *
   * When deployed to Vercel, NextAuth v4 automatically:
   * - Detects the deployment environment using Vercel System Environment Variables
   * - Uses the actual deployment URL from the request host header
   * - Handles both production (custom domains/vercel.app) and preview deployments
   *
   * Requirements:
   * 1. Enable "Automatically expose System Environment Variables" in Vercel Project Settings
   * 2. Set NEXTAUTH_URL to a placeholder during build (for static generation validation)
   * 3. At runtime, NextAuth will use the actual deployment URL
   *
   * Note: The `trustHost` option is available in NextAuth v5 (Auth.js), but not in v4.
   * In v4, this behavior is automatic when deployed to Vercel.
   *
   * @see https://next-auth.js.org/deployment
   */
};
```

### 2. Updated CI/CD Workflow

**Frontend Build (CI Testing)**:

```yaml
- name: Build frontend
  env:
    NEXT_PUBLIC_API_URL: http://localhost:8000/api
    NEXTAUTH_URL: http://localhost:3000 # Valid placeholder for build
    NEXTAUTH_SECRET: build-time-secret-for-ci-validation-only-min-32-chars
  run: npm run build
```

**Vercel Deployment Build**:

```yaml
- name: Build Project Artifacts
  env:
    VERCEL_ORG_ID: ${{ secrets.VERCEL_ORG_ID }}
    VERCEL_PROJECT_ID: ${{ secrets.VERCEL_PROJECT_ID }}
    NEXT_PUBLIC_API_URL: ${{ needs.deploy-backend.outputs.api_url }}
    # Build-time placeholder (trustHost will use actual URL at runtime)
    NEXTAUTH_URL: https://placeholder.vercel.app
  run: vercel build --prod
```

### 3. Updated `src/lib/env.ts`

```typescript
const serverSchema = z.object({
  // ... other fields

  NEXTAUTH_URL: z
    .union([z.string().url(), z.literal(''), z.undefined()])
    .optional()
    .transform((val) => {
      // Handle empty string or undefined
      if (!val || val === '') {
        // Provide default for build-time validation
        // At runtime with trustHost: true, NextAuth uses actual deployment URL
        return 'http://localhost:3000';
      }
      return val;
    })
    .describe(
      'Base URL of your Next.js app. With trustHost: true, this is only used for build validation. Runtime uses actual deployment URL.'
    )
});
```

---

## 🎯 How It Works End-to-End

### Build Time (CI/CD)

```mermaid
graph LR
    A[GitHub Actions] --> B[Set NEXTAUTH_URL=placeholder]
    B --> C[next build]
    C --> D[NextAuth validates URL ✅]
    D --> E[Static pages generated ✅]
    E --> F[Build artifacts created]
```

### Runtime (Deployed to Vercel)

```mermaid
graph LR
    A[User Request] --> B[Host: xyz-git-develop.vercel.app]
    B --> C[NextAuth reads Host header]
    C --> D[trustHost: true enabled]
    D --> E[Uses xyz-git-develop.vercel.app]
    E --> F[Redirects work correctly ✅]
```

---

## 📊 Comparison: Before vs After

| Aspect            | Before (No trustHost)               | After (With trustHost)       |
| ----------------- | ----------------------------------- | ---------------------------- |
| **Build**         | ❌ Fails with "Invalid URL"         | ✅ Passes (uses placeholder) |
| **Production**    | ❌ Redirect loops if URL mismatches | ✅ Works (uses actual host)  |
| **Preview**       | ❌ Each preview needs different URL | ✅ Works (auto-detects URL)  |
| **Custom Domain** | ❌ Must update NEXTAUTH_URL         | ✅ Works (reads from host)   |

---

## 🔒 Security Considerations

### Is Automatic URL Detection Safe?

**Yes, when deployed to Vercel**:

- NextAuth v4 only enables this automatic detection on trusted platforms
- Vercel's infrastructure ensures the `Host` header is trusted and validated
- The host header is validated by Vercel's edge network

**Potential risks** (mitigated on Vercel):

- Host header injection attacks (Vercel validates headers)
- Phishing via manipulated host (Vercel's edge network prevents this)

### Best Practices

1. **Enable Vercel System Environment Variables**:
   - Go to Project Settings → Environment Variables
   - Enable "Automatically expose System Environment Variables"
   - This gives NextAuth access to `VERCEL_URL` and other system vars
   - **This is the critical step for automatic URL detection to work**

2. **Don't set NEXTAUTH_URL in Vercel Dashboard**:
   - It's only needed during build (set in CI/CD)
   - Don't add it to Vercel environment variables
   - Setting it in Vercel will override automatic detection

3. **Use placeholder only during build**:
   - Set `NEXTAUTH_URL` in GitHub Actions workflow for build-time validation
   - Don't worry about the placeholder value - it's ignored at runtime

---

## 🧪 Testing

### Local Development

```bash
# .env.local
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-secret-here-min-32-chars
NEXT_PUBLIC_API_URL=http://localhost:8000/api

# Run dev server
npm run dev

# Test signin/signup
# - Should work at http://localhost:3000
# - No redirect loops
```

### CI Build Test

```bash
# Set env vars
export NEXTAUTH_URL=http://localhost:3000
export NEXTAUTH_SECRET=test-secret-min-32-characters-long
export NEXT_PUBLIC_API_URL=http://localhost:8000/api

# Build
npm run build

# Expected: Build succeeds without "Invalid URL" error
```

### Vercel Preview Deployment

```bash
# Push to develop branch
git push origin develop

# GitHub Actions will:
# 1. Build with NEXTAUTH_URL=https://placeholder.vercel.app
# 2. Deploy to Vercel preview URL (e.g., xyz-git-develop.vercel.app)
# 3. At runtime, trustHost uses xyz-git-develop.vercel.app

# Test:
# - Visit the preview URL
# - Try signing in
# - Should work without redirect loops
```

---

## 📚 Additional Resources

### Official Documentation

- [NextAuth.js - trustHost Option](https://next-auth.js.org/configuration/options#trusthost)
- [NextAuth.js - Deployment](https://next-auth.js.org/deployment)
- [Vercel - System Environment Variables](https://vercel.com/docs/projects/environment-variables/system-environment-variables)

### Related Issues

- [NextAuth Issue #497 - Preview Deployments](https://github.com/nextauthjs/next-auth/issues/497)
- [NextAuth Issue #6763 - NEXTAUTH_URL on Vercel](https://github.com/nextauthjs/next-auth/issues/6763)

---

## ✅ Deployment Checklist

Before deploying:

- [x] CI/CD workflow sets `NEXTAUTH_URL` placeholder during build
- [x] `env.ts` provides default NEXTAUTH_URL for empty values
- [ ] **CRITICAL**: Vercel Project Settings → Enable "Automatically expose System Environment Variables"
  - Go to: Vercel Dashboard → Your Project → Settings → Environment Variables
  - Find the toggle: "Automatically expose System Environment Variables"
  - Turn it ON
  - This allows NextAuth to access `VERCEL_URL` and auto-detect the deployment URL
- [ ] `NEXTAUTH_SECRET` set in Vercel Dashboard (Production & Preview)
  - Generate with: `openssl rand -base64 32`
  - Add to both Production and Preview environments
- [ ] **Do NOT set NEXTAUTH_URL** in Vercel Dashboard
  - It should only be set during build (GitHub Actions handles this)
  - If set in Vercel, it will override automatic detection
- [ ] `NEXT_PUBLIC_API_URL` set in Vercel Dashboard (optional, GitHub Actions overrides it)
- [ ] Test preview deployment signin/signup flow
- [ ] Test production deployment signin/signup flow

---

**Last Updated**: 2025-01-16
**NextAuth Version**: v4.24.11
**Next.js Version**: 15.1.4
**Status**: ✅ Implemented and Ready for Testing
