# React 16 → Next.js + shadcn/ui Refactoring Guide

**Version:** 1.0
**Target:** Car Parts E-Commerce Application
**Author:** Technical Migration Team
**Last Updated:** October 2025

---

## Table of Contents

1. [Overview](#overview)
2. [Tech Stack Comparison](#tech-stack-comparison)
3. [Environment Setup](#environment-setup)
4. [Project Structure Refactor](#project-structure-refactor)
5. [Migration Process](#migration-process)
6. [Integrating shadcn/ui](#integrating-shadcnui)
7. [API Layer Migration](#api-layer-migration)
8. [Authentication & State Management](#authentication--state-management)
9. [Testing & Validation](#testing--validation)
10. [Performance & Deployment](#performance--deployment)
11. [Final Checklist & Migration Summary](#final-checklist--migration-summary)
12. [Appendix](#appendix)

---

## Overview

### Goal

Migrate a legacy React 16.8.6 e-commerce application (running on Node 14) to a modern Next.js 14+ application with shadcn/ui components, TypeScript, Tailwind CSS, and contemporary tooling. This migration will transform a client-side-only React app using Create React App (CRA) into a production-ready, server-rendered Next.js application.

### Expected Benefits

- **Performance**: Server-side rendering (SSR), static site generation (SSG), and automatic code splitting
- **SEO**: Improved search engine visibility through server-rendered pages
- **Developer Experience**: TypeScript type safety, hot module replacement, and modern tooling
- **UI Consistency**: Unified design system with shadcn/ui and Tailwind CSS
- **Maintainability**: Better file organization, API routes co-located with frontend code
- **Security**: Built-in security headers, environment variable management, and modern authentication patterns

### Scope

This guide covers:

- Converting React 16.8.6 → Next.js 14+ (App Router)
- Migrating from JavaScript → TypeScript
- Replacing custom CSS/inline styles → Tailwind CSS
- Integrating shadcn/ui component library
- Modernizing routing from `react-router-dom` v5 → Next.js App Router
- Refactoring API calls to leverage Next.js API routes and Server Components
- Updating authentication patterns for modern Next.js
- Migrating from Node 14 → Node 20+ LTS

> ⚠️ **Warning**: This is a major architectural change. Plan for thorough testing and incremental rollout.

---

## Tech Stack Comparison

| Category               | Legacy Stack                 | Modern Stack                        | Migration Impact                     |
| ---------------------- | ---------------------------- | ----------------------------------- | ------------------------------------ |
| **Runtime**            | Node 14                      | Node 20+ LTS                        | High - Update CI/CD, Docker, hosting |
| **Framework**          | React 16.8.6 (CRA)           | Next.js 14+ (App Router)            | High - Complete routing overhaul     |
| **Language**           | JavaScript (ES6)             | TypeScript 5+                       | Medium - Gradual type adoption       |
| **Bundler**            | Webpack 4 (via CRA)          | Turbopack/Webpack 5 (Next.js)       | Low - Handled by framework           |
| **Routing**            | react-router-dom v5          | Next.js File-based Routing          | High - Restructure pages             |
| **Styling**            | CSS/Inline Styles            | Tailwind CSS 3+                     | Medium - Rewrite styles              |
| **UI Library**         | Custom Components            | shadcn/ui + Radix UI                | Medium - Component replacement       |
| **State Management**   | React Context/Local State    | Server Components + Zustand/Context | Medium - Leverage server state       |
| **API Integration**    | Fetch/Axios (client-side)    | Server Components + API Routes      | High - Refactor data fetching        |
| **Forms**              | Manual form handling         | React Hook Form + Zod               | Medium - Validation overhaul         |
| **Environment Vars**   | dotenv + `process.env`       | `.env.local` + `NEXT_PUBLIC_*`      | Low - Rename variables               |
| **Testing**            | Jest + React Testing Library | Jest + Playwright/Cypress           | Medium - Add E2E tests               |
| **Linting/Formatting** | ESLint (CRA config)          | ESLint + Prettier + TypeScript      | Low - Update config                  |
| **Deployment**         | Custom/Express Server        | Vercel/AWS Amplify/Docker           | Medium - New deployment pipeline     |

---

## Environment Setup

### Prerequisites

Before starting the migration, ensure your development environment meets these requirements:

#### 1. Node.js and Package Manager

```bash
# Install Node 20+ LTS (using nvm)
nvm install 20
nvm use 20
node --version  # Should output v20.x.x

# Verify npm (comes with Node)
npm --version   # Should be 10.x.x or higher

# Optional: Install pnpm for faster installs
npm install -g pnpm
pnpm --version
```

> 💡 **Tip**: Use `nvm` (Node Version Manager) to easily switch between Node versions during migration.

#### 2. Git Baseline

```bash
# Create a migration branch
git checkout -b feat/nextjs-migration

# Ensure working directory is clean
git status
```

#### 3. Install Global Dependencies

```bash
# TypeScript compiler (optional, for standalone testing)
npm install -g typescript

# Vercel CLI for deployment testing
npm install -g vercel
```

### Initial Next.js Project Setup

#### Option A: Create New Next.js App (Recommended)

```bash
# Navigate to parent directory
cd ..

# Create new Next.js app with TypeScript
npx create-next-app@latest car-parts-nextjs --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"

# Project will be created with:
# ✅ TypeScript
# ✅ Tailwind CSS
# ✅ ESLint
# ✅ App Router
# ✅ src/ directory
# ✅ Import alias configuration
```

Configuration prompts:

```
✔ Would you like to use TypeScript? … Yes
✔ Would you like to use ESLint? … Yes
✔ Would you like to use Tailwind CSS? … Yes
✔ Would you like to use `src/` directory? … Yes
✔ Would you like to use App Router? … Yes
✔ Would you like to customize the default import alias? … No (use @/*)
```

#### Option B: Migrate In-Place (Advanced)

If you prefer to migrate the existing project:

```bash
# In your current project directory
npm install next@latest react@latest react-dom@latest

# Install TypeScript and types
npm install --save-dev typescript @types/react @types/node

# Install Tailwind CSS
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

> ⚠️ **Warning**: Option B requires careful handling of conflicting dependencies. Option A is recommended for cleaner migration.

### Configure TypeScript

Create or update `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ],
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

### Configure Tailwind CSS

Update `tailwind.config.ts`:

```typescript
import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}'
  ],
  theme: {
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))'
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))'
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))'
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))'
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))'
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))'
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))'
        }
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)'
      }
    }
  },
  plugins: [require('tailwindcss-animate')]
};

export default config;
```

### Configure ESLint and Prettier

**`.eslintrc.json`:**

```json
{
  "extends": ["next/core-web-vitals", "next/typescript"],
  "rules": {
    "@typescript-eslint/no-unused-vars": "warn",
    "@typescript-eslint/no-explicit-any": "warn"
  }
}
```

**`.prettierrc`:**

```json
{
  "semi": false,
  "trailingComma": "es5",
  "singleQuote": false,
  "tabWidth": 2,
  "useTabs": false,
  "printWidth": 100,
  "plugins": ["prettier-plugin-tailwindcss"]
}
```

Install Prettier:

```bash
npm install --save-dev prettier prettier-plugin-tailwindcss
```

### Environment Variables Setup

Create `.env.local` (replaces `.env` from legacy app):

```bash
# API Configuration
NEXT_PUBLIC_API_URL=http://localhost:8000/api

# Authentication (if using NextAuth.js)
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-secret-key-here

# Payment Gateway (Braintree)
NEXT_PUBLIC_BRAINTREE_MERCHANT_ID=your-merchant-id
BRAINTREE_PUBLIC_KEY=your-public-key
BRAINTREE_PRIVATE_KEY=your-private-key

# Public variables must start with NEXT_PUBLIC_
```

> 💡 **Tip**: Only variables prefixed with `NEXT_PUBLIC_` are exposed to the browser. Server-only secrets should NOT use this prefix.

---

## Project Structure Refactor

### Legacy Structure (React 16 CRA)

```
car-parts-e-commerce-front-end/
├── public/
│   ├── index.html
│   └── favicon.ico
├── src/
│   ├── admin/
│   │   ├── AddCategory.js
│   │   ├── AddProduct.js
│   │   └── apiAdmin.js
│   ├── auth/
│   │   ├── index.js
│   │   ├── AdminRoute.js
│   │   └── PrivateRoute.js
│   ├── core/
│   │   ├── Home.js
│   │   ├── Menu.js
│   │   ├── Layout.js
│   │   ├── Card.js
│   │   ├── ShowImage.js
│   │   └── apiCore.js
│   ├── user/
│   │   ├── Signin.js
│   │   ├── Signup.js
│   │   ├── UserDashboard.js
│   │   └── AdminDashboard.js
│   ├── App.js
│   ├── Routes.js
│   ├── index.js
│   └── config.js
├── package.json
└── .env
```

### Target Structure (Next.js 14+ App Router)

```
car-parts-nextjs/
├── public/
│   ├── images/
│   └── favicon.ico
├── src/
│   ├── app/                          # App Router (Next.js 13+)
│   │   ├── (auth)/                   # Route group for auth pages
│   │   │   ├── signin/
│   │   │   │   └── page.tsx
│   │   │   └── signup/
│   │   │       └── page.tsx
│   │   ├── (dashboard)/              # Route group for authenticated pages
│   │   │   ├── admin/
│   │   │   │   ├── categories/
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── products/
│   │   │   │   │   └── page.tsx
│   │   │   │   └── page.tsx          # Admin dashboard
│   │   │   └── user/
│   │   │       └── page.tsx          # User dashboard
│   │   ├── api/                      # API routes
│   │   │   ├── auth/
│   │   │   │   └── [...nextauth]/
│   │   │   │       └── route.ts
│   │   │   ├── products/
│   │   │   │   └── route.ts
│   │   │   └── categories/
│   │   │       └── route.ts
│   │   ├── products/
│   │   │   ├── [id]/
│   │   │   │   └── page.tsx          # Dynamic product page
│   │   │   └── page.tsx              # Products list
│   │   ├── layout.tsx                # Root layout (replaces Layout.js)
│   │   ├── page.tsx                  # Home page (replaces Home.js)
│   │   └── globals.css               # Global styles with Tailwind
│   ├── components/
│   │   ├── ui/                       # shadcn/ui components
│   │   │   ├── button.tsx
│   │   │   ├── card.tsx
│   │   │   ├── input.tsx
│   │   │   ├── form.tsx
│   │   │   └── ...
│   │   ├── layout/                   # Layout components
│   │   │   ├── header.tsx
│   │   │   ├── footer.tsx
│   │   │   └── navigation.tsx
│   │   ├── products/                 # Feature-specific components
│   │   │   ├── product-card.tsx
│   │   │   ├── product-grid.tsx
│   │   │   └── product-image.tsx
│   │   └── auth/
│   │       ├── signin-form.tsx
│   │       └── signup-form.tsx
│   ├── lib/
│   │   ├── utils.ts                  # Utility functions (cn, etc.)
│   │   ├── api.ts                    # API client functions
│   │   ├── auth.ts                   # Authentication helpers
│   │   └── validations.ts            # Zod schemas
│   ├── hooks/
│   │   ├── use-auth.ts
│   │   └── use-products.ts
│   ├── types/
│   │   ├── product.ts
│   │   ├── user.ts
│   │   └── category.ts
│   └── middleware.ts                 # Route protection middleware
├── .env.local
├── next.config.js
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

### Key Structural Changes

| Legacy Pattern                          | Next.js Pattern                     | Reason                                 |
| --------------------------------------- | ----------------------------------- | -------------------------------------- |
| `src/Routes.js`                         | File-based routing in `app/`        | Next.js uses filesystem as routing API |
| `src/index.js` with `ReactDOM.render()` | `app/layout.tsx` and `app/page.tsx` | Next.js handles app initialization     |
| `src/core/Layout.js`                    | `app/layout.tsx` (Root Layout)      | Server Component with nested layouts   |
| `src/admin/*.js`                        | `app/(dashboard)/admin/*/page.tsx`  | Route groups for logical organization  |
| `src/auth/PrivateRoute.js`              | `src/middleware.ts`                 | Edge middleware for route protection   |
| `src/*/api*.js`                         | `app/api/*/route.ts`                | Co-located API routes                  |
| Global CSS imports                      | `app/globals.css` with Tailwind     | Centralized styling configuration      |

### Migration Steps for Structure

#### Step 1: Create New Directory Structure

```bash
# In your new Next.js project
mkdir -p src/app/{api,products,\(auth\)/signin,\(auth\)/signup,\(dashboard\)/admin,\(dashboard\)/user}
mkdir -p src/components/{ui,layout,products,auth}
mkdir -p src/lib src/hooks src/types
```

#### Step 2: Initialize shadcn/ui Configuration

Create `components.json`:

```json
{
  "$schema": "https://ui.shadcn.com/schema.json",
  "style": "default",
  "rsc": true,
  "tsx": true,
  "tailwind": {
    "config": "tailwind.config.ts",
    "css": "src/app/globals.css",
    "baseColor": "slate",
    "cssVariables": true,
    "prefix": ""
  },
  "aliases": {
    "components": "@/components",
    "utils": "@/lib/utils"
  }
}
```

#### Step 3: Setup Global Styles

Create `src/app/globals.css`:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --background: 0 0% 100%;
    --foreground: 222.2 84% 4.9%;
    --card: 0 0% 100%;
    --card-foreground: 222.2 84% 4.9%;
    --popover: 0 0% 100%;
    --popover-foreground: 222.2 84% 4.9%;
    --primary: 222.2 47.4% 11.2%;
    --primary-foreground: 210 40% 98%;
    --secondary: 210 40% 96.1%;
    --secondary-foreground: 222.2 47.4% 11.2%;
    --muted: 210 40% 96.1%;
    --muted-foreground: 215.4 16.3% 46.9%;
    --accent: 210 40% 96.1%;
    --accent-foreground: 222.2 47.4% 11.2%;
    --destructive: 0 84.2% 60.2%;
    --destructive-foreground: 210 40% 98%;
    --border: 214.3 31.8% 91.4%;
    --input: 214.3 31.8% 91.4%;
    --ring: 222.2 84% 4.9%;
    --radius: 0.5rem;
  }

  .dark {
    --background: 222.2 84% 4.9%;
    --foreground: 210 40% 98%;
    --card: 222.2 84% 4.9%;
    --card-foreground: 210 40% 98%;
    --popover: 222.2 84% 4.9%;
    --popover-foreground: 210 40% 98%;
    --primary: 210 40% 98%;
    --primary-foreground: 222.2 47.4% 11.2%;
    --secondary: 217.2 32.6% 17.5%;
    --secondary-foreground: 210 40% 98%;
    --muted: 217.2 32.6% 17.5%;
    --muted-foreground: 215 20.2% 65.1%;
    --accent: 217.2 32.6% 17.5%;
    --accent-foreground: 210 40% 98%;
    --destructive: 0 62.8% 30.6%;
    --destructive-foreground: 210 40% 98%;
    --border: 217.2 32.6% 17.5%;
    --input: 217.2 32.6% 17.5%;
    --ring: 212.7 26.8% 83.9%;
  }
}

@layer base {
  * {
    @apply border-border;
  }
  body {
    @apply bg-background text-foreground;
  }
}
```

---

## Migration Process

### Phase 1: Setup Root Layout and Home Page

#### 1.1 Create Root Layout

**`src/app/layout.tsx`** (replaces old Layout.js):

```typescript
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Car Parts E-Commerce",
  description: "Quality auto parts for your vehicle",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        {children}
      </body>
    </html>
  )
}
```

> 💡 **Why Server Components?** Root layout is a Server Component by default, enabling better performance and SEO.

#### 1.2 Create Home Page

**Legacy `src/core/Home.js`:**

```javascript
import React from 'react';
import Layout from './Layout';

const Home = () => {
  return (
    <Layout title="Home Page" description="Car Parts E-Commerce App">
      <div className="container">
        <h1>Welcome to Car Parts Store</h1>
      </div>
    </Layout>
  );
};

export default Home;
```

**Modern `src/app/page.tsx`:**

```typescript
import { Metadata } from "next"
import { getProducts, getCategories } from "@/lib/api"
import ProductGrid from "@/components/products/product-grid"
import { Button } from "@/components/ui/button"
import Link from "next/link"

export const metadata: Metadata = {
  title: "Home | Car Parts E-Commerce",
  description: "Browse quality auto parts for your vehicle",
}

export default async function HomePage() {
  // Server-side data fetching - no loading state needed!
  const [products, categories] = await Promise.all([
    getProducts({ limit: 8 }),
    getCategories(),
  ])

  return (
    <div className="container mx-auto px-4 py-8">
      <section className="mb-12 text-center">
        <h1 className="mb-4 text-4xl font-bold tracking-tight">
          Welcome to Car Parts Store
        </h1>
        <p className="mb-6 text-lg text-muted-foreground">
          Quality auto parts for your vehicle
        </p>
        <Link href="/products">
          <Button size="lg">Browse All Parts</Button>
        </Link>
      </section>

      <section>
        <h2 className="mb-6 text-2xl font-semibold">Featured Products</h2>
        <ProductGrid products={products} />
      </section>
    </div>
  )
}
```

> 💡 **Key Change**: Data fetching now happens on the server before rendering. No client-side loading spinners needed for initial render!

### Phase 2: Convert Routing

#### 2.1 Map React Router Routes to Next.js

**Legacy `src/Routes.js`:**

```javascript
import React from 'react';
import { BrowserRouter, Switch, Route } from 'react-router-dom';
import Home from './core/Home';
import Signin from './user/Signin';
import Signup from './user/Signup';
import PrivateRoute from './auth/PrivateRoute';
import AdminRoute from './auth/AdminRoute';
import UserDashboard from './user/UserDashboard';
import AdminDashboard from './user/AdminDashboard';

const Routes = () => {
  return (
    <BrowserRouter>
      <Switch>
        <Route path="/" exact component={Home} />
        <Route path="/signin" exact component={Signin} />
        <Route path="/signup" exact component={Signup} />
        <PrivateRoute path="/user/dashboard" exact component={UserDashboard} />
        <AdminRoute path="/admin/dashboard" exact component={AdminDashboard} />
      </Switch>
    </BrowserRouter>
  );
};

export default Routes;
```

**Modern Next.js File-based Routing:**

| Legacy Route       | Next.js File Path                | Component Type             |
| ------------------ | -------------------------------- | -------------------------- |
| `/`                | `app/page.tsx`                   | Server Component           |
| `/signin`          | `app/(auth)/signin/page.tsx`     | Client Component (form)    |
| `/signup`          | `app/(auth)/signup/page.tsx`     | Client Component (form)    |
| `/user/dashboard`  | `app/(dashboard)/user/page.tsx`  | Protected Server Component |
| `/admin/dashboard` | `app/(dashboard)/admin/page.tsx` | Protected Server Component |
| `/products`        | `app/products/page.tsx`          | Server Component           |
| `/products/:id`    | `app/products/[id]/page.tsx`     | Dynamic Server Component   |

#### 2.2 Implement Route Protection with Middleware

**`src/middleware.ts`** (replaces PrivateRoute/AdminRoute):

```typescript
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

export async function middleware(request: NextRequest) {
  const token = await getToken({ req: request });
  const isAuthPage =
    request.nextUrl.pathname.startsWith('/signin') ||
    request.nextUrl.pathname.startsWith('/signup');

  // Redirect authenticated users away from auth pages
  if (isAuthPage && token) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  // Protect dashboard routes
  if (request.nextUrl.pathname.startsWith('/user') && !token) {
    return NextResponse.redirect(new URL('/signin', request.url));
  }

  // Protect admin routes
  if (request.nextUrl.pathname.startsWith('/admin')) {
    if (!token) {
      return NextResponse.redirect(new URL('/signin', request.url));
    }
    if (token.role !== 'admin') {
      return NextResponse.redirect(new URL('/', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/signin', '/signup', '/user/:path*', '/admin/:path*']
};
```

> 💡 **Why Middleware?** Runs at the edge before requests are processed, enabling faster redirects than component-level checks.

### Phase 3: Convert Components to TypeScript

#### 3.1 Define TypeScript Interfaces

**`src/types/product.ts`:**

```typescript
export interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  category: Category;
  quantity: number;
  sold?: number;
  photo?: string;
  shipping?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  _id: string;
  name: string;
}

export interface ProductFormData {
  name: string;
  description: string;
  price: number;
  category: string;
  quantity: number;
  shipping: boolean;
  photo?: File;
}
```

**`src/types/user.ts`:**

```typescript
export interface User {
  _id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface SignInData {
  email: string;
  password: string;
}

export interface SignUpData {
  name: string;
  email: string;
  password: string;
}
```

#### 3.2 Convert Class Components to Functional Components

**Legacy `src/core/Card.js` (example):**

```javascript
import React, { Component } from 'react';
import ShowImage from './ShowImage';

class Card extends Component {
  render() {
    const { product } = this.props;
    return (
      <div className="card">
        <div className="card-header">{product.name}</div>
        <div className="card-body">
          <ShowImage item={product} url="product" />
          <p>{product.description}</p>
          <p>${product.price}</p>
        </div>
      </div>
    );
  }
}

export default Card;
```

**Modern `src/components/products/product-card.tsx`:**

```typescript
import Image from "next/image"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Product } from "@/types/product"
import { formatCurrency } from "@/lib/utils"

interface ProductCardProps {
  product: Product
}

export default function ProductCard({ product }: ProductCardProps) {
  const imageUrl = product.photo
    ? `${process.env.NEXT_PUBLIC_API_URL}/product/photo/${product._id}`
    : "/placeholder-product.jpg"

  return (
    <Card className="overflow-hidden transition-shadow hover:shadow-lg">
      <div className="relative aspect-square">
        <Image
          src={imageUrl}
          alt={product.name}
          fill
          className="object-cover"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        />
      </div>
      <CardHeader>
        <CardTitle className="line-clamp-1">{product.name}</CardTitle>
        <CardDescription className="line-clamp-2">
          {product.description}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-bold">{formatCurrency(product.price)}</p>
        {product.quantity > 0 ? (
          <p className="text-sm text-green-600">In Stock ({product.quantity})</p>
        ) : (
          <p className="text-sm text-red-600">Out of Stock</p>
        )}
      </CardContent>
      <CardFooter>
        <Button asChild className="w-full">
          <Link href={`/products/${product._id}`}>View Details</Link>
        </Button>
      </CardFooter>
    </Card>
  )
}
```

> 💡 **Key Improvements**:
>
> - TypeScript props validation
> - shadcn/ui Card component for consistent styling
> - Next.js Image component for optimized loading
> - Tailwind CSS for responsive design

### Phase 4: Refactor Data Fetching

#### 4.1 Create API Client Library

**`src/lib/api.ts`:**

```typescript
import { Product, Category } from '@/types/product';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

// Generic fetch wrapper with error handling
async function fetchAPI<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const url = `${API_URL}${endpoint}`;

  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers
    }
  });

  if (!response.ok) {
    throw new Error(`API Error: ${response.statusText}`);
  }

  return response.json();
}

// Products API
export async function getProducts(params?: {
  limit?: number;
  sortBy?: string;
  category?: string;
}): Promise<Product[]> {
  const searchParams = new URLSearchParams();
  if (params?.limit) searchParams.append('limit', params.limit.toString());
  if (params?.sortBy) searchParams.append('sortBy', params.sortBy);
  if (params?.category) searchParams.append('category', params.category);

  const query = searchParams.toString();
  const endpoint = `/products${query ? `?${query}` : ''}`;

  return fetchAPI<Product[]>(endpoint);
}

export async function getProduct(id: string): Promise<Product> {
  return fetchAPI<Product>(`/product/${id}`);
}

export async function createProduct(
  data: FormData,
  token: string
): Promise<Product> {
  const response = await fetch(`${API_URL}/product/create`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`
    },
    body: data // FormData for file upload
  });

  if (!response.ok) {
    throw new Error(`Failed to create product: ${response.statusText}`);
  }

  return response.json();
}

// Categories API
export async function getCategories(): Promise<Category[]> {
  return fetchAPI<Category[]>('/categories');
}

export async function getCategory(id: string): Promise<Category> {
  return fetchAPI<Category>(`/category/${id}`);
}

export async function createCategory(
  name: string,
  token: string
): Promise<Category> {
  return fetchAPI<Category>('/category/create', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ name })
  });
}
```

#### 4.2 Server Component Data Fetching

**`src/app/products/page.tsx`:**

```typescript
import { Suspense } from "react"
import { getProducts, getCategories } from "@/lib/api"
import ProductGrid from "@/components/products/product-grid"
import ProductFilters from "@/components/products/product-filters"
import { ProductGridSkeleton } from "@/components/products/product-grid-skeleton"

interface ProductsPageProps {
  searchParams: {
    category?: string
    sort?: string
  }
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  // Fetch data in parallel on the server
  const [categories, initialProducts] = await Promise.all([
    getCategories(),
    getProducts({
      category: searchParams.category,
      sortBy: searchParams.sort,
    }),
  ])

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="mb-8 text-3xl font-bold">Browse Car Parts</h1>

      <div className="grid gap-8 lg:grid-cols-[250px_1fr]">
        <aside>
          <ProductFilters categories={categories} />
        </aside>

        <main>
          <Suspense fallback={<ProductGridSkeleton />}>
            <ProductGrid products={initialProducts} />
          </Suspense>
        </main>
      </div>
    </div>
  )
}
```

> 💡 **Server vs Client Components**: Server Components (default) fetch data on the server and send HTML to client. Use Client Components (`"use client"`) only for interactivity.

#### 4.3 Client Component with Data Fetching

When you need client-side interactivity (forms, state):

**`src/components/products/add-to-cart-button.tsx`:**

```typescript
"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { useToast } from "@/components/ui/use-toast"
import { ShoppingCart } from "lucide-react"

interface AddToCartButtonProps {
  productId: string
  productName: string
}

export default function AddToCartButton({ productId, productName }: AddToCartButtonProps) {
  const [isLoading, setIsLoading] = useState(false)
  const { toast } = useToast()

  async function handleAddToCart() {
    setIsLoading(true)

    try {
      const response = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity: 1 }),
      })

      if (!response.ok) throw new Error("Failed to add to cart")

      toast({
        title: "Added to cart",
        description: `${productName} has been added to your cart.`,
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add item to cart. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Button onClick={handleAddToCart} disabled={isLoading} className="w-full">
      <ShoppingCart className="mr-2 h-4 w-4" />
      {isLoading ? "Adding..." : "Add to Cart"}
    </Button>
  )
}
```

### Phase 5: Environment Variables

#### 5.1 Update Variable Naming

**Legacy `.env`:**

```bash
REACT_APP_API_URL=http://localhost:8000/api
REACT_APP_BRAINTREE_MERCHANT_ID=your-merchant-id
```

**Modern `.env.local`:**

```bash
# Public variables (accessible in browser)
NEXT_PUBLIC_API_URL=http://localhost:8000/api
NEXT_PUBLIC_BRAINTREE_MERCHANT_ID=your-merchant-id

# Server-only variables (NOT accessible in browser)
BRAINTREE_PRIVATE_KEY=your-private-key
DATABASE_URL=mongodb://localhost:27017/carparts
```

#### 5.2 Update Code References

**Legacy:**

```javascript
const apiUrl = process.env.REACT_APP_API_URL;
```

**Modern:**

```typescript
const apiUrl = process.env.NEXT_PUBLIC_API_URL;
```

> ⚠️ **Security**: Never prefix sensitive keys with `NEXT_PUBLIC_`. These are exposed to the browser!

---

## Integrating shadcn/ui

### Installation

```bash
# Initialize shadcn/ui (if not done during setup)
npx shadcn-ui@latest init

# Install commonly needed components
npx shadcn-ui@latest add button
npx shadcn-ui@latest add card
npx shadcn-ui@latest add input
npx shadcn-ui@latest add form
npx shadcn-ui@latest add dialog
npx shadcn-ui@latest add dropdown-menu
npx shadcn-ui@latest add table
npx shadcn-ui@latest add toast
npx shadcn-ui@latest add skeleton
npx shadcn-ui@latest add select
npx shadcn-ui@latest add label
npx shadcn-ui@latest add badge
npx shadcn-ui@latest add avatar
```

### Component Replacement Guide

#### Buttons

**Before (custom CSS):**

```javascript
<button className="btn btn-primary" onClick={handleClick}>
  Add to Cart
</button>
```

**After (shadcn/ui):**

```typescript
import { Button } from "@/components/ui/button"

<Button onClick={handleClick}>
  Add to Cart
</Button>

// Variants
<Button variant="outline">Secondary</Button>
<Button variant="destructive">Delete</Button>
<Button variant="ghost">Subtle</Button>

// Sizes
<Button size="sm">Small</Button>
<Button size="lg">Large</Button>
```

#### Forms with Validation

**Before:**

```javascript
const [email, setEmail] = useState('');
const [error, setError] = useState('');

const handleSubmit = e => {
  e.preventDefault();
  if (!email) setError('Email required');
  // submit logic
};

return (
  <form onSubmit={handleSubmit}>
    <input
      type="email"
      value={email}
      onChange={e => setEmail(e.target.value)}
    />
    {error && <span>{error}</span>}
    <button type="submit">Submit</button>
  </form>
);
```

**After (with React Hook Form + Zod):**

```typescript
"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import * as z from "zod"
import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"

const formSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
})

