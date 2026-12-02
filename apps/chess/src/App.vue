<template>
  <RouterView />
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { useWebSocketConnection } from '@auraflux/shared-core/composables/useWebSocketConnection';
import config from '@auraflux/shared-core/config';
import { useProjectStore } from '@/stores/project';

const projectStore = useProjectStore();

useWebSocketConnection(config.AURAFLUX_CHESS_WS_URL, {
  serviceScope: config.AURAFLUX_CHESS_CLIENT_ID
});

onMounted(() => {
  projectStore.fetchProjects();
});
</script>
