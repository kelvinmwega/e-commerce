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
 */
export function ProgressLink({
  children,
  onClick,
  ...props
}: ProgressLinkProps) {
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    startProgress();
    onClick?.(e);
  };

  return (
    <Link onClick={handleClick} {...props}>
      {children}
    </Link>
  );
}