export default function SignInForm() {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  })

  function onSubmit(values: z.infer<typeof formSchema>) {
    console.log(values)
    // Submit logic
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input placeholder="you@example.com" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Password</FormLabel>
              <FormControl>
                <Input type="password" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit">Sign In</Button>
      </form>
    </Form>
  )
}
```

Install dependencies:

```bash
npm install react-hook-form zod @hookform/resolvers
```

#### Modals/Dialogs

**Before:**

```javascript
const [isOpen, setIsOpen] = useState(false);

return (
  <>
    <button onClick={() => setIsOpen(true)}>Open Modal</button>
    {isOpen && (
      <div className="modal-overlay">
        <div className="modal">
          <h2>Modal Title</h2>
          <p>Content here</p>
          <button onClick={() => setIsOpen(false)}>Close</button>
        </div>
      </div>
    )}
  </>
);
```

**After:**

```typescript
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"

export default function ProductDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button>View Details</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Product Details</DialogTitle>
          <DialogDescription>
            Detailed information about this car part.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          {/* Content here */}
        </div>
      </DialogContent>
    </Dialog>
  )
}
```

#### Tables

**Before:**

```javascript
<table>
  <thead>
    <tr>
      <th>Product</th>
      <th>Price</th>
      <th>Stock</th>
    </tr>
  </thead>
  <tbody>
    {products.map(product => (
      <tr key={product._id}>
        <td>{product.name}</td>
        <td>${product.price}</td>
        <td>{product.quantity}</td>
      </tr>
    ))}
  </tbody>
