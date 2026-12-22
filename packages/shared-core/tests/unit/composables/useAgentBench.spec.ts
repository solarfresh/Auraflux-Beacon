import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { flushPromises, mount } from '@vue/test-utils';
import { defineComponent, h, ref } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Agent, ModelProvider } from '@auraflux/design-system/interfaces/agents';
import { apiService } from '@auraflux/shared-core/api/apiService';
import { useAgentBench } from '@auraflux/shared-core/composables/useAgentBench';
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

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function mountBench() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: 30_000 },
      mutations: { retry: false },
    },
  });
  const currentAgent = ref<Agent | null>({
    id: 'agent-1',
    providerId: 'p1',
    modelFamilyId: 'p1-family',
  } as Agent);

  let bench!: ReturnType<typeof useAgentBench>;
  let manager!: ReturnType<typeof useModelProviderManager>;
  mount(
    defineComponent({
      setup() {
        bench = useAgentBench({ currentAgent, onSelectTarget: vi.fn() });
        manager = useModelProviderManager();
        return () => h('div');
      },
    }),
    { global: { plugins: [[VueQueryPlugin, { queryClient: client }]] } },
  );
  return { bench, manager };
}

describe('useAgentBench providers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('auto-loads providers on mount and derives provider/model options', async () => {
    const alpha = provider('p1', 'Alpha');
    const gate = deferred<{ data: ModelProvider[] }>();
    modelsApi.get.mockReturnValue(gate.promise);

    const { bench } = mountBench();

    expect(bench.providerOptions.value).toEqual([]);
    expect(bench.isLoading.value).toBe(true);

    gate.resolve({ data: [alpha] });
    await flushPromises();

    expect(modelsApi.get).toHaveBeenCalledTimes(1);
    expect(bench.providerOptions.value).toEqual([{ label: 'Alpha', value: 'p1' }]);
    expect(bench.modelOptions.value).toEqual([
      {
        label: 'Alpha Family',
        value: 'p1-family',
        name: 'Alpha family',
        providerId: 'p1',
      },
    ]);
    expect(bench.isLoading.value).toBe(false);
  });

  it('updates bench options after a manager save invalidates the providers query', async () => {
    const alpha = provider('p1', 'Alpha');
    const beta = provider('p2', 'Beta');
    modelsApi.get
      .mockResolvedValueOnce({ data: [alpha] })
      .mockResolvedValueOnce({ data: [alpha, beta] });
    modelsApi.create.mockResolvedValue({ data: beta });

    const { bench, manager } = mountBench();
    await flushPromises();
    expect(bench.providerOptions.value).toEqual([{ label: 'Alpha', value: 'p1' }]);

    manager.openCreateModal();
    await manager.handleSave({ name: 'Beta' });
    await flushPromises();

    expect(bench.providerOptions.value).toEqual([
      { label: 'Alpha', value: 'p1' },
      { label: 'Beta', value: 'p2' },
    ]);
  });
});
