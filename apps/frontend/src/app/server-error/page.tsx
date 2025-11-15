'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, RefreshCw, Home, ServerOff } from 'lucide-react';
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
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { checkAPIHealth } from '@/lib/api';

export default function ServerErrorPage() {
  const router = useRouter();
  const [isChecking, setIsChecking] = useState(false);
  const [healthStatus, setHealthStatus] = useState<{
    healthy: boolean;
    latencyMs?: number;
    error?: string;
  } | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const performHealthCheck = useCallback(async () => {
    setIsChecking(true);
    try {
      const status = await checkAPIHealth();
      setHealthStatus(status);

      // If server is back online, redirect to home after a short delay
      if (status.healthy) {
        setTimeout(() => {
          router.push('/');
        }, 2000);
      }
    } catch (error) {
      setHealthStatus({
        healthy: false,
        error: error instanceof Error ? error.message : 'Unable to reach server'
      });
    } finally {
      setIsChecking(false);
    }
  }, [router]);

  // Check server health on mount
  useEffect(() => {
    performHealthCheck();
  }, [performHealthCheck]);

  const handleRetry = () => {
    setRetryCount(prev => prev + 1);
    performHealthCheck();
  };

  const handleGoHome = () => {
    router.push('/');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="rounded-full bg-destructive/10 p-6">
              <ServerOff className="h-12 w-12 text-destructive" />
            </div>
          </div>

          <CardTitle className="text-2xl font-bold">
            Server Not Reachable
          </CardTitle>

          <CardDescription className="text-base mt-2">
            We&apos;re having trouble connecting to our backend services.
            {retryCount > 0 && ` (Attempt ${retryCount})`}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Server Status */}
          <Alert variant={healthStatus?.healthy ? 'default' : 'destructive'}>
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Connection Status</AlertTitle>
            <AlertDescription>
              {isChecking ? (
                <div className="space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                </div>
              ) : healthStatus?.healthy ? (
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="default" className="bg-green-500">
                      Online
                    </Badge>
                    {healthStatus.latencyMs && (
                      <span className="text-xs">
                        Response time: {healthStatus.latencyMs}ms
                      </span>
                    )}
                  </div>
                  <p className="text-sm">
                    Server is back online! Redirecting you to the home page...
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  <Badge variant="destructive">Offline</Badge>
                  <p className="text-sm">
                    {healthStatus?.error || 'Unable to establish connection'}
                  </p>
                </div>
              )}
            </AlertDescription>
          </Alert>

          {/* Troubleshooting Steps */}
          <div className="border rounded-lg p-4 bg-muted/50">
            <h3 className="font-semibold text-sm mb-3">
              Troubleshooting Steps:
            </h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <span className="text-primary">•</span>
                <span>Check your internet connection</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary">•</span>
                <span>
                  The backend server may be temporarily down for maintenance
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary">•</span>
                <span>
                  If you&apos;re in development, ensure your local API server is
                  running
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary">•</span>
                <span>
                  Try refreshing the page or checking back in a few minutes
                </span>
              </li>
            </ul>
          </div>

          {/* Environment Info (Development Only) */}
          {process.env.NODE_ENV === 'development' && (
            <div className="border-l-4 border-yellow-500 bg-yellow-50 dark:bg-yellow-950/20 p-3 rounded">
              <p className="text-xs font-mono text-yellow-900 dark:text-yellow-200">
                <strong>Dev Mode:</strong> API URL:{' '}
                {process.env.NEXT_PUBLIC_API_URL}
              </p>
            </div>
          )}
        </CardContent>

        <CardFooter className="flex gap-2 justify-center">
          <Button
            onClick={handleRetry}
            disabled={isChecking}
            variant="default"
            className="gap-2"
          >
            {isChecking ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                Checking...
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4" />
                Retry Connection
              </>
            )}
          </Button>

          <Button onClick={handleGoHome} variant="outline" className="gap-2">
            <Home className="h-4 w-4" />
            Go Home Anyway
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
