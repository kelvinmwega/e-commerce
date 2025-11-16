# Vercel Environment Variable Configuration - CRITICAL FIXES

> **Issues Fixed**:
>
> 1. NEXT_PUBLIC_API_URL resolving to frontend URL instead of backend
> 2. "Invalid server environment variables" error on signup page

---

## 🔴 What Went Wrong

### Issue 1: Wrong API URL

**Symptom**: `NEXT_PUBLIC_API_URL` was resolving to:

```
https://e-commerce-frontend-ewhmtc465-kelvin-mwegas-projects.vercel.app
```

Instead of the backend URL:

```
https://hjddumznnd.execute-api.us-east-1.amazonaws.com/test
```

**Root Cause**:

- You likely set `NEXT_PUBLIC_API_URL` in Vercel Dashboard pointing to the frontend
- When `vercel pull` runs, it downloads this value into `.env` files
- These .env files take precedence over environment variables set in GitHub Actions

### Issue 2: Server Validation Error

**Symptom**: "Invalid server environment variables" on signup page

**Root Cause**:

- `NEXTAUTH_SECRET` was required but not set in Vercel Dashboard
- Without it, the app crashes on any server-side render

---

## ✅ Fixes Applied

### 1. Fixed env.ts Validation

**Changes**:

- Made `NEXTAUTH_SECRET` optional during build
- Added runtime validation to ensure it's set in production
- Added better error logging to show actual values

**Result**:

- Build won't fail if `NEXTAUTH_SECRET` is missing
- But runtime will fail in production if it's not set (as it should)

### 2. Fixed NEXT_PUBLIC_API_URL Override

**Changes**:

- CI/CD workflow now creates `.env.production.local` file
- This file explicitly sets `NEXT_PUBLIC_API_URL` to the backend URL
- `.env.production.local` has highest precedence, overriding Vercel Dashboard values

**Result**:

- GitHub Actions is now the single source of truth for `NEXT_PUBLIC_API_URL`
- Frontend will always use the correct backend URL deployed in the same workflow

---

## ⚠️ CRITICAL: What You MUST Do Now

### Step 1: Remove NEXT_PUBLIC_API_URL from Vercel Dashboard

**WHY**: It's interfering with the GitHub Actions override.

1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Select your frontend project
3. Go to **Settings** → **Environment Variables**
4. **Find and DELETE `NEXT_PUBLIC_API_URL`** from ALL environments (Production, Preview, Development)
   - Click the ⋮ menu → Delete
   - Do this for each environment where it's set

### Step 2: Add NEXTAUTH_SECRET to Vercel Dashboard

**WHY**: Required for authentication to work at runtime.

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

### Step 3: Enable System Environment Variables

**WHY**: Required for NextAuth v4 to auto-detect deployment URLs.

1. In Vercel Dashboard → Settings → Environment Variables
2. Scroll down to: **"Automatically expose System Environment Variables"**
3. **Toggle it ON** ✅

### Step 4: Verify Configuration

Check that your Vercel environment variables look like this:

**✅ SHOULD BE SET**:

- `NEXTAUTH_SECRET` - (your 32+ character secret)

**❌ SHOULD NOT BE SET**:

- `NEXT_PUBLIC_API_URL` - Let GitHub Actions handle this
- `NEXTAUTH_URL` - NextAuth v4 auto-detects this on Vercel

**✅ SYSTEM SETTING**:

- "Automatically expose System Environment Variables" - ENABLED

---

## 🚀 Deploy with Fixes

After completing the steps above:

```bash
git add .
git commit -m "fix: Vercel env var handling + validation"
git push origin develop
```

The deployment will:

1. ✅ Pull Vercel env vars (gets NEXTAUTH_SECRET)
2. ✅ Create .env.production.local with correct NEXT_PUBLIC_API_URL
3. ✅ Build successfully (NEXTAUTH_SECRET is optional during build)
4. ✅ Deploy to Vercel
5. ✅ Runtime uses correct API URL and validates NEXTAUTH_SECRET

---

## 🧪 How to Verify It Works

