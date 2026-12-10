import { ID } from '@auraflux/design-system/interfaces/core';
import config from '@auraflux/shared-core/config';

const AURAFLUX_CHESS_URL = config.AURAFLUX_CHESS_URL;

export const ChessEndpoints = {
  canvases: {
    getGraph: (canvasId: ID): string => `${AURAFLUX_CHESS_URL}/canvases/${canvasId}/`,
    nodeList: (canvasId: ID): string => `${AURAFLUX_CHESS_URL}/canvases/${canvasId}/nodes/`,
    batchUpdateNodePositions: (canvasId: ID): string => `${AURAFLUX_CHESS_URL}/canvases/${canvasId}/nodes/batch-position/`,
    nodeDetail: (canvasId: ID, nodeId: ID): string => `${AURAFLUX_CHESS_URL}/canvases/${canvasId}/nodes/${nodeId}/`,
    nodeActions: (canvasId: ID, nodeId: ID): string => `${AURAFLUX_CHESS_URL}/canvases/${canvasId}/nodes/${nodeId}/actions/`,
    getEdges: (canvasId: ID): string => `${AURAFLUX_CHESS_URL}/canvases/${canvasId}/edges/`,
    edgeDetail: (canvasId: ID, edgeId: ID): string => `${AURAFLUX_CHESS_URL}/canvases/${canvasId}/edges/${edgeId}/`,
  },
  projects: {
    projectList: (): string => `${AURAFLUX_CHESS_URL}/projects/`,
    projectDetail: (projectId: ID): string => `${AURAFLUX_CHESS_URL}/projects/${projectId}/`,
  },
  repositories: {
    repositoryList: (): string => `${AURAFLUX_CHESS_URL}/repositories/`,
    repositoryDetail: (repositoryId: ID): string => `${AURAFLUX_CHESS_URL}/repositories/${repositoryId}/`,
    repositoryFiles: (repositoryId: ID): string => `${AURAFLUX_CHESS_URL}/repositories/${repositoryId}/files/`,
    repositoryFileDetail: (repositoryId: ID, fileId: ID): string => `${AURAFLUX_CHESS_URL}/repositories/${repositoryId}/files/${fileId}/`,
  }
};
