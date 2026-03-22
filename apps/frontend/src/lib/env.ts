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
    .min(32, 'NEXTAUTH_SECRET must be at least 32 characters for security')
    .optional() // Optional during build, but required in production runtime
    .describe('Secret for encrypting JWT tokens and session cookies'),
  NEXTAUTH_URL: z
    .union([z.string().url(), z.literal(''), z.undefined()])
    .optional()
    .transform(val => {
      // Return as-is — NextAuth auto-detects the URL from the request
      // when NEXTAUTH_URL is not set. Do NOT default to localhost here:
      // that would cause silent auth failures in production (ECS) where
      // NEXTAUTH_URL is set via the task definition but env.ts would
      // override it with localhost during module initialisation.
      if (!val || val === '') return undefined;
      return val;
    })
    .describe(
      'Base URL of your Next.js app. Set via NEXTAUTH_URL env var in ECS task definition. Leave unset in development — NextAuth auto-detects.'
    )
});

/**
 * Validate and parse environment variables
 * Throws error if validation fails
 */
function validateEnv() {
  const isProduction = process.env.NODE_ENV === 'production';

  // Client-side variables (available in browser)
  const clientEnv = clientSchema.safeParse({
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL
  });

  if (!clientEnv.success) {
    console.error('❌ Invalid client environment variables:');
    console.error(
      JSON.stringify(clientEnv.error.flatten().fieldErrors, null, 2)
    );
    console.error(
      '\n🔍 Current NEXT_PUBLIC_API_URL:',
      process.env.NEXT_PUBLIC_API_URL
    );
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
    console.error(
      JSON.stringify(serverEnv.error.flatten().fieldErrors, null, 2)
    );

    // Provide helpful error message for missing NEXTAUTH_SECRET
    if (serverEnv.error.flatten().fieldErrors.NEXTAUTH_SECRET) {
      console.error('\n💡 Tip: Generate a secure NEXTAUTH_SECRET with:');
      console.error('   openssl rand -base64 32\n');
      console.error(
        '   Then set it in your .env.local file or ECS task environment.\n'
      );
    }

    throw new Error('Invalid server environment variables');
  }

  // Runtime validation: Ensure NEXTAUTH_SECRET exists in production.
  // Skip during `next build` — the secret is injected by ECS at runtime,
  // not available in the CI build environment.
  const isBuildPhase = process.env.NEXT_PHASE === 'phase-production-build';
  if (isProduction && !isBuildPhase && !serverEnv.data.NEXTAUTH_SECRET) {
    console.warn('⚠️ NEXTAUTH_SECRET is not set in production!');
    console.warn(
      'Set NEXTAUTH_SECRET in ECS task definition environment variables.'
    );
    console.warn(
      'Authentication features will not work until this is configured.'
    );
  }

  return {
    client: clientEnv.data,
    server: serverEnv.data
  };
}

// Validate on module load
const env = validateEnv();

// Log configuration on server startup (helps debug deployment issues).
// Skip during `next build` — secrets are not available at build time.
const _isBuildPhase = process.env.NEXT_PHASE === 'phase-production-build';
if (typeof window === 'undefined' && !_isBuildPhase) {
  console.log(
    '🌍 [Environment] API URL configured as:',
    env.client.NEXT_PUBLIC_API_URL
  );
  if (env.server.NODE_ENV === 'production') {
    console.log(
      '🔐 [Environment] NEXTAUTH_SECRET:',
      env.server.NEXTAUTH_SECRET ? '✅ Set' : '❌ Missing'
    );
  }
}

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
    console.log(
      `  - NextAuth Secret: ${ENV.SERVER.NEXTAUTH_SECRET ? '✅ Configured' : '❌ Missing'}`
    );
    console.log(
      `  - NextAuth URL: ${ENV.SERVER.NEXTAUTH_URL || '(auto-detected)'}`
    );
  }
}
