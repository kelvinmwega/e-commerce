import { useState, useRef, useCallback, useEffect } from 'react';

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
 *
 * Note: `run` is not concurrency-safe for multiple simultaneous calls.
 * This is intentional — all consuming components disable their trigger
 * button while loading, making concurrent invocations impossible from the UI.
 */
export function useApiLoader({
  coldStartThresholdMs = 2000
}: UseApiLoaderOptions = {}): UseApiLoaderReturn {
  const [isLoading, setIsLoading] = useState(false);
  const [isColdStart, setIsColdStart] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      // Clear any pending cold-start timer on unmount
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  const run = useCallback(
    async <T>(fn: () => Promise<T>): Promise<T> => {
      if (isMountedRef.current) {
        setIsLoading(true);
        setIsColdStart(false);
      }

      timerRef.current = setTimeout(() => {
        if (isMountedRef.current) {
          setIsColdStart(true);
        }
      }, coldStartThresholdMs);

      try {
        const result = await fn();
        return result;
      } finally {
        if (timerRef.current) {
          clearTimeout(timerRef.current);
          timerRef.current = null;
        }
        if (isMountedRef.current) {
          setIsLoading(false);
          setIsColdStart(false);
        }
      }
    },
    [coldStartThresholdMs]
  );

  return { isLoading, isColdStart, run };
}
