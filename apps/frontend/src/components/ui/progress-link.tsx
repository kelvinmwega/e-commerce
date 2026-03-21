'use client';

import * as React from 'react';
import Link, { type LinkProps } from 'next/link';
import { startProgress } from '@/components/providers/navigation-progress';

type ProgressLinkProps = LinkProps & {
  children: React.ReactNode;
  className?: string;
};

/**
 * Drop-in replacement for Next.js Link that triggers the NProgress bar
 * on click — gives visual feedback during Lambda cold-start page loads.
 *
 * Guards against stuck progress bar for: modifier-key clicks (cmd/ctrl/alt/shift),
 * middle-button clicks, target="_blank", same-URL clicks, and prevented events.
 */
export function ProgressLink({
  children,
  onClick,
  ...props
}: ProgressLinkProps) {
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    // Let the consumer onClick run first so it can call preventDefault
    onClick?.(e);

    if (e.defaultPrevented) return;

    // Only start progress for primary left-button clicks without modifier keys
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) {
      return;
    }

    // Don't start progress for new-tab / new-window navigations
    const target = (e.currentTarget as HTMLAnchorElement | null)?.target;
    if (target && target !== '_self') return;

    // Don't start progress when clicking a link to the current URL (no-op)
    if (typeof window !== 'undefined' && typeof props.href === 'string') {
      try {
        const current =
          window.location.pathname +
          window.location.search +
          window.location.hash;
        const url = new URL(props.href, window.location.href);
        const dest = url.pathname + url.search + url.hash;
        if (dest === current) return;
      } catch {
        // URL parsing failed — fall through and start progress
      }
    }

    startProgress();
  };

  return (
    <Link onClick={handleClick} {...props}>
      {children}
    </Link>
  );
}
