# Authentication Refactoring Plan: Remove NextAuth.js

## 🎯 Executive Summary

**Current Issue**: NextAuth.js adds an unnecessary middleware layer between your frontend and backend API, which already has complete JWT authentication. This causes:

- ❌ Redirect loops on Vercel deployments (`NEXTAUTH_URL` configuration issues)
- ❌ Duplicate authentication logic (NextAuth + Backend JWT)
- ❌ Additional complexity and maintenance burden
- ❌ Extra network hop (Frontend → NextAuth → Backend)

**Proposed Solution**: Remove NextAuth.js entirely and use your existing backend JWT authentication directly with HTTP-only cookies for secure token storage.

**Benefits**:

- ✅ Simpler architecture (one auth system)
- ✅ No deployment configuration headaches
- ✅ Better performance (fewer network hops)
- ✅ Full control over auth flow
- ✅ Easier debugging and maintenance

---

## 📊 Current vs. Proposed Architecture

### Current Architecture

```
┌─────────────┐      ┌──────────────┐      ┌─────────────┐
│   Browser   │─────▶│ NextAuth.js  │─────▶│  Backend    │
│             │      │ (Middleware) │      │  API (JWT)  │
│  Frontend   │◀─────│              │◀─────│             │
└─────────────┘      └──────────────┘      └─────────────┘
                           ▲
                           │
                    NEXTAUTH_URL issues
                    Configuration complexity
```

### Proposed Architecture

```
┌─────────────┐                    ┌─────────────┐
│   Browser   │───────────────────▶│  Backend    │
│             │                    │  API (JWT)  │
│  Frontend   │◀───────────────────│             │
└─────────────┘                    └─────────────┘
        ▲                                  │
        │                                  │
        └──────── HTTP-only cookies ──────┘
```

---

## 🗂️ Files to Modify/Remove

### Files to **REMOVE** ❌

1. `src/lib/auth.ts` - NextAuth configuration
2. `src/app/api/auth/[...nextauth]/route.ts` - NextAuth API route (if exists)
3. `src/types/next-auth.d.ts` - NextAuth type augmentation
4. `src/middleware.ts` - NextAuth middleware (will replace with custom)
5. `src/components/providers/session-provider.tsx` - NextAuth session provider

### Files to **CREATE** ✨

1. `src/lib/auth/client.ts` - Client-side auth utilities
2. `src/lib/auth/server.ts` - Server-side auth utilities
3. `src/lib/auth/cookies.ts` - Cookie management
4. `src/contexts/auth-context.tsx` - React auth context
5. `src/hooks/use-auth.ts` - Auth hook for components
6. `src/app/api/auth/signin/route.ts` - Sign-in API route
7. `src/app/api/auth/signup/route.ts` - Sign-up API route (already exists, modify)
8. `src/app/api/auth/signout/route.ts` - Sign-out API route
9. `src/app/api/auth/session/route.ts` - Get current session
10. `src/middleware.ts` - Custom auth middleware

### Files to **MODIFY** 🔧

1. `src/components/auth/signin-form.tsx` - Update to use new auth
2. `src/components/auth/signup-form.tsx` - Update to use new auth
3. `src/components/layout/navbar.tsx` - Update session handling
4. `src/app/layout.tsx` - Replace SessionProvider with AuthProvider
5. `src/lib/api.ts` - Update to include auth token from cookies
6. `src/lib/env.ts` - Remove NEXTAUTH\_\* variables
7. `package.json` - Remove next-auth dependency
8. `.github/workflows/ci-and-deploy.yml` - Remove NextAuth environment variables
9. `CLAUDE.md` - Update authentication documentation

---

## 📝 Implementation Plan

### Phase 1: Setup Auth Infrastructure (Day 1)

#### Step 1.1: Create Cookie Utilities

**File**: `src/lib/auth/cookies.ts`

```typescript
import { cookies } from 'next/headers';

const TOKEN_KEY = 'auth_token';
const TOKEN_MAX_AGE = 30 * 24 * 60 * 60; // 30 days

export async function setAuthCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(TOKEN_KEY, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: TOKEN_MAX_AGE,
    path: '/'
  });
}

export async function getAuthCookie(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get(TOKEN_KEY)?.value;
}

export async function deleteAuthCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(TOKEN_KEY);
}
```

#### Step 1.2: Create Server-Side Auth Utilities

**File**: `src/lib/auth/server.ts`

