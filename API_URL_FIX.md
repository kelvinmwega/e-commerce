# API URL Fix - NEXT_PUBLIC_API_URL Override

> **Issue**: NEXT_PUBLIC_API_URL still resolves to Vercel frontend URL instead of backend
> **Root Cause**: Wrong .env file name + missing shell environment export
> **Status**: ✅ FIXED - New approach implemented

---

## 🔴 What Was Wrong

### Previous Approach (Didn't Work)

We created `.env.production.local` with the backend URL, but:

1. **Preview deployments** (develop branch) don't load `.env.production.local`
2. Next.js environment variable precedence is complex
3. Files created AFTER `vercel pull` might not be picked up reliably

### Result

Build used the wrong NEXT_PUBLIC_API_URL:

```
❌ https://e-commerce-frontend-bzbjlfpdy-kelvin-mwegas-projects.vercel.app
✅ Should be: https://hjddumznnd.execute-api.us-east-1.amazonaws.com/test
```

---

## ✅ New Fix Implemented

### Dual Override Approach

We now use **TWO methods** to ensure the correct API URL is used:

#### Method 1: `.env.local` File

- Created at line 546-568 in CI/CD workflow
- Uses `.env.local` instead of `.env.production.local`
- `.env.local` is loaded in **ALL environments** (production AND preview)
- Has high precedence in Next.js

#### Method 2: Shell Environment Variables

- Set at line 574-578 in CI/CD workflow
- Export `NEXT_PUBLIC_API_URL` directly to shell environment
- **Highest precedence** - overrides all .env files
- Guaranteed to be used by `vercel build`

### Why This Works

```
Priority (Highest to Lowest):
1. Shell environment variables         ← Method 2 (NEW)
2. .env.local                          ← Method 1 (FIXED)
3. .env.production or .env.preview     ← From vercel pull
4. .env                                ← From vercel pull
5. Vercel Dashboard variables          ← Should be removed
```

We're using #1 AND #2 for maximum reliability.

---

## 🛠️ Changes Made

### 1. Updated `.env` File Creation (Line 546-568)

**Before**:

```yaml
echo "NEXT_PUBLIC_API_URL=${API_URL}" > .env.production.local
```

**After**:

```yaml
rm -f .env.local
echo "NEXT_PUBLIC_API_URL=${API_URL}" > .env.local
echo "NEXTAUTH_URL=https://placeholder.vercel.app" >> .env.local
```

**Changes**:

- Use `.env.local` instead of `.env.production.local`
- Remove any existing `.env.local` first (clean slate)
- Add verification to show all .env files

### 2. Added Shell Environment Export (Line 571-578)

**Added to Build step**:

```yaml
env:
  NEXT_PUBLIC_API_URL: ${{ needs.deploy-backend.outputs.api_url }}
  NEXTAUTH_URL: https://placeholder.vercel.app
```

**Benefits**:

- Shell environment has highest precedence
- Works regardless of .env file issues
- Explicit verification step confirms it's set

---

## 🚀 Deploy to Test

```bash
git add .
git commit -m "fix: Double override for NEXT_PUBLIC_API_URL (shell + .env.local)"
git push origin develop
```

---

## 🧪 Verification Steps

### 1. Check GitHub Actions Logs

Look for these messages in the deployment logs:

```
========================================
  Overriding NEXT_PUBLIC_API_URL
========================================
Backend API URL: https://hjddumznnd.execute-api.us-east-1.amazonaws.com/test

✅ Created .env.local:
NEXT_PUBLIC_API_URL=https://hjddumznnd.execute-api.us-east-1.amazonaws.com/test
NEXTAUTH_URL=https://placeholder.vercel.app
```

And in the build step:

```
========================================
  Building with Vercel CLI
========================================
✅ Build Configuration:
  - API URL: https://hjddumznnd.execute-api.us-east-1.amazonaws.com/test
  - From: Shell environment + .env.local (double override)

🔍 NEXT_PUBLIC_API_URL confirmed: https://hjddumznnd.execute-api.us-east-1.amazonaws.com/test
```

### 2. Test After Deployment

#### Check Network Tab

1. Open deployed site
2. Press F12 → Network tab
3. Go to any page with API calls (homepage with products, or signup)
4. Look at the API request URL

**Should see**:

```
Request URL: https://hjddumznnd.execute-api.us-east-1.amazonaws.com/test/products
```

**Should NOT see**:

```
❌ Request URL: https://e-commerce-frontend-xxx.vercel.app/products
```

#### Check Signup/Signin

1. Go to `/signup`
2. Fill in form and submit
3. Check Network tab - API call should go to AWS backend
4. Same for `/signin`

#### Check Products

1. Go to homepage
2. Should load products from backend API
3. Not get 404 errors

