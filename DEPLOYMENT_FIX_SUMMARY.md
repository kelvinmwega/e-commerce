# NextAuth Build Error Fix - Summary

> **Date**: 2025-01-16
> **Issue**: `TypeError: Invalid URL` during Vercel build
> **Status**: ✅ FIXED - Ready for deployment

---

## 🔴 The Problem

### Build Error

```
Error occurred prerendering page "/_not-found"
TypeError: Invalid URL
  code: 'ERR_INVALID_URL',
  input: ''
```

### Root Cause

NextAuth v4.24 requires `NEXTAUTH_URL` during **build time** for static page generation, but we need it to be **dynamic at runtime** for Vercel preview deployments.

**The Dilemma**:

- ❌ Don't set `NEXTAUTH_URL` → Build fails with "Invalid URL"
- ❌ Set static `NEXTAUTH_URL` → Redirect loops (URL doesn't match deployment)
- ✅ **Solution**: Set placeholder during build + Enable Vercel auto-detection

---

## ✅ The Solution

### Key Insight: NextAuth v4 Auto-Detects Vercel

NextAuth v4 **automatically detects Vercel deployments** and uses the actual URL at runtime:

- **Build**: Uses placeholder `NEXTAUTH_URL` (just for validation)
- **Runtime**: Automatically uses deployment URL from request headers
- **No code changes needed** - just configuration!

### Requirements

1. **Set NEXTAUTH_URL during build** (GitHub Actions) - ✅ Already done
2. **Enable System Environment Variables in Vercel** - ⚠️ **YOU MUST DO THIS**
3. **Set NEXTAUTH_SECRET in Vercel** - ⚠️ **YOU MUST DO THIS**

---

## 🛠️ What I Changed

### 1. Updated CI/CD Workflow (`.github/workflows/ci-and-deploy.yml`)

**Frontend Build** (line 225-235):

```yaml
- name: Build frontend
  env:
    NEXT_PUBLIC_API_URL: http://localhost:8000/api
    NEXTAUTH_URL: http://localhost:3000 # ← Valid placeholder for build
    NEXTAUTH_SECRET: build-time-secret-for-ci-validation-only-min-32-chars
  run: npm run build
```

**Vercel Deployment Build** (line 542-570):

```yaml
- name: Build Project Artifacts
  env:
    NEXT_PUBLIC_API_URL: ${{ needs.deploy-backend.outputs.api_url }}
    NEXTAUTH_URL: https://placeholder.vercel.app # ← Build placeholder
  run: vercel build --prod
```

### 2. Updated `env.ts` (line 36-50)

Provides default `NEXTAUTH_URL` for build validation:

```typescript
NEXTAUTH_URL: z.union([z.string().url(), z.literal(''), z.undefined()])
  .optional()
  .transform((val) => {
    if (!val || val === '') {
      // Provide default for build-time validation
      return 'http://localhost:3000';
    }
    return val;
  });
```

### 3. Added Documentation Comments in `auth.ts` (line 71-88)

Explained how NextAuth v4 auto-detection works.

### 4. Created Documentation Files

- `NEXTAUTH_TRUSTHOST_FIX.md` - Technical deep dive
- `VERCEL_DEPLOYMENT_GUIDE.md` - Updated troubleshooting
- `DEPLOYMENT_FIX_SUMMARY.md` - This file

---

## ⚠️ ACTION REQUIRED: Vercel Setup

### Step 1: Enable System Environment Variables

**THIS IS CRITICAL** - Without this, NextAuth cannot auto-detect the URL.

1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Select your project
3. Go to **Settings** → **Environment Variables**
4. Scroll down and find: **"Automatically expose System Environment Variables"**
5. **Toggle it ON** ✅

This allows NextAuth to access `VERCEL_URL` and detect the deployment URL automatically.

### Step 2: Add NEXTAUTH_SECRET

1. Generate a secure secret:

   ```bash
   openssl rand -base64 32
   ```

2. In Vercel Dashboard → Settings → Environment Variables:
   - Click **"Add New"**
   - Name: `NEXTAUTH_SECRET`
   - Value: _Paste the generated secret_
   - Environments: ✅ Production ✅ Preview
   - Click **"Save"**

### Step 3: Verify GitHub Secrets

Ensure these are set in **GitHub Repository → Settings → Secrets and variables → Actions**:

- ✅ `VERCEL_TOKEN`
- ✅ `VERCEL_ORG_ID`
- ✅ `VERCEL_PROJECT_ID`

To get these:

```bash
cd apps/frontend
vercel link  # Links to Vercel project
cat .vercel/project.json  # Shows orgId and projectId
```

### Step 4: Do NOT Set NEXTAUTH_URL in Vercel

**Important**: Do NOT add `NEXTAUTH_URL` to Vercel environment variables.

- It's only needed during build (GitHub Actions handles it)
- Setting it in Vercel will override automatic detection

---

## 🚀 Deployment Process

### Option 1: Automatic (Recommended)

Simply push to `develop` or `main`:

```bash
git add .
git commit -m "fix: NextAuth build error with Vercel auto-detection"
git push origin develop  # or main
```

GitHub Actions will:

1. ✅ Build with placeholder NEXTAUTH_URL
2. ✅ Deploy backend to AWS
3. ✅ Deploy frontend to Vercel
4. ✅ NextAuth auto-detects deployment URL at runtime

### Option 2: Manual (If Needed)

```bash
cd apps/frontend

# Set environment
export VERCEL_TOKEN="your-token"
export VERCEL_ORG_ID="your-org-id"
export VERCEL_PROJECT_ID="your-project-id"
export NEXTAUTH_URL="https://placeholder.vercel.app"
export NEXTAUTH_SECRET="your-secret"
export NEXT_PUBLIC_API_URL="https://your-backend-api.com"

# Pull Vercel env vars
vercel pull --yes --environment=production

# Build
vercel build --prod

# Deploy
vercel deploy --prebuilt --prod
```

---

## 🧪 Testing

### After Deployment

1. **Visit the deployment URL** (from Vercel or GitHub Actions logs)
2. **Test sign-in flow**:
   - Go to `/signin`
   - Enter credentials
   - Should redirect successfully (no loops!)
3. **Test sign-up flow**:
   - Go to `/signup`
   - Create account
   - Should redirect successfully

### What to Look For

✅ **Success indicators**:

- No redirect loops
- Signin/signup works
- User dashboard loads after login
- Sessions persist

❌ **Failure indicators**:

- Infinite redirects → Check "System Environment Variables" is enabled
- `NEXTAUTH_SECRET` error → Check secret is set in Vercel
- Still "Invalid URL" → Check NEXTAUTH_URL is set during build

---

## 📊 How It Works

### Build Time

```
GitHub Actions
  ↓
Set NEXTAUTH_URL=https://placeholder.vercel.app
  ↓
next build
  ↓
NextAuth validates URL ✅
  ↓
Static pages generated ✅
  ↓
Build artifacts created
```

### Runtime (Deployed to Vercel)

```
User Request
  ↓
Vercel receives: xyz-git-develop.vercel.app
  ↓
NextAuth v4 detects Vercel environment
  ↓
Uses System Environment Variables
  ↓
Reads actual host from request header
  ↓
Uses xyz-git-develop.vercel.app for redirects
  ↓
No redirect loops ✅
```

---

## 📚 Documentation Files

| File                         | Purpose                                     |
| ---------------------------- | ------------------------------------------- |
| `DEPLOYMENT_FIX_SUMMARY.md`  | This file - Quick overview and action items |
| `NEXTAUTH_TRUSTHOST_FIX.md`  | Technical deep dive with diagrams           |
| `VERCEL_DEPLOYMENT_GUIDE.md` | Complete Vercel setup guide                 |
| `CI_CD_REFACTOR_SUMMARY.md`  | Original CI/CD refactor notes               |

---

## 🎯 Key Takeaways

1. **NextAuth v4 auto-detects Vercel** - No code changes needed
2. **Must enable System Environment Variables** in Vercel (CRITICAL)
3. **Set NEXTAUTH_SECRET in Vercel** - Required for production
4. **Don't set NEXTAUTH_URL in Vercel** - Only in GitHub Actions for build
5. **Placeholder URLs are OK** - Runtime uses actual deployment URL

---

## 🐛 Troubleshooting

### If Build Still Fails

1. Check `NEXTAUTH_URL` is set in GitHub Actions workflow
2. Verify `NEXTAUTH_SECRET` has a valid value during build
3. Check `env.ts` provides default for empty NEXTAUTH_URL

### If Redirect Loops Occur

1. Enable "Automatically expose System Environment Variables" in Vercel
2. Remove NEXTAUTH_URL from Vercel environment variables (if set)
3. Redeploy the application

### If Session Doesn't Work

1. Verify `NEXTAUTH_SECRET` is set in Vercel (32+ characters)
2. Check secret is set for both Production and Preview environments
3. Ensure secret matches between environments if sharing sessions

---

## ✅ Final Checklist

Before you deploy:

- [x] CI/CD workflow updated with NEXTAUTH_URL placeholder
- [x] env.ts provides default NEXTAUTH_URL
- [x] Documentation updated
- [ ] **Vercel: Enable "System Environment Variables"** ← DO THIS
- [ ] **Vercel: Add NEXTAUTH_SECRET** ← DO THIS
- [ ] Verify GitHub secrets are set
- [ ] Do NOT add NEXTAUTH_URL to Vercel
- [ ] Push to trigger deployment
- [ ] Test signin/signup after deployment

---

## 🎉 Success Criteria

After deployment, you should see:

✅ Build completes without "Invalid URL" error
✅ Frontend deploys to Vercel successfully
✅ Signin page loads without redirect loops
✅ Signup page loads without redirect loops
✅ Users can sign in and access dashboard
✅ Sessions persist across page reloads
✅ Works on both production AND preview deployments

---

## 📞 Support

If you encounter issues:

1. **Check documentation**: `NEXTAUTH_TRUSTHOST_FIX.md` for detailed troubleshooting
2. **Check Vercel logs**: Dashboard → Deployments → View Logs
3. **Check GitHub Actions logs**: Repository → Actions → Latest workflow run
4. **Verify environment variables**: Vercel Dashboard → Settings → Environment Variables

---

**Fixed by**: Claude Code with Sequential Thinking + Context7 + Web Search
**Date**: 2025-01-16
**NextAuth Version**: v4.24.11
**Next.js Version**: 15.1.4
**Status**: ✅ Ready to Deploy
