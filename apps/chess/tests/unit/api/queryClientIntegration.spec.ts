import '@/tests/mocks/apiService';

import { VueQueryPlugin } from '@tanstack/vue-query';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiService } from '@/api/apiService';
import { createQueryClient } from '@/api/queryClient';
import { projectsQueryKey, useCreateProject, useProjects } from '@/composables/useProjects';
import type { Project } from '@/interfaces/project';
import type { ModelProvider } from '@auraflux/design-system/interfaces/agents';
import { apiService as sharedApiService } from '@auraflux/shared-core/api/apiService';
import {
  PROVIDERS_QUERY_KEY,
  useProvidersQuery,
  useSaveProviderMutation,
} from '@auraflux/shared-core/composables/useProviders';
import {
  isToastCode,
  resolveToast,
  toastTable,
  type ToastCode,
} from '@auraflux/shared-core/errors/toastTable';
import { useToastStore } from '@auraflux/shared-core/stores/toast';

vi.mock('@auraflux/shared-core/api/apiService', () => ({
  apiService: {
    auth: {
      agents: {
        models: {
          get: vi.fn(),
          create: vi.fn(),
          available: vi.fn(),
        },
      },
    },
  },
}));

const projectsApi = apiService.projects as unknown as {
  get: ReturnType<typeof vi.fn>;
  create: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
};

const modelsApi = sharedApiService.auth.agents.models as unknown as {
  get: ReturnType<typeof vi.fn>;
  create: ReturnType<typeof vi.fn>;
};

function httpError(
  status: number,
  data?: unknown,
): Error & { response: { status: number; data?: unknown } } {
  return Object.assign(new Error(`raw system message ${status}`), {
    response: { status, data },
  });
}

function project(id: string, name: string): Project {
  return {
    id,
    name,
    description: '',
    canvasId: `canvas-${id}`,
    status: 'LOCKED',
    tags: [],
    createdAt: '2026-12-24T00:00:00Z',
    updatedAt: '2026-12-24T00:00:00Z',
  };
}

function provider(id: string, name: string): ModelProvider {
  return {
    id,
    name,
    type: 'OPENAI',
    status: 'ONLINE',
    apiKeyFingerprint: '••••1234',
    latencyMs: null,
    lastVerifiedAt: '2026-12-24T00:00:00Z',
    supportedFamilies: [],
    createdAt: '2026-12-24T00:00:00Z',
    updatedAt: '2026-12-24T00:00:00Z',
  };
}

/**
 * Mount composables on the real chess QueryClient from `createQueryClient()`
 * (production defaults and global toast handlers), unlike the per-composable
 * specs that build simplified local clients. This is the pilot's integration
 * check that both migrated domains share one client correctly.
 */
function mountWithRealClient<T>(setup: () => T, client = createQueryClient()) {
  let result!: T;
  const wrapper = mount(
    defineComponent({
      setup() {
        result = setup();
        return () => h('div');
      },
    }),
    { global: { plugins: [[VueQueryPlugin, { queryClient: client }]] } },
  );
  return { wrapper, result, client };
}

