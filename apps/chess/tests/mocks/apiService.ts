import { vi } from 'vitest';

export const mockApiService = {
  projects: {
      get: vi.fn().mockResolvedValue({
        data: [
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
        ]
      }),
      delete: vi.fn().mockResolvedValue({ data: true }),
      create: vi.fn().mockResolvedValue({
        data: {
          id: 'proj-new',
          name: 'New Project',
          description: '',
          canvasId: 'c-new',
          status: 'LOCKED',
          tags: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
      })
  },
  canvases: {
    getGraph: vi.fn(),
    updateGraph: vi.fn(),
    createNode: vi.fn(),
    updateNode: vi.fn(),
    deleteNode: vi.fn(),
    createEdge: vi.fn(),
    updateEdge: vi.fn(),
    deleteEdge: vi.fn(),
    batchUpdateNodePositions: vi.fn(),
    triggerNodeOperator: vi.fn()
  },
  repositories: {
    get: vi.fn(),
    create: vi.fn(),
    getFiles: vi.fn(),
    getFileDetail: vi.fn(),
    upload: vi.fn(),
    delete: vi.fn(),
    deleteFile: vi.fn()
  }
};

vi.mock('@/api/apiService', () => ({
  apiService: mockApiService
}));
