import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { signIn as apiSignIn } from '@/lib/api';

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

        try {
          // Call your backend API
          const data = await apiSignIn({
            email: credentials.email,
            password: credentials.password
          });

          if (data.token && data.user) {
            return {
              id: data.user._id,
              email: data.user.email,
              name: data.user.name,
              role: data.user.role,
              accessToken: data.token
            };
          }

          return null;
        } catch (error) {
          console.error('Authentication error:', error);
          throw new Error('Invalid email or password');
        }
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.accessToken = user.accessToken;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as number;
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
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60 // 30 days
  },
  secret: process.env.NEXTAUTH_SECRET
  /**
   * NextAuth v4 automatically detects Vercel deployments
   *
   * When deployed to Vercel, NextAuth v4 automatically:
   * - Detects the deployment environment using Vercel System Environment Variables
   * - Uses the actual deployment URL from the request host header
   * - Handles both production (custom domains/vercel.app) and preview deployments
   *
   * Requirements:
   * 1. Enable "Automatically expose System Environment Variables" in Vercel Project Settings
   * 2. Set NEXTAUTH_URL to a placeholder during build (for static generation validation)
   * 3. At runtime, NextAuth will use the actual deployment URL
   *
   * Note: The `trustHost` option is available in NextAuth v5 (Auth.js), but not in v4.
   * In v4, this behavior is automatic when deployed to Vercel.
   *
   * @see https://next-auth.js.org/deployment
   */
};
