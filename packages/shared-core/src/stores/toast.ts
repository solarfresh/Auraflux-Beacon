import { defineStore } from 'pinia';
import type { IntentToken } from '@auraflux/design-system/interfaces/theme';

export type ToastIntent = Extract<IntentToken, 'success' | 'info' | 'warning' | 'danger'>;

export interface Toast {
  id: number;
  message: string;
  intent: ToastIntent;
}

interface ToastState {
  toasts: Toast[];
  nextId: number;
}

export const useToastStore = defineStore('toast', {
  state: (): ToastState => ({
    toasts: [],
    nextId: 1,
  }),

  actions: {
    show(message: string, intent: ToastIntent = 'info', durationMs = 3000): number {
      const id = this.nextId++;
      this.toasts.push({ id, message, intent });
      setTimeout(() => this.dismiss(id), durationMs);
      return id;
    },

    success(message: string): number {
      return this.show(message, 'success');
    },

    info(message: string): number {
      return this.show(message, 'info');
    },

    warning(message: string): number {
      return this.show(message, 'warning');
    },

    danger(message: string): number {
      return this.show(message, 'danger');
    },

    dismiss(id: number): void {
      this.toasts = this.toasts.filter((toast) => toast.id !== id);
    },
  },
});
