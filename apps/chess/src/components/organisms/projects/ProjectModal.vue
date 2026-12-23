<template>
  <VModal
    :is-open="isOpen"
    title="Create New Project"
    size="md"
    @close="handleClose"
  >
    <VForm @submit="submitForm">
      <VStack gap="md">
        <!-- Project Name -->
        <VFormField
          label="Project Name"
          :required="true"
          :error="errors.name"
        >
          <template #default="{ id }">
            <VInput
              :id="id"
              v-model="localProject.name"
              placeholder="e.g., Annual Budget Planning, Website Migration, Research Initiative"
              :disabled="isSubmitting"
            />
          </template>
        </VFormField>

        <!-- Project Description -->
        <VFormField
          label="Description"
          description="Provide a brief overview of your research goals."
        >
          <template #default="{ id }">
            <VTextarea
              :id="id"
              v-model="localProject.description"
              placeholder="What are you trying to find out?"
              :disabled="isSubmitting"
            />
          </template>
        </VFormField>
        <VFormField
          label="Tags"
          description="Enter tags separated by commas (e.g., research, ai, quantum)"
        >
          <template #default="{ id }">
            <VTagInput
              intent="brand"
              surface="soft"
              padding="xs"
              :id="id"
              v-model="localProject.tags"
              placeholder="Press Enter to add a tag (e.g., Strategy, Migration, Research)"
              :disabled="isSubmitting"
            />
          </template>
        </VFormField>
      </VStack>
    </VForm>

    <template #footer>
      <VButton
        :disabled="isSubmitting"
        @click="handleClose"
      >
        Cancel
      </VButton>
      <VButton
        attention="primary"
        :loading="isSubmitting"
        @click="submitForm"
      >
        Create Project
      </VButton>
    </template>
  </VModal>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue';
import { useCreateProject } from '@/composables/useProjects';

// Components
import VModal from '@auraflux/design-system/components/molecules/indicators/VModal.vue';
import VForm from '@auraflux/design-system/components/molecules/forms/VForm.vue';
import VFormField from '@auraflux/design-system/components/molecules/forms/VFormField.vue';
import VInput from '@auraflux/design-system/components/atoms/forms/VInput.vue';
import VTextarea from '@auraflux/design-system/components/atoms/forms/VTextarea.vue';
import VButton from '@auraflux/design-system/components/atoms/buttons/VButton.vue';
import VStack from '@auraflux/design-system/components/atoms/layout/VStack.vue';
import VTagInput from '@auraflux/design-system/components/molecules/forms/VTagInput.vue';

import type { Project } from '@/interfaces/project';

const props = defineProps<{ project: Project; isNew?: boolean; isOpen: boolean }>();
const emit = defineEmits(['confirm', 'cancel']);

const createProject = useCreateProject();
const isSubmitting = computed(() => createProject.isPending.value);

const localProject = ref({ ...props.project });

const errors = reactive({
  name: ''
});

const handleClose = () => {
  localProject.value.name = '';
  localProject.value.description = '';
  localProject.value.tags = [];
  errors.name = '';
  emit('cancel');
};

const submitForm = async () => {
  if (!localProject.value.name.trim()) {
    errors.name = 'Project name is required';
    return;
  }

  errors.name = '';

  try {
    if (props.isNew) {
      await createProject.mutateAsync(localProject.value);
    }

    emit('confirm');
    handleClose();
  } catch {
    // The global QueryClient policy already surfaced the failure as a
    // toast; keep the modal open with the entered values so the user can
    // fix or retry instead of losing the form.
  }
};
</script>