</table>
```

**After:**

```typescript
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatCurrency } from "@/lib/utils"

export default function ProductsTable({ products }: { products: Product[] }) {
  return (
    <Table>
      <TableCaption>A list of available car parts</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Product</TableHead>
          <TableHead>Category</TableHead>
          <TableHead className="text-right">Price</TableHead>
          <TableHead className="text-right">Stock</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {products.map((product) => (
          <TableRow key={product._id}>
            <TableCell className="font-medium">{product.name}</TableCell>
            <TableCell>{product.category.name}</TableCell>
            <TableCell className="text-right">
              {formatCurrency(product.price)}
            </TableCell>
            <TableCell className="text-right">{product.quantity}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
```

#### Toast Notifications

**Before (custom toast):**

```javascript
const showToast = message => {
  // Custom toast implementation
};
```

**After:**

```typescript
// First, add toast provider to root layout
// src/app/layout.tsx
import { Toaster } from "@/components/ui/toaster"

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Toaster />
      </body>
    </html>
  )
}

// Then use in components
"use client"

import { useToast } from "@/components/ui/use-toast"
import { Button } from "@/components/ui/button"

export default function MyComponent() {
  const { toast } = useToast()

  return (
    <Button
      onClick={() => {
        toast({
          title: "Success!",
          description: "Product added to cart successfully.",
        })
      }}
    >
      Add to Cart
    </Button>
  )
}
```

### Utility Functions

Create `src/lib/utils.ts`:

```typescript
import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Merge Tailwind classes safely
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Format currency
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(amount);
}

// Format date
export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }).format(new Date(date));
}

