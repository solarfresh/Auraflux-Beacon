import axios from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@auraflux/shared-core/api/apiClient';

/**
 * Refresh-queue behavior of the response interceptor:
 * 401 -> refresh once -> retry; concurrent 401s queue behind the refresh;
 * refresh failure rejects the original and every queued request.
 */

function unauthorized(config: any) {
  return Promise.reject({ response: { status: 401 }, config });
}

function ok(config: any, data = { ok: true }) {
  return Promise.resolve({
    data,
    status: 200,
    statusText: 'OK',
    headers: {},
    config,
  });
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

afterEach(() => {
  vi.restoreAllMocks();
  apiClient.defaults.adapter = undefined;
});

describe('apiClient refresh interceptor', () => {
  it('refreshes on 401 and retries the original request', async () => {
    const refresh = vi.spyOn(axios, 'post').mockResolvedValue({ status: 200 } as any);
    let attempts = 0;
    apiClient.defaults.adapter = (config: any) => {
      attempts += 1;
      return attempts === 1 ? unauthorized(config) : ok(config);
    };

    const response = await apiClient.get('/things');

    expect(response.data).toEqual({ ok: true });
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(attempts).toBe(2);
  });

  it('rejects the original and queued requests when refresh fails', async () => {
    const gate = deferred<never>();
    vi.spyOn(axios, 'post').mockReturnValue(gate.promise as any);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    apiClient.defaults.adapter = (config: any) => unauthorized(config);

    const first = apiClient.get('/a');
    const second = apiClient.get('/b');
    const refreshError = new Error('refresh failed');
    gate.reject(refreshError);

    await expect(first).rejects.toBe(refreshError);
    await expect(second).rejects.toBe(refreshError);
  });

  it('refreshes only once for concurrent 401s', async () => {
    const gate = deferred<{ status: number }>();
    const refresh = vi.spyOn(axios, 'post').mockReturnValue(gate.promise as any);
    const attempts = new Map<string, number>();
    apiClient.defaults.adapter = (config: any) => {
      const count = (attempts.get(config.url) ?? 0) + 1;
      attempts.set(config.url, count);
      return count === 1 ? unauthorized(config) : ok(config, { url: config.url });
    };

    const requests = [apiClient.get('/a'), apiClient.get('/b'), apiClient.get('/c')];
    gate.resolve({ status: 200 });
    const responses = await Promise.all(requests);

    expect(refresh).toHaveBeenCalledTimes(1);
    expect(responses.map((r) => r.data.url)).toEqual(['/a', '/b', '/c']);
  });
});
