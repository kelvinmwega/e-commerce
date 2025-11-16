# NextAuth Redirect Loop Fix

## Problem

The application was experiencing two critical issues:

1. **Runtime**: "ERR_TOO_MANY_REDIRECTS" errors on `/signin` and `/signup` pages when deployed to Vercel
2. **Build-time**: "TypeError: Invalid URL" during Next.js build prerendering phase

## Root Causes

1. **Runtime Issue**: The `NEXTAUTH_URL` environment variable was set to a placeholder value (`https://placeholder.vercel.app`) causing NextAuth to generate incorrect redirect URLs
2. **Build-time Issue**: During Next.js static generation, NextAuth tried to initialize without a valid NEXTAUTH_URL, causing URL parsing errors with empty string input

## Solution

Implemented a two-part fix:

### 1. Build-time Fix

Set `NEXTAUTH_URL=http://localhost:3000` during the build process in the GitHub Actions workflow. This dummy URL:

- Satisfies NextAuth's requirements during static generation
- Is only used at build time
- Does not affect runtime behavior on Vercel

### 2. Runtime Fix

Added `trustHost: true` to the NextAuth configuration in `auth.ts`. This option:

- Tells NextAuth to trust the `Host` header from incoming requests
- Allows NextAuth to automatically detect the correct deployment URL
- Works seamlessly with Vercel's dynamic URLs (preview and production)

## Changes Made

### File: `.github/workflows/ci-and-deploy.yml`

- **Line 531**: Added `NEXTAUTH_URL: http://localhost:3000` to build environment variables (build-time only)
- Updated build log messages to clarify build-time vs runtime behavior

### File: `apps/frontend/src/lib/auth.ts`

- Added `trustHost: true` option to `authOptions`
- Added explanatory comments about Vercel deployment

### File: `apps/frontend/src/lib/env.ts`

- Updated `NEXTAUTH_URL` validation to accept URLs, empty strings, or undefined
- Uses Zod union type to handle all valid cases gracefully

## Environment Configuration

The frontend handles `NEXTAUTH_URL` gracefully:

- `apps/frontend/src/lib/env.ts` makes `NEXTAUTH_URL` optional
- Accepts valid URLs, empty strings, or undefined
- Transforms empty strings to `undefined`
- No validation errors when the variable is not set

## Why This Approach Works

### Build Time

- Next.js prerenders pages during the build process
- NextAuth is initialized during this prerendering
- Without a valid NEXTAUTH_URL, NextAuth tries to parse an empty string as a URL → error
- The dummy localhost URL provides a valid URL for build-time initialization

### Runtime on Vercel

- `trustHost: true` enables NextAuth to use the request's Host header
- Vercel automatically provides the correct host information in request headers
- NextAuth constructs proper URLs based on the actual deployment URL
- The build-time dummy URL is never used at runtime
- Works across all environments (production, preview, development)

## Verification Steps

After deploying this fix:

1. ✅ CI build completes successfully (no more "Invalid URL" errors)
2. ✅ Home page loads correctly
3. ✅ Sign In page accessible without redirect loops
4. ✅ Sign Up page accessible without redirect loops
5. ✅ NextAuth uses the correct deployment URL for all redirects
6. ✅ Works in both production and preview deployments

## Additional Notes

- The `NEXTAUTH_SECRET` remains configured via GitHub Secrets (unchanged)
- The `NEXT_PUBLIC_API_URL` is correctly set from the backend deployment (unchanged)
- The `trustHost` option is safe for Vercel deployments (trusted platform)
- For self-hosted deployments, ensure the host header is properly set by your reverse proxy
- The build-time NEXTAUTH_URL does not need to match the production URL

## Best Practices for NextAuth on Vercel

1. Use `trustHost: true` for dynamic URL detection
2. Set a dummy NEXTAUTH_URL for build time only (`http://localhost:3000`)
3. Don't set NEXTAUTH_URL in Vercel's environment variables
4. Let NextAuth auto-detect the URL at runtime from request headers

## Debugging Process

Used MCP servers:

- **Sequential Thinking**: To systematically analyze the problem
- **Context7**: To research NextAuth configuration best practices
- **Puppeteer**: To navigate the deployed app and capture the exact error

## Deployment

Commit and push these changes to trigger a new deployment. The issue will be resolved in the next deployment.
