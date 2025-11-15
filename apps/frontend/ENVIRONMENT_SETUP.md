# Environment Setup Guide

This document explains the robust development environment configuration for this Next.js 15 application.

## Overview

The project now uses Next.js 15's native environment variable loading with:

- ✅ Type-safe environment validation using Zod
- ✅ Proper environment file hierarchy
- ✅ Automatic retry logic with exponential backoff
- ✅ Comprehensive error handling with user-friendly UI
- ✅ Server health monitoring

## Environment Files Structure

### File Priority (Highest to Lowest)

Next.js loads environment variables in this order:

1. **`.env.local`** (Highest Priority, Git-ignored)
   - Local development overrides
   - Local secrets and API keys
   - Used for: Developer-specific configuration

2. **`.env.development`** (Development defaults)
   - Loaded when `NODE_ENV=development`
   - Can be committed (no secrets!)
   - Used for: Shared development configuration

3. **`.env.production`** (Production defaults)
   - Loaded when `NODE_ENV=production`
   - Can be committed (no secrets!)
   - Used for: Production configuration templates

4. **`.env`** (Lowest Priority)
   - Fallback values
   - Can be committed
   - Used for: Shared defaults across all environments

5. **`.env.example`** (Template only, never loaded)
   - Template for new developers
   - Documents all required variables
   - Copy to `.env.local` when onboarding

### Current Configuration

#### `.env.local` (Your active config)

```bash
NEXT_PUBLIC_API_URL=https://idz6jqdqq6.execute-api.us-east-1.amazonaws.com/prod
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=development-secret-key-change-in-production
```

#### `.env.development` (Development defaults)

```bash
NEXT_PUBLIC_API_URL=http://localhost:8000/api
NEXTAUTH_URL=http://localhost:3000
```

#### `.env.production` (Production template)

```bash
NEXT_PUBLIC_API_URL=https://idz6jqdqq6.execute-api.us-east-1.amazonaws.com/prod
```

## Environment Variables

### Client-Side (Browser-accessible)

Variables prefixed with `NEXT_PUBLIC_` are inlined into the browser bundle at build time:

- **`NEXT_PUBLIC_API_URL`** (Required)
  - Backend API base URL
  - Must be a valid URL
  - Examples:
    - Dev: `http://localhost:8000/api`
    - Prod: `https://your-api.execute-api.region.amazonaws.com/prod`

### Server-Side Only

These are NEVER exposed to the browser:

- **`NEXTAUTH_SECRET`**
  - JWT signing secret (minimum 32 characters)
  - Generate with: `openssl rand -base64 32`
  - **CRITICAL**: Use different secrets per environment

- **`NEXTAUTH_URL`**
  - Base URL of your Next.js app
  - Dev: `http://localhost:3000`
  - Prod: `https://your-domain.com`

- **`NODE_ENV`**
  - Automatically set by Next.js
  - Values: `development`, `production`, `test`

## Environment Validation

The app validates all environment variables on startup using `src/lib/env.ts`:

```typescript
import { ENV } from '@/lib/env';

// Client-side usage (works in browser)
const apiUrl = ENV.NEXT_PUBLIC_API_URL;

// Server-side usage (Node.js only)
const isDev = ENV.SERVER.IS_DEVELOPMENT;
const secret = ENV.SERVER.NEXTAUTH_SECRET;
```

### Validation Errors

If environment variables are invalid, you'll see detailed error messages:

```
❌ Invalid client environment variables:
{
  NEXT_PUBLIC_API_URL: ['API URL must be a valid URL']
}
```

## API Client Features

### Automatic Retry Logic

The API client (`src/lib/api.ts`) automatically retries failed requests:

- **Max Retries**: 3 attempts
- **Timeout**: 30 seconds per request
- **Backoff Strategy**: Exponential (1s, 2s, 4s)
- **Retryable Errors**:
  - Network errors (DNS, connection refused, CORS)
  - Timeouts
  - Server errors (500, 502, 503, 504)
- **Non-Retryable Errors**:
  - Client errors (4xx)
  - Authentication/Authorization failures

### Usage Example

```typescript
import { getProducts } from '@/lib/api';

try {
  const products = await getProducts({ limit: 10 });
  console.log(products);
} catch (error) {
  // Error is automatically classified and typed
  if (isNetworkError(error)) {
    // Handle network failure
  }
}
```

### Health Check

Monitor backend connectivity:

```typescript
import { checkAPIHealth } from '@/lib/api';

const status = await checkAPIHealth();
console.log(status.healthy); // true/false
console.log(status.latencyMs); // Response time
console.log(status.error); // Error message if unhealthy
```

