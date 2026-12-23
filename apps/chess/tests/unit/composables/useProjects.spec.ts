import '@/tests/mocks/apiService';

import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { flushPromises, mount } from '@vue/test-utils';
import { defineComponent, h, ref } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiService } from '@/api/apiService';
import {
  PROJECTS_QUERY_KEY,
  projectsQueryKey,
  useCreateProject,
  useDeleteProject,
  useProjects,
} from '@/composables/useProjects';
import type { Project } from '@/interfaces/project';

const projectsApi = apiService.projects as unknown as {
  get: ReturnType<typeof vi.fn>;
  create: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
};

function project(id: string, name: string, tags: string[] = []): Project {
  return {
    id,
    name,
    description: '',
    canvasId: `canvas-${id}`,
    status: 'LOCKED',
    tags,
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

describe('projectsQueryKey', () => {
  it('normalizes missing and empty tags to the same key', () => {
    expect(projectsQueryKey()).toEqual(['projects', null]);
    expect(projectsQueryKey('')).toEqual(['projects', null]);
    expect(projectsQueryKey(null)).toEqual(['projects', null]);
    expect(projectsQueryKey('vue')).toEqual(['projects', 'vue']);
    expect(PROJECTS_QUERY_KEY).toEqual(['projects']);
  });
});

describe('useProjects', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads projects and passes an AbortSignal', async () => {
    const list = [project('p1', 'Alpha')];
    projectsApi.get.mockResolvedValue({ data: list });

    const { result } = mountWithQuery(() => useProjects());
    await flushPromises();

    expect(result.data.value).toEqual(list);
    expect(projectsApi.get).toHaveBeenCalledTimes(1);
    expect(projectsApi.get.mock.calls[0][0]).toBeUndefined();
    expect(projectsApi.get.mock.calls[0][1]).toBeInstanceOf(AbortSignal);
  });

  it('dedupes concurrent observers of the same key into one request', async () => {
    projectsApi.get.mockResolvedValue({ data: [project('p1', 'Alpha')] });

    const { result } = mountWithQuery(() => [useProjects(), useProjects()]);
    await flushPromises();

    expect(projectsApi.get).toHaveBeenCalledTimes(1);
    expect(result[0].data.value).toEqual(result[1].data.value);
  });

  it('does not refetch on remount within staleTime', async () => {
    projectsApi.get.mockResolvedValue({ data: [project('p1', 'Alpha')] });
    const client = createClient();

    const first = mountWithQuery(() => useProjects(), client);
    await flushPromises();
    first.wrapper.unmount();

    const second = mountWithQuery(() => useProjects(), client);
    await flushPromises();

    expect(projectsApi.get).toHaveBeenCalledTimes(1);
    expect(second.result.data.value).toHaveLength(1);
  });

  it('uses a separate key and request per tag', async () => {
    projectsApi.get.mockImplementation(async (tag?: string) => ({
      data: tag ? [project('p2', 'Tagged', [tag])] : [project('p1', 'Alpha')],
    }));

    const { result } = mountWithQuery(() => ({
      all: useProjects(),
      tagged: useProjects('vue'),
    }));
    await flushPromises();

    expect(projectsApi.get).toHaveBeenCalledTimes(2);
    expect(projectsApi.get.mock.calls.map((call) => call[0])).toEqual(
      expect.arrayContaining([undefined, 'vue']),
    );
    expect(result.all.data.value).toEqual([project('p1', 'Alpha')]);
    expect(result.tagged.data.value).toEqual([project('p2', 'Tagged', ['vue'])]);
  });

  it('reacts to tag changes through a getter', async () => {
    const tag = ref<string | null>(null);
    projectsApi.get.mockImplementation(async (value?: string) => ({
      data: value ? [project('p2', 'Tagged')] : [project('p1', 'Alpha')],
    }));

    const { result } = mountWithQuery(() => useProjects(() => tag.value));
    await flushPromises();
    expect(result.data.value).toEqual([project('p1', 'Alpha')]);

    tag.value = 'vue';
    await flushPromises();

    expect(projectsApi.get).toHaveBeenCalledTimes(2);
    expect(result.data.value).toEqual([project('p2', 'Tagged')]);
  });

  it('distinguishes a loaded empty list from not-yet-loaded', async () => {
    let resolveGet!: (value: { data: Project[] }) => void;
    projectsApi.get.mockReturnValue(
      new Promise((resolve) => {
        resolveGet = resolve;
      }),
    );

    const { result } = mountWithQuery(() => useProjects());
    expect(result.data.value).toBeUndefined();
    expect(result.isPending.value).toBe(true);

    resolveGet({ data: [] });
    await flushPromises();

    expect(result.isPending.value).toBe(false);
    expect(result.data.value).toEqual([]);
  });

  it('carries the projects.load_failed toast code in query meta', async () => {
    projectsApi.get.mockResolvedValue({ data: [] });

    const { client } = mountWithQuery(() => useProjects());
    await flushPromises();

    expect(client.getQueryCache().find({ queryKey: projectsQueryKey() })?.meta).toEqual({
      toastCode: 'projects.load_failed',
    });
  });
});

