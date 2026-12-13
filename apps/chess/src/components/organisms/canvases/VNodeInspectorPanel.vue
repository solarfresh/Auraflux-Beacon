<template>
  <VBox
    :intent="intent"
    :surface="surface"
    :padding="padding"
    :border="border"
    class="flex flex-col gap-4"
  >
    <template v-if="localNode">
      <VBox class="flex flex-col gap-2 pb-3" border="bottom" intent="neutral" surface="soft">
        <VTypography tag="h2" size="lg" weight="bold">{{ localNode.label || 'Untitled' }}</VTypography>
        <VCluster spacing="xs">
          <VBadge size="sm" intent="brand" surface="soft">{{ localNode.type }}</VBadge>
          <VBadge size="sm" intent="neutral" surface="outline">{{ localNode.status }}</VBadge>
        </VCluster>
        <VActionGroup v-if="props.nodeActions && props.nodeActions.length" :actions="props.nodeActions" size="sm" intent="brand" surface="solid" @action="handleAction" />
      </VBox>

      <VBox class="flex flex-col gap-3">
        <VTypography size="xs" weight="bold" intent="neutral" surface="ghost" class="uppercase">Content</VTypography>
        <VFormField label="Node Label" :error="labelError">
          <VInput v-model="localNode.label" @input="validateLabel" />
        </VFormField>
        <VFormField label="Node Type">
          <VSelect v-model="localNode.type">
            <option v-for="t in nodeTypes" :key="t" :value="t">{{ t }}</option>
          </VSelect>
        </VFormField>
        <VFormField label="Content">
          <VTextarea v-model="localNode.content" />
        </VFormField>
        <VFormField v-if="localNode.type === 'RESOURCE'" label="Source Reference">
          <VChip
            v-if="localNode.sourceRef?.label"
            :label="localNode.sourceRef.label"
            :icon-name="localNode.sourceRef.iconName || 'File'"
            removable
            @click="navigateSourceRef"
            @remove="removeSourceRef"
          />
          <VFileUploadBox v-else @change="handleFileUpload" />
        </VFormField>
      </VBox>

      <VBox class="flex flex-col gap-3">
        <VTypography size="xs" weight="bold" intent="neutral" surface="ghost" class="uppercase">Rationale</VTypography>
        <VFormField label="Rationale">
          <VTextarea v-model="localNode.rationale" />
        </VFormField>
      </VBox>

      <VBox class="flex flex-col gap-3">
        <VTypography size="xs" weight="bold" intent="neutral" surface="ghost" class="uppercase">Status</VTypography>
        <VFormField label="Status">
          <VSelect v-model="localNode.status">
            <option v-for="s in entityStatuses" :key="s" :value="s">{{ s }}</option>
          </VSelect>
        </VFormField>
      </VBox>

      <VBox class="pt-3" border="top" intent="neutral" surface="soft">
        <VActionGroup :actions="baseActions" size="sm" @action="handleAction" />
      </VBox>
    </template>
    <VEmptyState v-else title="No Node Selected" description="Select a node to inspect" icon="CursorArrowRays" />
  </VBox>
</template>
    <VEmptyState v-else title="No Node Selected" description="Select a node to inspect" icon="CursorArrowRays" />
  </VBox>
</template>

<script setup lang="ts">
import type { ConceptualNode, NodeType } from '@/interfaces/canvases';
import VBadge from '@auraflux/design-system/components/atoms/indicators/VBadge.vue';
import VTypography from '@auraflux/design-system/components/atoms/indicators/VTypography.vue';
import VInput from '@auraflux/design-system/components/atoms/forms/VInput.vue';
import VSelect from '@auraflux/design-system/components/atoms/forms/VSelect.vue';
import VTextarea from '@auraflux/design-system/components/atoms/forms/VTextarea.vue';
import VBox from '@auraflux/design-system/components/atoms/layout/VBox.vue';
import VCluster from '@auraflux/design-system/components/atoms/layout/VCluster.vue';
import VFormField from '@auraflux/design-system/components/molecules/forms/VFormField.vue';
import VEmptyState from '@auraflux/design-system/components/molecules/indicators/VEmptyState.vue';
import VActionGroup from '@auraflux/design-system/components/organisms/navs/VActionGroup.vue';
import type { EntityStatus } from '@auraflux/design-system/interfaces/core';
import type { ActionDefinition } from '@auraflux/design-system/interfaces/navs';
import type { BorderToken, IntentToken, SpacingToken, SurfaceToken } from '@auraflux/design-system/interfaces/theme';
import VFileUploadBox from '@auraflux/design-system/components/molecules/forms/VFileUploadBox.vue';
import VChip from '@auraflux/design-system/components/molecules/indicators/VChip.vue';
import { computed, ref, watch } from 'vue';

