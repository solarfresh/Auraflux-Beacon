/**
 * @file useProjectContext.ts
 * @description Encapsulates context management and synchronization for Project, Repository, and Canvas.
 */

import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useCanvasStore } from '@/stores/canvas';
import { useProjectStore } from '@/stores/project';
import { useRepositoryStore } from '@/stores/repository';
import type { ID } from '@auraflux/design-system/interfaces/core';
import type { ConceptualNode } from '@/interfaces/canvases';

export function useProjectContext() {
  const route = useRoute();
  const canvasStore = useCanvasStore();
  const projectStore = useProjectStore();
  const repositoryStore = useRepositoryStore();

  const projectId = computed<ID | null>(() => {
    return (route.params.projectId as ID) || projectStore.currentProjectId || null;
  });

  const currentProject = computed(() => {
    if (!projectId.value) return null;
    let project = projectStore.projectMap.get(projectId.value) || null;
    if (!project && projectStore.projects.length === 0 && !projectStore.isLoading) {
      // Defensive fallback: trigger fetchProjects if store is empty
      projectStore.fetchProjects();
    }
    return project;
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
      await projectStore.setCurrentProjectId(newProjectId);
    }
    if (projectStore.projects.length === 0) {
      await projectStore.fetchProjects();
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

  const uploadNodeSourceRef = async (node: ConceptualNode, files: File[]) => {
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
    console.log(node)
    canvasStore.updateNode(node.id, { ...node, sourceRef: undefined });
    console.log(node)
    if (repositoryId.value && node.sourceRef?.label) {
      try {
        console.log(repositoryStore.files)
        const file = repositoryStore.files.find(f => f.fileName === node.sourceRef?.label || f.id === node.sourceRef?.id);
        console.log(file)
        if (file) {
          await repositoryStore.deleteFile(repositoryId.value as string, file.id);
        }
      } catch (e) {
        console.warn('Failed to delete repository file associated with sourceRef:', e);
      }
    }
  };

  return {
    projectId,
    currentProject,
    repositoryId,
    canvasId,
    canvasStore,
    projectStore,
    repositoryStore,
    syncContext,
    uploadNodeSourceRef,
    removeNodeSourceRef,
  };
}