// Truncate text
export function truncate(str: string, length: number): string {
  return str.length > length ? str.substring(0, length) + '...' : str;
}
```

---

## API Layer Migration

### Legacy Express Server Pattern

**Old `server.js` (if you had one):**

```javascript
const express = require('express');
const app = express();

app.get('/api/products', (req, res) => {
  // Fetch products logic
  res.json(products);
});

app.post('/api/products', (req, res) => {
  // Create product logic
  res.json(newProduct);
});

app.listen(3000);
```

### Next.js API Routes

#### Basic GET Route

**`src/app/api/products/route.ts`:**

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getProducts } from '@/lib/api';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const category = searchParams.get('category');
    const limit = searchParams.get('limit');

    const products = await getProducts({
      category: category || undefined,
      limit: limit ? parseInt(limit) : undefined
    });

    return NextResponse.json(products);
  } catch (error) {
    console.error('Error fetching products:', error);
    return NextResponse.json(
      { error: 'Failed to fetch products' },
      { status: 500 }
    );
  }
}
```

#### POST Route with Authentication

**`src/app/api/products/create/route.ts`:**

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Parse form data (for file uploads)
    const formData = await request.formData();
    const name = formData.get('name') as string;
    const price = parseFloat(formData.get('price') as string);
    const photo = formData.get('photo') as File;

    // Forward to backend API
    const backendFormData = new FormData();
    backendFormData.append('name', name);
    backendFormData.append('price', price.toString());
    backendFormData.append('photo', photo);

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/product/create`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.accessToken}`
        },
        body: backendFormData
      }
    );

    if (!response.ok) {
      throw new Error('Failed to create product');
    }

    const product = await response.json();
    return NextResponse.json(product, { status: 201 });
  } catch (error) {
    console.error('Error creating product:', error);
    return NextResponse.json(
      { error: 'Failed to create product' },
      { status: 500 }
    );
  }
}
```

#### Dynamic Route Parameters

**`src/app/api/products/[id]/route.ts`:**

```typescript
import { NextRequest, NextResponse } from 'next/server';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/product/${params.id}`
    );

    if (!response.ok) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    const product = await response.json();
    return NextResponse.json(product);
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch product' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/product/${params.id}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${session.accessToken}`
        }
      }
    );

    if (!response.ok) {
      throw new Error('Failed to delete product');
    }

    return NextResponse.json({ message: 'Product deleted successfully' });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to delete product' },
      { status: 500 }
    );
  }
}
```

### API Route Patterns

| HTTP Method | Next.js Export                   | Use Case                   |
| ----------- | -------------------------------- | -------------------------- |
| GET         | `export async function GET()`    | Fetch data                 |
| POST        | `export async function POST()`   | Create resources           |
| PUT         | `export async function PUT()`    | Update resources (full)    |
| PATCH       | `export async function PATCH()`  | Update resources (partial) |
| DELETE      | `export async function DELETE()` | Delete resources           |

> 💡 **When to use API routes vs Server Components?**
>
> - Server Components: For rendering pages with server-side data
> - API Routes: For client-side data fetching, webhooks, or external API consumption

---

## Authentication & State Management

### Legacy Pattern (JWT + localStorage)

**Before:**

```javascript
// auth/index.js
export const signin = user => {
  return fetch(`${API}/signin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(user)
  })
    .then(response => response.json())
    .catch(err => console.log(err));
};

export const authenticate = (data, next) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('jwt', JSON.stringify(data));
    next();
  }
};

export const isAuthenticated = () => {
  if (typeof window == 'undefined') return false;
  if (localStorage.getItem('jwt')) {
    return JSON.parse(localStorage.getItem('jwt'));
  }
  return false;
};
```

### Modern Pattern (NextAuth.js)

#### 1. Install NextAuth.js

```bash
npm install next-auth
```

#### 2. Configure NextAuth.js

**`src/lib/auth.ts`:**

```typescript
import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error('Invalid credentials');
        }

        // Call your backend API
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/signin`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: credentials.email,
              password: credentials.password
            })
          }
        );

        if (!response.ok) {
          throw new Error('Invalid credentials');
        }

        const data = await response.json();

        return {
          id: data.user._id,
          email: data.user.email,
          name: data.user.name,
          role: data.user.role,
          accessToken: data.token
        };
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.accessToken = user.accessToken;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.role = token.role as string;
        session.accessToken = token.accessToken as string;
      }
      return session;
    }
  },
  pages: {
    signIn: '/signin',
    signOut: '/',
    error: '/signin'
  },
  session: {
    strategy: 'jwt'
  },
  secret: process.env.NEXTAUTH_SECRET
};
```

**`src/app/api/auth/[...nextauth]/route.ts`:**

```typescript
import NextAuth from 'next-auth';
import { authOptions } from '@/lib/auth';

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
```

#### 3. Add TypeScript Types

**`src/types/next-auth.d.ts`:**

```typescript
import NextAuth, { DefaultSession } from 'next-auth';

