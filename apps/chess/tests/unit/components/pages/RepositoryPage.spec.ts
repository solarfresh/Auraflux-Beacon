import { mount } from '@vue/test-utils';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import RepositoryPage from '@/components/pages/RepositoryPage.vue';
import { useRepositoryStore } from '@/stores/repository';
import { useRoute } from 'vue-router';
import { useProjectContext } from '@/composables/useProjectContext';
import { createPinia, setActivePinia } from 'pinia';

vi.mock('@/stores/repository', () => ({
  useRepositoryStore: vi.fn(),
}));

vi.mock('@/composables/useProjectContext', () => ({
  useProjectContext: vi.fn(),
}));

vi.mock('vue-router', () => ({
  useRoute: vi.fn(),
}));

describe('RepositoryPage.vue', () => {
  let repositoryStore: any;
  let projectContext: any;
  let mockRoute: any;

  beforeEach(() => {
    setActivePinia(createPinia());
    repositoryStore = {
      files: [{ id: '123' }, { id: '456' }],
      selectFile: vi.fn(),
      fetchData: vi.fn(),
      searchQuery: '',
      selectedDomain: '',
      totalChunks: 0,
      domains: [],
      refreshData: vi.fn(),
      filteredFiles: [],
      selectedFileId: null,
      activeFile: null,
      filteredChunks: [],
    };
    (useRepositoryStore as any).mockReturnValue(repositoryStore);

    projectContext = {
      projectId: { value: null },
      repositoryId: { value: 'default-repo' },
      syncContext: vi.fn(),
    };
    (useProjectContext as any).mockReturnValue(projectContext);
  });

  it('calls selectFile on onMounted if fileId exists in query', async () => {
    mockRoute = { query: { fileId: '123' } };
    (useRoute as any).mockReturnValue(mockRoute);

    mount(RepositoryPage);
    await vi.waitFor(() => {
        expect(repositoryStore.selectFile).toHaveBeenCalledWith('123');
    });
  });

  it('does not call selectFile if fileId does not exist', async () => {
    mockRoute = { query: { fileId: '999' } };
    (useRoute as any).mockReturnValue(mockRoute);

    mount(RepositoryPage);
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(repositoryStore.selectFile).not.toHaveBeenCalled();
  });
});
