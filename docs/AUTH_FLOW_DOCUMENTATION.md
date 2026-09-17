# Authentication Flow Documentation

## Overview

This application uses **NextAuth.js v5** with a **Credentials Provider** to authenticate users against a backend REST API. Authentication is JWT-based with session management handled entirely by NextAuth.

**Key Technologies:**

- NextAuth.js (JWT session strategy)
- Zod (validation schemas)
- React Hook Form (form state management)
- Backend REST API (AWS-hosted)

---

## Architecture Components

### 1. **NextAuth Configuration** ([src/lib/auth.ts](../apps/frontend/src/lib/auth.ts))

Central authentication configuration that bridges NextAuth with the backend API.

### 2. **API Layer** ([src/lib/api.ts](../apps/frontend/src/lib/api.ts))

HTTP client with retry logic, timeout handling, and error classification.

### 3. **Form Components**

- **Sign In Form** ([src/components/auth/signin-form.tsx](../apps/frontend/src/components/auth/signin-form.tsx))
- **Sign Up Form** ([src/components/auth/signup-form.tsx](../apps/frontend/src/components/auth/signup-form.tsx))

### 4. **Middleware** ([src/middleware.ts](../apps/frontend/src/middleware.ts))

Route protection for `/user/*` and `/admin/*` paths.

### 5. **Validation Schemas** ([src/lib/validations.ts](../apps/frontend/src/lib/validations.ts))

Zod schemas for form validation.

---

## Sign Up Flow

### User Journey

```mermaid
sequenceDiagram
    actor User
    participant Form as SignUpForm Component
    participant Validation as Zod Schema
    participant API as Next.js API Route<br/>/api/auth/signup
    participant Backend as AWS Backend API<br/>/auth/signup
    participant DB as Database

    User->>Form: Enter credentials<br/>(name, email, password, about)
    Form->>Validation: Validate form data

    alt Validation fails
        Validation-->>Form: Return field errors
        Form-->>User: Display validation errors
    else Validation passes
        Validation-->>Form: Data is valid
        Form->>API: POST /api/auth/signup<br/>{name, email, password, about}
        API->>Backend: POST /auth/signup<br/>(proxy to AWS API)

        alt Email already exists
            Backend-->>API: 400 Bad Request
            API-->>Form: Error response
            Form-->>User: Toast: "Email already exists"
        else Success
            Backend->>DB: Create user record
            DB-->>Backend: User created
            Backend-->>API: 200 OK {user, token}
            API-->>Form: Success response
            Form->>Form: Show success toast
            Form->>User: Redirect to /signin
        end
    end
```

### Technical Flow

**Step 1: Form Submission**

- User fills out sign-up form (name, email, password, about)
- React Hook Form + Zod validates input client-side
- On submit: `apiSignUp(values)` is called

**Step 2: API Route Proxying**

- Call goes to `/api/auth/signup` (Next.js API route)
- This avoids CORS issues by proxying to AWS backend
- API route forwards request to AWS API Gateway

**Step 3: Backend Processing**

- Backend validates email uniqueness
- Hashes password
- Creates user record in database
- Returns user object + JWT token

**Step 4: Success Handling**

- Toast notification: "Account created successfully"
- Redirect to `/signin` page

### Code Reference

```typescript
// src/components/auth/signup-form.tsx:39-50
async function onSubmit(values: SignUpInput) {
  setIsLoading(true);
  try {
    await apiSignUp(values);
    toast({
      title: 'Success!',
      description: 'Account created successfully. Please sign in.'
    });
    router.push('/signin');
  } catch (error) {
    // Error handling...
  }
}
```

---

## Sign In Flow

### User Journey

```mermaid
sequenceDiagram
    actor User
    participant Form as SignInForm Component
    participant Validation as Zod Schema
    participant NextAuth as NextAuth Client<br/>signIn()
    participant AuthOptions as NextAuth Config<br/>(Server-side)
    participant Backend as AWS Backend API<br/>/auth/signin
    participant JWT as JWT Token Handler
    participant Session as Session Callback

    User->>Form: Enter email & password
    Form->>Validation: Validate form data

    alt Validation fails
        Validation-->>Form: Return field errors
        Form-->>User: Display validation errors
    else Validation passes
        Validation-->>Form: Data is valid
        Form->>NextAuth: signIn("credentials", {email, password})
        NextAuth->>AuthOptions: Call authorize() function
        AuthOptions->>Backend: POST /auth/signin<br/>{email, password}

        alt Invalid credentials
            Backend-->>AuthOptions: 401 Unauthorized
            AuthOptions-->>NextAuth: Return null
            NextAuth-->>Form: result.error
            Form-->>User: Toast: "Invalid email or password"
        else Valid credentials
            Backend-->>AuthOptions: 200 OK<br/>{token, user: {_id, email, name, role}}
            AuthOptions->>JWT: jwt() callback
            JWT->>JWT: Store user data in token<br/>{id, role, accessToken}
            JWT-->>AuthOptions: Return enriched token
            AuthOptions->>Session: session() callback
            Session->>Session: Add user data to session<br/>{user: {id, role}, accessToken}
            Session-->>NextAuth: Return session
            NextAuth-->>Form: result.ok = true
            Form->>Form: Show success toast
            Form->>User: Redirect to / (home)
            Form->>User: Refresh page
        end
    end
```

