import type { EntityStatus, ID } from '@auraflux/design-system/interfaces/core';
import type { LinkItem } from '@auraflux/design-system/interfaces/navs';
import type { AttentionToken, IntentToken, SurfaceToken } from '@auraflux/design-system/interfaces/theme';
import type { Connection, Position, ViewportTransform } from '@vue-flow/core';
import type { Ref } from 'vue';

export type NodeType =
  | 'EVENT'
  | 'OUTCOME'
  | 'BOUNDARY'
  | 'ENTITY'
  | 'FOCUS'
  | 'RESOURCE'
  | 'CONCEPT'
  | 'INSIGHT'
  | 'QUERY'
  | 'NAVIGATION'
  | 'GROUP';

export type EdgeType =
  | 'VALIDATES'
  | 'CONSTRAINS'
  | 'TRIGGERS'
  | 'REF'
  | 'LINK';

  export interface Point2D {
  x: number;
  y: number;
}

export interface Size2D {
  width: number;
  height: number;
}

export interface ConceptualNodeHandle {
  id: ID;
  type: 'source' | 'target';
  position: Position;
  intent?: IntentToken;
  surface?: SurfaceToken;
  attention?: AttentionToken;
  isConnectable?: boolean;
}

export interface ConceptualNode {
  id: ID;
  label: string;
  type: NodeType;
  content?: string;
  sourceRef?: LinkItem;
  rationale?: string;
  position?: Point2D;
  size?: Size2D;
  status?: EntityStatus;
  handles?: ConceptualNodeHandle[];
}

export interface ConceptualEdge {
  id: ID;
  source: ID;
  target: ID;
  label?: string;
  type: EdgeType;
  status?: EntityStatus;
  evidence?: string;
  weight: number;
  rationale?: string;
  metadata?: Record<string, any>;
  sourceHandle?: string | null;
  targetHandle?: string | null;
}

export interface ConceptualGraph {
  canvasId: ID;
  nodes: Map<string, ConceptualNode>;
  edges: ConceptualEdge[];
}

export interface ViewPort {
  x: number;
  y: number;
  zoom: number;
}

export interface CanvasViewportEvent {
  viewport?: ViewportTransform;
  flowTransform?: ViewportTransform;
}

export interface CanvasViewInstance {
  id: ID;
  title: string;
  conceptualNodes: Map<string, ConceptualNode>;
  conceptualEdges: ConceptualEdge[];
  pendingConnection: Connection | null;
  localEdgeData: ConceptualEdge;
  viewport: ViewPort;
  updateNode?: (nodeId: string, updatedNode: ConceptualNode) => void;
}

export interface CreateNodeRequest {
  label: string;
  type: NodeType;
  position: Point2D;
  content?: string;
}

export interface UpdateNodeRequest {
  label?: string;
  type?: NodeType;
  content?: string;
  sourceRef?: LinkItem;
  position?: Point2D;
  status?: EntityStatus;
}

export interface CreateEdgeRequest {
  source: string;
  target: string;
  type: string;
  weight: number;
  sourceHandle?: string | null;
  targetHandle?: string | null;
}

export interface UpdateEdgeRequest {
  source: string;
  target: string;
  type?: string;
  weight?: number;
  sourceHandle?: string | null;
  targetHandle?: string | null;
}

export interface CanvasGraphResponse {
  id: ID;
  title: string;
  viewport: ViewPort;
  nodes: ConceptualNode[];
  edges: ConceptualEdge[];
}

export interface UpdateCanvasRequest {
  title?: string;
  viewport?: ViewPort;
}

export interface BatchUpdateNodePositionRequest {
  nodes: {
    id: ID;
    position: Point2D;
  }[];
}

export interface CollisionBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}
