'use client';

import React, { Component, ReactNode } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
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

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: (error: Error, reset: () => void) => ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

/**
 * Error Boundary Component
 * Catches React rendering errors and displays a fallback UI
 *
 * Usage:
 * <ErrorBoundary>
 *   <YourComponent />
 * </ErrorBoundary>
 */
export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Log error to console in development
    if (process.env.NODE_ENV === 'development') {
      console.error('Error Boundary caught an error:', error, errorInfo);
    }

    // In production, you would log this to an error tracking service
    // e.g., Sentry, LogRocket, etc.
  }

  reset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError && this.state.error) {
      // Custom fallback from props
      if (this.props.fallback) {
        return this.props.fallback(this.state.error, this.reset);
      }

      // Default fallback UI
      return (
        <DefaultErrorFallback error={this.state.error} reset={this.reset} />
      );
    }

    return this.props.children;
  }
}

/**
 * Default Error Fallback UI
 */
function DefaultErrorFallback({
  error,
  reset
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="min-h-[400px] flex items-center justify-center p-4">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-destructive/10 p-2">
              <AlertCircle className="h-5 w-5 text-destructive" />
            </div>
            <div>
              <CardTitle>Something went wrong</CardTitle>
              <CardDescription>
                An unexpected error occurred while rendering this component
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <Alert variant="destructive">
            <AlertTitle>Error Details</AlertTitle>
            <AlertDescription>
              <code className="text-xs">
                {error.message || 'Unknown error'}
              </code>
            </AlertDescription>
          </Alert>

          {process.env.NODE_ENV === 'development' && error.stack && (
            <details className="mt-4 text-xs">
              <summary className="cursor-pointer font-medium mb-2">
                Stack Trace (Development Only)
              </summary>
              <pre className="overflow-auto bg-muted p-3 rounded max-h-64">
                {error.stack}
              </pre>
            </details>
          )}
        </CardContent>

        <CardFooter>
          <Button onClick={reset} className="gap-2">
            <RefreshCw className="h-4 w-4" />
            Try Again
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

/**
 * API Error Fallback
 * Specialized fallback for API/network errors
 */
export function APIErrorFallback({
  error,
  reset
}: {
  error: Error;
  reset: () => void;
}) {
  const isNetworkError =
    error.name === 'NetworkError' ||
    error.message.includes('Failed to fetch') ||
    error.message.includes('network');

  return (
    <div className="flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-destructive" />
            {isNetworkError ? 'Connection Error' : 'Request Failed'}
          </CardTitle>
          <CardDescription>
            {isNetworkError
              ? 'Unable to reach the server. Please check your connection.'
              : 'The request could not be completed.'}
          </CardDescription>
        </CardHeader>

        <CardContent>
          <p className="text-sm text-muted-foreground">{error.message}</p>
        </CardContent>

        <CardFooter className="gap-2">
          <Button onClick={reset} size="sm" className="gap-2">
            <RefreshCw className="h-4 w-4" />
            Retry
          </Button>
          {isNetworkError && (
            <Button
              onClick={() => (window.location.href = '/server-error')}
              variant="outline"
              size="sm"
            >
              Troubleshoot
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}
