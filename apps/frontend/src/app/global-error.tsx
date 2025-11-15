'use client';

import { useEffect } from 'react';

/**
 * Global Error Handler for Next.js App Router
 * This catches errors in the root layout
 *
 * @see https://nextjs.org/docs/app/building-your-application/routing/error-handling#handling-errors-in-root-layouts
 */
export default function GlobalError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.error('Global error (root layout):', error);
    }
  }, [error]);

  return (
    <html>
      <body>
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'system-ui, sans-serif',
            padding: '1rem',
            background: 'linear-gradient(to bottom right, #f9fafb, #f3f4f6)'
          }}
        >
          <div
            style={{
              maxWidth: '32rem',
              width: '100%',
              background: 'white',
              borderRadius: '0.5rem',
              boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
              padding: '2rem'
            }}
          >
            <div style={{ marginBottom: '1.5rem' }}>
              <h1
                style={{
                  fontSize: '1.5rem',
                  fontWeight: 'bold',
                  marginBottom: '0.5rem',
                  color: '#111827'
                }}
              >
                Application Error
              </h1>
              <p style={{ color: '#6b7280' }}>
                A critical error occurred in the application
              </p>
            </div>

            <div
              style={{
                background: '#fef2f2',
                border: '1px solid #fecaca',
                borderRadius: '0.375rem',
                padding: '1rem',
                marginBottom: '1.5rem'
              }}
            >
              <p
                style={{
                  fontSize: '0.875rem',
                  color: '#991b1b',
                  margin: 0
                }}
              >
                {error.message || 'An unexpected error occurred'}
              </p>
              {error.digest && (
                <p
                  style={{
                    fontSize: '0.75rem',
                    color: '#991b1b',
                    marginTop: '0.5rem',
                    fontFamily: 'monospace'
                  }}
                >
                  Error ID: {error.digest}
                </p>
              )}
            </div>

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                onClick={reset}
                style={{
                  background: '#3b82f6',
                  color: 'white',
                  padding: '0.5rem 1rem',
                  borderRadius: '0.375rem',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '0.875rem',
                  fontWeight: '500'
                }}
              >
                Try Again
              </button>
              <button
                onClick={() => (window.location.href = '/')}
                style={{
                  background: 'white',
                  color: '#374151',
                  padding: '0.5rem 1rem',
                  borderRadius: '0.375rem',
                  border: '1px solid #d1d5db',
                  cursor: 'pointer',
                  fontSize: '0.875rem',
                  fontWeight: '500'
                }}
              >
                Go Home
              </button>
            </div>

            {process.env.NODE_ENV === 'development' && error.stack && (
              <details style={{ marginTop: '1.5rem' }}>
                <summary
                  style={{
                    cursor: 'pointer',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    marginBottom: '0.5rem'
                  }}
                >
                  Stack Trace (Development)
                </summary>
                <pre
                  style={{
                    background: '#f9fafb',
                    padding: '1rem',
                    borderRadius: '0.375rem',
                    overflow: 'auto',
                    fontSize: '0.75rem',
                    maxHeight: '16rem'
                  }}
                >
                  {error.stack}
                </pre>
              </details>
            )}
          </div>
        </div>
      </body>
    </html>
  );
}
