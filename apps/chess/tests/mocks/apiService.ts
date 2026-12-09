import { vi } from 'vitest';

export const mockApiService = {
  projects: {
    get: vi.fn().mockResolvedValue({ data: [] }),
    create: vi.fn().mockResolvedValue({ data: {} })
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