declare module 'next-auth' {
  interface Session {
    user: {
      role: string;
    } & DefaultSession['user'];
    accessToken: string;
  }

  interface User {
    role: string;
    accessToken: string;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    role: string;
    accessToken: string;
  }
}
```

#### 4. Create Session Provider

**`src/components/providers/session-provider.tsx`:**

```typescript
"use client"

import { SessionProvider as NextAuthSessionProvider } from "next-auth/react"

export default function SessionProvider({
  children,
}: {
  children: React.ReactNode
}) {
  return <NextAuthSessionProvider>{children}</NextAuthSessionProvider>
}
```

Update `src/app/layout.tsx`:

```typescript
import SessionProvider from "@/components/providers/session-provider"

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SessionProvider>
          {children}
        </SessionProvider>
      </body>
    </html>
  )
}
```

#### 5. Use Authentication in Components

**Server Component:**

```typescript
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"

export default async function UserDashboard() {
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect("/signin")
  }

  return (
    <div>
      <h1>Welcome, {session.user.name}</h1>
      <p>Role: {session.user.role}</p>
    </div>
  )
}
```

**Client Component:**

```typescript
"use client"

import { useSession, signOut } from "next-auth/react"
import { Button } from "@/components/ui/button"

export default function UserMenu() {
  const { data: session, status } = useSession()

  if (status === "loading") {
    return <div>Loading...</div>
  }

  if (!session) {
    return <Button asChild><Link href="/signin">Sign In</Link></Button>
  }

  return (
    <div>
      <p>Welcome, {session.user.name}</p>
      <Button onClick={() => signOut()}>Sign Out</Button>
    </div>
  )
}
```

### State Management (Zustand)

For client-side state (cart, filters, etc.), use Zustand instead of Context API:

```bash
npm install zustand
```

**`src/store/cart-store.ts`:**

```typescript
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface CartItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
}

