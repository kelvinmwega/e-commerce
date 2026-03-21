import type { Metadata, Viewport } from 'next';
import './globals.css';
import SessionProvider from '@/components/providers/session-provider';
import { ThemeProvider } from '@/components/providers/theme-provider';
import { NavigationProgress } from '@/components/providers/navigation-progress';
import Navigation from '@/components/layout/navigation';
import { Toaster } from '@/components/ui/toaster';
import { ErrorBoundary } from '@/components/error-boundary';
import { InstallPrompt } from '@/components/pwa/install-prompt';

export const viewport: Viewport = {
  themeColor: '#0f172a'
};

export const metadata: Metadata = {
  title: 'Car Parts E-Commerce',
  description: 'Quality auto parts for your vehicle',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Car Parts Store'
  },
  formatDetection: {
    telephone: false
  },
  icons: {
    apple: [
      { url: '/icons/icon-152x152.png', sizes: '152x152', type: 'image/png' },
      { url: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' }
    ]
  }
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <NavigationProgress />
          <ErrorBoundary>
            <SessionProvider>
              <div className="flex min-h-screen flex-col">
                <Navigation />
                <main className="flex-1">{children}</main>
                <footer className="border-t py-6">
                  <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
                    &copy; {new Date().getFullYear()} Car Parts E-Commerce. All
                    rights reserved.
                  </div>
                </footer>
              </div>
              <Toaster />
              <InstallPrompt />
            </SessionProvider>
          </ErrorBoundary>
        </ThemeProvider>
      </body>
    </html>
  );
}