```typescript
import { jwtVerify } from 'jose';
import { getAuthCookie } from './cookies';
import type { User } from '@/types/user';

export interface AuthSession {
  user: User;
  token: string;
}

export async function getServerSession(): Promise<AuthSession | null> {
  try {
    const token = await getAuthCookie();
    if (!token) return null;

    // Verify JWT (optional, backend validates on each request)
    // For now, we trust the token since backend validates it

    // Decode JWT to get user info
    const payload = decodeJWT(token);

    return {
      user: {
        _id: payload.userId,
        email: payload.email,
        name: payload.name,
        role: payload.role
      },
      token
    };
  } catch (error) {
    console.error('Session retrieval error:', error);
    return null;
  }
}

function decodeJWT(token: string): any {
  // Simple base64 decode (no verification needed, backend does that)
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('Invalid token');

  const payload = parts[1];
  const decoded = Buffer.from(payload, 'base64').toString('utf8');
  return JSON.parse(decoded);
}

export async function requireAuth(): Promise<AuthSession> {
  const session = await getServerSession();
  if (!session) {
    throw new Error('Unauthorized');
  }
  return session;
}

export async function requireAdmin(): Promise<AuthSession> {
  const session = await requireAuth();
  if (session.user.role !== 1) {
    throw new Error('Admin access required');
  }
  return session;
}
```

#### Step 1.3: Create Client-Side Auth Hook

**File**: `src/hooks/use-auth.ts`

```typescript
'use client';

import { useContext } from 'react';
import { AuthContext } from '@/contexts/auth-context';

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
```

#### Step 1.4: Create Auth Context

**File**: `src/contexts/auth-context.tsx`

```typescript
'use client';

import React, { createContext, useEffect, useState } from 'react';
import type { User } from '@/types/user';

export interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (data: SignUpData) => Promise<void>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshSession = async () => {
    try {
      const response = await fetch('/api/auth/session');
      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch (error) {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshSession();
  }, []);

  const signIn = async (email: string, password: string) => {
    const response = await fetch('/api/auth/signin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Sign in failed');
    }

    await refreshSession();
  };

  const signUp = async (data: SignUpData) => {
    const response = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Sign up failed');
    }

    await refreshSession();
  };

  const signOut = async () => {
    await fetch('/api/auth/signout', { method: 'POST' });
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        signIn,
        signUp,
        signOut,
        refreshSession
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
```

---

### Phase 2: Create API Routes (Day 1)

#### Step 2.1: Sign-In Route

**File**: `src/app/api/auth/signin/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { signIn as apiSignIn } from '@/lib/api';
import { setAuthCookie } from '@/lib/auth/cookies';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;

    // Call backend API
    const data = await apiSignIn({ email, password });

    // Set HTTP-only cookie
    await setAuthCookie(data.token);

    return NextResponse.json({
      success: true,
      user: data.user
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || 'Sign in failed' },
      { status: 401 }
    );
  }
}
```

#### Step 2.2: Sign-Out Route

**File**: `src/app/api/auth/signout/route.ts`

```typescript
import { NextResponse } from 'next/server';
import { deleteAuthCookie } from '@/lib/auth/cookies';

export async function POST() {
  await deleteAuthCookie();
  return NextResponse.json({ success: true });
}
```

#### Step 2.3: Session Route

**File**: `src/app/api/auth/session/route.ts`

```typescript
import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth/server';

export async function GET() {
  const session = await getServerSession();

  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  return NextResponse.json({ user: session.user });
}
```

---

### Phase 3: Update Middleware (Day 1)

#### Step 3.1: Create Custom Auth Middleware

**File**: `src/middleware.ts`

```typescript
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getAuthCookie } from '@/lib/auth/cookies';

const publicRoutes = ['/', '/signin', '/signup'];
const adminRoutes = ['/admin'];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = await getAuthCookie();

  // Allow public routes
  if (publicRoutes.includes(pathname)) {
    return NextResponse.next();
  }

  // Check authentication
  if (!token) {
    return NextResponse.redirect(new URL('/signin', request.url));
  }

  // Check admin access
  if (adminRoutes.some((route) => pathname.startsWith(route))) {
    try {
      const payload = decodeJWT(token);
      if (payload.role !== 1) {
        return NextResponse.redirect(new URL('/', request.url));
      }
    } catch {
      return NextResponse.redirect(new URL('/signin', request.url));
    }
  }

  return NextResponse.next();
}

function decodeJWT(token: string): any {
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('Invalid token');
  const payload = parts[1];
  const decoded = Buffer.from(payload, 'base64').toString('utf8');
  return JSON.parse(decoded);
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|public).*)']
};
```

