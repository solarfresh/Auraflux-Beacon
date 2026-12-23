import '@/tests/mocks/apiService';

import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiService } from '@/api/apiService';
import ProjectPage from '@/components/pages/ProjectPage.vue';
import VButton from '@auraflux/design-system/components/atoms/buttons/VButton.vue';
import type { Project } from '@/interfaces/project';

const projectsApi = apiService.projects as unknown as {
  get: ReturnType<typeof vi.fn>;
  create: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
};

function project(id: string, name: string, updatedAt: string): Project {
  return {
    id,
    name,
    description: '',
    canvasId: `canvas-${id}`,
    status: 'LOCKED',
    tags: [],
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt,
  };
}

const alpha = project('p1', 'Alpha', '2026-12-20T00:00:00Z');
const beta = project('p2', 'Beta', '2026-12-21T00:00:00Z');

const stubs = {
  VBox: { template: '<div><slot /></div>' },
  VStack: { template: '<div><slot /></div>' },
  VGrid: { template: '<div><slot /></div>' },
  VProjectToolbar: { template: '<div></div>' },
  ProjectCard: {
    template: '<div class="project-card">{{ project.name }}<slot name="actions" /></div>',
    props: ['project'],
  },
  VInteractivePlaceholder: { template: '<div></div>' },
  VEmptyState: {
    template: '<div class="empty-state"><span class="empty-title">{{ title }}</span><slot name="actions" /></div>',
    props: ['title', 'description', 'icon'],
  },
  ProjectModal: {
    template: '<button class="modal-confirm" @click="$emit(\'confirm\')">confirm</button>',
    props: ['isOpen', 'project', 'isNew'],
    emits: ['confirm', 'cancel'],
  },
  VButton,
};

function mountPage() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: 30_000 },
      mutations: { retry: false },
    },
  });
  return mount(ProjectPage, {
    global: {
      stubs,
      plugins: [createPinia(), [VueQueryPlugin, { queryClient: client }]],
    },
  });
}

describe('ProjectPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('renders project cards from the query', async () => {
    projectsApi.get.mockResolvedValue({ data: [alpha, beta] });

    const wrapper = mountPage();
    await flushPromises();

    const cards = wrapper.findAll('.project-card');
    expect(cards).toHaveLength(2);
    expect(wrapper.text()).toContain('Alpha');
    expect(wrapper.text()).toContain('Beta');
  });

  it('shows a loading state instead of the empty state while pending', async () => {
    projectsApi.get.mockReturnValue(new Promise(() => {}));

    const wrapper = mountPage();

    expect(wrapper.text()).toContain('Loading projects');
    expect(wrapper.text()).not.toContain('No projects yet');
  });

  it('shows the true empty state when the loaded list is empty', async () => {
    projectsApi.get.mockResolvedValue({ data: [] });

    const wrapper = mountPage();
    await flushPromises();

    expect(wrapper.text()).toContain('No projects yet');
    expect(wrapper.findAll('.project-card')).toHaveLength(0);
  });

  it('shows failure with a retry action and refetches on retry', async () => {
    projectsApi.get
      .mockRejectedValueOnce(new Error('raw backend failure'))
      .mockResolvedValue({ data: [alpha] });

    const wrapper = mountPage();
    await flushPromises();

    expect(wrapper.text()).toContain('Failed to load projects');
    expect(wrapper.text()).not.toContain('No projects yet');

    const retry = wrapper.findAll('button').find((b) => b.text().includes('Retry'));
    if (!retry) throw new Error('Retry button not found');
    await retry.trigger('click');
    await flushPromises();

    expect(projectsApi.get).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain('Alpha');
  });

  it('distinguishes a filter-empty result from a truly empty list', async () => {
    projectsApi.get.mockResolvedValue({ data: [{ ...alpha, status: 'ARCHIVED' }] });

    const wrapper = mountPage();
    await flushPromises();

    // Default filter is LOCKED, so the ARCHIVED project is filtered out.
    expect(wrapper.text()).toContain('No projects match this filter');
    expect(wrapper.text()).not.toContain('No projects yet');
  });

  it('deletes through the API and the card disappears after refetch', async () => {
    projectsApi.get
      .mockResolvedValueOnce({ data: [alpha, beta] })
      .mockResolvedValue({ data: [beta] });
    projectsApi.delete.mockResolvedValue({ data: undefined });

    const wrapper = mountPage();
    await flushPromises();
    expect(wrapper.findAll('.project-card')).toHaveLength(2);

    const deleteButtons = wrapper.findAllComponents(VButton);
    // Sorted by updatedAt desc: Beta first, Alpha second.
    await deleteButtons[1].trigger('click');
    await flushPromises();

    expect(projectsApi.delete).toHaveBeenCalledWith('p1');
    expect(wrapper.findAll('.project-card')).toHaveLength(1);
    expect(wrapper.text()).toContain('Beta');
    expect(wrapper.text()).not.toContain('Alpha');
  });

  it('marks only the deleting card button as loading', async () => {
    projectsApi.get.mockResolvedValue({ data: [alpha, beta] });
    let resolveDelete!: (value: { data: undefined }) => void;
    projectsApi.delete.mockReturnValue(
      new Promise((resolve) => {
        resolveDelete = resolve;
      }),
    );

    const wrapper = mountPage();
    await flushPromises();

    const deleteButtons = wrapper.findAllComponents(VButton);
    await deleteButtons[1].trigger('click');
    await flushPromises();

    const buttons = wrapper.findAllComponents(VButton);
    expect(buttons[0].props('loading')).toBeFalsy();
    expect(buttons[1].props('loading')).toBe(true);

    resolveDelete({ data: undefined });
    await flushPromises();
  });

  it('keeps the list unchanged when delete fails', async () => {
    projectsApi.get.mockResolvedValue({ data: [alpha, beta] });
    projectsApi.delete.mockRejectedValue(new Error('raw backend failure'));

    const wrapper = mountPage();
    await flushPromises();

    const deleteButtons = wrapper.findAllComponents(VButton);
    await deleteButtons[0].trigger('click');
    await flushPromises();

    expect(wrapper.findAll('.project-card')).toHaveLength(2);
    expect(wrapper.text()).toContain('Alpha');
    expect(wrapper.text()).toContain('Beta');
  });

  it('does not create a second time when the modal confirms', async () => {
    projectsApi.get.mockResolvedValue({ data: [alpha] });

    const wrapper = mountPage();
    await flushPromises();

    await wrapper.find('.modal-confirm').trigger('click');
    await flushPromises();

    expect(projectsApi.create).not.toHaveBeenCalled();
  });
});
