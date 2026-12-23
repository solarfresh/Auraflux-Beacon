import { useMutation, useQuery, useQueryClient, queryOptions } from '@tanstack/vue-query';
import { computed, toValue, type MaybeRefOrGetter } from 'vue';

import { apiService } from '@/api/apiService';
import type { Project } from '@/interfaces/project';
import type { ID } from '@auraflux/design-system/interfaces/core';

/**
 * Projects are server state owned by the TanStack Query cache (pilot
 * pattern, same as providers in shared-core). The project Pinia store is
 * gone: every observer shares one cached list per tag, saves/deletes
 * invalidate the whole `['projects']` prefix because a project's tags
 * decide which filtered lists it belongs to, and no caller keeps a local
 * copy to update by hand.
 */
export const PROJECTS_QUERY_KEY = ['projects'] as const;

export function projectsQueryKey(tag?: string | null) {
  return [...PROJECTS_QUERY_KEY, tag || null] as const;
}

export function projectsQueryOptions(tag?: string | null) {
  return queryOptions({
    queryKey: projectsQueryKey(tag),
    queryFn: async ({ signal }) => {
      const response = await apiService.projects.get(tag || undefined, signal);
      return response.data;
    },
    meta: { toastCode: 'projects.load_failed' },
  });
}

export function useProjects(tag?: MaybeRefOrGetter<string | null | undefined>) {
  return useQuery(computed(() => projectsQueryOptions(toValue(tag))));
}

export function useCreateProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Partial<Project>) => {
      const response = await apiService.projects.create(payload);
      return response.data;
    },
    meta: { toastCode: 'projects.create_failed' },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY }),
  });
}

export function useDeleteProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (projectId: ID) => {
      await apiService.projects.delete(projectId);
    },
    meta: { toastCode: 'projects.delete_failed' },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY }),
  });
}
