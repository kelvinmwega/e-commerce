import * as React from 'react';
import { Loader2 } from 'lucide-react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface LoadingButtonProps extends ButtonProps {
  isLoading?: boolean;
  isColdStart?: boolean;
  loadingText?: string;
  coldStartText?: string;
}

/**
 * Button with built-in loading spinner and optional Lambda cold-start message.
 *
 * Props:
 *   isLoading    — shows spinner and disables button
 *   isColdStart  — shows coldStartText (e.g. "Warming up…") instead of loadingText
 *   loadingText  — label while loading (default: children)
 *   coldStartText — label during cold start (default: "Warming up…")
 */
export function LoadingButton({
  children,
  isLoading = false,
  isColdStart = false,
  loadingText,
  coldStartText = 'Warming up…',
  disabled,
  className,
  ...props
}: LoadingButtonProps) {
  const label = isColdStart
    ? coldStartText
    : isLoading && loadingText
      ? loadingText
      : children;

  return (
    <Button
      disabled={disabled || isLoading}
      className={cn('relative', className)}
      {...props}
    >
      {isLoading && (
        <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
      )}
      {label}
    </Button>
  );
}
