<template>
  <BaseEdge
    :id="props.id"
    :path="edgePath"
    :style="edgeStyle"
    :marker-end="props.markerEnd"
  />
  <EdgeLabelRenderer>
    <VBox
      v-if="labelText"
      tag="div"
      padding="none"
      border="none"
      background="transparent"
      class="absolute pointer-events-auto"
      :style="{ transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)` }"
    >
      <VTooltip v-if="props.data?.rationale" :content="props.data.rationale" position="top-center">
        <VBox
          tag="div"
          padding="xs"
          rounded="md"
          border="all"
          intent="neutral"
          surface="solid"
          class="shadow-xs font-mono"
        >
          <VTypography size="xs">
            {{ labelText }}
          </VTypography>
        </VBox>
      </VTooltip>
      <VBox
        v-else
        tag="div"
        padding="xs"
        rounded="md"
        border="all"
        intent="neutral"
        surface="solid"
        class="shadow-xs font-mono"
      >
        <VTypography size="xs">
          {{ labelText }}
        </VTypography>
      </VBox>
    </VBox>
  </EdgeLabelRenderer>
</template>

<script setup lang="ts">
import type { ConceptualEdge } from '@/interfaces/canvases';
import VTypography from '@auraflux/design-system/components/atoms/indicators/VTypography.vue';
import VBox from '@auraflux/design-system/components/atoms/layout/VBox.vue';
import VTooltip from '@auraflux/design-system/components/molecules/indicators/VTooltip.vue';
import { BaseEdge, EdgeLabelRenderer, getBezierPath, type EdgeProps } from '@xyflow/vue';
import { computed } from 'vue';

const props = defineProps<EdgeProps<ConceptualEdge>>();

const pathData = computed(() => {
  return getBezierPath({
    sourceX: props.sourceX,
    sourceY: props.sourceY,
    sourcePosition: props.sourcePosition,
    targetX: props.targetX,
    targetY: props.targetY,
    targetPosition: props.targetPosition,
  });
});

const edgePath = computed(() => pathData.value[0]);
const labelX = computed(() => pathData.value[1]);
const labelY = computed(() => pathData.value[2]);

// Type first, then label: the relationship kind stays readable even
// when the edge carries a human label.
const labelText = computed(() => {
  const type = props.data?.type;
  const label = props.label;
  if (type && label) return `${type} · ${label}`;
  return type || label || '';
});

const edgeStyle = computed(() => ({
  stroke: props.selected ? '#6366f1' : '#94a3b8',
  strokeWidth: props.selected ? 3 : 2,
}));
</script>
