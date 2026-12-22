import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  createErrorToastHandler,
  createQueryClient,
  QUERY_STALE_TIME_MS,
  shouldRetryQuery,
} from '@/api/queryClient';
import { resolveToast, toastTable } from '@auraflux/shared-core/errors/toastTable';
import { useToastStore } from '@auraflux/shared-core/stores/toast';

function httpError(status: number, data?: unknown): Error & { response: { status: number; data?: unknown } } {
  return Object.assign(new Error(`raw system message ${status}`), {
    response: { status, data },
  });
}

describe('toast table resolution', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('uses the operation message selected by meta.toastCode', () => {
    expect(resolveToast(httpError(500), 'projects.load_failed')).toEqual({
      code: 'projects.load_failed',
      ...toastTable['projects.load_failed'],
    });
  });

  it('returns null when meta.toastCode is false', () => {
    expect(resolveToast(httpError(500), false)).toBeNull();
  });

  it('classifies generic HTTP, network, and timeout errors', () => {
    expect(resolveToast(httpError(422))?.code).toBe('api.validation_failed');
    expect(resolveToast(httpError(403))?.code).toBe('api.forbidden');
    expect(resolveToast(httpError(404))?.code).toBe('api.not_found');
    expect(resolveToast(httpError(409))?.code).toBe('api.conflict');
    expect(resolveToast(httpError(429))?.code).toBe('api.rate_limited');
    expect(resolveToast(httpError(503))?.code).toBe('api.server_error');
    expect(resolveToast(Object.assign(new Error('Network Error'), { code: 'ERR_NETWORK' }))?.code)
      .toBe('api.network_error');
    expect(resolveToast(Object.assign(new Error('timeout'), { code: 'ECONNABORTED' }))?.code)
      .toBe('api.timeout');
  });

  it('never exposes raw backend text for unknown shapes', () => {
    const resolved = resolveToast(
      httpError(500, { detail: 'database exploded at internal-host', error: 'secret trace' }),
    );
    // A 500 with an unrecognized body shape still classifies by status, and
    // the displayed text comes only from the table.
    expect(resolved?.code).toBe('api.server_error');
    expect(resolved?.message).not.toContain('database exploded');
    expect(resolved?.message).not.toContain('secret trace');

    const unknown = resolveToast(new Error('raw internal failure detail'));
    expect(unknown?.code).toBe('api.unknown_error');
    expect(unknown?.message).not.toContain('raw internal failure detail');
  });

  it('honors allowlisted backend codes and rejects unknown backend codes', () => {
    expect(resolveToast(httpError(409, { error_code: 'api.conflict' }))?.code).toBe('api.conflict');
    expect(resolveToast(httpError(409, { code: 'backend.internal_code' }))?.code)
      .toBe('api.unknown_error');
  });

  it('does not toast canceled requests or HTTP 401, but does toast HTTP 403', () => {
    const canceled = Object.assign(new Error('canceled'), {
      name: 'CanceledError',
      code: 'ERR_CANCELED',
    });
    expect(resolveToast(canceled, 'projects.load_failed')).toBeNull();
    expect(resolveToast(httpError(401), 'projects.load_failed')).toBeNull();
    expect(resolveToast(httpError(403))?.code).toBe('api.forbidden');
  });
});

describe('query retry policy', () => {
  it('retries server errors at most twice', () => {
    expect(shouldRetryQuery(0, httpError(500))).toBe(true);
    expect(shouldRetryQuery(1, httpError(500))).toBe(true);
    expect(shouldRetryQuery(2, httpError(500))).toBe(false);
  });

  it('does not retry HTTP 401 or 403', () => {
    expect(shouldRetryQuery(0, httpError(401))).toBe(false);
    expect(shouldRetryQuery(0, httpError(403))).toBe(false);
  });

  it('configures 30s staleTime and no mutation retry', () => {
    const client = createQueryClient();
    const defaults = client.getDefaultOptions();
    expect(defaults.queries?.staleTime).toBe(QUERY_STALE_TIME_MS);
    expect(QUERY_STALE_TIME_MS).toBe(30_000);
    expect(defaults.mutations?.retry).toBe(0);
  });
});

describe('global error toast handling', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('toasts a final query failure, including a background refetch with existing data', async () => {
    const client = createQueryClient();
    await client.fetchQuery({ queryKey: ['projects'], queryFn: async () => ['existing'] });

    await expect(
      client.fetchQuery({
        queryKey: ['projects'],
        queryFn: async () => {
          throw httpError(403);
        },
        staleTime: 0,
        retryDelay: 0,
        meta: { toastCode: 'projects.load_failed' },
      }),
    ).rejects.toThrow('raw system message 403');

    expect(useToastStore().toasts.map((toast) => toast.message)).toEqual([
      toastTable['projects.load_failed'].message,
    ]);
    expect(client.getQueryData(['projects'])).toEqual(['existing']);
  });

  it('toasts a mutation failure and still rejects', async () => {
    const client = createQueryClient();
    const mutation = client.getMutationCache().build(client, {
      mutationFn: async () => {
        throw httpError(500);
      },
      meta: { toastCode: 'projects.create_failed' },
    });

    await expect(mutation.execute(undefined)).rejects.toThrow('raw system message 500');
    expect(useToastStore().toasts.map((toast) => toast.message)).toEqual([
      toastTable['projects.create_failed'].message,
    ]);
  });

  it('does not toast canceled, 401, or meta.toastCode false failures', async () => {
    const client = createQueryClient();
    const canceled = Object.assign(new Error('canceled'), {
      name: 'CanceledError',
      code: 'ERR_CANCELED',
    });

    await expect(
      client.fetchQuery({
        queryKey: ['canceled'],
        queryFn: async () => {
          throw canceled;
        },
        retryDelay: 0,
      }),
    ).rejects.toThrow('canceled');
    await expect(
      client.fetchQuery({
        queryKey: ['unauthorized'],
        queryFn: async () => {
          throw httpError(401);
        },
        retryDelay: 0,
      }),
    ).rejects.toThrow('raw system message 401');
    await expect(
      client.fetchQuery({
        queryKey: ['opted-out'],
        queryFn: async () => {
          throw httpError(500);
        },
        retryDelay: 0,
        meta: { toastCode: false },
      }),
    ).rejects.toThrow('raw system message 500');

    expect(useToastStore().toasts).toEqual([]);
  });

  it('dedupes the same message for 10 seconds without extending the cooldown', () => {
    let now = 0;
    const handleError = createErrorToastHandler(() => now);
    const store = useToastStore();

    handleError(httpError(500), 'projects.load_failed');
    now = 9_000;
    handleError(httpError(500), 'projects.load_failed');
    expect(store.toasts).toHaveLength(1);

    // The suppressed repeat at 9s must not extend the window: at 10s from
    // the first display, the same failure toasts again.
    now = 10_000;
    handleError(httpError(500), 'projects.load_failed');
    expect(store.toasts).toHaveLength(2);
  });

  it('does not suppress a different message during the cooldown', () => {
    let now = 0;
    const handleError = createErrorToastHandler(() => now);
    const store = useToastStore();

    handleError(httpError(500), 'projects.load_failed');
    now = 1_000;
    handleError(httpError(500), 'providers.load_failed');

    expect(store.toasts.map((toast) => toast.message)).toEqual([
      toastTable['projects.load_failed'].message,
      toastTable['providers.load_failed'].message,
    ]);
  });
});
