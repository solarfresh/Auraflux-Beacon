import { vi } from 'vitest';

export const mockRouter = {
  push: vi.fn(),
  replace: vi.fn(),
  currentRoute: {
    value: {
      params: {},
      query: {}
    }
  }
};

vi.mock('vue-router', () => ({
  useRoute: vi.fn(() => ({
    params: {
      canvasId: 'test-canvas-id',
      projectId: 'test-project-id'
    },
    query: {}
  })),
  useRouter: vi.fn(() => mockRouter)
}));
