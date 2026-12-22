import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';

import type {
  ModelOption,
  ModelProvider,
  ModelProviderForm,
  ProviderOption,
} from '@auraflux/design-system/interfaces/agents';
import type { ID } from '@auraflux/design-system/interfaces/core';
import { apiService } from '@auraflux/shared-core/api/apiService';

/**
 * Model providers are server state owned by the TanStack Query cache.
 * The host app must install VueQueryPlugin (chess does in T02); this
 * composable never creates a second QueryClient. Saving invalidates the
 * single providers query so every observer refetches instead of reading
 * a stale local copy.
 */
export const PROVIDERS_QUERY_KEY = ['providers'] as const;

export function useProvidersQuery() {
  return useQuery({
    queryKey: PROVIDERS_QUERY_KEY,
    queryFn: async ({ signal }) => {
      const response = await apiService.auth.agents.models.get(signal);
      return response.data;
    },
    meta: { toastCode: 'providers.load_failed' },
  });
}

export function useSaveProviderMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: ModelProviderForm) => {
      const response = await apiService.auth.agents.models.create(payload);
      return response.data;
    },
    meta: { toastCode: 'providers.save_failed' },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PROVIDERS_QUERY_KEY }),
  });
}

/** General dropdown options for all providers. */
export function toProviderOptions(
  providers: readonly ModelProvider[] | null | undefined,
): ProviderOption[] {
  return (providers ?? []).map((provider) => ({
    label: provider.name,
    value: provider.id,
  }));
}

/** Supported model options for a specific provider ID. */
export function toModelOptions(
  providers: readonly ModelProvider[] | null | undefined,
  providerId: ID | null | undefined,
): ModelOption[] {
  if (!providerId) return [];

  const provider = (providers ?? []).find((candidate) => candidate.id === providerId);
  if (!provider) return [{ label: 'Select Model...', value: '', name: '', providerId: '' }];

  return provider.supportedFamilies.map((family) => ({
    label: family.displayName,
    value: family.id,
    name: family.name,
    providerId: provider.id,
  }));
}
