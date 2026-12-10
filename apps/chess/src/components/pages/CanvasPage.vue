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
          :nodes="canvasStore.nodes"
          :edges="canvasStore.edges"
          :selected-node-id="canvasStore.selectedNodeId"
          :selected-edge-id="canvasStore.selectedEdgeId"
          intent="neutral"
          surface="soft"
          @connect="onConnect"
          @node-click="selectNode"
          @node-drag-stop="onNodeDragStop"
          @edge-update="onEdgeUpdate"
          @edge-click="selectEdge"
          @pane-click="deselectAllAndClosePanel"
          @viewport-change="(v: any) => canvasStore.setViewport(v)"
        >
          <template #node-default="{ node }">
            <VConceptualNode
              v-bind="node"
              :isEditing="isEditing && canvasStore.selectedNodeId === node.id"
              @update:isEditing="(val: boolean) => isEditing = val"
              @update:label="(label: string) => canvasStore.updateNode(node.id, { ...node.data, label })"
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
          v-if="canvasStore.selectedNodeId"
          :node="selectedNode"
          :node-actions="nodeActions"
          @update:node="onUpdateNode"
          @duplicate:node="onDuplicateNode"
          @delete:node="canvasStore.deleteNode"
          @upload:file="uploadNodeSourceRef"
          @delete:file="removeNodeSourceRef"
          @navigate:file="onNavigateFile"
        />
        <VEdgeInspectorPanel
          v-else-if="canvasStore.selectedEdgeId"
          :edge="selectedEdge"
          @update:edge="onUpdateEdge"
          @delete:edge="canvasStore.deleteEdge"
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
import { useProjectContext } from '@/composables/useProjectContext';
import type { ConceptualEdge, ConceptualNode } from '@/interfaces/canvases';
import { NodeOperatorWebSocketEvent } from '@/interfaces/nodeOperator';
import { computeAvailableNodeActions } from '@/services/nodeOperatorService';
import VButton from '@auraflux/design-system/components/atoms/buttons/VButton.vue';
import VTypography from '@auraflux/design-system/components/atoms/indicators/VTypography.vue';
import VBox from '@auraflux/design-system/components/atoms/layout/VBox.vue';
import VInspectorPanel from '@auraflux/design-system/components/organisms/layout/VInspectorPanel.vue';
import type { ID } from '@auraflux/design-system/interfaces/core';
import type { WebSocketMessage } from '@auraflux/shared-core/interfaces/notification';
import { webSocketManager } from '@auraflux/shared-core/services/webSocketManager';
import type { Connection } from '@vue-flow/core';
import { useVueFlow } from '@vue-flow/core';
import { debounce } from 'lodash-es';
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

const {
  projectId,
  currentProject,
  repositoryId,
  canvasId: resolvedCanvasId,
  canvasStore,
  repositoryStore,
  syncContext,
  uploadNodeSourceRef,
  removeNodeSourceRef
} = useProjectContext();
const route = useRoute();
const router = useRouter();
const { setViewport } = useVueFlow();
useCanvasKeyboardShortcuts();

const isAdding = ref(false);
const isDuplicating = ref(false);
const isEditing = ref(false);
const isLoading = ref(false);
const isPanelExpanded = ref(false);
const loadError = ref<string | null>(null);

watch([() => canvasStore.selectedNodeId, () => canvasStore.selectedEdgeId], ([newNodeId, newEdgeId]) => {
  if (newNodeId || newEdgeId) {
    isPanelExpanded.value = true;
  }
});

const selectedNode = computed(() => canvasStore.selectedNode);
const selectedEdge = computed(() => canvasStore.selectedEdge);

const nodeActions = computed(() => {
  if (!selectedNode.value) return [];
  try {
    return computeAvailableNodeActions(selectedNode.value, canvasStore.instance.id);
  } catch (e) {
    console.error('Failed to compute node actions:', e);
    return [];
  }
});

const handleWebSocketMessage = (message: WebSocketMessage) => {
  canvasStore.handleWebSocketMessage(message as unknown as NodeOperatorWebSocketEvent);
};