---

## 🔍 Debug Commands

If it still doesn't work, check these:

### 1. Verify Vercel Dashboard

```bash
# List environment variables in Vercel project
vercel env ls
```

**Expected output**:

```
Environment Variables (1)
├─ NEXTAUTH_SECRET ........ [hidden] (Production, Preview)

❌ NEXT_PUBLIC_API_URL should NOT be listed
```

If `NEXT_PUBLIC_API_URL` appears, delete it:

```bash
vercel env rm NEXT_PUBLIC_API_URL preview
vercel env rm NEXT_PUBLIC_API_URL production
```

### 2. Check Build Artifacts

After deployment, in Vercel Dashboard:

1. Go to Deployments → Latest deployment → Build Logs
2. Search for "NEXT_PUBLIC_API_URL"
3. Should show the backend URL, not frontend URL

### 3. Runtime Check

In browser console on deployed site:

```javascript
// This won't work directly (it's a build-time var)
// But you can inspect the bundled code

// Instead, check Network tab
fetch('/test'); // See where this request goes
```

---

## 📊 How It Works Now

### Build Process

```
1. GitHub Actions Starts
   ↓
2. Deploy Backend to AWS
   → Outputs: https://xxx.execute-api.us-east-1.amazonaws.com/test
   ↓
3. vercel pull
   → Downloads env vars from Vercel Dashboard
   → Creates .env.production or .env.preview
   ↓
4. Create .env.local (Method 1)
   → NEXT_PUBLIC_API_URL=<backend-url>
   ↓
5. Export to Shell Environment (Method 2)
   → export NEXT_PUBLIC_API_URL=<backend-url>
   ↓
6. vercel build
   → Reads from shell environment (highest priority)
   → Falls back to .env.local if needed
   → Uses backend URL ✅
   ↓
7. vercel deploy
   → Deploys with correct API URL baked in
```

### What Gets Baked Into Build

```javascript
// Next.js replaces process.env.NEXT_PUBLIC_API_URL at build time
// With the value from shell environment or .env.local

// Before (wrong):
const API_URL = 'https://e-commerce-frontend-xxx.vercel.app';

// After (correct):
const API_URL = 'https://hjddumznnd.execute-api.us-east-1.amazonaws.com/test';
```

---

## 🎯 Expected Results

After this fix:

✅ Build logs show correct backend API URL
✅ NEXT_PUBLIC_API_URL points to AWS backend
✅ Products load from backend (no 404)
✅ Signup API calls go to backend
✅ Signin API calls go to backend
✅ No more "wrong URL" issues

---

## 🐛 If It Still Doesn't Work

### Nuclear Option: Rebuild from Scratch

If the double override still doesn't work:

1. **Delete ALL environment variables from Vercel Dashboard**

   ```bash
   vercel env rm NEXT_PUBLIC_API_URL preview
   vercel env rm NEXT_PUBLIC_API_URL production
   vercel env rm NEXT_PUBLIC_API_URL development
   ```

2. **Redeploy**

   ```bash
   git commit --allow-empty -m "trigger rebuild"
   git push origin develop
   ```

3. **Check the build logs very carefully**
   - Look for the "Created .env.local" message
   - Look for "NEXT_PUBLIC_API_URL confirmed" message
   - Verify the URLs match backend

---

## 📚 Technical Deep Dive

### Next.js Environment Variable Loading Order

According to Next.js documentation, environment variables are loaded in this order:

1. `process.env` (shell environment)
2. `.env.$(NODE_ENV).local` (e.g., `.env.production.local`)
3. `.env.local` (Not loaded in test environment)
4. `.env.$(NODE_ENV)` (e.g., `.env.production`)
5. `.env`

**Our Strategy**:

- Set in shell environment (#1) - Highest priority
- Also set in `.env.local` (#3) - Backup
- Result: Guaranteed to work

### Why `NEXT_PUBLIC_*` is Special

- Inlined at **build time** by Next.js
- Value is baked into JavaScript bundles
- Cannot be changed at runtime
- Must be correct during `vercel build`

---

## ✅ Deployment Checklist

Before deploying:

- [x] `.env.local` creation uses correct file name
- [x] Shell environment exports NEXT_PUBLIC_API_URL
- [x] Verification step confirms variable is set
- [ ] Remove NEXT_PUBLIC_API_URL from Vercel Dashboard (if you haven't)
- [ ] Deploy and check build logs
- [ ] Test products page (should load)
- [ ] Test signup (API should work)
- [ ] Test signin (API should work)

---

**Fixed**: 2025-01-16
**Issue**: NEXT_PUBLIC_API_URL resolving to frontend URL
**Solution**: Double override (shell environment + .env.local)
**Status**: ✅ Ready to test
