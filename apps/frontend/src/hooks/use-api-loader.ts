import { useState, useRef, useCallback } from 'react';

interface UseApiLoaderOptions {
  /**
   * ms before showing the "cold start" warming-up message.
   * Defaults to 2000ms — Lambda cold starts typically kick in here.
   */
  coldStartThresholdMs?: number;
}

interface UseApiLoaderReturn {
  isLoading: boolean;
  isColdStart: boolean;
  run: <T>(fn: () => Promise<T>) => Promise<T>;
}

/**
 * Wraps an async API call with loading + cold-start detection.
 *
 * Usage:
 *   const { isLoading, isColdStart, run } = useApiLoader();
 *   const result = await run(() => fetchSomeApi());
 *
 * `isColdStart` becomes true if the call takes > coldStartThresholdMs,
 * so you can show a "warming up..." message on buttons.
 */
export function useApiLoader({
  coldStartThresholdMs = 2000
}: UseApiLoaderOptions = {}): UseApiLoaderReturn {
  const [isLoading, setIsLoading] = useState(false);
  const [isColdStart, setIsColdStart] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const run = useCallback(
    async <T>(fn: () => Promise<T>): Promise<T> => {
      setIsLoading(true);
      setIsColdStart(false);

      timerRef.current = setTimeout(() => {
        setIsColdStart(true);
      }, coldStartThresholdMs);

      try {
        const result = await fn();
        return result;
      } finally {
        if (timerRef.current) {
          clearTimeout(timerRef.current);
          timerRef.current = null;
        }
        setIsLoading(false);
        setIsColdStart(false);
      }
    },
    [coldStartThresholdMs]
  );

  return { isLoading, isColdStart, run };
}
