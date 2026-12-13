import { setActivePinia, createPinia } from 'pinia';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { useToastStore } from '@auraflux/shared-core/stores/toast';

describe('Toast Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('show adds a toast and returns its id', () => {
    const store = useToastStore();
    const id = store.show('Saved');
    expect(store.toasts).toEqual([{ id, message: 'Saved', intent: 'info' }]);
  });

  it('intent helpers set the matching intent', () => {
    const store = useToastStore();
    store.success('ok');
    store.info('note');
    store.warning('careful');
    store.danger('failed');
    expect(store.toasts.map((toast) => toast.intent)).toEqual([
      'success',
      'info',
      'warning',
      'danger',
    ]);
  });

  it('keeps multiple toasts queued together', () => {
    const store = useToastStore();
    store.show('first');
    store.show('second');
    expect(store.toasts.map((toast) => toast.message)).toEqual(['first', 'second']);
  });

  it('dismiss removes only the matching toast', () => {
    const store = useToastStore();
    const first = store.show('first');
    store.show('second');
    store.dismiss(first);
    expect(store.toasts.map((toast) => toast.message)).toEqual(['second']);
  });

  it('auto-dismisses after 3 seconds, not before', () => {
    const store = useToastStore();
    store.show('Saved');
    vi.advanceTimersByTime(2999);
    expect(store.toasts).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(store.toasts).toHaveLength(0);
  });
});
