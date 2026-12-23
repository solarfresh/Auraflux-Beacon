import '@/tests/mocks/apiService';

import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { defineComponent, h } from 'vue';
import { useRoute } from 'vue-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiService } from '@/api/apiService';
import { useProjectContext } from '@/composables/useProjectContext';
import type { Project } from '@/interfaces/project';

const projectsApi = apiService.projects as unknown as {
  get: ReturnType<typeof vi.fn>;
};

function project(id: string, name: string): Project {
  return {
    id,
    name,
    description: '',
    canvasId: `canvas-${id}`,
    repositoryId: `repo-${id}`,
    status: 'LOCKED',
    tags: [],
    createdAt: '2026-12-22T00:00:00Z',
    updatedAt: '2026-12-22T00:00:00Z',
  } as Project;
}

function setRouteParams(params: Record<string, string>) {
  vi.mocked(useRoute).mockReturnValue({ params, query: {} } as any);
}

function mountContext(client = new QueryClient({
  defaultOptions: {
    queries: { retry: false, staleTime: 30_000 },
    mutations: { retry: false },
  },
})) {
  let result!: ReturnType<typeof useProjectContext>;
  const wrapper = mount(
    defineComponent({
      setup() {
        result = useProjectContext();
        return () => h('div');
      },
    }),
    {
      global: {
        plugins: [createPinia(), [VueQueryPlugin, { queryClient: client }]],
      },
    },
  );
  return { wrapper, result, client };
}

describe('useProjectContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setRouteParams({ projectId: 'p1' });
  });

  it('finds the current project from the query and derives repository/canvas fallbacks', async () => {
    projectsApi.get.mockResolvedValue({ data: [project('p1', 'Alpha'), project('p2', 'Beta')] });

    const { result } = mountContext();
    await flushPromises();

    expect(result.projectId.value).toBe('p1');
    expect(result.currentProject.value?.name).toBe('Alpha');
    expect(result.repositoryId.value).toBe('repo-p1');
    expect(result.canvasId.value).toBe('canvas-p1');
  });

  it('syncContext shares the observer query key and only fetches once', async () => {
    projectsApi.get.mockResolvedValue({ data: [project('p1', 'Alpha')] });

    const { result } = mountContext();
    await result.syncContext();
    await flushPromises();

    expect(projectsApi.get).toHaveBeenCalledTimes(1);
    expect(result.currentProject.value?.name).toBe('Alpha');
  });

  it('reading currentProject repeatedly does not trigger extra fetches', async () => {
    projectsApi.get.mockResolvedValue({ data: [project('p1', 'Alpha')] });

    const { result } = mountContext();
    await flushPromises();

    void result.currentProject.value;
    void result.currentProject.value;
    await flushPromises();

    expect(projectsApi.get).toHaveBeenCalledTimes(1);
  });

  it('syncContext records a local selection when no route projectId exists', async () => {
    setRouteParams({});
    projectsApi.get.mockResolvedValue({ data: [project('p9', 'Picked')] });

    const { result } = mountContext();
    await result.syncContext('p9' as Project['id']);
    await flushPromises();

    expect(result.projectId.value).toBe('p9');
    expect(result.currentProject.value?.name).toBe('Picked');
  });

  it('syncContext does not throw when loading fails and route ids stay usable', async () => {
    setRouteParams({ projectId: 'p1', repositoryId: 'repo-route', canvasId: 'canvas-route' });
    projectsApi.get.mockRejectedValue(new Error('raw backend failure'));

    const { result } = mountContext();
    await expect(result.syncContext()).resolves.toBeUndefined();
    await flushPromises();

    expect(result.currentProject.value).toBeNull();
    expect(result.repositoryId.value).toBe('repo-route');
    expect(result.canvasId.value).toBe('canvas-route');
  });

  it('returns null currentProject for an empty list without refetching', async () => {
    projectsApi.get.mockResolvedValue({ data: [] });

    const { result } = mountContext();
    await flushPromises();
    await result.syncContext();
    await flushPromises();

    expect(result.currentProject.value).toBeNull();
    expect(projectsApi.get).toHaveBeenCalledTimes(1);
  });
});