describe('real QueryClient with the migrated composables', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('loads projects once for concurrent observers and not again within staleTime', async () => {
    const list = [project('p1', 'Alpha')];
    projectsApi.get.mockResolvedValue({ data: list });
    const client = createQueryClient();

    const first = mountWithRealClient(() => [useProjects(), useProjects()], client);
    await flushPromises();

    expect(projectsApi.get).toHaveBeenCalledTimes(1);
    expect(first.result[0].data.value).toEqual(list);
    expect(first.result[1].data.value).toEqual(list);
    first.wrapper.unmount();

    // A fresh observer on the same client within the 30s staleTime reads
    // the cache instead of issuing another request.
    const second = mountWithRealClient(() => useProjects(), client);
    await flushPromises();

    expect(projectsApi.get).toHaveBeenCalledTimes(1);
    expect(second.result.data.value).toEqual(list);
    expect(client.getQueryData(projectsQueryKey())).toEqual(list);
  });

  it('toasts the table message, never the raw error, when projects fail on the real client', async () => {
    vi.useFakeTimers();
    try {
      projectsApi.get.mockRejectedValue(
        httpError(500, { detail: 'raw backend explosion at internal-host' }),
      );

      const { result } = mountWithRealClient(() => useProjects());
      // Real client retries twice (1s, then 2s) before the final failure.
      await vi.advanceTimersByTimeAsync(0);
      await vi.advanceTimersByTimeAsync(1_500);
      await vi.advanceTimersByTimeAsync(2_000);

      expect(projectsApi.get).toHaveBeenCalledTimes(3);
      expect(result.isError.value).toBe(true);

      const messages = useToastStore().toasts.map((toast) => toast.message);
      expect(messages).toEqual([toastTable['projects.load_failed'].message]);
      expect(messages[0]).not.toContain('raw backend explosion');
      expect(messages[0]).not.toContain('raw system message');
    } finally {
      vi.useRealTimers();
    }
  });

  it('keeps projects and providers side by side on one client without key interference', async () => {
    const list = [project('p1', 'Alpha')];
    const providers = [provider('m1', 'Provider Alpha')];
    projectsApi.get.mockResolvedValue({ data: list });
    modelsApi.get.mockResolvedValue({ data: providers });

    const { result, client } = mountWithRealClient(() => ({
      projects: useProjects(),
      providers: useProvidersQuery(),
    }));
    await flushPromises();

    expect(projectsApi.get).toHaveBeenCalledTimes(1);
    expect(modelsApi.get).toHaveBeenCalledTimes(1);
    expect(result.projects.data.value).toEqual(list);
    expect(result.providers.data.value).toEqual(providers);
    expect(client.getQueryData(projectsQueryKey())).toEqual(list);
    expect(client.getQueryData(PROVIDERS_QUERY_KEY)).toEqual(providers);
  });

  it('toasts providers.save_failed and still rejects when saving a provider fails', async () => {
    const existing = provider('m1', 'Provider Alpha');
    modelsApi.get.mockResolvedValue({ data: [existing] });
    modelsApi.create.mockRejectedValue(httpError(500));

    const { result } = mountWithRealClient(() => ({
      query: useProvidersQuery(),
      save: useSaveProviderMutation(),
    }));
    await flushPromises();
    expect(result.query.data.value).toEqual([existing]);

    await expect(result.save.mutateAsync({ name: 'Beta' })).rejects.toThrow(
      'raw system message 500',
    );
    await flushPromises();

    // Global mutation handler toasts the table message; the mutation itself
    // still rejects and the cached list is left untouched (no invalidation).
    expect(useToastStore().toasts.map((toast) => toast.message)).toEqual([
      toastTable['providers.save_failed'].message,
    ]);
    expect(modelsApi.get).toHaveBeenCalledTimes(1);
    expect(result.query.data.value).toEqual([existing]);
  });

  it('refetches the project list after a successful create invalidates it', async () => {
    const alpha = project('p1', 'Alpha');
    const beta = project('p2', 'Beta');
    projectsApi.get.mockResolvedValue({ data: [alpha] });
    projectsApi.create.mockResolvedValue({ data: beta });

    const { result } = mountWithRealClient(() => ({
      query: useProjects(),
      create: useCreateProject(),
    }));
    await flushPromises();
    expect(result.query.data.value).toEqual([alpha]);

    projectsApi.get.mockResolvedValue({ data: [alpha, beta] });
    await result.create.mutateAsync({ name: 'Beta' });
    await flushPromises();

    expect(projectsApi.get).toHaveBeenCalledTimes(2);
    expect(result.query.data.value).toEqual([alpha, beta]);
    expect(useToastStore().toasts).toEqual([]);
  });

  it('does not toast an HTTP 401 failure from a real composable', async () => {
    projectsApi.get.mockRejectedValue(httpError(401));

    const { result } = mountWithRealClient(() => useProjects());
    await flushPromises();

    // 401 is not retried and is left to the login/refresh flow, so the
    // global handler stays silent.
    expect(projectsApi.get).toHaveBeenCalledTimes(1);
    expect(result.isError.value).toBe(true);
    expect(useToastStore().toasts).toEqual([]);
  });
});

describe('operation toast codes used by the pilot composables', () => {
  const operationCodes: ToastCode[] = [
    'projects.load_failed',
    'projects.create_failed',
    'projects.delete_failed',
    'providers.load_failed',
    'providers.save_failed',
  ];

  it.each(operationCodes)('%s exists in the toast table with a displayable message', (code) => {
    expect(isToastCode(code)).toBe(true);

    const resolved = resolveToast(new Error('unrelated raw failure'), code);
    expect(resolved?.code).toBe(code);
    expect(resolved?.message).toBe(toastTable[code].message);
    expect(resolved?.message.length).toBeGreaterThan(0);
  });
});
