# Car Parts E-Commerce (Next.js 15)

A modern, full-stack e-commerce application for car parts built with Next.js 15, TypeScript, and shadcn/ui.

> **Note:** This application has been fully migrated from React 16.8.6 to Next.js 15. See [MIGRATION_SUMMARY.md](../../docs/MIGRATION_SUMMARY.md) for details.

## 🚀 Technology Stack

- **Framework:** Next.js 15.5.6 (App Router)
- **Language:** TypeScript 5.7.3
- **UI Library:** React 19.0.0
- **Styling:** Tailwind CSS 3.4.17
- **Components:** shadcn/ui (Radix UI)
- **Authentication:** NextAuth.js 4.24.11
- **Forms:** React Hook Form + Zod validation
- **State Management:** Zustand 5.0.2
- **Icons:** Lucide React
- **Node Version:** 20+

## ✨ Features

- ✅ Server-Side Rendering (SSR)
- ✅ Type-safe API layer with TypeScript
- ✅ Secure authentication with NextAuth.js
- ✅ Role-based access control (User/Admin)
- ✅ Modern, responsive UI with shadcn/ui
- ✅ Form validation with Zod schemas
- ✅ Route protection middleware
- ✅ Image optimization
- ✅ SEO-friendly architecture

## 📋 Prerequisites

- Node.js 20+ (use `nvm` for version management)
- npm 10+
- Backend API running on `http://localhost:8000/api` ([Backend Repository](https://github.com/kelvinmwega/car-parts-e-commerce))

## 🛠️ Installation

```bash
# Clone the repository
git clone https://github.com/kelvinmwega/car-parts-e-commerce-front-end.git
cd car-parts-e-commerce-front-end

# Install dependencies
npm install

# Setup environment variables
cp .env.development .env.local
# Edit .env.local with your configuration
```

## 🔧 Environment Variables

Create a `.env.local` file in the root directory:

```bash
# API Configuration
NEXT_PUBLIC_API_URL=http://localhost:8000/api

# NextAuth Configuration
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=generate-a-secure-random-string-here
```

**Generate NEXTAUTH_SECRET:**

```bash
openssl rand -base64 32
```

## 🚀 Development

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Type checking
npm run type-check

# Format code
npm run format
```

Visit [http://localhost:3000](http://localhost:3000)

## 🔐 Authentication

### User Roles

- **User (role: 0):** Browse products, manage cart, place orders
- **Admin (role: 1):** Full admin dashboard access

### Routes

- `/` - Homepage
- `/signin` - Sign in page
- `/signup` - Sign up page
- `/user` - User dashboard (protected)
- `/admin` - Admin dashboard (protected, admin only)

## 📚 Documentation

- [Migration Summary](../../docs/MIGRATION_SUMMARY.md) - Complete migration details
- [Refactoring Guide](../../docs/REFACTORING_GUIDE.md) - Comprehensive migration guide
- [Next.js Documentation](https://nextjs.org/docs)
- [shadcn/ui Documentation](https://ui.shadcn.com)

## 📝 License

MIT

## 🙏 Acknowledgments

Backend API: [car-parts-e-commerce](https://github.com/kelvinmwega/car-parts-e-commerce)

---

**Built with ❤️ using Next.js 15**