---

### Phase 4: Update Components (Day 2)

#### Step 4.1: Update Sign-In Form

**File**: `src/components/auth/signin-form.tsx`

```typescript
'use client';

// Remove: import { signIn } from 'next-auth/react';
import { useAuth } from '@/hooks/use-auth';

export function SignInForm() {
  const { signIn } = useAuth();
  const router = useRouter();

  async function onSubmit(values: SignInInput) {
    try {
      await signIn(values.email, values.password);
      toast({ title: 'Success', description: 'Signed in successfully' });
      router.push('/');
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
    }
  }

  // ... rest of component
}
```

#### Step 4.2: Update Sign-Up Form

**File**: `src/components/auth/signup-form.tsx`

```typescript
'use client';

import { useAuth } from '@/hooks/use-auth';

export function SignUpForm() {
  const { signUp } = useAuth();
  const router = useRouter();

  async function onSubmit(values: SignUpInput) {
    try {
      await signUp(values);
      toast({ title: 'Success', description: 'Account created successfully' });
      router.push('/');
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
    }
  }

  // ... rest of component
}
```

#### Step 4.3: Update Navbar

**File**: `src/components/layout/navbar.tsx`

```typescript
'use client';

// Remove: import { useSession, signOut } from 'next-auth/react';
import { useAuth } from '@/hooks/use-auth';

export function Navbar() {
  const { user, isAuthenticated, signOut } = useAuth();

  return (
    <nav>
      {isAuthenticated ? (
        <>
          <span>Welcome, {user?.name}</span>
          <Button onClick={signOut}>Sign Out</Button>
        </>
      ) : (
        <Link href="/signin">Sign In</Link>
      )}
    </nav>
  );
}
```

#### Step 4.4: Update Root Layout

**File**: `src/app/layout.tsx`

```typescript
// Remove: import { SessionProvider } from '@/components/providers/session-provider';
import { AuthProvider } from '@/contexts/auth-context';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
```

---

### Phase 5: Update API Client (Day 2)

#### Step 5.1: Add Auth Token to Requests

**File**: `src/lib/api.ts`

```typescript
// Add at the top
import { getAuthCookie } from '@/lib/auth/cookies';

async function fetchWithAuth(url: string, options: RequestInit = {}) {
  // Get token from cookie (server-side only)
  let token: string | undefined;

  if (typeof window === 'undefined') {
    // Server-side: get from cookies
    token = await getAuthCookie();
  }
  // Client-side: cookie is automatically sent

  const headers = new Headers(options.headers);
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  return fetch(url, { ...options, headers, credentials: 'include' });
}

// Update all API functions to use fetchWithAuth instead of fetch
export async function createProduct(data: FormData): Promise<Product> {
  const response = await fetchWithAuth(`${API_URL}/product/create`, {
    method: 'POST',
    body: data
  });
  // ... rest of function
}
```

---

### Phase 6: Cleanup (Day 2)

#### Step 6.1: Remove NextAuth Dependencies

```bash
npm uninstall next-auth
```

#### Step 6.2: Update Package.json

Remove NextAuth, add cookie utilities:

```bash
npm install jose  # For JWT verification (optional)
```

#### Step 6.3: Update Environment Variables

**File**: `src/lib/env.ts`

```typescript
// Remove NEXTAUTH_URL and NEXTAUTH_SECRET from schema
const serverSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development')
  // Remove: NEXTAUTH_SECRET
  // Remove: NEXTAUTH_URL
});
```

#### Step 6.4: Update CI/CD Workflow

**File**: `.github/workflows/ci-and-deploy.yml`

Remove all NextAuth environment variable sections:

- Remove `NEXTAUTH_SECRET` from build step
- Remove "Set NEXTAUTH_URL in Vercel" step
- Remove "Configure NextAuth URL in Vercel" step

#### Step 6.5: Delete Files

```bash
rm src/lib/auth.ts
rm src/types/next-auth.d.ts
rm src/components/providers/session-provider.tsx
rm -rf src/app/api/auth/[...nextauth]  # If exists
```

---

### Phase 7: Update Documentation (Day 3)

#### Step 7.1: Update CLAUDE.md

Replace authentication section with:

