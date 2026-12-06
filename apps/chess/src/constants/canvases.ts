import VConceptualEdge from '@/components/organisms/canvases/VConceptualEdge.vue';
import VConceptualNode from '@/components/organisms/canvases/VConceptualNode.vue';
import type { EdgeType, NodeType } from '@/interfaces/canvases';
import { markRaw } from 'vue';

export const nodeTypes: Record<NodeType, any> = {
  EVENT: markRaw(VConceptualNode),
  OUTCOME: markRaw(VConceptualNode),
  BOUNDARY: markRaw(VConceptualNode),
  ENTITY: markRaw(VConceptualNode),
  FOCUS: markRaw(VConceptualNode),
  RESOURCE: markRaw(VConceptualNode),
  CONCEPT: markRaw(VConceptualNode),
  INSIGHT: markRaw(VConceptualNode),
  QUERY: markRaw(VConceptualNode),
  NAVIGATION: markRaw(VConceptualNode),
  GROUP: markRaw(VConceptualNode),
};

export const edgeTypes: Record<EdgeType, any> = {
  VALIDATES: markRaw(VConceptualEdge),
  CONSTRAINS: markRaw(VConceptualEdge),
  TRIGGERS: markRaw(VConceptualEdge),
  REF: markRaw(VConceptualEdge),
  LINK: markRaw(VConceptualEdge),
};

export const POSITION_SCALE = 1.0;

export const CANVAS_ZOOM_LIMITS = {
  min: 0.1,
  max: 4.0,
  default: 1.0,
};

export const GRID_CONFIG = {
  size: 20,
  color: '#e5e7eb',
};
