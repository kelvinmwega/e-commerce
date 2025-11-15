'use client';

import { useEffect } from 'react';
import { AlertCircle, RefreshCw, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

/**
 * Next.js App Router Global Error Handler
 * This file catches errors that occur during rendering
 *
 * @see https://nextjs.org/docs/app/building-your-application/routing/error-handling
 */
export default function Error({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log error to error reporting service
    if (process.env.NODE_ENV === 'development') {
      console.error('Global error handler:', error);
    }
  }, [error]);

  // Check if it's a network/API error
  const isNetworkError =
    error.message.includes('fetch') ||
    error.message.includes('network') ||
    error.message.includes('Failed to connect');

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="rounded-full bg-destructive/10 p-3">
              <AlertCircle className="h-6 w-6 text-destructive" />
            </div>
            <div>
              <CardTitle className="text-2xl">
                {isNetworkError ? 'Connection Error' : 'Something went wrong'}
              </CardTitle>
              <CardDescription className="text-base mt-1">
                {isNetworkError
                  ? "We couldn't connect to the server"
                  : 'An unexpected error occurred'}
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <Alert variant="destructive">
            <AlertTitle>Error Details</AlertTitle>
            <AlertDescription>
              <p className="text-sm">{error.message}</p>
              {error.digest && (
                <p className="text-xs mt-2 font-mono">
                  Error ID: {error.digest}
                </p>
              )}
            </AlertDescription>
          </Alert>

          {isNetworkError && (
            <div className="border rounded-lg p-4 bg-muted/50">
              <h3 className="font-semibold text-sm mb-2">This might help:</h3>
              <ul className="space-y-1 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-primary">•</span>
                  <span>Check your internet connection</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary">•</span>
                  <span>The server may be temporarily unavailable</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary">•</span>
                  <span>Try again in a few moments</span>
                </li>
              </ul>
            </div>
          )}

          {/* Development info */}
          {process.env.NODE_ENV === 'development' && error.stack && (
            <details className="text-xs border rounded-lg">
              <summary className="cursor-pointer font-medium p-3 hover:bg-muted/50">
                Stack Trace (Development Only)
              </summary>
              <pre className="overflow-auto bg-muted p-3 text-xs max-h-64">
                {error.stack}
              </pre>
            </details>
          )}
        </CardContent>

        <CardFooter className="flex gap-2">
          <Button onClick={reset} className="gap-2">
            <RefreshCw className="h-4 w-4" />
            Try Again
          </Button>

          {isNetworkError && (
            <Button
              onClick={() => (window.location.href = '/server-error')}
              variant="outline"
              className="gap-2"
            >
              View Server Status
            </Button>
          )}

          <Button
            onClick={() => (window.location.href = '/')}
            variant="outline"
            className="gap-2"
          >
            <Home className="h-4 w-4" />
            Go Home
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
