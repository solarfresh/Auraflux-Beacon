import { ChessEndpoints } from '@/api/endpoints';
import type { BatchUpdateNodePositionRequest, CanvasGraphResponse, UpdateCanvasRequest, ConceptualEdge, ConceptualNode, CreateEdgeRequest, CreateNodeRequest, UpdateEdgeRequest, UpdateNodeRequest } from '@/interfaces/canvases';
import type { NodeOperatorRequest, NodeOperatorResponse } from '@/interfaces/nodeOperator';
import type { Project } from '@/interfaces/project';
import type { RepositoryFile, RepositoryFileUploadResult } from '@/interfaces/repository';
import type { ID } from '@auraflux/design-system/interfaces/core';
import { apiClient } from '@auraflux/shared-core/api/apiClient';
import config from '@auraflux/shared-core/config';
import { AxiosResponse } from 'axios';

const AURAFLUX_CHESS_CLIENT_ID = config.AURAFLUX_CHESS_CLIENT_ID

export const apiService = {
  projects: {
    async get(tag?: string, signal?: AbortSignal): Promise<AxiosResponse<Project[]>> {
      return apiClient.get<Project[]>(ChessEndpoints.projects.projectList(), {
        serviceScope: AURAFLUX_CHESS_CLIENT_ID,
        signal,
        params: {
          ...(tag && { tag })
        }
      });
    },
    async create(payload: Partial<Project>): Promise<AxiosResponse<Project>> {
      return apiClient.post<Project>(ChessEndpoints.projects.projectList(), payload, {
        serviceScope: AURAFLUX_CHESS_CLIENT_ID,
      });
    },
    async delete(projectId: ID): Promise<AxiosResponse<void>> {
      return apiClient.delete<void>(ChessEndpoints.projects.projectDetail(projectId), {
        serviceScope: AURAFLUX_CHESS_CLIENT_ID,
      });
    },
  },
  canvases: {
    async getGraph(canvasId: ID): Promise<AxiosResponse<CanvasGraphResponse>> {
      return apiClient.get<CanvasGraphResponse>(ChessEndpoints.canvases.getGraph(canvasId), {
        serviceScope: AURAFLUX_CHESS_CLIENT_ID,
      });
    },
    async updateGraph(canvasId: ID, payload: UpdateCanvasRequest): Promise<AxiosResponse<CanvasGraphResponse>> {
      return apiClient.put<CanvasGraphResponse>(ChessEndpoints.canvases.getGraph(canvasId), payload, {
        serviceScope: AURAFLUX_CHESS_CLIENT_ID,
      });
    },
    async createNode(canvasId: ID, payload: CreateNodeRequest): Promise<AxiosResponse<ConceptualNode>> {
      return apiClient.post<ConceptualNode>(ChessEndpoints.canvases.nodeList(canvasId), payload, {
        serviceScope: AURAFLUX_CHESS_CLIENT_ID,
      });
    },
    async updateNode(canvasId: ID, nodeId: ID, payload: UpdateNodeRequest): Promise<AxiosResponse<ConceptualNode>> {
      return apiClient.put<ConceptualNode>(ChessEndpoints.canvases.nodeDetail(canvasId, nodeId), payload, {
        serviceScope: AURAFLUX_CHESS_CLIENT_ID,
      });
    },
    async batchUpdateNodePositions(canvasId: ID, payload: BatchUpdateNodePositionRequest): Promise<AxiosResponse<void>> {
      return apiClient.patch<void>(ChessEndpoints.canvases.batchUpdateNodePositions(canvasId), payload, {
        serviceScope: AURAFLUX_CHESS_CLIENT_ID,
      });
    },
    async createEdge(canvasId: ID, payload: CreateEdgeRequest): Promise<AxiosResponse<ConceptualEdge>> {
      return apiClient.post(ChessEndpoints.canvases.getEdges(canvasId), payload, {
        serviceScope: AURAFLUX_CHESS_CLIENT_ID,
      });
    },
    async updateEdge(canvasId: ID, edgeId: ID, payload: UpdateEdgeRequest): Promise<AxiosResponse<ConceptualEdge>> {
      return apiClient.put(ChessEndpoints.canvases.edgeDetail(canvasId, edgeId), payload, {
        serviceScope: AURAFLUX_CHESS_CLIENT_ID,
      });
    },
    async deleteNode(canvasId: ID, nodeId: ID): Promise<AxiosResponse<void>> {
      return apiClient.delete<void>(ChessEndpoints.canvases.nodeDetail(canvasId, nodeId), {
        serviceScope: AURAFLUX_CHESS_CLIENT_ID,
      });
    },
    async deleteEdge(canvasId: ID, edgeId: ID): Promise<AxiosResponse<void>> {
      return apiClient.delete<void>(ChessEndpoints.canvases.edgeDetail(canvasId, edgeId), {
        serviceScope: AURAFLUX_CHESS_CLIENT_ID,
      });
    },
    async triggerNodeOperator(canvasId: ID, nodeId: ID, payload: NodeOperatorRequest): Promise<AxiosResponse<NodeOperatorResponse>> {
      return apiClient.post<NodeOperatorResponse>(ChessEndpoints.canvases.nodeActions(canvasId, nodeId), payload, {
        serviceScope: AURAFLUX_CHESS_CLIENT_ID,
      });
    },
  },
  repositories: {
    async get(repositoryId: ID): Promise<AxiosResponse<any>> {
      return apiClient.get(ChessEndpoints.repositories.repositoryDetail(repositoryId), {
        serviceScope: AURAFLUX_CHESS_CLIENT_ID,
      });
    },
    async create(payload: any): Promise<AxiosResponse<any>> {
      return apiClient.post(ChessEndpoints.repositories.repositoryList(), payload, {
        serviceScope: AURAFLUX_CHESS_CLIENT_ID,
      });
    },
    async getFiles(repositoryId: ID): Promise<AxiosResponse<RepositoryFile[]>> {
      return apiClient.get(ChessEndpoints.repositories.repositoryFiles(repositoryId), {
        serviceScope: AURAFLUX_CHESS_CLIENT_ID,
      });
    },
    async getFileDetail(repositoryId: ID, fileId: ID): Promise<AxiosResponse<any>> {
      return apiClient.get(ChessEndpoints.repositories.repositoryFileDetail(repositoryId, fileId), {
        serviceScope: AURAFLUX_CHESS_CLIENT_ID,
      });
    },
    async upload(repositoryId: ID, formData: FormData): Promise<AxiosResponse<RepositoryFileUploadResult>> {
      return apiClient.post(ChessEndpoints.repositories.repositoryFiles(repositoryId), formData, {
        serviceScope: AURAFLUX_CHESS_CLIENT_ID,
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
    },
    async delete(repositoryId: ID): Promise<AxiosResponse<void>> {
      return apiClient.delete<void>(ChessEndpoints.repositories.repositoryDetail(repositoryId), {
        serviceScope: AURAFLUX_CHESS_CLIENT_ID,
      });
    },
    async deleteFile(repositoryId: ID, fileId: ID): Promise<AxiosResponse<void>> {
      return apiClient.delete<void>(ChessEndpoints.repositories.repositoryFileDetail(repositoryId, fileId), {
        serviceScope: AURAFLUX_CHESS_CLIENT_ID,
      });
    },
  }
};
