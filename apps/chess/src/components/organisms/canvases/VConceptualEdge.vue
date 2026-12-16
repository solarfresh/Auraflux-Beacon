<template>
  <BaseEdge
    :id="props.id"
    :path="edgePath"
    :style="edgeStyle"
    :marker-end="props.markerEnd"
  />
  <EdgeLabelRenderer>
    <VBox
      v-if="edgeType || props.label"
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
          <VCluster gap="xs" align="center">
            <VBadge v-if="edgeType" size="xs" class="gap-1">
              <VIcon v-if="typeIcon" :name="typeIcon" size="xs" />
              {{ edgeType }}
            </VBadge>
            <VTypography v-if="props.label" size="xs">
              {{ props.label }}
            </VTypography>
          </VCluster>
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
        <VCluster gap="xs" align="center">
          <VBadge v-if="edgeType" size="xs" class="gap-1">
            <VIcon v-if="typeIcon" :name="typeIcon" size="xs" />
            {{ edgeType }}
          </VBadge>
          <VTypography v-if="props.label" size="xs">
            {{ props.label }}
          </VTypography>
        </VCluster>
      </VBox>
    </VBox>
  </EdgeLabelRenderer>
</template>

<script setup lang="ts">
import type { ConceptualEdge } from '@/interfaces/canvases';
import VBadge from '@auraflux/design-system/components/atoms/indicators/VBadge.vue';
import VIcon from '@auraflux/design-system/components/atoms/indicators/VIcon.vue';
import VTypography from '@auraflux/design-system/components/atoms/indicators/VTypography.vue';
import VBox from '@auraflux/design-system/components/atoms/layout/VBox.vue';
import VCluster from '@auraflux/design-system/components/atoms/layout/VCluster.vue';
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

// Icon plus text badge: the icon gives a shape anchor for scanning,
// the text keeps the type readable without learning the mapping.
// Unknown types fall back to a text-only badge.
//
// Deliberately not the VChip molecule (icon plus text): VChip size and
// padding can shrink to xs, but its VBox-plus-typography structure has
// a larger minimum font size than the xs badge, and edge labels need
// the smallest possible footprint, so the badge is assembled from
// VIcon plus VBadge atoms. If node types later need icon plus text as
// well, re-evaluate extracting a shared molecule then.
const TYPE_ICONS: Record<string, string> = {
  REF: 'Link',
  TRIGGERS: 'Bolt',
  CONSTRAINS: 'LockClosed',
};

const edgeType = computed(() => props.data?.type || '');
const typeIcon = computed(() => TYPE_ICONS[edgeType.value]);

const edgeStyle = computed(() => ({
  stroke: props.selected ? '#6366f1' : '#94a3b8',
  strokeWidth: props.selected ? 3 : 2,
}));
</script>
