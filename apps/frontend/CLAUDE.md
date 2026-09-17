# Frontend CLAUDE.md — Next.js Application

> Modern e-commerce storefront for Car Parts platform

## Stack

- **Framework**: Next.js 15.1.4 (App Router + RSC)
- **Language**: TypeScript 5.7 (strict)
- **UI**: React 19 + Tailwind CSS + shadcn/ui
- **Auth**: NextAuth.js 4.24 (JWT strategy)
- **Forms**: React Hook Form + Zod
- **State**: Zustand (client), RSC (server)
- **Testing**: Jest, Playwright

## Structure

```
src/
├── app/                      # Next.js App Router
│   ├── (auth)/               # Auth routes (signin, signup)
│   ├── (dashboard)/          # Protected routes (user, admin)
│   ├── api/                  # API routes
│   ├── products/             # Product pages
│   ├── layout.tsx            # Root layout
│   └── page.tsx              # Homepage
├── components/
│   ├── auth/                 # Auth forms
│   ├── layout/               # Navbar, footer
│   ├── products/             # Product components
│   ├── providers/            # Context providers
│   └── ui/                   # shadcn/ui components
├── lib/
│   ├── api.ts                # API client
│   ├── auth.ts               # NextAuth config
│   ├── validations.ts        # Zod schemas
│   └── utils.ts              # Helpers
├── types/                    # Frontend-specific types
├── hooks/                    # Custom hooks
└── middleware.ts             # Route protection
```

## Commands

```bash
npm run dev          # Dev server (localhost:3000)
npm run build        # Production build
npm run type-check   # TypeScript check
npm run lint         # ESLint
npm test             # Jest tests
npm run test:e2e     # Playwright E2E
```

## Component Patterns

### Server vs Client Components

```typescript
// Server Component (default) - data fetching, SEO
export default async function Page() {
  const products = await getProducts();
  return <ProductGrid products={products} />;
}

// Client Component - interactivity, hooks
"use client";
export function SignInForm() {
  const [isLoading, setIsLoading] = useState(false);
  // ...
}
```

### Form Pattern

```typescript
"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signInSchema, SignInData } from "@/lib/validations";

export function SignInForm() {
  const form = useForm<SignInData>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: SignInData) {
    try {
      await signIn("credentials", values);
      router.push("/user");
    } catch (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  }

  return <Form {...form}>{/* fields */}</Form>;
}
```

### Loading State

```typescript
const [isLoading, setIsLoading] = useState(false);

<Button disabled={isLoading}>
  {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
  Submit
</Button>
```

## Auth & Routes

### User Roles

```typescript
enum UserRole {
  USER = 0, // Customer
  ADMIN = 1 // Administrator
}
```

### Protected Routes (middleware.ts)

| Route                     | Access        | Redirect    |
| ------------------------- | ------------- | ----------- |
| `/`, `/signin`, `/signup` | Public        | -           |
| `/user/*`                 | Authenticated | → `/signin` |
| `/admin/*`                | Admin only    | → `/`       |

### Session Access

```typescript
// Server Component
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
const session = await getServerSession(authOptions);

// Client Component
import { useSession } from 'next-auth/react';
const { data: session, status } = useSession();
```

## API Integration

### API Client (src/lib/api.ts)

```typescript
import { signIn, signUp, getProducts, createProduct } from '@/lib/api';

// Auth
const auth = await signIn({ email, password });
const user = await signUp({ name, email, password });

// Products
const products = await getProducts({ limit: 20, category: 'brakes' });
const product = await getProduct(id);
const newProduct = await createProduct(formData, token);

// Categories
const categories = await getCategories();
```

### Error Types

```typescript
NetworkError; // Connection failure (retryable)
TimeoutError; // Request timeout (retryable)
ServerError; // 5xx response (retryable)
ClientError; // 4xx response (non-retryable)
ValidationError; // Zod failure (non-retryable)
```

## UI Components (shadcn/ui)

```bash
# Add new component
npx shadcn-ui@latest add button card form input
```

Available: `Button`, `Card`, `Form`, `Input`, `Select`, `Dialog`, `Toast`, `Table`, `Badge`, `Avatar`, `Skeleton`, etc.

## Validation Schemas

```typescript
// src/lib/validations.ts
import { z } from 'zod';

export const signInSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6)
});

export const signUpSchema = z.object({
  name: z.string().min(2).max(32),
  email: z.string().email(),
  password: z.string().min(8),
  about: z.string().optional()
});

export const productSchema = z.object({
  name: z.string().min(1),
  description: z.string(),
  price: z.number().positive(),
  category: z.string(),
  quantity: z.number().int().nonnegative()
});
```

## Environment Variables

```bash
# .env.local
NEXT_PUBLIC_API_URL=http://localhost:8000/api
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=<openssl rand -base64 32>
```

## File Naming

- Components: `kebab-case.tsx` (e.g., `signin-form.tsx`)
- Pages: `page.tsx`, `layout.tsx`
- Types: `kebab-case.ts`
- Utils: `kebab-case.ts`

---

See `AUTH_FLOW_DOCUMENTATION.md` for auth sequence diagrams.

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

- [AUTH_FLOW_DOCUMENTATION.md](../../docs/AUTH_FLOW_DOCUMENTATION.md) - Complete auth flow with diagrams
- [ENVIRONMENT_SETUP.md](../../docs/ENVIRONMENT_SETUP.md) - Environment setup guide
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
