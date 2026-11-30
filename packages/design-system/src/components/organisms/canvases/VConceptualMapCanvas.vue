<template>
  <VBox tag="div" class="conceptual-map-canvas h-full w-full" :intent="intent" :surface="surface">
    <VueFlow
      :nodes="mappedNodes"
      :edges="mappedEdges"
      :node-types="nodeTypes"
      :edge-types="edgeTypes"
      @node-click="onNodeClick"
      @edge-click="onEdgeClick"
      @pane-click="emit('pane-click')"
      @move="onViewportChange"
      @zoom="onViewportChange"
      @connect="onConnect"
      @node-drag-stop="onNodeDragStop"
      @edge-update="onEdgeUpdate"
    >
      <template v-for="name in nodeSlotNames" :key="name" #[name]="nodeProps">
        <slot
          name="node-default"
          :node="nodeProps"
        />
      </template>
    </VueFlow>
  </VBox>
</template>

<script setup lang="ts">
import VBox from '@auraflux/design-system/components/atoms/layout/VBox.vue';
import { edgeTypes, nodeTypes } from '@auraflux/design-system/constants/canvases';
import type { ConceptualEdge, ConceptualNode, CanvasViewportEvent } from '@auraflux/design-system/interfaces/conceptual-map';
import type { ID } from '@auraflux/design-system/interfaces/core';
import type { IntentToken, SurfaceToken } from '@auraflux/design-system/interfaces/theme';
import { VueFlow, type Connection, type Edge, type Node, MarkerType, type ViewportTransform, type FlowEvents } from '@vue-flow/core';
import { computed } from 'vue';

const props = defineProps<{
  nodes: ConceptualNode[];
  edges: ConceptualEdge[];
  selectedNodeId?: ID | null;
  selectedEdgeId?: ID | null;
  isEditing?: boolean;
  intent?: IntentToken;
  surface?: SurfaceToken;
}>();

const nodeSlotNames = Object.keys(nodeTypes).map(t => `node-${t}`);

const mappedNodes = computed<Node[]>(() => props.nodes.map(node => ({
  id: node.id,
  type: node.type || 'CONCEPT',
  label: node.label,
  position: node.position || { x: 0, y: 0 },
  selected: node.id === props.selectedNodeId,
  data: node
})));

const mappedEdges = computed<Edge[]>(() => props.edges.map(edge => ({
  ...edge,
  updatable: true,
  markerEnd: {
    type: MarkerType.ArrowClosed,
    width: 20,
    height: 20,
  },
  selected: edge.id === props.selectedEdgeId,
  data: edge
})));

const emit = defineEmits<{
  (e: 'add-node'): void;
  (e: 'connect', connection: Connection): void;
  (e: 'edge-update', edge: Edge, connection: Connection): void;
  (e: 'node-click', node: { id: ID }): void;
  (e: 'node-drag-stop', node: { id: ID; position: { x: number; y: number } }): void;
  (e: 'edge-click', edge: { id: ID }): void;
  (e: 'pane-click'): void;
  (e: 'viewport-change', viewport: { x: number; y: number; zoom: number }): void;
  (e: 'update:selectedNodeId', id: ID | null): void;
  (e: 'update:selectedEdgeId', id: ID | null): void;
}>();

const onNodeClick = ({ node }: { node: { id: ID } }) => {
  emit('node-click', node);
  emit('update:selectedNodeId', node.id);
};

const onEdgeClick = ({ edge }: { edge: { id: ID } }) => {
  emit('edge-click', edge);
  emit('update:selectedEdgeId', edge.id);
};

const onConnect = (connection: Connection) => {
  if (connection.source !== connection.target) {
    emit('connect', connection);
  }
};

const onNodeDragStop = ({ node }: { node: Node }) => {
  emit('node-drag-stop', {
    id: node.id,
    position: node.position || { x: 0, y: 0 }
  });
};

const onEdgeUpdate = ({ edge, connection }: { edge: Edge; connection: Connection }) => {
  emit('edge-update', edge, connection);
};

const onViewportChange = (event: CanvasViewportEvent) => {
  const transform = event.viewport || event.flowTransform;
  if (!transform) return;
  const { x, y, zoom } = transform;
  emit('viewport-change', { x, y, zoom });
};
</script>

<style scoped>
.conceptual-map-canvas {
  width: 100%;
  height: 100%;
}
</style>
