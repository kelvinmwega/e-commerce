# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 🎯 Project Mission

**Car Parts E-Commerce Platform** - A modern, production-ready e-commerce application for selling automotive parts online. This project serves as a **hands-on learning environment for AI-assisted product development**, applying industry-standard practices and cutting-edge technologies to build a real-world SaaS product.

### Core Objectives

1. **E-Commerce Platform**: Full-featured online store for car parts with customer-facing storefront and admin back-office
2. **Learning Lab**: Practical experience in modern full-stack development using AI pair programming
3. **Industry Standards**: Implement best practices for scalability, security, type safety, and user experience
4. **AI-First Development**: Leverage Claude Code and AI agents for architecture design, implementation, and testing

---

## 🏗️ Technology Stack

### Frontend (Current Repository)

- **Framework**: Next.js 15.1.4 (App Router with RSC)
- **Language**: TypeScript 5.7.3 (strict mode)
- **UI Framework**: React 19.0.0
- **Styling**: Tailwind CSS 3.4.17 + shadcn/ui (Radix UI primitives)
- **Authentication**: NextAuth.js 4.24.11 (JWT strategy)
- **Forms**: React Hook Form 7.65.0 + Zod 3.25.76 validation
- **State Management**: Zustand 5.0.2 (client state), React Server Components (server state)
- **Icons**: Lucide React 0.468.0
- **Testing**: Jest 29.7.0, React Testing Library 16.1.0, Playwright 1.49.1
- **Node**: 20+ (LTS)

### Backend API