const props = withDefaults(defineProps<{
  node: ConceptualNode | null;
  nodeActions?: ActionDefinition[];
  intent?: IntentToken;
  surface?: SurfaceToken;
  padding?: SpacingToken;
  border?: BorderToken;
}>(), {
  intent: 'neutral',
  surface: 'soft',
  padding: 'md',
  border: 'none',
  nodeActions: () => []
});

const emit = defineEmits<{
  (e: 'update:node', node: ConceptualNode): void;
  (e: 'duplicate:node', node: ConceptualNode): void;
  (e: 'delete:node', id: string): void;
  (e: 'upload:file', files: File[], node: ConceptualNode): void;
  (e: 'delete:file', node: ConceptualNode): void;
  (e: 'navigate:file', fileId: string): void;
}>();

const localNode = ref<ConceptualNode | null>(null);
const labelError = ref<string | null>(null);

const nodeTypes: NodeType[] = [
  'EVENT', 'OUTCOME', 'BOUNDARY', 'ENTITY', 'FOCUS',
  'RESOURCE', 'CONCEPT', 'INSIGHT', 'QUERY', 'NAVIGATION', 'GROUP'
];

const entityStatuses: EntityStatus[] = [
  'DRAFT', 'REVIEW', 'LOCKED', 'ON_HOLD', 'ARCHIVED',
  'PENDING', 'APPROVED', 'REJECTED', 'PUBLISHED', 'ACTIVE',
  'INACTIVE', 'DELETED'
];

watch(() => props.node, (newNode) => {
  localNode.value = newNode ? { ...newNode } : null;
  labelError.value = null;
}, { immediate: true });

const validateLabel = () => {
  if (!localNode.value?.label || localNode.value.label.trim() === '') {
    labelError.value = 'Label is required';
  } else {
    labelError.value = null;
  }
};

const submitUpdate = () => {
  if (localNode.value && !labelError.value) {
    emit('update:node', { ...localNode.value });
  }
};

const duplicateNode = () => {
  if (localNode.value) {
    emit('duplicate:node', { ...localNode.value });
  }
};

const deleteNode = () => {
  if (localNode.value) {
    emit('delete:node', localNode.value.id);
  }
};

const handleFileUpload = (files: File[]) => {
  if (localNode.value && files.length > 0) {
    const file = files[0];
    emit('upload:file', files, { ...localNode.value });
  }
};

const removeSourceRef = () => {
  if (localNode.value) {
    emit('delete:file', { ...localNode.value });
  }
};

const navigateSourceRef = () => {
  if (localNode.value && localNode.value.sourceRef?.id) {
    emit('navigate:file', localNode.value.sourceRef.id);
  }
};

const baseActions = computed<ActionDefinition[]>(() => [
    {
      id: 'update',
      label: 'Update',
      iconName: 'Check',
      tooltip: 'Save node changes',
      disabled: !!labelError.value,
      onClick: submitUpdate
    },
    {
      id: 'duplicate',
      label: 'Dup',
      iconName: 'DocumentDuplicate',
      tooltip: 'Duplicate this node',
      disabled: false,
      onClick: duplicateNode
    },
    {
      id: 'delete',
      label: 'Del',
      iconName: 'Trash',
      tooltip: 'Delete this node',
      disabled: false,
      onClick: deleteNode
    }
  ]);

const handleAction = (actionId: string) => {
  if (actionId === 'update') {
    submitUpdate();
  } else if (actionId === 'duplicate') {
    duplicateNode();
  } else if (actionId === 'delete') {
    deleteNode();
  }
};
</script>
