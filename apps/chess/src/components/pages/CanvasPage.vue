<template>
  <VBox tag="div" class="h-screen w-screen flex flex-col overflow-hidden" intent="neutral" surface="soft">
    <VBox tag="header" class="h-14 border-b flex items-center px-6 justify-between shrink-0" intent="neutral" border="bottom" surface="soft">
      <VTypography tag="h1" size="lg" weight="bold" intent="brand">Auraflux Chess - Knowledge Graph Canvas</VTypography>
      <VButton variant="primary" size="sm" :disabled="isAdding" @click="addNode">
        Add Node
      </VButton>
    </VBox>
    <VBox tag="div" class="flex-1 w-full flex flex-row overflow-hidden">
      <VBox tag="div" class="flex-1 h-full relative overflow-hidden">
        <VConceptualMapCanvas
          v-if="!loadError"
          :nodes="nodes"
          :edges="edges"
          :selected-node-id="selectedNodeId"
          :selected-edge-id="selectedEdgeId"
          intent="neutral"
          surface="soft"
          @connect="onConnect"
          @node-click="selectNode"
          @node-drag-stop="onNodeDragStop"
          @edge-update="onEdgeUpdate"
          @edge-click="selectEdge"
          @pane-click="deselectAllAndClosePanel"
          @viewport-change="(v: any) => setViewport(v)"
        >
          <template #node-default="{ node }">
            <VConceptualNode
              v-bind="node"
              :isEditing="isEditing && selectedNodeId === node.id"
              @update:isEditing="(val: boolean) => isEditing = val"
              @update:label="(label: string) => updateNodeInContext(node.id, { ...node.data, label })"
            />
          </template>
        </VConceptualMapCanvas>
      </VBox>
      <VInspectorPanel
        v-model:is-expanded="isPanelExpanded"
        intent="neutral"
        surface="soft"
        border="left"
      >
        <VNodeInspectorPanel
          v-if="selectedNodeId"
          :node="selectedNode"
          :node-actions="nodeActions"
          @update:node="onUpdateNode"
          @duplicate:node="onDuplicateNode"
          @delete:node="onDeleteNode"
          @upload:file="onUploadFile"
        />
        <VEdgeInspectorPanel
          v-else-if="selectedEdgeId"
          :edge="selectedEdge"
          @update:edge="onUpdateEdge"
          @delete:edge="onDeleteEdge"
        />
      </VInspectorPanel>
    </VBox>
  </VBox>
</template>

<script setup lang="ts">
import VConceptualMapCanvas from '@/components/organisms/canvases/VConceptualMapCanvas.vue';
import VConceptualNode from '@/components/organisms/canvases/VConceptualNode.vue';
import VEdgeInspectorPanel from '@/components/organisms/canvases/VEdgeInspectorPanel.vue';
import VNodeInspectorPanel from '@/components/organisms/canvases/VNodeInspectorPanel.vue';
import { useCanvasKeyboardShortcuts } from '@/composables/useCanvasKeyboardShortcuts';
import { useConceptualMapContext } from '@/composables/useConceptualMapContext';
import { useProjectContext } from '@/composables/useProjectContext';
import { useRepositoryStore } from '@/stores/repository';
import type { ConceptualEdge, ConceptualNode } from '@/interfaces/canvases';
import { NodeOperatorWebSocketEvent } from '@/interfaces/nodeOperator';
import { canvasService } from '@/services/canvasService';
import { computeAvailableNodeActions } from '@/services/nodeOperatorService';
import VButton from '@auraflux/design-system/components/atoms/buttons/VButton.vue';
import VTypography from '@auraflux/design-system/components/atoms/indicators/VTypography.vue';
import VBox from '@auraflux/design-system/components/atoms/layout/VBox.vue';
import VInspectorPanel from '@auraflux/design-system/components/organisms/layout/VInspectorPanel.vue';
import type { ID } from '@auraflux/design-system/interfaces/core';
import type { WebSocketMessage } from '@auraflux/shared-core/interfaces/notification';
import { webSocketManager } from '@auraflux/shared-core/services/webSocketManager';
import type { Connection } from '@vue-flow/core';
import { debounce } from 'lodash-es';
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';

