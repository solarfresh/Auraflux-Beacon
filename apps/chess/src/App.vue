<template>
  <VToast :toasts="toastStore.toasts" />
  <RouterView />
</template>

<script setup lang="ts">
import { useWebSocketConnection } from '@auraflux/shared-core/composables/useWebSocketConnection';
import config from '@auraflux/shared-core/config';
import VToast from '@auraflux/design-system/components/molecules/indicators/VToast.vue';
import { useToastStore } from '@auraflux/shared-core/stores/toast';

const toastStore = useToastStore();

useWebSocketConnection(config.AURAFLUX_CHESS_WS_URL, {
  serviceScope: config.AURAFLUX_CHESS_CLIENT_ID
});
</script>
