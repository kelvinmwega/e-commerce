# 🚨 IMMEDIATE ACTION REQUIRED - Vercel Configuration

> **Current Status**: Signin/signup pages are accessible, but have critical configuration issues
> **Fixes Applied**: Code changes committed and ready
> **Action Needed**: Configure Vercel Dashboard (3 steps, 5 minutes)

---

## 📋 Summary of Issues & Fixes

### Issue 1: Wrong API URL ❌

- **Problem**: `NEXT_PUBLIC_API_URL` was pointing to frontend URL instead of backend
- **Fix Applied**: CI/CD now creates `.env.production.local` to override with correct backend URL
- **Action Needed**: Remove `NEXT_PUBLIC_API_URL` from Vercel Dashboard

### Issue 2: Server Validation Error ❌

- **Problem**: "Invalid server environment variables" on signup page
- **Fix Applied**: Made `NEXTAUTH_SECRET` optional during build, required at runtime
- **Action Needed**: Add `NEXTAUTH_SECRET` to Vercel Dashboard

---

## ✅ DO THESE 3 THINGS NOW (5 minutes)

### 1. Remove NEXT_PUBLIC_API_URL from Vercel

**Why**: It's overriding the correct backend URL from GitHub Actions

**Steps**:

1. Go to [Vercel Dashboard](https://vercel.com/dashboard) → Your Project
2. Click **Settings** → **Environment Variables**
3. Find `NEXT_PUBLIC_API_URL` (if it exists)
4. Click ⋮ menu → **Delete**
5. Repeat for ALL environments (Production, Preview, Development)

### 2. Add NEXTAUTH_SECRET to Vercel

**Why**: Required for authentication to work

**Steps**:

1. Generate a secret:

   ```bash
   openssl rand -base64 32
   ```

   Copy the output (example: `[REDACTED-ROTATED]`)

2. In Vercel Dashboard → Settings → Environment Variables:
   - Click **"Add New"**
   - Name: `NEXTAUTH_SECRET`
   - Value: _Paste the secret you just generated_
   - Environments: ✅ **Production** ✅ **Preview**
   - Click **"Save"**

### 3. Enable System Environment Variables

**Why**: Required for NextAuth to auto-detect deployment URLs

**Steps**:

1. In Vercel Dashboard → Settings → Environment Variables
2. Scroll to bottom: **"Automatically expose System Environment Variables"**
3. **Turn it ON** ✅ (toggle should be blue/green)

---

## 🚀 Deploy After Configuration

Once you've done the 3 steps above:

```bash
git add .
git commit -m "fix: Vercel environment variable configuration"
git push origin develop
```

**What will happen**:

1. GitHub Actions runs
2. Backend deploys to AWS
3. Frontend deploys to Vercel with:
   - ✅ Correct backend API URL (from .env.production.local)
   - ✅ NEXTAUTH_SECRET (from Vercel Dashboard)
   - ✅ Auto-detected NEXTAUTH_URL (from Vercel System Environment Variables)

---

## 🧪 Verify It Works

After deployment completes:

### 1. Check the Deployment URL

GitHub Actions will output the Vercel deployment URL. Visit it.

### 2. Open Browser Console

Press F12 → Console tab

```javascript
// Run this command:
console.log(window.location.origin);
// Should show: https://e-commerce-frontend-xxx.vercel.app (or your custom domain)

// This WON'T work in browser (it's a build-time variable), but you can check Network requests
```

### 3. Test Sign Up

1. Go to `/signup`
2. Fill in the form:
   - Name: Test User
   - Email: test@example.com
   - Password: password123
3. Click **Sign Up**

**Expected results**:

- ✅ No "Invalid server environment variables" error
- ✅ API request goes to `https://hjddumznnd.execute-api.us-east-1.amazonaws.com/test` (check Network tab)
- ✅ Either success or API error (both are fine - means frontend is configured correctly)

### 4. Test Sign In

1. Go to `/signin`
2. Try signing in
3. Should NOT have redirect loops
4. Should NOT have "Invalid server environment variables"

---

## 📊 What Changed

### Code Changes (Already Committed)

**1. apps/frontend/src/lib/env.ts**:

- Made `NEXTAUTH_SECRET` optional during build
- Added runtime validation for production
- Better error messages with actual values

**2. .github/workflows/ci-and-deploy.yml**:

- Added step to create `.env.production.local`
- Explicitly sets `NEXT_PUBLIC_API_URL` to backend URL
- Logs .env files for debugging

**3. Documentation**:

- `VERCEL_ENV_FIX.md` - Detailed technical explanation
- `IMMEDIATE_ACTION_REQUIRED.md` - This file

### Vercel Configuration (YOU NEED TO DO)

| Variable              | Action     | Why                          |
| --------------------- | ---------- | ---------------------------- |
| `NEXT_PUBLIC_API_URL` | **DELETE** | GitHub Actions provides this |
| `NEXTAUTH_SECRET`     | **ADD**    | Required for auth at runtime |
| System Env Vars       | **ENABLE** | Required for NextAuth v4     |

---

## 🔍 How to Check Current Vercel Configuration

Go to Vercel Dashboard → Your Project → Settings → Environment Variables

**It should look like this**:

```
Environment Variables (1)
├─ NEXTAUTH_SECRET ........................ [hidden] (Production, Preview)

System Environment Variables
└─ ✅ Automatically expose System Environment Variables
```

**It should NOT have**:

- ❌ `NEXT_PUBLIC_API_URL`
- ❌ `NEXTAUTH_URL`

---

## 🐛 If Something Goes Wrong

### Build Fails

**Check**:

1. Error logs in GitHub Actions
2. Look for "Invalid client environment variables"
3. Check if NEXT_PUBLIC_API_URL is still set in Vercel

### "Invalid server environment variables" Still Appears

**Check**:

1. NEXTAUTH_SECRET is set in Vercel Dashboard
2. It's set for BOTH Production AND Preview environments
3. It's at least 32 characters long
4. Redeploy after adding the secret

### Wrong API URL

**Check**:

1. NEXT_PUBLIC_API_URL is NOT in Vercel Dashboard
2. GitHub Actions logs show "Created .env.production.local"
3. Backend deployment succeeded and output API URL

### Still Getting Redirect Loops

**Check**:

1. System Environment Variables are enabled in Vercel
2. NEXTAUTH_URL is NOT set in Vercel Dashboard
3. Clear browser cookies and try again

---

## 📚 Full Documentation

For detailed technical information, see:

- `VERCEL_ENV_FIX.md` - Complete troubleshooting guide
- `DEPLOYMENT_FIX_SUMMARY.md` - Original NextAuth fix
- `NEXTAUTH_TRUSTHOST_FIX.md` - Technical deep dive

---

## ✅ Quick Checklist

Before you deploy:

- [ ] **Remove NEXT_PUBLIC_API_URL from Vercel Dashboard**
- [ ] **Add NEXTAUTH_SECRET to Vercel Dashboard**
- [ ] **Enable System Environment Variables in Vercel**
- [ ] Commit and push changes
- [ ] Deploy to Vercel
- [ ] Test signup page
- [ ] Test signin page

---

## 🎯 Expected Final State

After completing all steps:

✅ Signin and signup pages accessible (already working)
✅ No "Invalid server environment variables" error
✅ API calls go to correct backend URL
✅ No redirect loops
✅ Sessions work correctly
✅ Both production and preview deployments work

---

## 📞 Quick Reference

**Vercel Dashboard**: https://vercel.com/dashboard

**Generate Secret**:

```bash
openssl rand -base64 32
```

**Deploy Command**:

```bash
git push origin develop
```

**Check Deployment**:

- GitHub Actions: https://github.com/YOUR_REPO/actions
- Vercel Dashboard: https://vercel.com/dashboard → Deployments

---

**Created**: 2025-01-16
**Priority**: 🚨 CRITICAL - Do before next deployment
**Time Required**: 5 minutes
**Status**: Waiting for Vercel configuration
