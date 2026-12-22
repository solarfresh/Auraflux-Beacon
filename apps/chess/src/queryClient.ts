import { MutationCache, QueryCache, QueryClient } from '@tanstack/vue-query';

import { getHttpStatus, resolveToast } from '@auraflux/shared-core/errors/toastTable';
import { useToastStore } from '@auraflux/shared-core/stores/toast';

export const QUERY_STALE_TIME_MS = 30_000;
export const TOAST_DEDUPE_COOLDOWN_MS = 10_000;

/**
 * Queries retry at most twice. HTTP 401/403 are deterministic auth outcomes,
 * so retrying them only delays the login/permission handling.
 * `failureCount` is 0 on the first failure, matching TanStack's numeric
 * retry semantics.
 */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  const status = getHttpStatus(error);
  if (status === 401 || status === 403) return false;
  return failureCount < 2;
}

type ErrorToastHandler = (error: unknown, toastCode?: unknown) => void;

/**
 * Build the global error-toast handler for one QueryClient. Every final
 * query/mutation failure is logged with its raw error for debugging, then
 * resolved through the toast table; raw text never reaches the toast.
 * The same resolved message + intent shows once per cooldown window,
 * counted from the first display. Suppressed repeats are logged only and
 * do not extend the cooldown. The dedupe state lives in this closure, so
 * each created client is isolated and tests can inject a clock.
 */
export function createErrorToastHandler(now: () => number = Date.now): ErrorToastHandler {
  const lastShownAt = new Map<string, number>();

  return (error, toastCode) => {
    console.error('[query] request failed', error);

    const toast = resolveToast(error, toastCode);
    if (!toast) return;

    const key = `${toast.intent}:${toast.message}`;
    const shownAt = lastShownAt.get(key);
    const currentTime = now();
    if (shownAt !== undefined && currentTime - shownAt < TOAST_DEDUPE_COOLDOWN_MS) {
      return;
    }

    lastShownAt.set(key, currentTime);
    useToastStore().show(toast.message, toast.intent);
  };
}

export function createQueryClient(now: () => number = Date.now): QueryClient {
  const handleError = createErrorToastHandler(now);

  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => handleError(error, query.meta?.toastCode),
    }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _onMutateResult, mutation) =>
        handleError(error, mutation.meta?.toastCode),
    }),
    defaultOptions: {
      queries: {
        staleTime: QUERY_STALE_TIME_MS,
        retry: shouldRetryQuery,
      },
      mutations: {
        retry: 0,
      },
    },
  });
}

/** The single QueryClient for the chess app; installed in `main.ts`. */
export const queryClient = createQueryClient();
