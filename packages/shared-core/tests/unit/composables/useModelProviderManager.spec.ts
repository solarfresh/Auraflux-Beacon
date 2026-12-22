import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { flushPromises, mount } from '@vue/test-utils';
import { defineComponent, h } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ModelProvider } from '@auraflux/design-system/interfaces/agents';
import { apiService } from '@auraflux/shared-core/api/apiService';
import { useModelProviderManager } from '@auraflux/shared-core/composables/useModelProviderManager';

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

const modelsApi = apiService.auth.agents.models as unknown as {
  get: ReturnType<typeof vi.fn>;
  create: ReturnType<typeof vi.fn>;
};

function provider(id: string, name: string): ModelProvider {
  return {
    id,
    name,
    type: 'OPENAI',
    status: 'ONLINE',
    apiKeyFingerprint: '••••1234',
    latencyMs: null,
    lastVerifiedAt: '2026-12-22T00:00:00Z',
    supportedFamilies: [
      {
        id: `${id}-family`,
        name: `${name} family`,
        displayName: `${name} Family`,
        description: '',
        inputTokenLimit: 0,
        outputTokenLimit: 0,
      },
    ],
    createdAt: '2026-12-22T00:00:00Z',
    updatedAt: '2026-12-22T00:00:00Z',
  };
}

function mountManager() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: 30_000 },
      mutations: { retry: false },
    },
  });
  let manager!: ReturnType<typeof useModelProviderManager>;
  mount(
    defineComponent({
      setup() {
        manager = useModelProviderManager();
        return () => h('div');
      },
    }),
    { global: { plugins: [[VueQueryPlugin, { queryClient: client }]] } },
  );
  return manager;
}

describe('useModelProviderManager', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('reads providers from the query cache and opens the edit modal from that list', async () => {
    const alpha = provider('p1', 'Alpha');
    modelsApi.get.mockResolvedValue({ data: [alpha] });

    const manager = mountManager();
    await flushPromises();

    expect(manager.providers.value).toEqual([alpha]);
    expect(manager.isPending.value).toBe(false);

    manager.openEditModal('p1');
    expect(manager.isModalOpen.value).toBe(true);
    expect(manager.isNew.value).toBe(false);
    expect(manager.selectedProvider.value).toEqual(alpha);
    expect(manager.selectedProvider.value).not.toBe(alpha);
  });

  it('closes the modal on save success and refetches the invalidated list', async () => {
    const alpha = provider('p1', 'Alpha');
    const beta = provider('p2', 'Beta');
    modelsApi.get
      .mockResolvedValueOnce({ data: [alpha] })
      .mockResolvedValueOnce({ data: [alpha, beta] });
    modelsApi.create.mockResolvedValue({ data: beta });

    const manager = mountManager();
    await flushPromises();

    manager.openCreateModal();
    await manager.handleSave({ name: 'Beta' });
    await flushPromises();

    expect(manager.isModalOpen.value).toBe(false);
    expect(manager.isSaving.value).toBe(false);
    expect(modelsApi.get).toHaveBeenCalledTimes(2);
    expect(manager.providers.value).toEqual([alpha, beta]);
  });

  it('keeps the modal open and does not rethrow when saving fails', async () => {
    const alpha = provider('p1', 'Alpha');
    modelsApi.get.mockResolvedValue({ data: [alpha] });
    modelsApi.create.mockRejectedValue(new Error('raw backend failure'));

    const manager = mountManager();
    await flushPromises();

    manager.openEditModal('p1');
    await expect(manager.handleSave({ id: 'p1', name: 'Renamed' })).resolves.toBeUndefined();

    expect(manager.isModalOpen.value).toBe(true);
    expect(manager.selectedProvider.value).toEqual(alpha);
    expect(manager.isSaving.value).toBe(false);
    expect(manager.providers.value).toEqual([alpha]);
  });

  it('exposes an empty list and ends pending when the query fails', async () => {
    modelsApi.get.mockRejectedValue(new Error('raw backend failure'));

    const manager = mountManager();
    await flushPromises();

    expect(manager.providers.value).toEqual([]);
    expect(manager.isPending.value).toBe(false);
    expect(manager.isFetching.value).toBe(false);
  });
});
