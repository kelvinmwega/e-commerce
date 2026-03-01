import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Enable standalone output for container deployment (ECS Fargate)
  output: 'standalone',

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
      // AWS API Gateway
      {
        protocol: 'https',
        hostname: '*.execute-api.*.amazonaws.com',
        pathname: '/**'
      },
      // AWS S3 (direct bucket URLs)
      {
        protocol: 'https',
        hostname: '*.amazonaws.com'
      },
      // AWS CloudFront CDN — *.cloudfront.net is a separate TLD, not *.amazonaws.com
      {
        protocol: 'https',
        hostname: '*.cloudfront.net'
      }
    ]
  }
};

export default nextConfig;
