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
      // AWS CloudFront / S3
      {
        protocol: 'https',
        hostname: '*.amazonaws.com'
      }
    ]
  }
};

export default nextConfig;
