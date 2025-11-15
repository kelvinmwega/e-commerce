import { withAuth } from 'next-auth/middleware';
import { NextResponse } from 'next/server';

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
        // Allow access to auth pages without token
        if (
          req.nextUrl.pathname.startsWith('/signin') ||
          req.nextUrl.pathname.startsWith('/signup')
        ) {
          return true;
        }

        // Require token for dashboard and admin pages
        if (
          req.nextUrl.pathname.startsWith('/user') ||
          req.nextUrl.pathname.startsWith('/admin')
        ) {
          return !!token;
        }

        return true;
      }
    }
  }
);

export const config = {
  matcher: ['/user/:path*', '/admin/:path*', '/signin', '/signup']
};