### 1. Check Build Logs

In GitHub Actions, you should see:

```
✅ Created .env.production.local:
NEXT_PUBLIC_API_URL=https://hjddumznnd.execute-api.us-east-1.amazonaws.com/test
NEXTAUTH_URL=https://placeholder.vercel.app
```

### 2. Check Runtime

After deployment, open browser console on signup page:

```javascript
// In browser console, check:
console.log(process.env.NEXT_PUBLIC_API_URL);
// Should show: https://hjddumznnd.execute-api.us-east-1.amazonaws.com/test
// NOT the frontend URL
```

### 3. Test Signup

1. Go to `/signup`
2. Fill in the form
3. Submit
4. Should NOT see "Invalid server environment variables"
5. Should successfully create account (or show API errors, which is expected if backend is working)

---

## 📊 Environment Variable Flow

### Before (Broken)

```
Vercel Dashboard: NEXT_PUBLIC_API_URL=https://frontend.vercel.app
                         ↓
                   vercel pull
                         ↓
              .env.production (created)
                         ↓
                   vercel build
                         ↓
    ❌ Uses frontend URL (wrong!)
```

### After (Fixed)

```
Vercel Dashboard: NEXT_PUBLIC_API_URL=(removed)
                         ↓
                   vercel pull
                         ↓
              .env files (no API_URL)
                         ↓
       GitHub Actions creates .env.production.local
       NEXT_PUBLIC_API_URL=backend-url
                         ↓
                   vercel build
                         ↓
    ✅ Uses backend URL (correct!)
```

---

## 🔧 Technical Details

### .env File Precedence (Highest to Lowest)

1. `.env.production.local` ← **We create this in GitHub Actions**
2. `.env.local`
3. `.env.production` ← Created by `vercel pull`
4. `.env`
5. Process environment variables

By creating `.env.production.local`, we ensure our value takes precedence.

### Why Not Use Process Env Vars?

Environment variables set in `vercel build` command don't override .env files for NEXT*PUBLIC*\* vars because Next.js inlines these at build time from .env files first.

---

## 🐛 Troubleshooting

### If NEXT_PUBLIC_API_URL is Still Wrong

1. **Check Vercel Dashboard**: Ensure NEXT_PUBLIC_API_URL is NOT set there
2. **Check GitHub Actions logs**: Look for "Created .env.production.local" step
3. **Redeploy**: Sometimes you need a fresh deployment after removing Vercel vars

### If "Invalid server environment variables" Persists

1. **Check NEXTAUTH_SECRET is set** in Vercel Dashboard
2. **Check it's set for Preview** environment (not just Production)
3. **Verify it's 32+ characters**: `openssl rand -base64 32`
4. **Redeploy** after adding the secret

### If Build Fails

Check the error logs. Common issues:

- NEXTAUTH_SECRET too short → Ensure 32+ characters
- NEXT_PUBLIC_API_URL not a valid URL → Check backend deployment succeeded

---

## ✅ Final Checklist

Before deploying:

- [x] env.ts validation fixed (optional NEXTAUTH_SECRET during build)
- [x] CI/CD creates .env.production.local with correct API URL
- [ ] **Removed NEXT_PUBLIC_API_URL from Vercel Dashboard** ← DO THIS
- [ ] **Added NEXTAUTH_SECRET to Vercel Dashboard** ← DO THIS
- [ ] **Enabled System Environment Variables in Vercel** ← DO THIS
- [ ] Deploy and test signup/signin

---

## 📞 Expected Results

After deploying with these fixes:

✅ Build succeeds without "Invalid URL" error
✅ Build succeeds without "Invalid server environment variables" error
✅ Frontend uses correct backend API URL
✅ Signup page loads without errors
✅ Signin page loads without errors
✅ API calls go to backend (check Network tab in browser)
✅ NextAuth works correctly (no redirect loops)

---

**Fixed**: 2025-01-16
**Issues**: NEXT_PUBLIC_API_URL wrong + NEXTAUTH_SECRET validation
**Status**: ✅ Ready to Deploy (after Vercel configuration)
