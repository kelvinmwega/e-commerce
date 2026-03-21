import type { Metadata } from 'next';
import { WifiOff } from 'lucide-react';
import { OfflineRetryButton } from '@/components/pwa/offline-retry-button';

export const metadata: Metadata = {
  title: 'Offline — Car Parts Store'
};

export default function OfflinePage() {
  return (
    <div className="container mx-auto flex min-h-[calc(100vh-8rem)] flex-col items-center justify-center gap-6 px-4 text-center">
      <div className="rounded-full bg-muted p-6">
        <WifiOff className="h-16 w-16 text-muted-foreground" />
      </div>
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">
          You&apos;re offline
        </h1>
        <p className="max-w-md text-muted-foreground">
          Check your internet connection and try again. Previously visited pages
          may still be available.
        </p>
      </div>
      <OfflineRetryButton />
    </div>
  );
}
