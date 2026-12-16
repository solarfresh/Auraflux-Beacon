import '@/tests/mocks/apiService';

import { setActivePinia, createPinia } from 'pinia';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useCanvasStore } from '@/stores/canvas';
import { useToastStore } from '@auraflux/shared-core/stores/toast';
import { apiService } from '@/api/apiService';
import { CanvasLoadError } from '@/errors/canvases';

describe('Canvas Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  it('should initialize with correct default state', () => {
    const store = useCanvasStore();
    expect(store.isLoading).toBe(false);
    expect(store.error).toBe(null);
    expect(store.selectedNodeId).toBe(null);
  });

  it('deleteEdge should update loading state on success', async () => {
    const store = useCanvasStore();
    store.instance.id = 'canvas-1';
    store.instance.conceptualEdges = [{ id: 'e1' } as any];
    vi.mocked(apiService.canvases.deleteEdge).mockResolvedValueOnce({ status: 200 } as any);

    const promise = store.deleteEdge('e1');
    expect(store.isLoading).toBe(true);
    await promise;
    expect(store.isLoading).toBe(false);
    expect(store.error).toBe(null);
  });

  it('deleteEdge should set error state on failure', async () => {
    const store = useCanvasStore();
    store.instance.id = 'canvas-1';
    store.instance.conceptualEdges = [{ id: 'e1' } as any];
    vi.mocked(apiService.canvases.deleteEdge).mockRejectedValueOnce(new Error('API Fail'));

    await expect(store.deleteEdge('e1')).rejects.toThrow('API Fail');
    expect(store.isLoading).toBe(false);
    expect(store.error).toBe('API Fail');
  });

  it('updateNode should skip update when label or type is empty', async () => {
    const store = useCanvasStore();
    const result1 = await store.updateNode('n1', { label: '' });
    expect(result1).toBe(false);
    expect(apiService.canvases.updateNode).not.toHaveBeenCalled();

    const result2 = await store.updateNode('n1', { label: '   ' });
    expect(result2).toBe(false);
    expect(apiService.canvases.updateNode).not.toHaveBeenCalled();
  });

  it('deleteNode should successfully remove node and connected edges', async () => {
    const store = useCanvasStore();
    store.instance.id = 'canvas-1';
    store.instance.conceptualNodes.set('n1', { id: 'n1', label: 'Node 1' } as any);
    store.instance.conceptualEdges = [
      { id: 'e1', source: 'n1', target: 'n2' } as any,
      { id: 'e2', source: 'n2', target: 'n3' } as any
    ];

    vi.mocked(apiService.canvases.deleteNode).mockResolvedValueOnce({ status: 200 } as any);

    await store.deleteNode('n1');

    expect(store.instance.conceptualNodes.has('n1')).toBe(false);
    expect(store.instance.conceptualEdges).toHaveLength(1);
    expect(store.instance.conceptualEdges[0].id).toBe('e2');
  });

  it('createEdge should throw error on self-loop connection', async () => {
    const store = useCanvasStore();
    store.instance.id = 'canvas-1';

    await expect(store.createEdge('n1', 'n1')).rejects.toThrow('Self-loop connection is not allowed');
    expect(apiService.canvases.createEdge).not.toHaveBeenCalled();
  });

  it('createEdge should throw error on duplicate edge connection', async () => {
    const store = useCanvasStore();
    store.instance.id = 'canvas-1';
    store.instance.conceptualEdges = [
      { source: 'n1', target: 'n2', sourceHandle: null, targetHandle: null } as any
    ];

    await expect(store.createEdge('n1', 'n2', null, null)).rejects.toThrow('Duplicate edge is not allowed');
    expect(apiService.canvases.createEdge).not.toHaveBeenCalled();
  });

  it('getCanvas should successfully load graph and map nodes', async () => {
    const store = useCanvasStore();
    const mockGraph = {
      id: 'canvas-1',
      title: 'Test Canvas',
      nodes: [{ id: 'n1', label: 'Node 1' }],
      edges: [{ id: 'e1', source: 'n1', target: 'n2' }]
    };

    vi.mocked(apiService.canvases.getGraph).mockResolvedValueOnce({ data: mockGraph } as any);

    await store.getCanvas('canvas-1');

    expect(store.instance.id).toBe('canvas-1');
    expect(store.instance.title).toBe('Test Canvas');
    expect(store.instance.conceptualNodes.has('n1')).toBe(true);
    expect(store.instance.conceptualEdges).toHaveLength(1);
  });

  it('getCanvas should throw CanvasLoadError on failure', async () => {
    const store = useCanvasStore();
    vi.mocked(apiService.canvases.getGraph).mockRejectedValueOnce(new Error('Network error'));

    await expect(store.getCanvas('canvas-1')).rejects.toThrow(CanvasLoadError);
  });

  describe('Getters', () => {
    it('existingNodes should correctly convert conceptualNodes map to array', () => {
      const store = useCanvasStore();
      store.instance.conceptualNodes.set('n1', { id: 'n1', label: 'Node 1' } as any);
      store.instance.conceptualNodes.set('n2', { id: 'n2', label: 'Node 2' } as any);

      const nodes = store.existingNodes;
      expect(nodes).toHaveLength(2);
      expect(nodes).toEqual([
        { id: 'n1', label: 'Node 1' },
        { id: 'n2', label: 'Node 2' }
      ]);
    });

    it('isNodeSelected and isEdgeSelected should return correct boolean values', () => {
      const store = useCanvasStore();
      store.selectedNodeId = 'n1';
      store.selectedEdgeId = 'e1';

      expect(store.isNodeSelected('n1')).toBe(true);
      expect(store.isNodeSelected('n2')).toBe(false);

      expect(store.isEdgeSelected('e1')).toBe(true);
      expect(store.isEdgeSelected('e2')).toBe(false);
    });

    it('newNodePosition should calculate position correctly with zoom and viewport', () => {
      const store = useCanvasStore();
      // viewport: x=-100, y=-100, zoom=2
      store.setViewport({ x: -100, y: -100, zoom: 2 });

      const pos = store.newNodePosition;
      // rawX = -viewportX / zoom + 100
      // rawY = -viewportY / zoom + 100
      expect(pos.x).toBe(150);
      expect(pos.y).toBe(150);
    });

    it('newNodePosition should handle null or invalid viewport gracefully', () => {
      const store = useCanvasStore();
      store.setViewport({ x: undefined, y: undefined, zoom: undefined } as any);
      const pos = store.newNodePosition;
      expect(pos).toHaveProperty('x');
      expect(pos).toHaveProperty('y');
      expect(pos.x).not.toBeNull();
      expect(pos.y).not.toBeNull();
    });
  });

  describe('Actions - BatchUpdate, CreateNode & CreateEdge', () => {
    it('batchUpdateNodePositions should successfully update node positions', async () => {
      const store = useCanvasStore();
      store.instance.id = 'canvas-1';
      store.instance.conceptualNodes.set('n1', { id: 'n1', label: 'Node 1', position: { x: 0, y: 0 } } as any);

      vi.mocked(apiService.canvases.batchUpdateNodePositions).mockResolvedValueOnce({ status: 200 } as any);

      await store.batchUpdateNodePositions({
        nodes: [{ id: 'n1', position: { x: 100, y: 200 } }]
      });

      expect(store.instance.conceptualNodes.get('n1')?.position).toEqual({ x: 100, y: 200 });
    });

    it('createNode should successfully add new node to conceptualNodes', async () => {
      const store = useCanvasStore();
      store.instance.id = 'canvas-1';
      const mockCreatedNode = { id: 'n-new', label: 'New Node', type: 'CONCEPT', position: { x: 100, y: 100 } };

      vi.mocked(apiService.canvases.createNode).mockResolvedValueOnce({ data: mockCreatedNode } as any);

      await store.createNode();

      expect(store.instance.conceptualNodes.has('n-new')).toBe(true);
      expect(store.instance.conceptualNodes.get('n-new')?.label).toBe('New Node');
    });

    it('createEdge should successfully create edge with handles', async () => {
      const store = useCanvasStore();
      store.instance.id = 'canvas-1';
      const mockEdge = { id: 'e-new', source: 'n1', target: 'n2', sourceHandle: 'h1', targetHandle: 'h2' };

      vi.mocked(apiService.canvases.createEdge).mockResolvedValueOnce({ data: mockEdge } as any);

      await store.createEdge('n1', 'n2', 'h1', 'h2');

      expect(store.instance.conceptualEdges).toHaveLength(1);
      expect(store.instance.conceptualEdges[0]).toEqual(mockEdge);
    });

    it('duplicateNode should successfully duplicate node with (Copy) label', async () => {
      const store = useCanvasStore();
      store.instance.id = 'canvas-1';
      const sourceNode = { id: 'n1', label: 'Node 1', type: 'CONCEPT', position: { x: 10, y: 20 } } as any;
      const duplicatedResponse = { id: 'n1-copy', label: 'Node 1 (Copy)', type: 'CONCEPT', position: { x: 10, y: 20 } };

      vi.mocked(apiService.canvases.createNode).mockResolvedValueOnce({ data: duplicatedResponse } as any);

      await store.duplicateNode(sourceNode);

      expect(store.instance.conceptualNodes.has('n1-copy')).toBe(true);
      expect(store.instance.conceptualNodes.get('n1-copy')?.label).toBe('Node 1 (Copy)');
    });

    it('handleWebSocketMessage should process node_action_persisted and add edges', () => {
      const store = useCanvasStore();
      store.instance.id = 'canvas-1';
      const wsMessage = {
        event_type: 'node_action_persisted',
        payload: {
          payload: {
            canvas_id: 'canvas-1',
            persisted_edges: [{ id: 'e-ws', source: 'n1', target: 'n2' }]
          }
        }
      } as any;

      store.handleWebSocketMessage(wsMessage);
      expect(store.instance.conceptualEdges).toHaveLength(1);
      expect(store.instance.conceptualEdges[0].id).toBe('e-ws');
    });

    it('handleWebSocketMessage adds persisted nodes so their edges can render', () => {
      const store = useCanvasStore();
      store.instance.id = 'canvas-1';
      const wsMessage = {
        event_type: 'node_action_persisted',
        payload: {
          status: 'success',
          payload: {
            canvas_id: 'canvas-1',
            persisted_nodes: [
              { id: 'n-new', label: 'New', position: { x: 10, y: 20 } },
              { id: 'n-zero', label: 'Zero', position: { x: 0, y: 0 } },
            ],
            persisted_edges: [{ id: 'e-new', source: 'n-new', target: 'n-zero' }],
          },
        },
      } as any;

      store.handleWebSocketMessage(wsMessage);
      expect(store.instance.conceptualNodes.get('n-new')?.position).toEqual({ x: 10, y: 20 });
      const zero = store.instance.conceptualNodes.get('n-zero');
      expect(zero).toBeDefined();
      expect(zero?.position).not.toEqual({ x: 0, y: 0 });
      expect(store.instance.conceptualEdges).toHaveLength(1);

      store.handleWebSocketMessage(wsMessage);
      expect(store.instance.conceptualNodes.size).toBe(2);
      expect(store.instance.conceptualEdges).toHaveLength(1);
    });

    it('handleWebSocketMessage ignores other canvases', () => {
      const store = useCanvasStore();
      store.instance.id = 'canvas-1';
      store.handleWebSocketMessage({
        event_type: 'node_action_persisted',
        payload: { status: 'success', payload: { canvas_id: 'other', persisted_nodes: [{ id: 'n-x', position: { x: 1, y: 1 } }], persisted_edges: [{ id: 'e-x' }] } },
      } as any);
      expect(store.instance.conceptualNodes.size).toBe(0);
      expect(store.instance.conceptualEdges).toHaveLength(0);
    });

    it('trackActionSession and resolveActionSession correlate session to node', () => {
      const store = useCanvasStore();
      store.trackActionSession('session-1', 'node-1');
      expect(store.resolveActionSession('session-1')).toBe('node-1');
      expect(store.resolveActionSession('session-1')).toBe(null);
      expect(store.resolveActionSession('unknown')).toBe(null);
    });

    it('handleWebSocketMessage clears executing node by session, including empty result', () => {
      const store = useCanvasStore();
      store.instance.id = 'canvas-1';
      store.markNodeExecuting('node-1');
      store.trackActionSession('session-1', 'node-1');
      store.handleWebSocketMessage({
        event_type: 'node_action_persisted',
        payload: { payload: { canvas_id: 'canvas-1', sessionId: 'session-1', persisted_nodes: [], persisted_edges: [] } }
      } as any);
      expect(store.isNodeExecuting('node-1')).toBe(false);
    });

    it('handleWebSocketMessage shows success, empty, and error toasts', () => {
      const store = useCanvasStore();
      store.instance.id = 'canvas-1';
      const toastStore = useToastStore();
      store.handleWebSocketMessage({ event_type: 'node_action_persisted', payload: { status: 'success', payload: { canvas_id: 'canvas-1', persisted_nodes: [{ id: 'n1', position: { x: 1, y: 1 } }], persisted_edges: [] } } } as any);
      store.handleWebSocketMessage({ event_type: 'node_action_persisted', payload: { status: 'success', payload: { canvas_id: 'canvas-1', persisted_nodes: [], persisted_edges: [] } } } as any);
      store.handleWebSocketMessage({ event_type: 'node_action_persisted', payload: { status: 'error', payload: { canvas_id: 'canvas-1', error: 'boom' } } } as any);
      expect(toastStore.toasts.map((toast) => toast.message)).toEqual(['New nodes created', 'No new nodes created', 'Execution failed. Please try again.']);
      expect(toastStore.toasts.map((toast) => toast.intent)).toEqual(['success', 'info', 'danger']);
    });

    it('selection actions should correctly manage selectedNodeId and selectedEdgeId', () => {
      const store = useCanvasStore();
      store.selectNode('n1');
      expect(store.selectedNodeId).toBe('n1');
      expect(store.selectedEdgeId).toBe(null);

      store.selectEdge('e1');
      expect(store.selectedEdgeId).toBe('e1');
      expect(store.selectedNodeId).toBe(null);

      store.selectNode('n1');
      store.deselectAllNodes();
      expect(store.selectedNodeId).toBe(null);

      store.selectEdge('e1');
      store.deselectAllEdges();
      expect(store.selectedEdgeId).toBe(null);

      store.selectNode('n1');
      store.selectEdge('e1');
      store.deselectAll();
      expect(store.selectedNodeId).toBe(null);
      expect(store.selectedEdgeId).toBe(null);
    });

    it('setViewport should correctly set viewport and enforce zoom limits', () => {
      const store = useCanvasStore();
      store.setViewport({ x: 50, y: 100, zoom: 5 });
      expect(store.instance.viewport).toEqual({ x: 50, y: 100, zoom: 5 });

      store.setViewport({ zoom: 0.01 });
      expect(store.instance.viewport.zoom).toBe(0.1);

      store.setViewport({ zoom: 15.0 });
      expect(store.instance.viewport.zoom).toBe(10.0);
    });

    it('updateNode and updateEdge should successfully update data via API', async () => {
      const store = useCanvasStore();
      store.instance.id = 'canvas-1';
      store.instance.conceptualNodes.set('n1', { id: 'n1', label: 'Node 1' } as any);
      store.instance.conceptualEdges = [{ id: 'e1', weight: 1 } as any];

      vi.mocked(apiService.canvases.updateNode).mockResolvedValueOnce({ data: { id: 'n1', label: 'Updated Node' } } as any);
      vi.mocked(apiService.canvases.updateEdge).mockResolvedValueOnce({ data: { id: 'e1', weight: 3 } } as any);

      const updatedNode = await store.updateNode('n1', { label: 'Updated Node' });
      expect(updatedNode).toEqual({ id: 'n1', label: 'Updated Node' });
      expect(store.instance.conceptualNodes.get('n1')?.label).toBe('Updated Node');

      const updatedEdge = await store.updateEdge('e1', { source: 'n1', target: 'n2', weight: 3 });
      expect(updatedEdge).toEqual({ id: 'e1', weight: 3 });
      expect(store.instance.conceptualEdges[0].weight).toBe(3);
    });

    it('updateEdge replaces the edges array so handler changes remap', async () => {
      const store = useCanvasStore();
      store.instance.id = 'canvas-1';
      store.instance.conceptualEdges = [{ id: 'e1', source: 'n1', target: 'n2', sourceHandle: 'h-old', targetHandle: 'h-t', weight: 1 } as any];
      const before = store.instance.conceptualEdges;
      vi.mocked(apiService.canvases.updateEdge).mockResolvedValueOnce({
        data: { id: 'e1', source: 'n1', target: 'n3', sourceHandle: 'h-new', targetHandle: 'h-t2', weight: 1 },
      } as any);

      await store.updateEdge('e1', { source: 'n1', target: 'n3', sourceHandle: 'h-new', targetHandle: 'h-t2', weight: 1 } as any);
      expect(store.instance.conceptualEdges).not.toBe(before);
      expect(store.instance.conceptualEdges[0].sourceHandle).toBe('h-new');
      expect(store.instance.conceptualEdges[0].target).toBe('n3');
    });
  });

  it('updateEdge applies the new handle optimistically before the API responds', async () => {
    const store = useCanvasStore();
    store.instance.id = 'canvas-1';
    store.instance.conceptualEdges = [{ id: 'e1', sourceHandle: 'h-old' } as any];
    let resolveApi: (v: any) => void = () => {};
    vi.mocked(apiService.canvases.updateEdge).mockImplementationOnce(
      () => new Promise((resolve) => { resolveApi = resolve; }) as any,
    );
    const promise = store.updateEdge('e1', { sourceHandle: 'h-new' } as any);
    expect((store.instance.conceptualEdges[0] as any).sourceHandle).toBe('h-new');
    resolveApi({ data: { id: 'e1', sourceHandle: 'h-new' } });
    await promise;
    expect((store.instance.conceptualEdges[0] as any).sourceHandle).toBe('h-new');
  });

  it('updateEdge rolls back to the previous edge when the API fails', async () => {
    const store = useCanvasStore();
    store.instance.id = 'canvas-1';
    store.instance.conceptualEdges = [{ id: 'e1', sourceHandle: 'h-old' } as any];
    vi.mocked(apiService.canvases.updateEdge).mockRejectedValueOnce(new Error('API Fail'));
    await expect(store.updateEdge('e1', { sourceHandle: 'h-new' } as any)).rejects.toThrow('API Fail');
    expect((store.instance.conceptualEdges[0] as any).sourceHandle).toBe('h-old');
  });
});