const context = useConceptualMapContext();
const { projectId, currentProject, repositoryId, canvasId: resolvedCanvasId, syncContext } = useProjectContext();
const repositoryStore = useRepositoryStore();
const route = useRoute();
const {
  selectedNodeId,
  selectedEdgeId,
  pendingPositions,
  selectNode: selectNodeInContext,
  selectEdge: selectEdgeInContext,
  deselectAll,
  instance,
  addNode: addNodeToContext,
  addEdge: addEdgeToContext,
  updateNode: updateNodeInContext,
  updateEdge: updateEdgeInContext,
  removeNode: removeNodeInContext,
  removeEdge: removeEdgeInContext,
  batchUpdateNodePositions: updateNodesInContext,
  queueNodePosition,
  setViewport
} = context;

useCanvasKeyboardShortcuts({
  selectedNodeId,
  selectedEdgeId,
  removeNode: removeNodeInContext,
  removeEdge: removeEdgeInContext,
});

const isAdding = ref(false);
const isDuplicating = ref(false);
const isEditing = ref(false);
const isLoading = ref(false);
const isPanelExpanded = ref(false);
const loadError = ref<string | null>(null);

watch([selectedNodeId, selectedEdgeId], ([newNodeId, newEdgeId]) => {
  if (newNodeId || newEdgeId) {
    isPanelExpanded.value = true;
  }
});

const selectedNode = computed(() => {
  return selectedNodeId.value ? instance.conceptualNodes.get(selectedNodeId.value) || null : null;
});

const selectedEdge = computed(() => {
  return selectedEdgeId.value ? instance.conceptualEdges.find(e => e.id === selectedEdgeId.value) || null : null;
});

const nodeActions = computed(() => {
  if (!selectedNode.value) return [];
  try {
    return computeAvailableNodeActions(selectedNode.value, instance.id);
  } catch (e) {
    console.error('Failed to compute node actions:', e);
    return [];
  }
});

const nodes = computed(() => Array.from(instance.conceptualNodes.values()));
const edges = computed(() => instance.conceptualEdges);

const handleWebSocketMessage = (message: WebSocketMessage) => {
  canvasService.handleWebSocketMessage(message as unknown as NodeOperatorWebSocketEvent, instance.id, addNodeToContext, addEdgeToContext);
};

onMounted(async () => {
  const targetProjectId = route.params.projectId as string | undefined;
  if (targetProjectId) {
    await syncContext(targetProjectId);
  }
  const targetCanvasId = resolvedCanvasId.value || (route.params.canvasId as string) || 'default-canvas';
  loadCanvas(targetCanvasId);
  webSocketManager.subscribe('node_action_persisted', handleWebSocketMessage);
});

onUnmounted(() => {
  webSocketManager.unsubscribe('node_action_persisted', handleWebSocketMessage);
});

const selectNode = (node: { id: ID }) => {
  if (isEditing.value) return;
  selectNodeInContext(node.id);
};

const selectEdge = (edge: { id: ID }) => {
  if (isEditing.value) return;
  selectEdgeInContext(edge.id);
};

const loadCanvas = async (canvasId: string) => {
  isLoading.value = true;
  loadError.value = null;
  try {
    const graphInstance = await canvasService.getCanvasGraph(canvasId);
    if (graphInstance) {
      context.setGraph(graphInstance);
    }
  } catch (error) {
    console.error('Failed to load canvas graph:', error);
    loadError.value = 'Error loading canvas';
  } finally {
    isLoading.value = false;
  }
};

const deselectAllAndClosePanel = () => {
  deselectAll();
  isPanelExpanded.value = false;
};

const addNode = async () => {
  if (isAdding.value) return;
  isAdding.value = true;
  try {
    await canvasService.addNode(instance.id, addNodeToContext, removeNodeInContext);
  } finally {
    isAdding.value = false;
  }
};

