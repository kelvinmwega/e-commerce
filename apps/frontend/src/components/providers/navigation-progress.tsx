'use client';

import { useEffect, Suspense } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import NProgress from 'nprogress';

// Configure NProgress
NProgress.configure({
  minimum: 0.15,
  easing: 'ease',
  speed: 300,
  showSpinner: false, // We show our own spinner
  trickleSpeed: 200
});

function NavigationProgressInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    NProgress.done();
  }, [pathname, searchParams]);

  return null;
}

export function NavigationProgress() {
  useEffect(() => {
    // Inject NProgress CSS with brand-matching colour
    const style = document.createElement('style');
    style.id = 'nprogress-style';
    style.textContent = `
      #nprogress {
        pointer-events: none;
      }
      #nprogress .bar {
        background: hsl(var(--primary));
        position: fixed;
        z-index: 9999;
        top: 0;
        left: 0;
        width: 100%;
        height: 3px;
      }
      #nprogress .peg {
        display: block;
        position: absolute;
        right: 0px;
        width: 100px;
        height: 100%;
        box-shadow: 0 0 10px hsl(var(--primary)), 0 0 5px hsl(var(--primary));
        opacity: 1.0;
        transform: rotate(3deg) translate(0px, -4px);
      }
    `;
    if (!document.getElementById('nprogress-style')) {
      document.head.appendChild(style);
    }
    return () => {
      document.getElementById('nprogress-style')?.remove();
    };
  }, []);

  return (
    <Suspense fallback={null}>
      <NavigationProgressInner />
    </Suspense>
  );
}

// Call this before navigating to start the progress bar
export function startProgress() {
  NProgress.start();
}

export function stopProgress() {
  NProgress.done();
}
