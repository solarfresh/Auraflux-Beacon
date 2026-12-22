import { computed, ref } from 'vue';

import type { ModelProvider, ModelProviderForm } from '@auraflux/design-system/interfaces/agents';
import type { ID } from '@auraflux/design-system/interfaces/core';
import {
  useProvidersQuery,
  useSaveProviderMutation,
} from '@auraflux/shared-core/composables/useProviders';

export interface ModelProviderManagerOptions {
  serverScope?: ID;
}

/**
 * Provider list state comes from the TanStack Query cache; only modal
 * state is local. Saving invalidates the providers query (see
 * useSaveProviderMutation), so this manager and agent bench always read
 * the same list instead of diverging copies.
 */
export function useModelProviderManager() {
  const providersQuery = useProvidersQuery();
  const saveProvider = useSaveProviderMutation();

  const selectedProvider = ref<ModelProvider | null>(null);
  const isModalOpen = ref(false);
  const isNew = ref(true);

  const providers = computed<ModelProvider[]>(() => providersQuery.data.value ?? []);

  const openCreateModal = () => {
    selectedProvider.value = null;
    isNew.value = true;
    isModalOpen.value = true;
  };

  const openEditModal = (providerId: ID) => {
    const target = providers.value.find((provider) => provider.id === providerId);
    if (target) {
      selectedProvider.value = { ...target };
      isNew.value = false;
      isModalOpen.value = true;
    }
  };

  const closeModal = () => {
    isModalOpen.value = false;
    selectedProvider.value = null;
  };

  const handleSave = async (providerData: ModelProviderForm) => {
    try {
      await saveProvider.mutateAsync({ ...providerData });
      closeModal();
    } catch {
      // The global toast policy already reports the failure through the
      // toast table, and the modal stays open so the user can correct and
      // retry. The mutation itself still rejects; this UI layer
      // deliberately does not rethrow into the view emit chain.
    }
  };

  return {
    providers,
    selectedProvider,
    isModalOpen,
    isNew,
    isPending: providersQuery.isPending,
    isFetching: providersQuery.isFetching,
    isSaving: saveProvider.isPending,
    refetch: providersQuery.refetch,
    openCreateModal,
    openEditModal,
    closeModal,
    handleSave,
  };
}