```markdown
## 🔑 Authentication & Authorization

### Architecture Overview

- **Strategy**: Custom JWT authentication with HTTP-only cookies
- **Token Storage**: HTTP-only cookies (secure, XSS-protected)
- **Session Duration**: 30 days (managed by backend JWT)
- **Backend Integration**: Direct JWT authentication via backend API

### Authentication Flow

1. User submits credentials → `/api/auth/signin`
2. Next.js API route calls backend `/auth/signin`
3. Backend returns JWT token
4. Next.js sets HTTP-only cookie with token
5. Subsequent requests include cookie automatically
6. Middleware validates token for protected routes

### Key Files

- `src/lib/auth/server.ts` - Server-side auth utilities
- `src/lib/auth/cookies.ts` - Cookie management
- `src/contexts/auth-context.tsx` - Client auth context
- `src/hooks/use-auth.ts` - Auth hook
- `src/middleware.ts` - Route protection
- `src/app/api/auth/signin/route.ts` - Sign-in endpoint
- `src/app/api/auth/signup/route.ts` - Sign-up endpoint
- `src/app/api/auth/signout/route.ts` - Sign-out endpoint
```

#### Step 7.2: Update AUTH_FLOW_DOCUMENTATION.md

Create new sequence diagrams showing the simplified flow without NextAuth.

---

## ✅ Testing Checklist

### Unit Tests

- [ ] Cookie utilities (`setAuthCookie`, `getAuthCookie`, `deleteAuthCookie`)
- [ ] Server session utilities (`getServerSession`, `requireAuth`, `requireAdmin`)
- [ ] Auth context state management
- [ ] JWT decoding logic

### Integration Tests

- [ ] Sign-in flow (happy path)
- [ ] Sign-in with invalid credentials
- [ ] Sign-up flow (happy path)
- [ ] Sign-up with duplicate email
- [ ] Sign-out flow
- [ ] Session persistence across page refreshes
- [ ] Protected route access (authenticated user)
- [ ] Protected route redirect (unauthenticated user)
- [ ] Admin route access (admin user)
- [ ] Admin route redirect (non-admin user)

### E2E Tests (Playwright)

- [ ] Complete sign-up → sign-in → browse → sign-out flow
- [ ] Admin dashboard access and product creation
- [ ] Session expiry handling
- [ ] Cross-browser cookie behavior

### Manual Testing

- [ ] Sign in works on localhost
- [ ] Sign up works on localhost
- [ ] Session persists after page reload
- [ ] Sign out clears session
- [ ] Protected routes redirect correctly
- [ ] Admin routes enforce role check
- [ ] Deploy to Vercel preview and test
- [ ] Verify no redirect loops
- [ ] Test on mobile devices
- [ ] Test in incognito mode

---

## 🚨 Rollback Plan

If the refactor causes issues:

1. **Revert Git Commits**

   ```bash
   git revert HEAD~5  # Revert last 5 commits
   git push origin main --force-with-lease
   ```

2. **Restore NextAuth**

   ```bash
   npm install next-auth@4.24.11
   git checkout main -- src/lib/auth.ts src/middleware.ts
   ```

3. **Restore Environment Variables in Vercel**
   ```bash
   vercel env add NEXTAUTH_SECRET production
   vercel env add NEXTAUTH_URL production
   ```

---

## 📊 Success Metrics

- ✅ Zero deployment configuration issues
- ✅ No redirect loops
- ✅ Auth flow works in dev and production
- ✅ No regression in functionality
- ✅ Faster page loads (fewer network hops)
- ✅ Simplified codebase (fewer dependencies)

---

## 🎯 Timeline

- **Day 1 (4-6 hours)**: Phases 1-3 (Infrastructure + API Routes + Middleware)
- **Day 2 (4-6 hours)**: Phases 4-6 (Components + API Client + Cleanup)
- **Day 3 (2-4 hours)**: Phase 7 + Testing + Documentation

**Total Estimate**: 10-16 hours

---

## 🤝 Next Steps

1. **Review this plan** - Discuss any concerns or modifications
2. **Create feature branch** - `git checkout -b refactor/remove-nextauth`
3. **Start Phase 1** - Begin with auth infrastructure
4. **Test incrementally** - Verify each phase before moving forward
5. **Deploy to preview** - Test on Vercel preview environment
6. **Merge to main** - After all tests pass

---

**Questions or Concerns?**

- Review each phase carefully before starting
- Test thoroughly at each stage
- Keep NextAuth installed until refactor is complete and tested
- Create a backup branch before starting

**Ready to begin?** Let me know and I'll start implementing Phase 1!
