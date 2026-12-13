<template>
  <VToast :toasts="toastStore.toasts" />
  <RouterView />
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { useWebSocketConnection } from '@auraflux/shared-core/composables/useWebSocketConnection';
import config from '@auraflux/shared-core/config';
import { useProjectStore } from '@/stores/project';
import VToast from '@auraflux/design-system/components/molecules/indicators/VToast.vue';
import { useToastStore } from '@auraflux/shared-core/stores/toast';

const projectStore = useProjectStore();
const toastStore = useToastStore();

useWebSocketConnection(config.AURAFLUX_CHESS_WS_URL, {
  serviceScope: config.AURAFLUX_CHESS_CLIENT_ID
});

onMounted(() => {
  projectStore.fetchProjects();
});
</script>
