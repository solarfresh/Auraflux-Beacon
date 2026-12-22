import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { flushPromises, mount } from '@vue/test-utils';
import { defineComponent, h } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ModelProvider } from '@auraflux/design-system/interfaces/agents';
import { apiService } from '@auraflux/shared-core/api/apiService';
import {
  PROVIDERS_QUERY_KEY,
  toModelOptions,
  toProviderOptions,
  useProvidersQuery,
  useSaveProviderMutation,
} from '@auraflux/shared-core/composables/useProviders';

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

function createClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: 30_000 },
      mutations: { retry: false },
    },
  });
}

function mountWithQuery<T>(setup: () => T, client = createClient()) {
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

describe('useProvidersQuery', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads providers and passes an AbortSignal', async () => {
    const providers = [provider('p1', 'Alpha')];
    modelsApi.get.mockResolvedValue({ data: providers });

    const { result } = mountWithQuery(() => useProvidersQuery());
    await flushPromises();

    expect(result.data.value).toEqual(providers);
    expect(modelsApi.get).toHaveBeenCalledTimes(1);
    expect(modelsApi.get.mock.calls[0][0]).toBeInstanceOf(AbortSignal);
  });

  it('dedupes concurrent observers of the same key into one request', async () => {
    modelsApi.get.mockResolvedValue({ data: [provider('p1', 'Alpha')] });

    const { result } = mountWithQuery(() => [useProvidersQuery(), useProvidersQuery()]);
    await flushPromises();

    expect(modelsApi.get).toHaveBeenCalledTimes(1);
    expect(result[0].data.value).toEqual(result[1].data.value);
  });

  it('does not refetch on remount within staleTime', async () => {
    modelsApi.get.mockResolvedValue({ data: [provider('p1', 'Alpha')] });
    const client = createClient();

    const first = mountWithQuery(() => useProvidersQuery(), client);
    await flushPromises();
    first.wrapper.unmount();

    const second = mountWithQuery(() => useProvidersQuery(), client);
    await flushPromises();

    expect(modelsApi.get).toHaveBeenCalledTimes(1);
    expect(second.result.data.value).toHaveLength(1);
  });

  it('carries the providers.load_failed toast code in query meta', async () => {
    modelsApi.get.mockResolvedValue({ data: [] });

    const { client } = mountWithQuery(() => useProvidersQuery());
    await flushPromises();

    expect(client.getQueryCache().find({ queryKey: PROVIDERS_QUERY_KEY })?.meta).toEqual({
      toastCode: 'providers.load_failed',
    });
  });
});

describe('useSaveProviderMutation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('invalidates the providers query on success so observers refetch the new list', async () => {
    const alpha = provider('p1', 'Alpha');
    const beta = provider('p2', 'Beta');
    modelsApi.get
      .mockResolvedValueOnce({ data: [alpha] })
      .mockResolvedValueOnce({ data: [alpha, beta] });
    modelsApi.create.mockResolvedValue({ data: beta });

    const { result, client } = mountWithQuery(() => ({
      query: useProvidersQuery(),
      save: useSaveProviderMutation(),
    }));
    await flushPromises();
    expect(result.query.data.value).toEqual([alpha]);

    await result.save.mutateAsync({ name: 'Beta' });
    await flushPromises();

    expect(modelsApi.get).toHaveBeenCalledTimes(2);
    expect(result.query.data.value).toEqual([alpha, beta]);
    expect(client.getMutationCache().getAll()[0]?.meta).toEqual({
      toastCode: 'providers.save_failed',
    });
  });

  it('does not invalidate or change the list when saving fails', async () => {
    const alpha = provider('p1', 'Alpha');
    modelsApi.get.mockResolvedValue({ data: [alpha] });
    modelsApi.create.mockRejectedValue(new Error('raw backend failure'));

    const { result } = mountWithQuery(() => ({
      query: useProvidersQuery(),
      save: useSaveProviderMutation(),
    }));
    await flushPromises();

    await expect(result.save.mutateAsync({ name: 'Beta' })).rejects.toThrow(
      'raw backend failure',
    );
    await flushPromises();

    expect(modelsApi.get).toHaveBeenCalledTimes(1);
    expect(result.query.data.value).toEqual([alpha]);
  });
});

describe('provider option helpers', () => {
  it('maps providers to dropdown options and tolerates missing data', () => {
    expect(toProviderOptions([provider('p1', 'Alpha')])).toEqual([
      { label: 'Alpha', value: 'p1' },
    ]);
    expect(toProviderOptions(undefined)).toEqual([]);
    expect(toProviderOptions(null)).toEqual([]);
  });

  it('maps supported families to model options', () => {
    expect(toModelOptions([provider('p1', 'Alpha')], 'p1')).toEqual([
      {
        label: 'Alpha Family',
        value: 'p1-family',
        name: 'Alpha family',
        providerId: 'p1',
      },
    ]);
  });

  it('returns a placeholder for a missing provider and [] for no provider', () => {
    expect(toModelOptions([provider('p1', 'Alpha')], 'missing')).toEqual([
      { label: 'Select Model...', value: '', name: '', providerId: '' },
    ]);
    expect(toModelOptions([provider('p1', 'Alpha')], null)).toEqual([]);
    expect(toModelOptions(undefined, 'p1')).toEqual([
      { label: 'Select Model...', value: '', name: '', providerId: '' },
    ]);
  });
});
