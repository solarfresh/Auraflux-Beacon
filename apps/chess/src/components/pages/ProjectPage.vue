<template>
  <VBox tag="main" class="w-full min-h-screen">
    <VBox intent="neutral" surface="base" class="max-w-7xl mx-auto w-full">
      <VStack gap="lg">
        <VBox
          padding="md"
          rounded="lg"
          class="shadow-sm"
        >
          <VProjectToolbar
            v-model="selectorState"
            @create="isEditModalOpen = true"
          />
        </VBox>

        <VBox v-if="isPending" class="max-w-7xl mx-auto w-full px-6 pt-16">
          <VEmptyState
            title="Loading projects"
            description="Your workspaces are on their way."
            icon="FolderPlus"
          />
        </VBox>

        <VBox
          v-else-if="isError && !projects"
          class="max-w-7xl mx-auto w-full px-6 pt-16"
        >
          <VEmptyState
            title="Failed to load projects"
            description="Something went wrong while loading your workspaces."
            icon="FolderPlus"
          >
            <template #actions>
              <VButton
                attention="primary"
                @click="refetch()"
              >
                Retry
              </VButton>
            </template>
          </VEmptyState>
        </VBox>

        <VBox v-else-if="hasProjects" class="max-w-7xl mx-auto w-full px-6">
          <VGrid cols="1 sm:2 lg:3 xl:4" gap="lg">
            <VInteractivePlaceholder
              intent="neutral"
              surface="soft"
              border="dashed"
              label="Start New Project"
              icon-name="Plus"
              class="h-48"
              @click="isEditModalOpen = true"
            />
            <ProjectCard
              v-for="project in filteredProjects"
              :key="project.id"
              :project="project"
              @click="navigateToProject(project)"
            >
              <template #actions>
                <VButton
                  icon-name="Trash"
                  intent="danger"
                  surface="ghost"
                  size="sm"
                  :loading="isDeleting(project.id)"
                  :disabled="isDeleting(project.id)"
                  @click.stop="deleteProject(project.id)"
                />
              </template>
            </ProjectCard>
          </VGrid>

          <VEmptyState
            v-if="filteredProjects.length === 0"
            title="No projects match this filter"
            description="Try a different status filter to see your other workspaces."
            icon="FolderPlus"
          />
        </VBox>

        <VBox
          v-else
          class="max-w-7xl
          mx-auto w-full px-6 pt-16"
        >
          <VEmptyState
            title="No projects yet"
            description="Use the toolbar above to create your first workspace."
            icon="FolderPlus"
          />
        </VBox>
      </VStack>
    </VBox>
  </VBox>

  <VBox tag="main" class="w-full min-h-screen" intent="neutral" surface="soft">
    <ProjectModal
      :is-open="isEditModalOpen"
      :project="localProject"
      :is-new="true"
      @cancel="isEditModalOpen = false"
      @confirm="handleProjectEditting"
    />
  </VBox>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useProjects, useDeleteProject } from '@/composables/useProjects';

// Layout Atoms
import VBox from '@auraflux/design-system/components/atoms/layout/VBox.vue';
import VStack from '@auraflux/design-system/components/atoms/layout/VStack.vue';
import VGrid from '@auraflux/design-system/components/atoms/layout/VGrid.vue';
import VProjectToolbar, {type ProjectSelectorState} from '@auraflux/design-system/components/organisms/navs/VProjectToolbar.vue';
import ProjectCard from '@/components/organisms/projects/ProjectCard.vue';
import VInteractivePlaceholder from '@auraflux/design-system/components/molecules/resources/VInteractivePlaceholder.vue';
import VEmptyState from '@auraflux/design-system/components/molecules/indicators/VEmptyState.vue';
import ProjectModal from '@/components/organisms/projects/ProjectModal.vue';
import VButton from '@auraflux/design-system/components/atoms/buttons/VButton.vue';

import type { Project } from '@/interfaces/project';
import type { ID } from '@auraflux/design-system/interfaces/core';

const router = useRouter();
const { data, isPending, isError, refetch } = useProjects();
const deleteProjectMutation = useDeleteProject();

const localProject = ref<Project>({
  id: '',
  name: '',
  description: '',
  canvasId: '',
  status: 'LOCKED',
  tags: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
});

// --- State Management ---
const isEditModalOpen = ref(false);
const selectorState = ref<ProjectSelectorState>({
  filter: 'LOCKED',
  sorter: 'EDITED'
});

const projects = computed(() => data.value);

const filteredProjects = computed((): Project[] => {
  let list = projects.value ?? [];

  // Filter Logic
  if (selectorState.value.filter !== 'ALL') {
    list = list.filter(p => p.status === selectorState.value.filter);
  }

  // Sort Logic
  return [...list].sort((a, b) => {
    return selectorState.value.sorter === 'EDITED'
      ? new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
});

const hasProjects = computed(() => (projects.value?.length ?? 0) > 0);

const isDeleting = (id: ID) =>
  deleteProjectMutation.isPending.value && deleteProjectMutation.variables.value === id;

// The modal owns the create mutation; confirm only closes and resets the
// form. (Previously this handler fired a second create with a blank
// payload, so one submit produced two POSTs.)
const handleProjectEditting = () => {
  isEditModalOpen.value = false;
  localProject.value = {
    id: '',
    name: '',
    description: '',
    canvasId: '',
    status: 'LOCKED',
    tags: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
};

const deleteProject = async (id: ID) => {
  try {
    await deleteProjectMutation.mutateAsync(id);
  } catch {
    // The global QueryClient policy already surfaced the failure as a
    // toast; the list is unchanged because the mutation did not invalidate.
  }
};

const navigateToProject = (project: Project) => {
  router.push({
    name: 'CanvasPage',
    params: {
      projectId: project.id,
      canvasId: project.canvasId || 'default-canvas'
    },
  });
};
</script>
