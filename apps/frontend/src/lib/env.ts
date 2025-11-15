/**
 * Environment Configuration with Validation
 *
 * This module validates environment variables using Zod schemas and provides
 * type-safe access to configuration values across the application.
 *
 * @see https://nextjs.org/docs/app/building-your-application/configuring/environment-variables
 */

import { z } from 'zod';

/**
 * Client-side environment variables schema
 * These are inlined at build time and exposed to the browser
 * MUST be prefixed with NEXT_PUBLIC_
 */
const clientSchema = z.object({
  NEXT_PUBLIC_API_URL: z
    .string()
    .url('API URL must be a valid URL')
    .describe('Backend API base URL')
});

/**
 * Server-side environment variables schema
 * These are only available on the server
 */
const serverSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  NEXTAUTH_SECRET: z
    .string()
    .min(32, 'NEXTAUTH_SECRET must be at least 32 characters')
    .optional(),
  NEXTAUTH_URL: z
    .string()
    .optional()
    .transform(val => {
      // Allow empty string or undefined (Vercel will auto-detect)
      if (!val || val === '') return undefined;
      // Validate as URL only if value is provided
      const urlSchema = z.string().url();
      return urlSchema.parse(val);
    })
});

/**
 * Validate and parse environment variables
 * Throws error if validation fails
 */
function validateEnv() {
  // Client-side variables (available in browser)
  const clientEnv = clientSchema.safeParse({
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL
  });

  if (!clientEnv.success) {
    console.error('❌ Invalid client environment variables:');
    console.error(clientEnv.error.flatten().fieldErrors);
    throw new Error('Invalid client environment variables');
  }

  // Server-side variables (server only)
  const serverEnv = serverSchema.safeParse({
    NODE_ENV: process.env.NODE_ENV,
    NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET,
    NEXTAUTH_URL: process.env.NEXTAUTH_URL
  });

  if (!serverEnv.success) {
    console.error('❌ Invalid server environment variables:');
    console.error(serverEnv.error.flatten().fieldErrors);
    throw new Error('Invalid server environment variables');
  }

  return {
    client: clientEnv.data,
    server: serverEnv.data
  };
}

// Validate on module load
const env = validateEnv();

/**
 * Type-safe environment configuration
 *
 * Usage:
 * - Client components: env.NEXT_PUBLIC_API_URL
 * - Server components/API routes: env.SERVER.NODE_ENV
 */
export const ENV = {
  // Client-side (exposed to browser)
  NEXT_PUBLIC_API_URL: env.client.NEXT_PUBLIC_API_URL,

  // Server-side only
  SERVER: {
    NODE_ENV: env.server.NODE_ENV,
    NEXTAUTH_SECRET: env.server.NEXTAUTH_SECRET,
    NEXTAUTH_URL: env.server.NEXTAUTH_URL,
    IS_PRODUCTION: env.server.NODE_ENV === 'production',
    IS_DEVELOPMENT: env.server.NODE_ENV === 'development'
  }
} as const;

// Type exports for use throughout the app
export type ClientEnv = z.infer<typeof clientSchema>;
export type ServerEnv = z.infer<typeof serverSchema>;

/**
 * Helper to check if we're running in the browser
 */
export const isBrowser = typeof window !== 'undefined';

/**
 * Helper to safely log environment info (without exposing secrets)
 */
export function logEnvInfo() {
  if (ENV.SERVER.IS_DEVELOPMENT) {
    console.log('🌍 Environment Configuration:');
    console.log(`  - Mode: ${ENV.SERVER.NODE_ENV}`);
    console.log(`  - API URL: ${ENV.NEXT_PUBLIC_API_URL}`);
    console.log(`  - NextAuth configured: ${!!ENV.SERVER.NEXTAUTH_SECRET}`);
  }
}