### Technical Flow

**Step 1: Form Submission**

- User enters email and password
- Zod validates input format
- Calls NextAuth's `signIn("credentials", {...})`

**Step 2: NextAuth Authorization**

- NextAuth invokes `authorize()` function in [src/lib/auth.ts:13](../apps/frontend/src/lib/auth.ts#L13)
- Calls backend API: `apiSignIn({email, password})`
- Backend validates credentials against database

**Step 3: JWT Token Creation**

- If authentication succeeds, backend returns:
  ```json
  {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "_id": "507f1f77bcf86cd799439011",
      "email": "user@example.com",
      "name": "John Doe",
      "role": 0
    }
  }
  ```
- NextAuth creates its own JWT token via `jwt()` callback
- Stores user ID, role, and backend accessToken in the JWT

**Step 4: Session Creation**

- `session()` callback enriches the session object
- Session now contains:
  ```typescript
  {
    user: {
      id: string,
      email: string,
      name: string,
      role: number  // 0 = user, 1 = admin
    },
    accessToken: string  // Backend JWT for API calls
  }
  ```

**Step 5: Redirect**

- Success toast shown
- Redirect to home page
- Page refresh to update UI with auth state

### Code Reference

```typescript
// src/lib/auth.ts:13-40
async authorize(credentials) {
  if (!credentials?.email || !credentials?.password) {
    throw new Error("Invalid credentials")
  }

  try {
    const data = await apiSignIn({
      email: credentials.email,
      password: credentials.password,
    })

    if (data.token && data.user) {
      return {
        id: data.user._id,
        email: data.user.email,
        name: data.user.name,
        role: data.user.role,
        accessToken: data.token,
      }
    }
    return null
  } catch (error) {
    throw new Error("Invalid email or password")
  }
}
```

---

## Session Management

### JWT Strategy

NextAuth uses JWT-based sessions (no database storage for sessions).

```mermaid
graph TD
    A[User Signs In] --> B[Backend Returns JWT Token]
    B --> C[NextAuth Creates Its Own JWT]
    C --> D[JWT Stored in HTTP-Only Cookie]
    D --> E[Every Request Includes Cookie]
    E --> F[Middleware Validates JWT]
    F --> G{Valid?}
    G -->|Yes| H[Attach Session to Request]
    G -->|No| I[Redirect to /signin]
    H --> J[Page Rendered with User Context]
```

### Session Object Structure

```typescript
// Type: src/types/next-auth.d.ts
interface Session {
  user: {
    id: string; // User's MongoDB _id
    email: string;
    name: string;
    role: number; // 0 = regular user, 1 = admin
  };
  accessToken: string; // Backend JWT for API calls
}
```

### Session Callbacks

**JWT Callback** ([src/lib/auth.ts:44-50](../apps/frontend/src/lib/auth.ts#L44-L50))

- Runs when JWT is created or updated
- Adds user metadata to the token

**Session Callback** ([src/lib/auth.ts:52-59](../apps/frontend/src/lib/auth.ts#L52-L59))

- Runs when session is accessed
- Exposes token data to the client-side session

---

## Route Protection

### Middleware-Based Protection

[src/middleware.ts](../apps/frontend/src/middleware.ts) protects routes using NextAuth's `withAuth` wrapper.

```mermaid
graph TD
    A[Request to /user/* or /admin/*] --> B{Has JWT Token?}
    B -->|No| C[Redirect to /signin]
    B -->|Yes| D{Route starts with /admin?}
    D -->|Yes| E{Role === 1?}
    D -->|No| F[Allow Access]
    E -->|Yes| F
    E -->|No| G[Redirect to / home]
    F --> H[Render Protected Page]
```

### Protected Routes

| Route Pattern        | Access Level              | Redirect on Failure |
| -------------------- | ------------------------- | ------------------- |
| `/signin`, `/signup` | Public                    | N/A                 |
| `/user/*`            | Any authenticated user    | `/signin`           |
| `/admin/*`           | Admin only (`role === 1`) | `/` (home)          |

### Middleware Code

```typescript
// src/middleware.ts:4-15
export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const isAdmin = token?.role === 1;

    // Protect admin routes
    if (req.nextUrl.pathname.startsWith('/admin') && !isAdmin) {
      return NextResponse.redirect(new URL('/', req.url));
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        // Allow public auth pages
        if (
          req.nextUrl.pathname.startsWith('/signin') ||
          req.nextUrl.pathname.startsWith('/signup')
        ) {
          return true;
        }

        // Require token for protected routes
        if (req.nextUrl.pathname.startsWith('/user') || req.nextUrl.pathname.startsWith('/admin')) {
          return !!token;
        }

        return true;
      }
    }
  }
);
```

---

## Sign Out Flow

```mermaid
sequenceDiagram
    actor User
    participant Client as Client Component
    participant NextAuth as NextAuth Client
    participant Server as NextAuth Server
    participant Cookie as HTTP-Only Cookie

    User->>Client: Click "Sign Out"
    Client->>NextAuth: signOut()
    NextAuth->>Server: POST /api/auth/signout
    Server->>Cookie: Clear session cookie
    Cookie-->>Server: Cookie deleted
    Server-->>NextAuth: Success
    NextAuth->>Client: Redirect to / (home)
    Client->>User: Show signed out state
```

### Usage Example

```typescript
import { signOut } from "next-auth/react"

// In a component
<Button onClick={() => signOut({ callbackUrl: "/" })}>
  Sign Out
</Button>
```

---

## Error Handling

### Client-Side Error Types

Defined in [src/types/errors.ts](../apps/frontend/src/types/errors.ts):

| Error Type        | Description             | Retry? |
| ----------------- | ----------------------- | ------ |
| `ValidationError` | Input validation failed | No     |
| `ClientError`     | 4xx HTTP errors         | No     |
| `ServerError`     | 5xx HTTP errors         | Yes    |
| `NetworkError`    | DNS/connection failure  | Yes    |
| `TimeoutError`    | Request timeout (30s)   | Yes    |

### Retry Logic

The API client ([src/lib/api.ts:68-129](../apps/frontend/src/lib/api.ts#L68-L129)) implements:

- **Max retries**: 3 attempts
- **Backoff strategy**: Exponential (1s, 2s, 4s)
- **Timeout**: 30 seconds per request
- **Retryable errors**: 5xx, network errors, timeouts
- **Non-retryable**: 4xx, validation errors

### Error Flow Diagram

```mermaid
graph TD
    A[API Request] --> B{Request Succeeds?}
    B -->|Yes| C[Return Data]
    B -->|No| D{Error Type?}
    D -->|4xx Client Error| E[Show Error Toast]
    D -->|5xx Server Error| F{Retry Attempt < 3?}
    D -->|Network Error| F
    D -->|Timeout Error| F
    F -->|Yes| G[Wait Exponential Backoff]
    G --> A
    F -->|No| E
```

---

## Data Flow Summary

### Complete Authentication Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Unauthenticated
    Unauthenticated --> SignUpForm: User clicks "Sign Up"
    SignUpForm --> Backend: POST /auth/signup
    Backend --> SignUpForm: User created
    SignUpForm --> SignInPage: Redirect to /signin

    Unauthenticated --> SignInForm: User clicks "Sign In"
    SignInPage --> SignInForm: Render form
    SignInForm --> NextAuth: signIn("credentials")
    NextAuth --> Backend: Validate credentials
    Backend --> NextAuth: Return JWT + user data
    NextAuth --> JWTToken: Create NextAuth JWT
    JWTToken --> Session: Create session object
    Session --> Authenticated: Set HTTP-only cookie

    Authenticated --> ProtectedRoute: Access /user/* or /admin/*
    ProtectedRoute --> Middleware: Validate JWT
    Middleware --> RoleCheck: Check user role
    RoleCheck --> Authorized: role === 1 (for admin routes)
    RoleCheck --> Authorized: Any role (for user routes)
    Authorized --> PageRender: Render page

    Authenticated --> SignOut: User clicks "Sign Out"
    SignOut --> Unauthenticated: Clear session cookie

    Authenticated --> [*]: Session expires (30 days)
```

---

## Security Considerations

### ✅ Implemented Safeguards

1. **HTTP-Only Cookies**: JWT tokens stored in HTTP-only cookies (XSS protection)
2. **CORS Proxying**: Sign-up uses Next.js API route to avoid CORS issues
3. **Credential Validation**: Zod schemas validate all inputs
4. **Password Hashing**: Backend handles password hashing (never stored plain-text)
5. **Role-Based Access**: Middleware enforces admin-only routes
6. **Session Expiry**: 30-day max age on JWT tokens
7. **Error Sanitization**: Generic error messages to avoid information leakage

### ⚠️ Security Notes

- **NEXTAUTH_SECRET**: Must be set in production environment variables
- **Token Storage**: Backend JWT stored in NextAuth session (exposed to client)
- **HTTPS Required**: Production must use HTTPS for secure cookie transmission
- **Token Refresh**: No automatic token refresh implemented (requires re-authentication after 30 days)

---

## Environment Configuration

Required environment variables:

```bash
# .env.local (Next.js environment)
NEXT_PUBLIC_API_URL=https://api.example.com/api
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-secret-key-here

# Backend API URL for server-side calls
# (NEXT_PUBLIC_ prefix makes it available to client)
```

See [.env.example](../apps/frontend/.env.example) for full configuration.

---

## API Endpoints Used

### Backend REST API

| Endpoint           | Method | Auth Required | Description                   |
| ------------------ | ------ | ------------- | ----------------------------- |
| `/auth/signup`     | POST   | No            | Create new user account       |
| `/auth/signin`     | POST   | No            | Authenticate user credentials |
| `/products`        | GET    | No            | Fetch product list            |
| `/categories`      | GET    | No            | Fetch category list           |
| `/product/create`  | POST   | Yes (Admin)   | Create new product            |
| `/category/create` | POST   | Yes (Admin)   | Create new category           |

### Next.js API Routes

| Route                     | Method | Description                       |
| ------------------------- | ------ | --------------------------------- |
| `/api/auth/signup`        | POST   | Proxies to backend `/auth/signup` |
| `/api/auth/[...nextauth]` | \*     | NextAuth.js handlers              |

---

## Type Definitions

### User Object

```typescript
// From backend API response
interface BackendUser {
  _id: string; // MongoDB ObjectId
  email: string;
  name: string;
  role: number; // 0 = user, 1 = admin
  about?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

### Auth Response

```typescript
// src/types/user.ts
interface AuthResponse {
  token: string; // JWT from backend
  user: {
    _id: string;
    email: string;
    name: string;
    role: number;
  };
}
```

### NextAuth Session

```typescript
// src/types/next-auth.d.ts
interface Session {
  user: {
    id: string; // Transformed from _id
    email: string;
    name: string;
    role: number;
  };
  accessToken: string; // Backend JWT
}
```

---

## Testing Auth Flow

### Manual Testing Checklist

- [ ] Sign up with new account → success toast → redirect to /signin
- [ ] Sign up with existing email → error toast
- [ ] Sign in with valid credentials → success toast → redirect to home
- [ ] Sign in with invalid credentials → error toast
- [ ] Access `/user/dashboard` without auth → redirect to /signin
- [ ] Access `/admin/dashboard` as regular user → redirect to home
- [ ] Access `/admin/dashboard` as admin → page renders
- [ ] Sign out → redirect to home → protected routes blocked

### Test User Roles

```typescript
// Regular user
{ email: "user@test.com", password: "test123", role: 0 }

// Admin user
{ email: "admin@test.com", password: "admin123", role: 1 }
```

---

## Troubleshooting

### Common Issues

**Issue**: "Invalid credentials" error on sign in

- Check backend API is running and accessible
- Verify `NEXT_PUBLIC_API_URL` environment variable
- Check network tab for 401/500 responses

**Issue**: Redirected to /signin on protected routes

- Check session cookie exists (browser DevTools → Application → Cookies)
- Verify `NEXTAUTH_SECRET` is set
- Check middleware matcher includes the route

**Issue**: CORS errors during sign up

- Ensure using `/api/auth/signup` route (not direct AWS API)
- Check Next.js API route is proxying correctly

**Issue**: Admin routes accessible to regular users

- Verify middleware role check logic
- Check user role in session (should be 0 or 1)
- Clear cookies and re-authenticate

---

## Future Enhancements

- [ ] Email verification flow
- [ ] Password reset functionality
- [ ] OAuth providers (Google, GitHub)
- [ ] Remember me functionality
- [ ] Two-factor authentication
- [ ] Session refresh mechanism
- [ ] Activity logging (sign-in history)
- [ ] Account deletion flow

---

## Related Documentation

- [NextAuth.js Documentation](https://next-auth.js.org/)
- [Backend API Documentation](https://github.com/kelvinmwega/car-parts-e-commerce)
- [CLAUDE.md](../apps/frontend/CLAUDE.md) - Project context for AI assistants
- [ENVIRONMENT_SETUP.md](ENVIRONMENT_SETUP.md) - Environment configuration guide