interface CartStore {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  getTotalPrice: () => number;
  getTotalItems: () => number;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: item =>
        set(state => {
          const existingItem = state.items.find(
            i => i.productId === item.productId
          );

          if (existingItem) {
            return {
              items: state.items.map(i =>
                i.productId === item.productId
                  ? { ...i, quantity: i.quantity + item.quantity }
                  : i
              )
            };
          }

          return { items: [...state.items, item] };
        }),

      removeItem: productId =>
        set(state => ({
          items: state.items.filter(item => item.productId !== productId)
        })),

      updateQuantity: (productId, quantity) =>
        set(state => ({
          items: state.items.map(item =>
            item.productId === productId ? { ...item, quantity } : item
          )
        })),

      clearCart: () => set({ items: [] }),

      getTotalPrice: () => {
        const { items } = get();
        return items.reduce(
          (total, item) => total + item.price * item.quantity,
          0
        );
      },

      getTotalItems: () => {
        const { items } = get();
        return items.reduce((total, item) => total + item.quantity, 0);
      }
    }),
    {
      name: 'cart-storage'
    }
  )
);
```

**Usage:**

```typescript
"use client"

import { useCartStore } from "@/store/cart-store"
import { Button } from "@/components/ui/button"

export default function AddToCartButton({ product }: { product: Product }) {
  const addItem = useCartStore((state) => state.addItem)

  return (
    <Button
      onClick={() =>
        addItem({
          productId: product._id,
          name: product.name,
          price: product.price,
          quantity: 1,
          image: product.photo,
        })
      }
    >
      Add to Cart
    </Button>
  )
}
```

---

## Testing & Validation

### Update Jest Configuration

**`jest.config.js`:**

```javascript
const nextJest = require('next/jest');

const createJestConfig = nextJest({
  // Provide the path to your Next.js app
  dir: './'
});

const customJestConfig = {
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testEnvironment: 'jest-environment-jsdom',
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1'
  },
  collectCoverageFrom: [
    'src/**/*.{js,jsx,ts,tsx}',
    '!src/**/*.d.ts',
    '!src/**/*.stories.{js,jsx,ts,tsx}',
    '!src/**/__tests__/**'
  ]
};

module.exports = createJestConfig(customJestConfig);
```

**`jest.setup.js`:**

```javascript
import '@testing-library/jest-dom';
```

Install dependencies:

```bash
npm install --save-dev jest jest-environment-jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event
```

### Component Testing Example

**`src/components/products/__tests__/product-card.test.tsx`:**

```typescript
import { render, screen } from "@testing-library/react"
import ProductCard from "../product-card"
import { Product } from "@/types/product"

const mockProduct: Product = {
  _id: "1",
  name: "Brake Pads",
  description: "High-quality brake pads",
  price: 49.99,
  quantity: 10,
  category: { _id: "cat1", name: "Brakes" },
  createdAt: "2024-01-01",
  updatedAt: "2024-01-01",
}

describe("ProductCard", () => {
  it("renders product information correctly", () => {
    render(<ProductCard product={mockProduct} />)

    expect(screen.getByText("Brake Pads")).toBeInTheDocument()
    expect(screen.getByText("High-quality brake pads")).toBeInTheDocument()
    expect(screen.getByText("$49.99")).toBeInTheDocument()
    expect(screen.getByText(/In Stock/)).toBeInTheDocument()
  })

  it("shows out of stock when quantity is 0", () => {
    const outOfStockProduct = { ...mockProduct, quantity: 0 }
    render(<ProductCard product={outOfStockProduct} />)

    expect(screen.getByText(/Out of Stock/)).toBeInTheDocument()
  })
})
```

### End-to-End Testing with Playwright

Install Playwright:

```bash
npm install --save-dev @playwright/test
npx playwright install
```

**`playwright.config.ts`:**

```typescript
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry'
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] }
    }
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI
  }
});
```

**`e2e/product-flow.spec.ts`:**

```typescript
import { test, expect } from '@playwright/test';

test.describe('Product browsing flow', () => {
  test('should display products on home page', async ({ page }) => {
    await page.goto('/');

    await expect(
      page.getByRole('heading', { name: /Welcome to Car Parts/i })
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: /Browse All Parts/i })
    ).toBeVisible();
  });

  test('should navigate to product details', async ({ page }) => {
    await page.goto('/products');

    const firstProduct = page.locator('[data-testid="product-card"]').first();
    await firstProduct.click();

    await expect(page).toHaveURL(/\/products\/[a-z0-9]+/);
    await expect(
      page.getByRole('button', { name: /Add to Cart/i })
    ).toBeVisible();
  });

  test('should add product to cart', async ({ page }) => {
    await page.goto('/products/123');

    await page.getByRole('button', { name: /Add to Cart/i }).click();

    await expect(page.getByText(/Added to cart/i)).toBeVisible();
  });
});
```

Run tests:

```bash
# Unit tests
npm test

# E2E tests
npx playwright test

# E2E tests with UI
npx playwright test --ui
```

---

## Performance & Deployment

### Performance Optimizations

#### 1. Image Optimization

Always use Next.js `Image` component:

```typescript
import Image from "next/image"

// Automatically optimizes images
<Image
  src="/product.jpg"
  alt="Product"
  width={400}
  height={300}
  priority // For above-fold images
/>

// Remote images (requires config)
<Image
  src={`${API_URL}/product/photo/${product._id}`}
  alt={product.name}
  fill
  className="object-cover"
/>
```

Configure remote images in `next.config.js`:

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'your-backend-api.com',
        pathname: '/api/**'
      }
    ]
  }
};

module.exports = nextConfig;
```

#### 2. Dynamic Imports (Code Splitting)

```typescript
import dynamic from "next/dynamic"

// Load component only when needed
const BraintreeDropIn = dynamic(
  () => import("@/components/payment/braintree-dropin"),
  {
    loading: () => <p>Loading payment form...</p>,
    ssr: false, // Disable SSR for this component
  }
)

export default function CheckoutPage() {
  return (
    <div>
      <h1>Checkout</h1>
      <BraintreeDropIn />
    </div>
  )
}
```

#### 3. Caching Strategies

```typescript
// app/products/page.tsx

// Revalidate every hour
export const revalidate = 3600;

// Or use on-demand revalidation
export const dynamic = 'force-dynamic'; // Always fetch fresh

export async function generateStaticParams() {
  // Pre-render popular products at build time
  const products = await getProducts({ limit: 100 });

  return products.map(product => ({
    id: product._id
  }));
}
```

#### 4. Loading States

Create loading UI for better UX:

**`src/app/products/loading.tsx`:**

```typescript
import { Skeleton } from "@/components/ui/skeleton"

export default function ProductsLoading() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="space-y-4">
          <Skeleton className="aspect-square w-full" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      ))}
    </div>
  )
}
```

#### 5. Metadata for SEO

```typescript
// Static metadata
export const metadata: Metadata = {
  title: 'Car Parts Store',
  description: 'Quality auto parts'
};

// Dynamic metadata
export async function generateMetadata({
  params
}: {
  params: { id: string };
}): Promise<Metadata> {
  const product = await getProduct(params.id);

  return {
    title: `${product.name} | Car Parts Store`,
    description: product.description,
    openGraph: {
      images: [`/api/products/${product._id}/image`]
    }
  };
}
```