describe('project mutations', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('create invalidates every tag variant so observers refetch', async () => {
    const alpha = project('p1', 'Alpha');
    const beta = project('p2', 'Beta', ['vue']);
    projectsApi.get.mockImplementation(async (tag?: string) => ({
      data: tag ? [beta] : [alpha],
    }));
    projectsApi.create.mockResolvedValue({ data: beta });

    const { result, client } = mountWithQuery(() => ({
      all: useProjects(),
      tagged: useProjects('vue'),
      create: useCreateProject(),
    }));
    await flushPromises();
    expect(projectsApi.get).toHaveBeenCalledTimes(2);

    projectsApi.get.mockImplementation(async (tag?: string) => ({
      data: tag ? [beta] : [alpha, beta],
    }));
    await result.create.mutateAsync({ name: 'Beta' });
    await flushPromises();

    // Both the untagged and the tagged observer refetched.
    expect(projectsApi.get).toHaveBeenCalledTimes(4);
    expect(result.all.data.value).toEqual([alpha, beta]);
    expect(result.tagged.data.value).toEqual([beta]);
    expect(client.getMutationCache().getAll()[0]?.meta).toEqual({
      toastCode: 'projects.create_failed',
    });
  });

  it('delete invalidates so the list no longer contains the project', async () => {
    const alpha = project('p1', 'Alpha');
    const beta = project('p2', 'Beta');
    projectsApi.get
      .mockResolvedValueOnce({ data: [alpha, beta] })
      .mockResolvedValueOnce({ data: [beta] });
    projectsApi.delete.mockResolvedValue({ data: undefined });

    const { result, client } = mountWithQuery(() => ({
      query: useProjects(),
      remove: useDeleteProject(),
    }));
    await flushPromises();
    expect(result.query.data.value).toEqual([alpha, beta]);

    await result.remove.mutateAsync('p1' as Project['id']);
    await flushPromises();

    expect(projectsApi.delete).toHaveBeenCalledWith('p1');
    expect(projectsApi.get).toHaveBeenCalledTimes(2);
    expect(result.query.data.value).toEqual([beta]);
    expect(client.getMutationCache().getAll()[0]?.meta).toEqual({
      toastCode: 'projects.delete_failed',
    });
  });

  it('create failure rejects without invalidating or changing the list', async () => {
    const alpha = project('p1', 'Alpha');
    projectsApi.get.mockResolvedValue({ data: [alpha] });
    projectsApi.create.mockRejectedValue(new Error('raw backend failure'));

    const { result } = mountWithQuery(() => ({
      query: useProjects(),
      create: useCreateProject(),
    }));
    await flushPromises();

    await expect(result.create.mutateAsync({ name: 'Beta' })).rejects.toThrow(
      'raw backend failure',
    );
    await flushPromises();

    expect(projectsApi.get).toHaveBeenCalledTimes(1);
    expect(result.query.data.value).toEqual([alpha]);
  });

  it('delete failure rejects without invalidating or changing the list', async () => {
    const alpha = project('p1', 'Alpha');
    projectsApi.get.mockResolvedValue({ data: [alpha] });
    projectsApi.delete.mockRejectedValue(new Error('raw backend failure'));

    const { result } = mountWithQuery(() => ({
      query: useProjects(),
      remove: useDeleteProject(),
    }));
    await flushPromises();

    await expect(result.remove.mutateAsync('p1' as Project['id'])).rejects.toThrow(
      'raw backend failure',
    );
    await flushPromises();

    expect(projectsApi.get).toHaveBeenCalledTimes(1);
    expect(result.query.data.value).toEqual([alpha]);
  });
});
