import { apiService } from '@/api/apiService';
import { CanvasLoadError, ViewportBoundaryError } from '@/errors/canvases';
import type { BatchUpdateNodePositionRequest, CanvasViewInstance, ConceptualEdge, ConceptualNode, CreateNodeRequest, UpdateEdgeRequest, UpdateNodeRequest } from '@/interfaces/canvases';
import { NodeOperatorWebSocketEvent } from '@/interfaces/nodeOperator';
import { DEFAULT_NODE_HEIGHT, DEFAULT_NODE_WIDTH, findNearestEmptyPosition } from '@/services/collisionService';
import type { ID } from '@auraflux/design-system/interfaces/core';
import { defineStore } from 'pinia';
import { useToastStore } from '@auraflux/shared-core/stores/toast';

export interface CanvasState {
  instance: CanvasViewInstance;
  selectedNodeId: ID | null;
  selectedEdgeId: ID | null;
  pendingPositions: Map<ID, { x: number; y: number }>;
  actionSessions: Map<string, ID>;
  executingNodeIds: Set<ID>;
  isLoading: boolean;
  error: string | null;
};

export const useCanvasStore = defineStore('canvas', {
  state: (): CanvasState => ({
    instance: {
      id: '',
      title: '',
      conceptualNodes: new Map<string, ConceptualNode>(),
      conceptualEdges: [],
      pendingConnection: null,
      localEdgeData: {
        id: '',
        source: '',
        target: '',
        type: 'LINK',
        weight: 1,
      },
      viewport: { x: 0, y: 0, zoom: 1 },
    },
    selectedNodeId: null,
    selectedEdgeId: null,
    pendingPositions: new Map<ID, { x: number; y: number }>(),
    actionSessions: new Map<string, ID>(),
    executingNodeIds: new Set<ID>(),
    isLoading: false,
    error: null,
  }),

  getters: {
    existingNodes: (state) => Array.from(state.instance.conceptualNodes.values()),
    nodes: (state) => Array.from(state.instance.conceptualNodes.values()),
    edges: (state) => state.instance.conceptualEdges,
    selectedNode: (state) => (state.selectedNodeId ? state.instance.conceptualNodes.get(state.selectedNodeId) || null : null),
    selectedEdge: (state) => (state.selectedEdgeId ? state.instance.conceptualEdges.find(e => e.id === state.selectedEdgeId) || null : null),
    isEdgeSelected: (state) => (edgeId: ID) => state.selectedEdgeId === edgeId,
    isNodeSelected: (state) => (nodeId: ID) => state.selectedNodeId === nodeId,
    newNodePosition: (state) => {
      const viewportX = state.instance.viewport?.x ?? 0;
      const viewportY = state.instance.viewport?.y ?? 0;
      const zoom = state.instance.viewport?.zoom ?? 1;

      const rawX = -viewportX / zoom + 100;
      const rawY = -viewportY / zoom + 100;
      const existingNodes = Array.from(state.instance.conceptualNodes.values());

      let resolvedPosition: { x: number; y: number };
      try {
        resolvedPosition = findNearestEmptyPosition(rawX, rawY, DEFAULT_NODE_WIDTH, DEFAULT_NODE_HEIGHT, existingNodes);
      } catch (e: any) {
        throw new ViewportBoundaryError(e.message || 'Viewport boundary exceeded during spiral search for empty position.');
      }

      return resolvedPosition;
    },
  },

  actions: {
    async batchUpdateNodePositions(payload: BatchUpdateNodePositionRequest) {
      try {
        const response = await apiService.canvases.batchUpdateNodePositions(this.instance.id as ID, payload);
        if (response && (response.status === 200 || response.status === 204)) {
          payload.nodes.forEach(item => {
            if (!item.id || !item) return;
            const existing = this.instance.conceptualNodes.get(item.id);
            if (!existing) {
              console.warn(`Attempted to update non-existent node with id: ${item.id}`);
              return;
            }
            const merged = {
              ...existing,
              ...item,
            };
            this.instance.conceptualNodes.set(item.id, merged);
          });
        }
      } catch (error) {
        console.error('Error creating edge:', error);
        throw error;
      }
    },
    async createEdge(
      sourceId: ID,
      targetId: ID,
      sourceHandle?: string | null,
      targetHandle?: string | null
    ) {
      if (sourceId === targetId) {
        throw new Error('Self-loop connection is not allowed');
      }

      const isDuplicate = this.instance.conceptualEdges.some(
        (e) => e.source === sourceId && e.target === targetId && e.sourceHandle === sourceHandle && e.targetHandle === targetHandle
      );
      if (isDuplicate) {
        throw new Error('Duplicate edge is not allowed');
      }

      try {
        const response = await apiService.canvases.createEdge(this.instance.id, {
          source: sourceId as ID,
          target: targetId as ID,
          type: 'LINK',
          weight: 1,
          sourceHandle: sourceHandle ?? null,
          targetHandle: targetHandle ?? null
        });

        if (response && response.data) {
          this.instance.conceptualEdges = [...this.instance.conceptualEdges, response.data];
        }
      } catch (error) {
        throw new Error('An unexpected error occurred during edge creation');
      }
    },
    async createNode() {
      const newNode: CreateNodeRequest = {
        label: 'New Node',
        type: 'CONCEPT',
        position: this.newNodePosition,
      };

      try {
        const response = await apiService.canvases.createNode(this.instance.id, newNode);

        if (response && response.data) {
          const newNode = response.data as ConceptualNode;
          this.instance.conceptualNodes.set(newNode.id, newNode);
        }
      } catch (error) {
        throw error;
      }
    },
    async deleteEdge(edgeId: ID) {
      if (!edgeId) return;

      if (this.selectedEdgeId === edgeId) {
        this.selectedEdgeId = null;
      }

      const edgeExists = this.instance.conceptualEdges.some(e => e.id === edgeId);
      if (!edgeExists) return false;

      this.isLoading = true;
      this.error = null;
      try {
        const response = await apiService.canvases.deleteEdge(this.instance.id as ID, edgeId);
        if (response && (response.status === 200 || response.status === 204)) {
          this.instance.conceptualEdges = this.instance.conceptualEdges.filter(
            edge => edge.id !== edgeId
          );
          return true;
        }
        return false;
      } catch (error: any) {
        this.error = error.message || 'Failed to delete edge';
        console.error('CanvasStore.deleteEdge error:', error);
        throw error;
      } finally {
        this.isLoading = false;
      }
    },
    async deleteNode(nodeId: ID) {
      const node = this.instance.conceptualNodes.get(nodeId);
      if (!node) return false;

      this.isLoading = true;
      this.error = null;
      try {
        const response = await apiService.canvases.deleteNode(this.instance.id as ID, nodeId);
        if (response && (response.status === 200 || response.status === 204)) {
          this.instance.conceptualEdges = this.instance.conceptualEdges.filter(
            edge => edge.source !== nodeId && edge.target !== nodeId
          );
          this.instance.conceptualNodes.delete(nodeId);
          if (this.selectedNodeId === nodeId) {
            this.selectedNodeId = null;
          }
          return true;
        }
        return false;
      } catch (error: any) {
        this.error = error.message || 'Failed to delete node';
        console.error('CanvasStore.deleteNode error:', error);
        throw error;
      } finally {
        this.isLoading = false;
      }
    },
    deselectAllNodes() {
      this.selectedNodeId = null;
    },
    deselectAllEdges() {
      this.selectedEdgeId = null;
    },
    deselectAll() {
      this.selectedNodeId = null;
      this.selectedEdgeId = null;
    },
    async duplicateNode(node: ConceptualNode): Promise<void> {
      const duplicatedNode: CreateNodeRequest = {
        ...node,
        label: `${node.label} (Copy)`,
        position: {
          x: node.position?.x || 0,
          y: node.position?.y || 0
        },
      };

      try {
        const response = await apiService.canvases.createNode(this.instance.id, duplicatedNode);

        if (response && response.data) {
          const newNode = response.data as ConceptualNode;
          this.instance.conceptualNodes.set(newNode.id, newNode);
        }
      } catch (error) {
        throw error;
      }
    },

    async getCanvas(canvasId: ID) {
      try {
        const response = await apiService.canvases.getGraph(canvasId as ID);
        if (response && response.data) {
          let newGraph = {
            id: response.data.id,
            title: response.data.title,
            conceptualNodes: new Map(response.data.nodes.map(n => [n.id, n])),
            conceptualEdges: response.data.edges,
            pendingConnection: null,
            localEdgeData: {
              id: '',
              source: '',
              target: '',
              type: 'LINK',
              weight: 1,
            },
            viewport: response.data.viewport,
          } as CanvasViewInstance;
          Object.assign(this.instance, newGraph);
        }
      } catch (error) {
        throw new CanvasLoadError('Failed to load canvas graph');
      }
    },
    handleWebSocketMessage(message: NodeOperatorWebSocketEvent) {
      try {
        if (message && message.event_type === 'node_action_persisted' && message.payload) {
          const eventPayload = message.payload.payload;
          if (eventPayload && eventPayload.canvas_id === this.instance.id) {
            if (eventPayload.sessionId) {
              const sourceNodeId = this.resolveActionSession(eventPayload.sessionId);
              if (sourceNodeId) this.clearNodeExecuting(sourceNodeId);
            }
            if (eventPayload.persisted_nodes) {
              eventPayload.persisted_nodes.forEach((node: ConceptualNode) => {
                const needsPosition =
                  !node.position ||
                  (node.position.x === 0 && node.position.y === 0);
                const existing = this.instance.conceptualNodes.get(node.id);
                if (existing) {
                  this.instance.conceptualNodes.set(node.id, {
                    ...existing,
                    ...node,
                    position: needsPosition ? existing.position : node.position,
                  });
                } else {
                  this.instance.conceptualNodes.set(node.id, {
                    ...node,
                    position: needsPosition ? this.newNodePosition : node.position,
                  });
                  if (needsPosition) {
                    const placed = this.instance.conceptualNodes.get(node.id);
                    if (placed) this.updateNode(node.id, { position: placed.position });
                  }
                }
              });
            }
            if (eventPayload.persisted_edges) {
              eventPayload.persisted_edges.forEach((edge: ConceptualEdge) => {
                if (!this.instance.conceptualEdges.some(e => e.id === edge.id)) {
                  this.instance.conceptualEdges = [...this.instance.conceptualEdges, edge];
                }
              });
            }
            const toastStore = useToastStore();
            if (String(message.payload.status).toLowerCase() === 'error') {
              toastStore.danger('Execution failed. Please try again.');
            } else if (eventPayload.persisted_nodes && eventPayload.persisted_nodes.length > 0) {
              toastStore.success('New nodes created');
            } else {
              toastStore.info('No new nodes created');
            }
          }
        }
      } catch (e) {
        console.error('Error processing WebSocket message in CanvasService:', e);
      }
    },
    persistViewPort() {
      apiService.canvases.updateGraph(this.instance.id, {viewport: this.instance.viewport});
    },
    markNodeExecuting(nodeId: ID) {
      this.executingNodeIds.add(nodeId);
    },
    clearNodeExecuting(nodeId: ID) {
      this.executingNodeIds.delete(nodeId);
    },
    isNodeExecuting(nodeId: ID): boolean {
      return this.executingNodeIds.has(nodeId);
    },
    trackActionSession(sessionId: string, nodeId: ID) {
      this.actionSessions.set(sessionId, nodeId);
    },
    resolveActionSession(sessionId: string): ID | null {
      const nodeId = this.actionSessions.get(sessionId) ?? null;
      this.actionSessions.delete(sessionId);
      return nodeId;
    },
    queueNodePosition(nodeId: ID, position: { x: number; y: number }) {
      this.pendingPositions.set(nodeId, position);
    },
    selectNode(id: ID) {
      this.selectedNodeId = id;
      this.selectedEdgeId = null;
      this.persistViewPort();
    },
    selectEdge(id: ID) {
      this.selectedEdgeId = id;
      this.selectedNodeId = null;
      this.persistViewPort();
    },
    setViewport(viewport?: { x?: number; y?: number; zoom?: number }) {
      const x = viewport?.x ?? 0;
      const y = viewport?.y ?? 0;
      let zoom = viewport?.zoom ?? 1;
      if (zoom < 0.1) zoom = 0.1;
      if (zoom > 10.0) zoom = 10.0;
      this.instance.viewport = { x, y, zoom };
    },
    async updateEdge(
      edgeId: ID,
      edgeData: UpdateEdgeRequest,
    ) {
      if (!edgeId) return;
      const validWeight = Math.max(1, Math.min(5, edgeData.weight || 1));
      const normalizedEdge = { ...edgeData, weight: validWeight };
      this.isLoading = true;
      this.error = null;
      const previousEdge = this.instance.conceptualEdges.find(e => e.id === edgeId);
      if (previousEdge) {
        this.instance.conceptualEdges = this.instance.conceptualEdges.map(e =>
          e.id === edgeId ? { ...e, ...normalizedEdge } : e,
        );
      }
      try {
        const response = await apiService.canvases.updateEdge(this.instance.id as ID, edgeId, normalizedEdge);
        if (response && response.data) {
          this.instance.conceptualEdges = this.instance.conceptualEdges.map(e =>
            e.id === response.data.id ? response.data : e,
          );
          return response.data;
        }
      } catch (error: any) {
        if (previousEdge) {
          this.instance.conceptualEdges = this.instance.conceptualEdges.map(e =>
            e.id === edgeId ? previousEdge : e,
          );
        }
        this.error = error.message || 'Edge update failed';
        console.error('CanvasStore.updateEdge error:', error);
        throw error;
      } finally {
        this.isLoading = false;
      }
    },
    async updateNode(
      nodeId: ID,
      nodeData: UpdateNodeRequest,
    ) {
      if (
        (nodeData.label !== undefined && nodeData.label.trim() === '') ||
        (nodeData.type !== undefined && nodeData.type.trim() === '')
      ) {
        console.warn('Empty fields detected, skipping update');
        return false;
      }

      this.isLoading = true;
      this.error = null;
      try {
        const response = await apiService.canvases.updateNode(this.instance.id as ID, nodeId, nodeData);
        if (response && response.data) {
          this.instance.conceptualNodes.set(nodeId, response.data);
          return response.data;
        }
      } catch (error: any) {
        this.error = error.message || 'Node update failed';
        console.error('CanvasStore.updateNode error:', error);
        throw error;
      } finally {
        this.isLoading = false;
      }
    }

  },
});