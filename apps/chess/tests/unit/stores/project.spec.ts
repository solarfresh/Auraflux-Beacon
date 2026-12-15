import '@/tests/mocks/apiService';

import { setActivePinia, createPinia } from 'pinia';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useProjectStore } from '@/stores/project';
import { useToastStore } from '@auraflux/shared-core/stores/toast';
import { apiService } from '@/api/apiService';

describe('Project Store error surfacing', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('fetchProjects failure shows a toast instead of failing silently', async () => {
    vi.mocked(apiService.projects.get).mockRejectedValueOnce(new Error('API Fail'));
    const store = useProjectStore();
    await store.fetchProjects();
    expect(useToastStore().toasts.some(t => t.intent === 'danger')).toBe(true);
    expect(store.isLoading).toBe(false);
  });

  it('createProject failure shows a toast and rethrows so the modal stays open', async () => {
    vi.mocked(apiService.projects.create).mockRejectedValueOnce(new Error('API Fail'));
    const store = useProjectStore();
    await expect(store.createProject({ name: 'x' } as any)).rejects.toThrow('API Fail');
    expect(useToastStore().toasts.some(t => t.intent === 'danger')).toBe(true);
  });

  it('deleteProject failure shows a toast and rethrows', async () => {
    vi.mocked(apiService.projects.delete).mockRejectedValueOnce(new Error('API Fail'));
    const store = useProjectStore();
    await expect(store.deleteProject('p1' as any)).rejects.toThrow('API Fail');
    expect(useToastStore().toasts.some(t => t.intent === 'danger')).toBe(true);
  });
});
