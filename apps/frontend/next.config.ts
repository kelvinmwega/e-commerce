import type { NextConfig } from 'next';
import withPWAInit from '@ducanh2912/next-pwa';

const withPWA = withPWAInit({
  dest: 'public',
  disable: process.env.NODE_ENV === 'development',
  register: true,
  reloadOnOnline: true,
  fallbacks: {
    document: '/offline'
  },
  workboxOptions: {
    runtimeCaching: [
      // Backend API calls (AWS API Gateway + Next.js /api routes) — NetworkFirst
      // Matches: execute-api.*.amazonaws.com (API GW), localhost:*/api/*, and /api/* paths.
      // This covers NEXT_PUBLIC_API_URL regardless of whether it contains "/api/" in the path.
      {
        urlPattern: ({ url }: { url: URL }) =>
          url.hostname.includes('execute-api') ||
          url.hostname.includes('amazonaws.com') ||
          url.pathname.startsWith('/api/'),
        handler: 'NetworkFirst',
        options: {
          cacheName: 'api-cache',
          networkTimeoutSeconds: 10,
          expiration: {
            maxEntries: 64,
            maxAgeSeconds: 24 * 60 * 60 // 24 hours
          },
          cacheableResponse: {
            statuses: [0, 200]
          }
        }
      },
      // Static assets — CacheFirst with 30-day expiry
      {
        urlPattern: /\.(?:js|css|woff2?|ttf|otf|eot)$/i,
        handler: 'CacheFirst',
        options: {
          cacheName: 'static-assets',
          expiration: {
            maxEntries: 128,
            maxAgeSeconds: 30 * 24 * 60 * 60 // 30 days
          },
          cacheableResponse: {
            statuses: [0, 200]
          }
        }
      },
      // Images — CacheFirst with 30-day expiry
      {
        urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp|avif|ico)$/i,
        handler: 'CacheFirst',
        options: {
          cacheName: 'image-cache',
          expiration: {
            maxEntries: 256,
            maxAgeSeconds: 30 * 24 * 60 * 60 // 30 days
          },
          cacheableResponse: {
            statuses: [0, 200]
          }
        }
      },
      // Same-origin page navigations only — NetworkFirst.
      // Scoped to navigate requests on our own origin to avoid accidentally
      // caching third-party resources under pages-cache.
      {
        urlPattern: ({ url, request }: { url: URL; request: Request }) =>
          request.mode === 'navigate' &&
          url.origin ===
            (self as unknown as { location: { origin: string } }).location
              .origin,
        handler: 'NetworkFirst',
        options: {
          cacheName: 'pages-cache',
          networkTimeoutSeconds: 10,
          expiration: {
            maxEntries: 64,
            maxAgeSeconds: 24 * 60 * 60 // 24 hours
          },
          cacheableResponse: {
            statuses: [0, 200]
          }
        }
      }
    ]
  }
});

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

export default withPWA(nextConfig);
