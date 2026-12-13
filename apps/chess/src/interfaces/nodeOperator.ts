import type { ConceptualEdge, ConceptualNode } from '@/interfaces/canvases';
import { ID, ProcessStatus } from '@auraflux/design-system/interfaces/core';
import type { MessageType } from '@auraflux/shared-core/interfaces/notification';

export type ActionType =
  | 'DecompositionAgent'
  | 'ConceptFramingAgent'
  | 'ConceptProbe'
  | 'QueryExplore'
  | 'QueryProbe'
  | 'ConceptInquiryAgent'
  | 'HypothesisAnalysisAgent'
  | 'BoundaryAgent'
  | 'LogicCritiqueAgent';

export interface NodeOperatorRequest {
  nodeId: string;
  actionType: ActionType;
}

export interface NodeOperatorResponse {
  status: string;
  data: Record<string, any>;
  timestamp: string;
}

export type NodeOperatorWebSocketEventType = 'node_action_persisted' | 'broadcast_event';

export interface NodeOperatorWebSocketEvent {
  type: MessageType;
  event_type: NodeOperatorWebSocketEventType;
  payload: {
    status: ProcessStatus;
    payload: {
      canvas_id: ID;
      session_id?: ID;
      persisted_nodes?: ConceptualNode[];
      persisted_edges?: ConceptualEdge[];
      error?: string;
    };
  };
}

export interface ErrorWebSocketPayload {
  type: 'broadcast_event';
  event_type: NodeOperatorWebSocketEventType;
  payload: {
    status: ProcessStatus;
    payload: {
      canvas_id: ID;
      session_id?: ID;
      error: string;
    };
  };
}
