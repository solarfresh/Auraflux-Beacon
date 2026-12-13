<template>
  <VBox class="fixed top-4 right-4 z-50 w-80 max-w-[calc(100vw-2rem)]">
    <VStack gap="sm">
      <VAlert
        v-for="toast in toasts"
        :key="toast.id"
        :intent="toast.intent ?? 'info'"
        surface="soft"
      >
        <VTypography size="sm" :intent="toast.intent ?? 'info'" surface="base">
          {{ toast.message }}
        </VTypography>
      </VAlert>
    </VStack>
  </VBox>
</template>

<script setup lang="ts">
/**
 * VToast Component
 * Global toast presentation fixed to the top-right corner.
 * Composed only from atom and molecule components; state and timing
 * are owned by the caller (shared-core toast store).
 */
import VBox from '@auraflux/design-system/components/atoms/layout/VBox.vue';
import VStack from '@auraflux/design-system/components/atoms/layout/VStack.vue';
import VTypography from '@auraflux/design-system/components/atoms/indicators/VTypography.vue';
import VAlert from '@auraflux/design-system/components/molecules/indicators/VAlert.vue';
import type { IntentToken } from '@auraflux/design-system/interfaces/theme';

export interface ToastItem {
  id: number;
  message: string;
  intent?: IntentToken;
}

export interface VToastProps {
  toasts: ToastItem[];
}

defineProps<VToastProps>();
</script>
