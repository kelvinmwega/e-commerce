import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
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
        hostname: 'idz6jqdqq6.execute-api.us-east-1.amazonaws.com',
        pathname: '/prod/**'
      }
    ]
  },
  // Enable standalone output for Docker deployment
  output: 'standalone'
};

export default nextConfig;
