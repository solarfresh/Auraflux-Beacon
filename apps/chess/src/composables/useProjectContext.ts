/**
 * @file useProjectContext.ts
 * @description Encapsulates context management and synchronization for Project, Repository, and Canvas.
 */

import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useQueryClient } from '@tanstack/vue-query';
import { useCanvasStore } from '@/stores/canvas';
import { useRepositoryStore } from '@/stores/repository';
import { projectsQueryOptions, useProjects } from '@/composables/useProjects';
import type { ID } from '@auraflux/design-system/interfaces/core';
import type { ConceptualNode } from '@/interfaces/canvases';

export function useProjectContext() {
  const route = useRoute();
  const canvasStore = useCanvasStore();
  const repositoryStore = useRepositoryStore();
  const queryClient = useQueryClient();
  const projectsQuery = useProjects();

  // Project selection is local to this context instance: the route param
  // wins, and syncContext records the id it was asked to sync as fallback.
  // There is no global Pinia selection anymore (the project store is gone).
  const selectedProjectId = ref<ID | null>(null);

  const projectId = computed<ID | null>(() => {
    return (route.params.projectId as ID) || selectedProjectId.value || null;
  });

  const currentProject = computed(() => {
    if (!projectId.value) return null;
    return projectsQuery.data.value?.find((project) => project.id === projectId.value) || null;
  });

  const repositoryId = computed<ID | null>(() => {
    return (
      (route.params.repositoryId as ID) ||
      currentProject.value?.repositoryId ||
      repositoryStore.currentRepositoryId ||
      null
    );
  });

  const canvasId = computed<ID | null>(() => {
    return (
      (route.params.canvasId as ID) ||
      currentProject.value?.canvasId ||
      null
    );
  });

  const syncContext = async (newProjectId?: ID) => {
    if (newProjectId) {
      selectedProjectId.value = newProjectId;
    }
    try {
      // Same query key as the observer above: dedupes with an in-flight
      // request and respects staleTime instead of refetching on every sync.
      await queryClient.fetchQuery(projectsQueryOptions());
    } catch {
      // The global QueryClient policy already surfaced the failure as a
      // toast; route-provided repository/canvas ids must keep working.
    }
    const activeRepoId = repositoryId.value;
    if (activeRepoId) {
      repositoryStore.currentRepositoryId = activeRepoId;
      await repositoryStore.fetchData(activeRepoId);
    }
    const activeCanvasId = canvasId.value;
    if (activeCanvasId) {
      canvasStore.instance.id = activeCanvasId;
      canvasStore.instance.title = currentProject.value?.name || '';
    }
  };

  const uploadNodeSourceRef = async (files: File[], node: ConceptualNode) => {
    if (files.length === 0) return;
    const file = files[0];
    let fileId: ID | undefined = undefined;
    if (repositoryId.value) {
      try {
        const uploadRes = (await repositoryStore.uploadRepositoryFiles(repositoryId.value as string, files)) as unknown as { successfulFiles?: any[] };
        if (uploadRes?.successfulFiles && uploadRes.successfulFiles.length > 0) {
          fileId = uploadRes.successfulFiles[0].id;
        }
      } catch (e) {
        console.warn('Failed to upload repository file for sourceRef:', e);
      }
    }
    const newSourceRef = {
      id: fileId,
      label: file.name,
      iconName: 'File',
    };
    await canvasStore.updateNode(node.id, { ...node, sourceRef: newSourceRef });
  };

  const removeNodeSourceRef = async (node: ConceptualNode) => {
    canvasStore.updateNode(node.id, { ...node, sourceRef: {} });
    try {
      const file = repositoryStore.files.find(f => f.fileName === node.sourceRef?.label || f.id === node.sourceRef?.id);
      if (file) {
        await repositoryStore.deleteFile(repositoryId.value as string, file.id);
      }
    } catch (e) {
      console.warn('Failed to delete repository file associated with sourceRef:', e);
    }
  };

  return {
    projectId,
    currentProject,
    repositoryId,
    canvasId,
    canvasStore,
    repositoryStore,
    syncContext,
    uploadNodeSourceRef,
    removeNodeSourceRef,
  };
}
