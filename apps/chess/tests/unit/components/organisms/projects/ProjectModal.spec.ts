import '@/tests/mocks/apiService';

import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiService } from '@/api/apiService';
import ProjectModal from '@/components/organisms/projects/ProjectModal.vue';
import type { Project } from '@/interfaces/project';

const projectsApi = apiService.projects as unknown as {
  create: ReturnType<typeof vi.fn>;
};

const emptyProject: Project = {
  id: '',
  name: '',
  description: '',
  canvasId: '',
  status: 'LOCKED',
  tags: [],
  createdAt: '2026-12-22T00:00:00Z',
  updatedAt: '2026-12-22T00:00:00Z',
};

const stubs = {
  VModal: {
    template: '<div><slot /><slot name="footer" /></div>',
    props: ['isOpen', 'title', 'size'],
  },
  VForm: { template: '<form><slot /></form>' },
  VFormField: {
    template: '<div><slot /></div>',
    props: ['label', 'required', 'error', 'description'],
  },
  VInput: {
    template: '<input :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" />',
    props: ['modelValue', 'disabled', 'placeholder', 'id'],
    emits: ['update:modelValue'],
  },
  VTextarea: {
    template: '<textarea :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" />',
    props: ['modelValue', 'disabled', 'placeholder', 'id'],
    emits: ['update:modelValue'],
  },
  VTagInput: {
    template: '<div></div>',
    props: ['modelValue', 'disabled'],
    emits: ['update:modelValue'],
  },
  VStack: { template: '<div><slot /></div>' },
  VButton: {
    template: '<button :disabled="disabled" @click="$emit(\'click\')"><slot /></button>',
    props: ['disabled', 'loading', 'attention'],
    emits: ['click'],
  },
};

function mountModal() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: 30_000 },
      mutations: { retry: false },
    },
  });
  return mount(ProjectModal, {
    props: { project: { ...emptyProject }, isNew: true, isOpen: true },
    global: {
      stubs,
      plugins: [createPinia(), [VueQueryPlugin, { queryClient: client }]],
    },
  });
}

function createButton(wrapper: ReturnType<typeof mountModal>) {
  const button = wrapper.findAll('button').find((candidate) => candidate.text().includes('Create Project'));
  if (!button) throw new Error('Create Project button not found');
  return button;
}

describe('ProjectModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('creates once, emits confirm and closes on success', async () => {
    let sentPayload: Partial<Project> | undefined;
    projectsApi.create.mockImplementation(async (payload: Partial<Project>) => {
      // Snapshot at call time: the modal clears its form after success,
      // which would otherwise mutate the recorded argument reference.
      sentPayload = { ...payload };
      return { data: { ...emptyProject, id: 'p-new', name: 'Alpha' } };
    });

    const wrapper = mountModal();
    await wrapper.find('input').setValue('Alpha');
    await createButton(wrapper).trigger('click');
    await flushPromises();

    expect(projectsApi.create).toHaveBeenCalledTimes(1);
    expect(sentPayload).toMatchObject({ name: 'Alpha' });
    expect(wrapper.emitted('confirm')).toHaveLength(1);
    expect(wrapper.emitted('cancel')).toHaveLength(1);
  });

  it('validates a blank name without calling create', async () => {
    const wrapper = mountModal();
    await createButton(wrapper).trigger('click');
    await flushPromises();

    expect(projectsApi.create).not.toHaveBeenCalled();
    expect(wrapper.emitted('confirm')).toBeUndefined();
  });

  it('keeps the modal open with values intact when create fails', async () => {
    projectsApi.create.mockRejectedValue(new Error('raw backend failure'));

    const wrapper = mountModal();
    await wrapper.find('input').setValue('Alpha');
    await createButton(wrapper).trigger('click');
    await flushPromises();

    expect(projectsApi.create).toHaveBeenCalledTimes(1);
    expect(wrapper.emitted('confirm')).toBeUndefined();
    expect(wrapper.emitted('cancel')).toBeUndefined();
    expect((wrapper.find('input').element as HTMLInputElement).value).toBe('Alpha');
    // Pending state reset: the button is usable again.
    expect((createButton(wrapper).element as HTMLButtonElement).disabled).toBe(false);
  });
});
