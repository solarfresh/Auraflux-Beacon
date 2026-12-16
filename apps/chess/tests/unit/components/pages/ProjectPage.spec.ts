import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ProjectPage from '@/components/pages/ProjectPage.vue';
import { useProjectStore } from '@/stores/project';
import { useToastStore } from '@auraflux/shared-core/stores/toast';
import { apiService } from '@/api/apiService';
import VButton from '@auraflux/design-system/components/atoms/buttons/VButton.vue';
import '@/tests/mocks/apiService';

const defaultStubs = {
  VBox: { template: '<div><slot /></div>' },
  VStack: { template: '<div><slot /></div>' },
  VGrid: { template: '<div><slot /></div>' },
  VProjectToolbar: { template: '<div></div>' },
  ProjectCard: {
    template: '<div><slot name="actions" /></div>',
    props: ['project']
  },
  VInteractivePlaceholder: { template: '<div></div>' },
  VEmptyState: { template: '<div></div>' },
  ProjectModal: { template: '<div></div>' },
  VButton: VButton
};

describe('ProjectPage.spec.ts', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('renders project list and deletes a project successfully', async () => {
    const wrapper = mount(ProjectPage, {
      global: {
        stubs: defaultStubs,
        plugins: [createPinia()]
      }
    });

    const store = useProjectStore();
    store.projects = [
      {
        id: 'proj-1',
        name: 'Test Project 1',
        description: 'Description 1',
        canvasId: 'c-1',
        status: 'LOCKED',
        tags: ['vue', 'test'],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
    ];

    await wrapper.vm.$nextTick();

    const deleteButton = wrapper.find('button');
    expect(deleteButton.exists()).toBe(true);

    const deleteSpy = vi.spyOn(store, 'deleteProject');
    await deleteButton.trigger('click');
    await flushPromises();

    expect(deleteSpy).toHaveBeenCalledWith('proj-1');
    expect(apiService.projects.delete).toHaveBeenCalledWith('proj-1');
    expect(store.projects.length).toBe(0);
  });

  it('handles delete project error gracefully and shows a toast', async () => {
    const store = useProjectStore();
    const deleteSpy = vi.spyOn(apiService.projects, 'delete').mockRejectedValueOnce(new Error('Network Error'));

    await expect(store.deleteProject('proj-error')).rejects.toThrow('Network Error');

    expect(useToastStore().toasts.some(t => t.intent === 'danger')).toBe(true);
    deleteSpy.mockRestore();
  });
});