onMounted(async () => {
  const targetProjectId = route.params.projectId as string | undefined;
  if (targetProjectId) {
    await syncContext(targetProjectId);
  }
  const targetCanvasId = resolvedCanvasId.value || (route.params.canvasId as string) || 'default-canvas';
  webSocketManager.subscribe('node_action_persisted', handleWebSocketMessage);
  await loadCanvas(targetCanvasId);
  if (canvasStore.instance.viewport) {
    const { x = 0, y = 0, zoom = 1 } = canvasStore.instance.viewport;
    await setViewport({ x, y, zoom }, { duration: 300 });
  }
});

onUnmounted(() => {
  webSocketManager.unsubscribe('node_action_persisted', handleWebSocketMessage);
});

const selectNode = (node: { id: ID }) => {
  if (isEditing.value) return;
  canvasStore.selectNode(node.id);
};

const selectEdge = (edge: { id: ID }) => {
  if (isEditing.value) return;
  canvasStore.selectEdge(edge.id);
};

const loadCanvas = async (canvasId: string) => {
  isLoading.value = true;
  loadError.value = null;
  try {
    await canvasStore.getCanvas(canvasId);
  } catch (error) {
    console.error('Failed to load canvas graph:', error);
    loadError.value = 'Error loading canvas';
  } finally {
    isLoading.value = false;
  }
};

const deselectAllAndClosePanel = () => {
  canvasStore.deselectAll();
  isPanelExpanded.value = false;
};

const addNode = async () => {
  if (isAdding.value) return;
  isAdding.value = true;
  try {
    await canvasStore.createNode();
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
    await canvasStore.createEdge(
      connection.source,
      connection.target,
      connection.sourceHandle,
      connection.targetHandle
    );
  } catch (error) {
    console.error('Failed to create edge');
  }
};

const onEdgeUpdate = async (vueFlowEdge: any, connection: Connection) => {
  try {
    if (connection.source === connection.target) {
      console.warn('Reject self-loop connection');
      return;
    }
    const edge = canvasStore.edges.find(e => e.id === vueFlowEdge.id);
    if (!edge) return;
    const updatedEdgeData = {
      ...edge,
      source: connection.source,
      target: connection.target,
      sourceHandle: connection.sourceHandle,
      targetHandle: connection.targetHandle
    };
    await canvasStore.updateEdge(
      edge.id,
      updatedEdgeData,
    );
  } catch (error) {
    console.error('Failed to update edge:', error);
  }
};

const onUpdateNode = async (node: ConceptualNode) => {
  const success = await canvasStore.updateNode(
    node.id,
    node,
  );

  if (!success) {
    console.error('Failed to update node');
  }
}

const onUpdateEdge = async (edge: ConceptualEdge) => {
  await canvasStore.updateEdge(
    edge.id,
    edge,
  );
};

const debouncedBatchUpdate = debounce(async () => {
  const nodesToUpdate = Array.from(canvasStore.pendingPositions?.entries() || []).map(([id, position]) => ({ id, position }));
  if (nodesToUpdate.length === 0) return;

  canvasStore.pendingPositions?.clear();
  await canvasStore.batchUpdateNodePositions({ nodes: nodesToUpdate });
  canvasStore.persistViewPort();
}, 300);

const onNodeDragStop = (node: { id: ID; position: { x: number; y: number } }) => {
  const pos = node.position || { x: 0, y: 0 };
  canvasStore.queueNodePosition(node.id, pos);
  debouncedBatchUpdate();
};

const onDuplicateNode = async (node: ConceptualNode) => {
  if (isDuplicating.value) return;
  isDuplicating.value = true;
  try {
    await canvasStore.duplicateNode(node);
  } finally {
    isDuplicating.value = false;
  }
};

const onNavigateFile = (fileId: string) => {
  const currentProjectId = projectId.value || route.params.projectId as string;
  const currentRepositoryId = repositoryId.value || 'default-repo';
  if (currentProjectId) {
    router.push({
      path: `/projects/${currentProjectId}/repositories/${currentRepositoryId}`,
      query: { fileId }
    });
  } else {
    console.warn('Cannot navigate: projectId is missing');
  }
};
</script>
