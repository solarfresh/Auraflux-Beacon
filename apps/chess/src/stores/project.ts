import { apiService } from '@/api/apiService';
import type { Project } from '@/interfaces/project';
import type { ID } from '@auraflux/design-system/interfaces/core';
import { defineStore } from 'pinia';
import { useToastStore } from '@auraflux/shared-core/stores/toast';

interface ProjectState {
  projects: Project[];
  currentProjectId: ID | null;
  isLoading: boolean;
};

export const useProjectStore = defineStore('project', {
  state: (): ProjectState => ({
    projects: [],
    currentProjectId: null,
    isLoading: false
  }),

  getters: {
    projectMap: (state) => {
      const map = new Map<string, Project>()
      for (const project of state.projects) {
        map.set(project.id, project);
      }

      return map;
    }
  },

  actions: {
    async createProject(payload: Partial<Project>): Promise<void> {
      this.isLoading = true

      try {
        const response = await apiService.projects.create(payload);
        if (response.data) {
          this.projects.unshift(response.data)
        }
      } catch (err: any) {
        console.error(err)
        useToastStore().danger('Failed to create project. Please try again.')
        throw err
      } finally {
        this.isLoading = false
      }
    },

    async fetchProjects(tag?: string): Promise<void> {
      this.isLoading = true

      try {
        const response = await apiService.projects.get(tag);
        if (response.data) {
          this.projects = response.data;
        }
      } catch (err: any) {
        console.error(err)
        useToastStore().danger('Failed to load projects. Please try again.')
      } finally {
        this.isLoading = false
      }
    },

    async setCurrentProjectId(projectId: ID | null): Promise<void> {
      this.currentProjectId = projectId;
    },

    async deleteProject(projectId: ID): Promise<void> {
      this.isLoading = true;
      try {
        await apiService.projects.delete(projectId);
        this.projects = this.projects.filter(p => p.id !== projectId);
        if (this.currentProjectId === projectId) {
          this.currentProjectId = null;
        }
      } catch (error: any) {
        console.error(error);
        useToastStore().danger('Failed to delete project. Please try again.');
        throw error;
      } finally {
        this.isLoading = false;
      }
    },
  }
})