### Deployment Options

#### Option 1: Vercel (Recommended)

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel

# Production deployment
vercel --prod
```

**`vercel.json` (optional configuration):**

```json
{
  "buildCommand": "npm run build",
  "devCommand": "npm run dev",
  "installCommand": "npm install",
  "framework": "nextjs",
  "regions": ["iad1"],
  "env": {
    "NEXT_PUBLIC_API_URL": "@api-url"
  }
}
```

#### Option 2: Docker Deployment

**`Dockerfile`:**

```dockerfile
FROM node:20-alpine AS base

# Dependencies
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY package*.json ./
RUN npm ci

# Builder
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED 1

RUN npm run build

# Runner
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production
ENV NEXT_TELEMETRY_DISABLED 1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT 3000
ENV HOSTNAME "0.0.0.0"

CMD ["node", "server.js"]
```

**`next.config.js` (add for Docker):**

```javascript
const nextConfig = {
  output: 'standalone'
};

module.exports = nextConfig;
```

**`docker-compose.yml`:**

```yaml
version: '3.8'

services:
  nextjs:
    build:
      context: .
      dockerfile: Dockerfile
    ports:
      - '3000:3000'
    environment:
      - NEXT_PUBLIC_API_URL=http://api:8000/api
      - NEXTAUTH_URL=http://localhost:3000
      - NEXTAUTH_SECRET=your-secret-key
    depends_on:
      - api
    restart: unless-stopped

  api:
    image: your-backend-image
    ports:
      - '8000:8000'
    environment:
      - DATABASE_URL=mongodb://mongo:27017/carparts
    depends_on:
      - mongo

  mongo:
    image: mongo:6
    ports:
      - '27017:27017'
    volumes:
      - mongo_data:/data/db

volumes:
  mongo_data:
```

Build and run:

```bash
docker-compose up --build
```

#### Option 3: AWS Amplify

1. Push code to GitHub
2. Connect repository in AWS Amplify Console
3. Configure build settings:

```yaml
# amplify.yml
version: 1
frontend:
  phases:
    preBuild:
      commands:
        - npm ci
    build:
      commands:
        - npm run build
  artifacts:
    baseDirectory: .next
    files:
      - '**/*'
  cache:
    paths:
      - node_modules/**/*
      - .next/cache/**/*
```

---

## Final Checklist & Migration Summary

### Pre-Migration Checklist

- [ ] Backup current codebase and database
- [ ] Document all custom configurations
- [ ] List all third-party integrations
- [ ] Identify all environment variables
- [ ] Review all API endpoints used
- [ ] Audit current npm dependencies
- [ ] Note any custom Webpack configurations

### Migration Checklist

#### Setup Phase

- [ ] Install Node 20+ LTS
- [ ] Create new Next.js 14+ project with App Router
- [ ] Configure TypeScript
- [ ] Setup Tailwind CSS
- [ ] Initialize shadcn/ui
- [ ] Configure ESLint and Prettier
- [ ] Setup environment variables (`.env.local`)

#### Structure Phase

- [ ] Create new directory structure
- [ ] Setup `app/` directory with route groups
- [ ] Create `components/ui/` for shadcn components
- [ ] Setup `lib/` for utilities and API clients
- [ ] Create `types/` for TypeScript definitions
- [ ] Configure `middleware.ts` for route protection

#### Component Migration

- [ ] Convert `Layout.js` → `app/layout.tsx`
- [ ] Convert `Home.js` → `app/page.tsx`
- [ ] Migrate Menu/Navigation components
- [ ] Convert all `.js` files to `.tsx`
- [ ] Replace class components with functional components
- [ ] Add TypeScript types to all components
- [ ] Replace custom UI with shadcn/ui components

#### Routing Migration

- [ ] Map all React Router routes to file-based routes
- [ ] Convert dynamic routes (`:id` → `[id]`)
- [ ] Replace `<Link>` from react-router with Next.js `Link`
- [ ] Remove `<BrowserRouter>` and `<Switch>`
- [ ] Update navigation logic
- [ ] Implement route protection in middleware

#### Data Fetching

- [ ] Create API client functions in `lib/api.ts`
- [ ] Convert client-side fetches to Server Components where possible
- [ ] Setup API routes in `app/api/`
- [ ] Migrate authentication API calls
- [ ] Update all `fetch` calls to use new patterns
- [ ] Add loading states and error handling

#### Authentication

- [ ] Install and configure NextAuth.js
- [ ] Create authentication API routes
- [ ] Setup session provider
- [ ] Migrate signin/signup forms
- [ ] Update protected route logic
- [ ] Test authentication flow

#### Styling

- [ ] Remove old CSS files
- [ ] Implement Tailwind utility classes
- [ ] Add global styles to `globals.css`
- [ ] Configure CSS variables for theming
- [ ] Ensure responsive design
- [ ] Test dark mode (if applicable)

#### State Management

- [ ] Install Zustand (if needed)
- [ ] Create stores for client state (cart, filters, etc.)
- [ ] Remove unnecessary Context API usage
- [ ] Leverage Server Component state where possible

#### Testing

- [ ] Update Jest configuration
- [ ] Migrate existing tests
- [ ] Add new component tests
- [ ] Setup Playwright for E2E testing
- [ ] Write critical path E2E tests
- [ ] Achieve acceptable coverage

#### Performance

- [ ] Replace `<img>` with Next.js `Image`
- [ ] Configure remote image patterns
- [ ] Implement dynamic imports for heavy components
- [ ] Add loading and skeleton states
- [ ] Configure caching strategies
- [ ] Test Core Web Vitals

#### Deployment

- [ ] Choose deployment platform
- [ ] Configure build settings
- [ ] Setup environment variables on platform
- [ ] Configure custom domain (if applicable)
- [ ] Setup CI/CD pipeline
- [ ] Test production build locally
- [ ] Deploy to staging
- [ ] Run smoke tests
- [ ] Deploy to production

### Post-Migration Checklist

- [ ] Monitor error logs
- [ ] Check analytics for anomalies
- [ ] Validate all user flows
- [ ] Verify API integrations
- [ ] Test payment flows (Braintree)
- [ ] Confirm email notifications work
- [ ] Review and optimize bundle size
- [ ] Update documentation
- [ ] Train team on new stack
- [ ] Archive legacy codebase

### File Mapping Summary

| Legacy File                  | Next.js File                                | Migration Status |
| ---------------------------- | ------------------------------------------- | ---------------- |
| `src/index.js`               | Removed (Next.js handles)                   | ✅ Complete      |
| `src/App.js`                 | Removed (use layouts)                       | ✅ Complete      |
| `src/Routes.js`              | File-based routing                          | ✅ Complete      |
| `src/core/Layout.js`         | `app/layout.tsx`                            | ✅ Complete      |
| `src/core/Home.js`           | `app/page.tsx`                              | ✅ Complete      |
| `src/core/Menu.js`           | `components/layout/navigation.tsx`          | 🔄 In Progress   |
| `src/core/Card.js`           | `components/products/product-card.tsx`      | ✅ Complete      |
| `src/core/ShowImage.js`      | Use Next.js `Image`                         | ✅ Complete      |
| `src/user/Signin.js`         | `app/(auth)/signin/page.tsx`                | ✅ Complete      |
| `src/user/Signup.js`         | `app/(auth)/signup/page.tsx`                | ✅ Complete      |
| `src/user/UserDashboard.js`  | `app/(dashboard)/user/page.tsx`             | 🔄 In Progress   |
| `src/user/AdminDashboard.js` | `app/(dashboard)/admin/page.tsx`            | 🔄 In Progress   |
| `src/admin/AddProduct.js`    | `app/(dashboard)/admin/products/page.tsx`   | 🔄 In Progress   |
| `src/admin/AddCategory.js`   | `app/(dashboard)/admin/categories/page.tsx` | 🔄 In Progress   |
| `src/auth/PrivateRoute.js`   | `middleware.ts`                             | ✅ Complete      |
| `src/auth/AdminRoute.js`     | `middleware.ts`                             | ✅ Complete      |
| `src/auth/index.js`          | `lib/auth.ts` + NextAuth                    | ✅ Complete      |
| `src/core/apiCore.js`        | `lib/api.ts`                                | ✅ Complete      |
| `src/admin/apiAdmin.js`      | `lib/api.ts`                                | ✅ Complete      |
| `src/config.js`              | `.env.local`                                | ✅ Complete      |

### Deprecated APIs & Replacements

| Deprecated                | Replacement                 | Notes                      |
| ------------------------- | --------------------------- | -------------------------- |
| `ReactDOM.render()`       | Next.js handles rendering   | No action needed           |
| `react-router-dom`        | Next.js routing             | Use `Link` and `useRouter` |
| `localStorage` for auth   | NextAuth.js sessions        | More secure                |
| `componentDidMount`       | `useEffect` hook            | Functional components      |
| `this.setState`           | `useState` hook             | Functional components      |
| Custom CSS                | Tailwind CSS                | Utility-first approach     |
| `process.env.REACT_APP_*` | `process.env.NEXT_PUBLIC_*` | Rename variables           |
| Client-side data fetching | Server Components           | Better performance         |
| Custom form validation    | React Hook Form + Zod       | Type-safe validation       |

---

## Appendix

### Common Pitfalls & Troubleshooting

#### 1. "use client" vs Server Components

**Problem:** Trying to use hooks or browser APIs in Server Components

**Solution:** Add `"use client"` directive at top of file

```typescript
'use client';

