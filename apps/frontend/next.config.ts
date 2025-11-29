/* eslint-disable no-console */
import type { NextConfig } from 'next';

// Build-time logging to verify environment variables
console.log('\n🔨 [Next.js Build] Environment Configuration:');
console.log('  - NEXT_PUBLIC_API_URL:', process.env.NEXT_PUBLIC_API_URL);
console.log('  - NODE_ENV:', process.env.NODE_ENV);
console.log(
  '  - VERCEL:',
  process.env.VERCEL ? 'Yes (Vercel deployment)' : 'No (local build)'
);
console.log(
  '  - NEXTAUTH_SECRET:',
  process.env.NEXTAUTH_SECRET ? '✅ Set' : '⚠️ Not set'
);
console.log('');

const nextConfig: NextConfig = {
  // Transpile local monorepo packages for proper bundling
  transpilePackages: ['@car-parts/shared-types'],
  images: {
    remotePatterns: [
      // Local development API
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '8000',
        pathname: '/api/**'
      },
      // AWS production API
      {
        protocol: 'https',
        hostname: '5wqfnhj1z0.execute-api.us-east-1.amazonaws.com/test',
        pathname: '/test/**'
      }
    ]
  }
  // Note: 'output: standalone' is NOT used for Vercel deployments
  // Vercel handles the serverless bundling automatically
  // Use 'standalone' only for Docker/self-hosted deployments
};

export default nextConfig;