- **Repository**: [car-parts-e-commerce](https://github.com/kelvinmwega/car-parts-e-commerce)
- **API**: RESTful API (AWS-hosted, details in backend repo)
- **Default URL**: `http://localhost:8000/api` (dev), AWS API Gateway (prod)

### Design System

- **Component Library**: shadcn/ui (customizable, copy-paste components)
- **Design Tokens**: CSS variables in [src/app/globals.css](src/app/globals.css)
- **Typography**: Inter font (Next.js font optimization)
- **Icons**: Lucide React (tree-shakeable)

---

## 📁 Project Structure

```
car-parts-e-commerce-front-end/
├── src/
│   ├── app/                        # Next.js App Router
│   │   ├── (auth)/                 # Auth route group (shared layout)
│   │   │   ├── signin/
│   │   │   │   └── page.tsx        # Sign in page
│   │   │   └── signup/
│   │   │       └── page.tsx        # Sign up page
│   │   ├── (dashboard)/            # Dashboard route group
│   │   │   ├── admin/
│   │   │   │   └── page.tsx        # Admin dashboard (role: 1)
│   │   │   └── user/
│   │   │       └── page.tsx        # User dashboard
│   │   ├── api/                    # API routes
│   │   │   └── auth/
│   │   │       └── signup/         # Proxy signup to avoid CORS
│   │   ├── server-error/
│   │   │   └── page.tsx            # Error boundary page
│   │   ├── layout.tsx              # Root layout (providers, fonts)
│   │   ├── page.tsx                # Homepage (product catalog)
│   │   ├── error.tsx               # Error boundary
│   │   ├── global-error.tsx        # Global error handler
│   │   └── globals.css             # Global styles + Tailwind
│   │
│   ├── components/                 # React components
│   │   ├── auth/
│   │   │   ├── signin-form.tsx     # Sign in form (client component)
│   │   │   └── signup-form.tsx     # Sign up form (client component)
│   │   ├── layout/
│   │   │   └── navbar.tsx          # Navigation bar
│   │   ├── products/
│   │   │   └── product-grid.tsx    # Product grid display
│   │   ├── providers/
│   │   │   └── session-provider.tsx # NextAuth session provider
│   │   ├── ui/                     # shadcn/ui components
│   │   │   ├── button.tsx
│   │   │   ├── card.tsx
│   │   │   ├── form.tsx
│   │   │   ├── input.tsx
│   │   │   ├── toast.tsx
│   │   │   └── ...                 # 15+ UI primitives
│   │   └── error-boundary.tsx      # Error boundary component
│   │
│   ├── lib/                        # Core utilities
│   │   ├── api.ts                  # Centralized API client
│   │   ├── auth.ts                 # NextAuth configuration
│   │   ├── env.ts                  # Environment validation
│   │   ├── utils.ts                # Helper functions (cn, etc.)
│   │   └── validations.ts          # Zod schemas
│   │
│   ├── types/                      # TypeScript types
│   │   ├── errors.ts               # Custom error classes
│   │   ├── next-auth.d.ts          # NextAuth module augmentation
│   │   ├── product.ts              # Product/Category types
│   │   └── user.ts                 # User/Auth types
│   │
│   ├── hooks/                      # Custom React hooks
│   │   └── use-toast.ts            # Toast notification hook
│   │
│   └── middleware.ts               # NextAuth route protection
│
├── public/                         # Static assets
├── .env.example                    # Environment template
├── .env.development                # Development config
├── next.config.ts                  # Next.js configuration
├── tailwind.config.ts              # Tailwind configuration
├── tsconfig.json                   # TypeScript configuration
├── components.json                 # shadcn/ui configuration
├── AUTH_FLOW_DOCUMENTATION.md      # Auth flow diagrams
└── CLAUDE.md                       # This file
```

---

## 🔑 Authentication & Authorization

### Architecture Overview

- **Strategy**: NextAuth.js with Credentials Provider + JWT sessions
- **Token Storage**: HTTP-only cookies (secure, XSS-protected)
- **Session Duration**: 30 days
- **Backend Integration**: JWT from backend API stored in NextAuth session

### Authentication Flow

See [AUTH_FLOW_DOCUMENTATION.md](AUTH_FLOW_DOCUMENTATION.md) for detailed sequence diagrams.

**Key Files**:

- [src/lib/auth.ts](src/lib/auth.ts) - NextAuth configuration
- [src/middleware.ts](src/middleware.ts) - Route protection
- [src/components/auth/signin-form.tsx](src/components/auth/signin-form.tsx) - Sign in UI
- [src/components/auth/signup-form.tsx](src/components/auth/signup-form.tsx) - Sign up UI

### User Roles

```typescript
// Defined in src/types/user.ts and backend
enum UserRole {
  USER = 0, // Regular customer (browse, purchase, view orders)
  ADMIN = 1 // Administrator (back-office access, manage products/categories)
}
```

### Protected Routes

| Route Pattern        | Access Level              | Middleware Logic                       |
| -------------------- | ------------------------- | -------------------------------------- |
| `/signin`, `/signup` | Public                    | No auth required                       |
| `/` (homepage)       | Public                    | No auth required                       |
| `/user/*`            | Authenticated users only  | Redirect to `/signin` if not logged in |
| `/admin/*`           | Admin only (`role === 1`) | Redirect to `/` if not admin           |

**Implementation**: [src/middleware.ts:4-43](src/middleware.ts#L4-L43)

### Session Management

```typescript
// Access session in Server Components
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';

const session = await getServerSession(authOptions);
// session.user.id, session.user.role, session.accessToken

// Access session in Client Components
import { useSession } from 'next-auth/react';

const { data: session, status } = useSession();
// status: "loading" | "authenticated" | "unauthenticated"
```

---

## 🌐 API Integration

### API Client ([src/lib/api.ts](src/lib/api.ts))

Centralized HTTP client with:

- ✅ Automatic retry logic (exponential backoff)
- ✅ Request timeout (30s default)
- ✅ Error classification (NetworkError, TimeoutError, ValidationError, etc.)
- ✅ Type-safe response handling
- ✅ Environment-based URL configuration

### API Functions

#### Authentication

```typescript
// src/lib/api.ts
signIn(data: SignInData): Promise<AuthResponse>
signUp(data: SignUpData): Promise<AuthResponse>
```

#### Products

```typescript
getProducts(params?: GetProductsParams): Promise<Product[]>
getProduct(id: string): Promise<Product>
createProduct(data: FormData, token: string): Promise<Product>
```

#### Categories

```typescript
getCategories(): Promise<Category[]>
getCategory(id: string): Promise<Category>
createCategory(name: string, token: string): Promise<Category>
```

#### Utilities

```typescript
getProductImageUrl(productId: string): string
checkAPIHealth(): Promise<{ healthy: boolean; latencyMs?: number; error?: string }>
```

### Backend API Endpoints

| Endpoint             | Method | Auth  | Description                           |
| -------------------- | ------ | ----- | ------------------------------------- |
| `/auth/signin`       | POST   | No    | User login                            |
| `/auth/signup`       | POST   | No    | User registration                     |
| `/products`          | GET    | No    | List products (paginated, filterable) |
| `/product/:id`       | GET    | No    | Get single product                    |
| `/product/create`    | POST   | Admin | Create product (FormData with image)  |
| `/product/photo/:id` | GET    | No    | Get product image                     |
| `/categories`        | GET    | No    | List all categories                   |
| `/category/:id`      | GET    | No    | Get single category                   |
| `/category/create`   | POST   | Admin | Create category                       |

### API Response Format

Backend uses nested response wrapper:

```typescript
{
  success: boolean,
  data: T,           // Actual data
  message?: string
}
```

API client automatically unwraps `response.data` for convenience.

### Error Handling

Custom error classes in [src/types/errors.ts](src/types/errors.ts):

```typescript
NetworkError; // DNS, connection failure (retryable)
TimeoutError; // Request timeout (retryable)
ServerError; // 5xx responses (retryable)
ClientError; // 4xx responses (non-retryable)
ValidationError; // Zod validation failures (non-retryable)
```

**Retry Strategy**:

- Max 3 attempts
- Exponential backoff (1s → 2s → 4s)
- Only retries 5xx, network, and timeout errors
- Never retries 4xx or validation errors

---

## 🎨 UI/UX Patterns

### Component Architecture

- **Server Components (default)**: Use for static content, data fetching, SEO
- **Client Components (`"use client"`)**: Use for interactivity, hooks, browser APIs
- **Composition Pattern**: Break down complex UIs into smaller, reusable components

### Form Handling

Standard pattern using React Hook Form + Zod:

```typescript
// Example: src/components/auth/signin-form.tsx:28-66
const form = useForm<SignInInput>({
  resolver: zodResolver(signInSchema), // Zod validation
  defaultValues: { email: '', password: '' }
});

async function onSubmit(values: SignInInput) {
  try {
    await apiCall(values);
    toast({ title: 'Success', description: '...' });
    router.push('/destination');
  } catch (error) {
    if (error instanceof ValidationError) {
      // Handle validation errors
    }
    toast({
      title: 'Error',
      description: error.message,
      variant: 'destructive'
    });
  }
}
```

### Validation Schemas

All schemas in [src/lib/validations.ts](src/lib/validations.ts):

- `signInSchema` - Email + password (6+ chars)
- `signUpSchema` - Name, email, password, optional about
- `productSchema` - Name, description, price, category, quantity, shipping
- `categorySchema` - Name (2+ chars)

### Toast Notifications

```typescript
import { useToast } from '@/hooks/use-toast';

const { toast } = useToast();

toast({
  title: 'Title',
  description: 'Message',
  variant: 'default' | 'destructive'
});
```

### Loading States

```typescript
const [isLoading, setIsLoading] = useState(false)

<Button disabled={isLoading}>
  {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
  Submit
</Button>
```

### shadcn/ui Components

Available components (see [src/components/ui/](src/components/ui/)):

- `Button`, `Input`, `Textarea`, `Select`
- `Card`, `Badge`, `Avatar`, `Separator`
- `Form`, `Label`, `Toast`, `Alert`
- `Dialog`, `Dropdown Menu`, `Tabs`
- `Table`, `Skeleton`

**Adding new components**:

```bash
npx shadcn-ui@latest add [component-name]
```

---

## 🛠️ Development Workflow

### Common Commands

```bash
npm run dev           # Start dev server (http://localhost:3000)
npm run build         # Production build
npm start             # Start production server
npm run type-check    # TypeScript validation (no emit)
npm run lint          # ESLint
npm run format        # Prettier
npm test              # Jest unit tests
npm run test:e2e      # Playwright E2E tests
```

### Adding a New Feature

1. **Define types** in `src/types/` (if new domain entities)
2. **Add validation schema** in `src/lib/validations.ts` (if forms involved)
3. **Create API functions** in `src/lib/api.ts` (if backend calls needed)
4. **Build UI components** in `src/components/`
5. **Create page** in `src/app/` (follow Next.js App Router conventions)
6. **Update middleware** if route protection needed
7. **Add tests** (unit tests in `__tests__/`, E2E in `e2e/`)

### File Naming Conventions

- **Components**: `kebab-case.tsx` (e.g., `signin-form.tsx`)
- **Types**: `kebab-case.ts` (e.g., `next-auth.d.ts`)
- **Utils/Lib**: `kebab-case.ts` (e.g., `api.ts`)
- **Pages**: `page.tsx` (Next.js convention)
- **Layouts**: `layout.tsx` (Next.js convention)

### Code Style

- **TypeScript**: Strict mode enabled
- **Imports**: Absolute imports using `@/` alias
- **Formatting**: Prettier (2 spaces, semicolons, trailing commas)
- **Linting**: ESLint with Next.js config
- **Naming**:
  - Components: PascalCase (`ProductGrid`)
  - Functions: camelCase (`getProducts`)
  - Constants: UPPER_SNAKE_CASE (`API_URL`)
  - Types/Interfaces: PascalCase (`Product`, `AuthResponse`)

---

## 🚦 Routing Architecture

### Next.js App Router Patterns

**Route Groups** (parentheses = no URL segment):

- `(auth)/` - Groups signin/signup pages (can share layout)
- `(dashboard)/` - Groups user/admin dashboards

**Dynamic Routes** (not yet implemented):

- `[id]/` - Single dynamic segment (e.g., `/product/[id]/page.tsx`)
- `[...slug]/` - Catch-all segments (e.g., `/category/[...slug]/page.tsx`)

**Special Files**:

- `page.tsx` - Route UI
- `layout.tsx` - Shared UI wrapper
- `loading.tsx` - Suspense fallback (not yet implemented)
- `error.tsx` - Error boundary
- `not-found.tsx` - 404 page (not yet implemented)

### Current Routes

| URL             | File                             | Type   | Auth       |
| --------------- | -------------------------------- | ------ | ---------- |
| `/`             | `app/page.tsx`                   | Server | Public     |
| `/signin`       | `app/(auth)/signin/page.tsx`     | Client | Public     |
| `/signup`       | `app/(auth)/signup/page.tsx`     | Client | Public     |
| `/user`         | `app/(dashboard)/user/page.tsx`  | Server | Required   |
| `/admin`        | `app/(dashboard)/admin/page.tsx` | Server | Admin only |
| `/server-error` | `app/server-error/page.tsx`      | Client | Public     |

---

## 🧪 Testing Strategy

### Unit Tests (Jest + RTL)

- Test business logic, utilities, custom hooks
- Test component rendering and user interactions
- Mock API calls using Jest mocks

### E2E Tests (Playwright)

- Test critical user flows (auth, checkout, admin workflows)
- Test across browsers (Chromium, Firefox, WebKit)
- Visual regression testing

### Testing Checklist for Features

- [ ] Type checking passes (`npm run type-check`)
- [ ] Linting passes (`npm run lint`)
- [ ] Unit tests written for logic
- [ ] E2E test for user flow
- [ ] Manual testing in dev environment
- [ ] Error states handled gracefully
- [ ] Loading states implemented
- [ ] Responsive design verified (mobile, tablet, desktop)

---

## 🔐 Security Best Practices

### Implemented

✅ **HTTP-only cookies** for session tokens (XSS protection)
✅ **CSRF protection** (NextAuth built-in)
✅ **Input validation** (Zod schemas client + backend validation)
✅ **Role-based access control** (middleware enforcement)
✅ **Password hashing** (backend handles via bcrypt)
✅ **Secure headers** (Next.js defaults)
✅ **Environment variable validation** (runtime checks in `src/lib/env.ts`)

### Guidelines

- ⚠️ Never commit `.env.local` or secrets
- ⚠️ Always validate user input (client + server)
- ⚠️ Use `NEXTAUTH_SECRET` in production (generate with `openssl rand -base64 32`)
- ⚠️ Sanitize error messages (don't leak stack traces to users)
- ⚠️ Use HTTPS in production
- ⚠️ Keep dependencies updated (`npm audit fix`)

---

## 🌍 Environment Configuration

### Required Environment Variables

```bash
# .env.local (Git-ignored, local dev)
NEXT_PUBLIC_API_URL=http://localhost:8000/api  # Backend API URL
NEXTAUTH_URL=http://localhost:3000             # App URL
NEXTAUTH_SECRET=your-secret-here               # NextAuth encryption key

# Optional
NODE_ENV=development                            # development | production
```

### Environment Validation

Runtime validation in [src/lib/env.ts](src/lib/env.ts):

- Throws error if required variables missing
- Validates URL formats
- Provides type-safe `ENV` object

**Usage**:

```typescript
import { ENV } from '@/lib/env';

const apiUrl = ENV.NEXT_PUBLIC_API_URL;
const isProduction = ENV.SERVER.IS_PRODUCTION;
```

---

## 📚 Learning Resources & Documentation

### Official Docs

- [Next.js 15 Docs](https://nextjs.org/docs)
- [React 19 Docs](https://react.dev)
- [NextAuth.js](https://next-auth.js.org/)
- [shadcn/ui](https://ui.shadcn.com)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [TypeScript](https://www.typescriptlang.org/docs)
- [Zod](https://zod.dev/)
- [React Hook Form](https://react-hook-form.com/)

### Project Documentation

- [AUTH_FLOW_DOCUMENTATION.md](AUTH_FLOW_DOCUMENTATION.md) - Complete auth flow with diagrams
- [ENVIRONMENT_SETUP.md](ENVIRONMENT_SETUP.md) - Environment setup guide
- [README.md](README.md) - Quick start guide
- Backend API: [car-parts-e-commerce](https://github.com/kelvinmwega/car-parts-e-commerce)

---

## 🚀 Planned Features (Roadmap)

### Phase 1: Core E-Commerce (In Progress)

- [x] Authentication & authorization
- [x] Product catalog display
- [x] Admin back-office foundation
- [ ] Product detail pages
- [ ] Shopping cart functionality
- [ ] Checkout flow
- [ ] Order management
- [ ] User profile management

### Phase 2: Enhanced Back-Office

- [ ] Inventory management
- [ ] Order fulfillment dashboard
- [ ] Analytics & reporting
- [ ] Customer management
- [ ] Bulk product import/export
- [ ] Image upload & optimization

### Phase 3: Advanced Features

- [ ] Search & filtering (Algolia/ElasticSearch)
- [ ] Product reviews & ratings
- [ ] Wishlist functionality
- [ ] Email notifications (SendGrid/Resend)
- [ ] Payment integration (Stripe/Braintree)
- [ ] Shipping calculator
- [ ] Discount codes & promotions

### Phase 4: Performance & Scale

- [ ] Redis caching layer
- [ ] CDN for images (Cloudinary/AWS S3)
- [ ] Database optimization
- [ ] API rate limiting
- [ ] Monitoring & logging (Sentry, LogRocket)
- [ ] Load testing & optimization

---

## 🎓 AI-Assisted Development Guidelines

### Working with Claude Code

This project is designed for AI-assisted development. When implementing features:

1. **Start with Architecture**: Discuss design patterns, data models, and API contracts before coding
2. **Type Safety First**: Define TypeScript types/interfaces before implementation
3. **Iterative Refinement**: Build incrementally, test frequently, refactor confidently
4. **Documentation**: Keep CLAUDE.md, AUTH_FLOW_DOCUMENTATION.md, and code comments updated
5. **Standards Compliance**: Follow industry best practices (SOLID, DRY, KISS)

### AI Collaboration Patterns

- **Code Reviews**: Ask Claude to review implementation for security, performance, accessibility
- **Debugging**: Provide error messages, stack traces, and context for troubleshooting
- **Refactoring**: Request suggestions for code quality improvements
- **Documentation**: Generate or update docs (JSDoc, README, architecture diagrams)
- **Testing**: Co-create unit tests, E2E tests, and edge case scenarios

### Example Prompts

```
"Review the checkout flow for security vulnerabilities"
"Optimize the product grid for performance (React.memo, useMemo)"
"Generate E2E test cases for the admin product creation flow"
"Create a mermaid diagram showing the order placement flow"
"Refactor src/lib/api.ts to use a generic request wrapper"
```

---

## 🐛 Troubleshooting

### Common Issues

**Issue**: `NEXTAUTH_SECRET` warning in console
**Fix**: Set `NEXTAUTH_SECRET` in `.env.local` (use `openssl rand -base64 32`)

**Issue**: API calls fail with CORS errors
**Fix**:

- Sign-up: Use `/api/auth/signup` (Next.js API route proxy)
- Other calls: Verify backend CORS settings allow `http://localhost:3000`

**Issue**: TypeScript errors after adding new dependencies
**Fix**: Restart TypeScript server in VSCode (`Cmd+Shift+P` → "Restart TS Server")

**Issue**: Environment variables not updating
**Fix**: Restart dev server (`Ctrl+C`, then `npm run dev`)

**Issue**: Session not persisting after login
**Fix**:

- Clear browser cookies
- Verify `NEXTAUTH_URL` matches your app URL
- Check browser console for cookie errors

**Issue**: Middleware redirect loop
**Fix**: Check middleware matcher in `src/middleware.ts:42` doesn't include public routes

**Issue**: Build fails with module not found
**Fix**: Verify all imports use `@/` alias and paths are correct in `tsconfig.json`

---

## 🤝 Contributing Guidelines

### For AI-Assisted Development

1. **Understand Context**: Read CLAUDE.md and AUTH_FLOW_DOCUMENTATION.md before making changes
2. **Follow Patterns**: Match existing code style, naming conventions, and architecture
3. **Type Safety**: Never use `any` types; prefer strict typing
4. **Test Before Commit**: Run `npm run type-check`, `npm run lint`, and manual testing
5. **Update Docs**: If changing auth, API, or architecture, update relevant docs
6. **Atomic Commits**: One feature/fix per commit with clear messages

### Git Workflow

```bash
# Feature branch
git checkout -b feature/product-detail-page

# Make changes...

# Type check & lint
npm run type-check && npm run lint

# Commit
git add .
git commit -m "feat: Add product detail page with image gallery"

# Push
git push origin feature/product-detail-page
```

---

## 📞 Support & Feedback

### Issues & Questions

- GitHub Issues: [Create Issue](https://github.com/kelvinmwega/car-parts-e-commerce-front-end/issues)
- Backend Issues: [Backend Repo](https://github.com/kelvinmwega/car-parts-e-commerce/issues)

### Maintainer

- **Kelvin Mwega** - Cloud Application Developer, AI-Cloud Architect
- **Company**: App Artery (AI-powered dev studio)

---

## 📄 License

MIT License - See LICENSE file for details

---

**Last Updated**: 2025-11-14
**Next.js Version**: 15.1.4
**Status**: Active Development (Phase 1)
