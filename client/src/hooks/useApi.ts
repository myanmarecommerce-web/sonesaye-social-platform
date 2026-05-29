import { useEffect, useState } from 'react';

interface UseApiOptions {
  skip?: boolean;
  refetchInterval?: number;
  onSuccess?: (data: any) => void;
  onError?: (error: any) => void;
}

interface UseApiResult<T> {
  data: T | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

/**
 * Hook for calling tRPC procedures
 * @param procedure - tRPC procedure name (e.g., 'feed.getFollowing')
 * @param input - Input parameters
 * @param options - Hook options
 * @returns Data, loading state, error, and refetch function
 */
export function useApi<T>(
  procedure: string,
  input?: any,
  options: UseApiOptions = {}
): UseApiResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchData = async () => {
    if (options.skip) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      // Call tRPC procedure
      const response = await fetch(`/api/trpc/${procedure}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.statusText}`);
      }

      const result = await response.json();
      setData(result);
      options.onSuccess?.(result);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Unknown error');
      setError(error);
      options.onError?.(error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();

    if (options.refetchInterval) {
      const interval = setInterval(fetchData, options.refetchInterval);
      return () => clearInterval(interval);
    }
  }, [procedure, input, options.skip]);

  return {
    data,
    isLoading,
    error,
    refetch: fetchData,
  };
}

export default useApi;
