/**
 * @file useProjectContext.ts
 * @description Encapsulates context management and synchronization for Project, Repository, and Canvas.
 */

import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useProjectStore } from '@/stores/project';
import { useRepositoryStore } from '@/stores/repository';
import { useConceptualMapContext } from '@/composables/useConceptualMapContext';
import type { ID } from '@auraflux/design-system/interfaces/core';

export function useProjectContext() {
  const route = useRoute();
  const projectStore = useProjectStore();
  const repositoryStore = useRepositoryStore();
  const conceptualMapContext = useConceptualMapContext();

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
      conceptualMapContext.instance.id = activeCanvasId;
      conceptualMapContext.instance.title = currentProject.value?.name || '';
    }
  };

  return {
    projectId,
    currentProject,
    repositoryId,
    canvasId,
    projectStore,
    repositoryStore,
    conceptualMapContext,
    syncContext,
  };
}