import { useState } from 'react';

export default function ClientComponent() {
  const [count, setCount] = useState(0);
  // ...
}
```

#### 2. Environment Variables Not Loading

**Problem:** Variables not accessible in components

**Solution:** Ensure variables are prefixed with `NEXT_PUBLIC_` for client-side access

```bash
# ❌ Won't work in browser
API_URL=http://localhost:8000

# ✅ Will work in browser
NEXT_PUBLIC_API_URL=http://localhost:8000
```

#### 3. Hydration Errors

**Problem:** Mismatch between server and client HTML

**Solution:** Ensure server and client render the same content. Avoid using browser-only APIs during SSR.

```typescript
// ❌ Bad
const [time, setTime] = useState(new Date().toISOString());

// ✅ Good
const [time, setTime] = useState<string | null>(null);

useEffect(() => {
  setTime(new Date().toISOString());
}, []);
```

#### 4. Image Optimization Errors

**Problem:** Images from external sources failing to load

**Solution:** Configure `remotePatterns` in `next.config.js`

```javascript
module.exports = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.amazonaws.com'
      }
    ]
  }
};
```

#### 5. API Routes Not Working

**Problem:** 404 errors on API routes

**Solution:** Ensure you're exporting named functions (`GET`, `POST`, etc.) in `route.ts` files

```typescript
// ❌ Wrong
export default function handler(req, res) {}

// ✅ Correct
export async function GET(request: NextRequest) {}
```

#### 6. TypeScript Errors After Migration

**Problem:** Type errors in migrated JavaScript code

**Solution:** Gradually adopt types. Start with `any` and refine over time.

```typescript
// Temporary workaround
const data: any = await response.json();

// Better approach (add types incrementally)
interface ApiResponse {
  products: Product[];
  total: number;
}

const data: ApiResponse = await response.json();
```

#### 7. Build Errors with Dynamic Imports

**Problem:** Components using `window` fail at build time

**Solution:** Use dynamic imports with `ssr: false`

```typescript
const NoSSRComponent = dynamic(() => import('./BrowserOnlyComponent'), {
  ssr: false
});
```

### Performance Monitoring

#### 1. Next.js Analytics

```bash
# Vercel Analytics
npm install @vercel/analytics

# Add to layout
import { Analytics } from '@vercel/analytics/react'

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  )
}
```

#### 2. Core Web Vitals

Monitor in production:

```typescript
// app/layout.tsx
import { SpeedInsights } from '@vercel/speed-insights/next'

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <SpeedInsights />
      </body>
    </html>
  )
}
```

### Useful Resources

#### Official Documentation

- [Next.js Documentation](https://nextjs.org/docs)
- [Next.js App Router](https://nextjs.org/docs/app)
- [shadcn/ui Documentation](https://ui.shadcn.com)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [NextAuth.js Documentation](https://next-auth.js.org)
- [TypeScript Documentation](https://www.typescriptlang.org/docs)

#### Migration Guides

- [Migrating from Create React App to Next.js](https://nextjs.org/docs/migrating/from-create-react-app)
- [Upgrading to App Router](https://nextjs.org/docs/app/building-your-application/upgrading/app-router-migration)
- [React Router to Next.js Migration](https://nextjs.org/docs/app/building-your-application/upgrading/from-react-router)

#### Community Resources

- [Next.js GitHub Discussions](https://github.com/vercel/next.js/discussions)
- [shadcn/ui Examples](https://ui.shadcn.com/examples)
- [Awesome Next.js](https://github.com/unicodeveloper/awesome-nextjs)

#### Video Tutorials

- [Next.js 14 Crash Course](https://www.youtube.com/results?search_query=nextjs+14+tutorial)
- [shadcn/ui Complete Guide](https://www.youtube.com/results?search_query=shadcn+ui+tutorial)

### Glossary

| Term                  | Definition                                                                   |
| --------------------- | ---------------------------------------------------------------------------- |
| **App Router**        | New routing system in Next.js 13+ using the `app/` directory                 |
| **Server Components** | React components that render on the server, reducing client bundle size      |
| **Client Components** | React components marked with `"use client"` that run in the browser          |
| **SSR**               | Server-Side Rendering - generating HTML on the server for each request       |
| **SSG**               | Static Site Generation - generating HTML at build time                       |
| **ISR**               | Incremental Static Regeneration - updating static pages after build          |
| **Route Groups**      | Folders in parentheses `(group)` that organize routes without affecting URLs |
| **Dynamic Routes**    | Routes with parameters like `[id]` or `[...slug]`                            |
| **Middleware**        | Edge functions that run before requests are processed                        |
| **Hydration**         | Process of attaching event listeners to server-rendered HTML                 |
| **RSC**               | React Server Components                                                      |
| **shadcn/ui**         | Component library built on Radix UI and Tailwind CSS                         |

---

## Conclusion

This migration from React 16 to Next.js 14+ with shadcn/ui represents a significant architectural upgrade. The benefits include:

- ⚡ **Better Performance**: SSR, SSG, and automatic code splitting
- 🔍 **Improved SEO**: Server-rendered content for search engines
- 🎨 **Modern UI**: Consistent design system with shadcn/ui and Tailwind
- 🛡️ **Type Safety**: TypeScript catching errors at compile time
- 🚀 **Developer Experience**: Hot reload, better tooling, improved DX
- 📦 **Smaller Bundles**: Server Components reduce JavaScript sent to browser
- 🔐 **Enhanced Security**: Modern authentication patterns with NextAuth.js

**Estimated Migration Timeline:**

- Small project (< 20 pages): 2-4 weeks
- Medium project (20-50 pages): 4-8 weeks
- Large project (50+ pages): 8-16 weeks

**Success Metrics:**

- [ ] All legacy routes migrated to Next.js
- [ ] TypeScript coverage > 90%
- [ ] No critical errors in production
- [ ] Core Web Vitals scores improved
- [ ] Build time reduced
- [ ] Bundle size reduced by > 30%
- [ ] Test coverage maintained or improved

Good luck with your migration! Remember to migrate incrementally, test thoroughly, and leverage the power of modern React and Next.js features.

---

**Document Version:** 1.0
**Last Updated:** October 2025
**Maintained By:** Development Team
**License:** MIT