## Error Handling

### Error Pages

1. **`/server-error`** - Dedicated page for server connectivity issues
   - Real-time health check with retry
   - User-friendly troubleshooting steps
   - Automatic redirect when server recovers

2. **`/error`** - Global error boundary for rendering errors
   - Catches React component errors
   - Shows error details in development
   - Clean error UI in production

3. **`/global-error`** - Catches errors in root layout
   - Minimal inline CSS (no dependencies)
   - Last resort error handler

### Error Boundary Component

Wrap any component to catch rendering errors:

```tsx
import { ErrorBoundary } from '@/components/error-boundary';

<ErrorBoundary>
  <YourComponent />
</ErrorBoundary>;
```

## Running the Application

### Development

```bash
npm run dev
```

Loads `.env.local` → `.env.development` → `.env`

### Production Build

```bash
npm run build
npm start
```

Loads `.env.local` → `.env.production` → `.env`

### Type Checking

```bash
npm run type-check
```

Validates TypeScript types including environment variables.

## Migration from env-cmd

✅ **DONE**: Removed `env-cmd` dependency

**Before:**

```json
{
  "scripts": {
    "dev": "env-cmd -f .env.development next dev"
  }
}
```

**After:**

```json
{
  "scripts": {
    "dev": "next dev"
  }
}
```

Next.js 15 handles environment loading natively - no external tools needed!

## Best Practices

### ✅ DO

- ✅ Use `.env.local` for local secrets and overrides
- ✅ Commit `.env.example`, `.env.development`, `.env.production`
- ✅ Prefix browser-accessible vars with `NEXT_PUBLIC_`
- ✅ Use different secrets for each environment
- ✅ Validate environment variables on startup
- ✅ Keep production secrets in deployment platform (Vercel, AWS, etc.)

### ❌ DON'T

- ❌ Commit `.env.local` or `.env` with secrets
- ❌ Use `NEXT_PUBLIC_` for sensitive data (it's exposed to browsers!)
- ❌ Access `process.env` directly (use `ENV` from `src/lib/env.ts`)
- ❌ Use the same secret across environments
- ❌ Store production secrets in `.env` files

## Troubleshooting

### Environment variable not loading

1. **Check file priority**: `.env.local` overrides everything
2. **Restart dev server**: Changes require restart
3. **Clear `.next` cache**:
   ```bash
   rm -rf .next
   npm run dev
   ```

### "localhost" appearing instead of configured URL

1. Ensure `.env.local` exists with correct `NEXT_PUBLIC_API_URL`
2. Verify variable name has `NEXT_PUBLIC_` prefix
3. Check for typos in variable name
4. Restart dev server

### Build-time vs Runtime

- `NEXT_PUBLIC_*` vars are **inlined at build time**
- Server-only vars are **evaluated at runtime**
- For dynamic runtime values, use Server Components

### Invalid environment variables error

```bash
❌ Invalid client environment variables:
  NEXT_PUBLIC_API_URL: ['API URL must be a valid URL']
```

**Solution**: Check that your URL is valid and properly formatted:

- ✅ `https://api.example.com/v1`
- ❌ `api.example.com` (missing protocol)
- ❌ `localhost:8000` (missing protocol)

## Security Notes

1. **Never commit** `.env.local` or files with real secrets
2. **Rotate secrets** regularly (especially `NEXTAUTH_SECRET`)
3. **Use different secrets** for dev/staging/production
4. **Audit** what's exposed via `NEXT_PUBLIC_` prefix
5. **Use deployment platform** secret management in production

## Deployment

### Vercel

Environment variables are managed in Vercel dashboard:

- Development: Preview deployments
- Production: Production branch

### AWS / Docker

Use environment variables injection:

```bash
docker run -e NEXT_PUBLIC_API_URL=https://... -e NEXTAUTH_SECRET=... your-image
```

### Other Platforms

Set environment variables according to platform documentation. The app will validate them on startup.

---

## Quick Start Checklist

For new developers:

- [ ] Copy `.env.example` to `.env.local`
- [ ] Update `NEXT_PUBLIC_API_URL` in `.env.local`
- [ ] Generate `NEXTAUTH_SECRET`: `openssl rand -base64 32`
- [ ] Run `npm install`
- [ ] Run `npm run dev`
- [ ] Visit `http://localhost:3000`
- [ ] Test `/server-error` page to see error handling

## Support

If you encounter issues:

1. Check this guide
2. Review error messages in console
3. Check `.env.local` configuration
4. Verify API server is running (if using localhost)
5. Visit `/server-error` to check backend connectivity