const onConnect = async (connection: Connection) => {
  try {
    if (connection.source === connection.target) {
      console.warn('Reject self-loop connection');
      return;
    }
    const newEdge = await canvasService.createEdge(
      connection.source,
      connection.target,
      edges.value,
      connection.sourceHandle,
      connection.targetHandle
    );
    if (newEdge) {
      addEdgeToContext(newEdge);
    }
  } catch (error) {
    console.error('Failed to create edge:', error);
  }
};

const onEdgeUpdate = async (vueFlowEdge: any, connection: Connection) => {
  try {
    if (connection.source === connection.target) {
      console.warn('Reject self-loop connection');
      return;
    }
    const edge = edges.value.find(e => e.id === vueFlowEdge.id);
    if (!edge) return;
    const updatedEdgeData = {
      ...edge,
      source: connection.source,
      target: connection.target,
      sourceHandle: connection.sourceHandle,
      targetHandle: connection.targetHandle
    };
    await canvasService.updateEdge(
      edge.id,
      updatedEdgeData as any,
      edge,
      updateEdgeInContext as any
    );
  } catch (error) {
    console.error('Failed to update edge:', error);
  }
};

const onUpdateNode = async (node: ConceptualNode) => {
  const oldNode = selectedNode.value;
  if (!oldNode) return;

  try {
    const success = await canvasService.updateNode(
      node.id,
      node,
      oldNode,
      updateNodeInContext
    );

    if (!success) {
      console.error('Failed to update node');
    }
  } catch (error) {
    console.error('Error in onUpdateNode:', error);
    updateNodeInContext(node.id, oldNode);
  }
}

const onUpdateEdge = async (edge: ConceptualEdge) => {
  const oldEdge = edges.value.find(e => e.id === edge.id);
  if (!oldEdge) return;

  const success = await canvasService.updateEdge(
    edge.id,
    edge,
    oldEdge,
    (id, updatedEdge) => updateEdgeInContext(id, updatedEdge as ConceptualEdge)
  );

  if (!success) {
    console.error('Failed to update edge');
  }
};

const debouncedBatchUpdate = debounce(async () => {
  const nodesToUpdate = Array.from(pendingPositions?.entries() || []).map(([id, position]) => ({ id, position }));
  if (nodesToUpdate.length === 0) return;

  const oldPositions = nodesToUpdate.map(item => {
    const oldNode = instance.conceptualNodes.get(item.id);
    const pos = oldNode?.position ? { x: oldNode.position.x, y: oldNode.position.y } : { x: 0, y: 0 };
    return { id: item.id, position: pos };
  });

  pendingPositions?.clear();

  await canvasService.batchUpdateNodePositions(
    { nodes: nodesToUpdate },
    oldPositions,
    (updatedNodes) => updateNodesInContext(updatedNodes),
    (restoredPositions) => updateNodesInContext(restoredPositions)
  );
}, 300);

const onNodeDragStop = (node: { id: ID; position: { x: number; y: number } }) => {
  const pos = node.position || { x: 0, y: 0 };
  queueNodePosition(node.id, pos);
  debouncedBatchUpdate();
};

const onDuplicateNode = async (node: ConceptualNode) => {
  if (isDuplicating.value) return;
  isDuplicating.value = true;
  try {
    await canvasService.duplicateNode(node, instance.id, addNodeToContext, removeNodeInContext);
  } finally {
    isDuplicating.value = false;
  }
};

const onDeleteNode = async (id: ID) => {
  await canvasService.deleteNode(id, instance.conceptualNodes, removeNodeInContext, addNodeToContext);
};

const onDeleteEdge = async (id: ID) => {
  await canvasService.deleteEdge(id, edges.value, removeEdgeInContext, addEdgeToContext);
};

const onUploadFile = async (files: File[]) => {
  if (files.length > 0) {
    try {
      await repositoryStore.uploadRepositoryFiles(repositoryId.value as string, files);
    } catch (error) {
      console.error('Failed to upload repository files in canvas page:', error);
    }
  }
};
</script>
