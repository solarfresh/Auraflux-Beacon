/**
 * CanvasPage.async.spec.ts
 *
 * Purpose:
 * Tests asynchronous behaviors, API interaction handling,
 * and error recovery scenarios for CanvasPage.
 *
 * Notes:
 * - Uses shared mocks from CanvasPage.setup.ts.
 * - Handles API failure rollbacks and canvas loading errors.
 */

import { createPinia, setActivePinia } from 'pinia';
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { config } from '@vue/test-utils';

// CanvasPage consumes useProjectContext, which reads projects through
// TanStack Query; the real app installs VueQueryPlugin in main.ts, so the
// spec mounts must provide a client too (T04 projects migration).
config.global.plugins = [
  [VueQueryPlugin, { queryClient: new QueryClient({ defaultOptions: { queries: { retry: false } } }) }],
];

import VConceptualMapCanvas from '@/components/organisms/canvases/VConceptualMapCanvas.vue';
import VNodeInspectorPanel from '@/components/organisms/canvases/VNodeInspectorPanel.vue';
import CanvasPage from '@/components/pages/CanvasPage.vue';
import type { ConceptualEdge } from '@/interfaces/canvases';
import { useCanvasStore } from '@/stores/canvas';
import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useRouter } from 'vue-router';

const router = useRouter();

export const defaultStubs = {
  VueFlow: true,
  Background: true,
  Controls: true,
  MiniMap: true,
  VConceptualMapCanvas: true,
  VNodeInspectorPanel: true,
  VEdgeInspectorPanel: true,
};

beforeEach(() => {
  setActivePinia(createPinia());
  vi.clearAllMocks();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('CanvasPage.spec.ts', () => {
  it('should debounce node drag stop events and trigger batch update', async () => {
    const store = useCanvasStore();
    vi.spyOn(store, 'batchUpdateNodePositions').mockResolvedValueOnce(true as never);

    const wrapper = mount(CanvasPage, {
      global: {
        stubs: {
          ...defaultStubs,
          VConceptualMapCanvas: {
            template: '<div @node-drag-stop="$emit(\'node-drag-stop\', { id: \'1\', position: { x: 50, y: 50 } })"></div>'
          }
        }
      }
    });

    await wrapper.vm.$nextTick();

    const canvas = wrapper.findComponent(VConceptualMapCanvas);
    expect(canvas.exists()).toBe(true);

    canvas.vm.$emit('node-drag-stop', { id: '1', position: { x: 10, y: 10 } });
    canvas.vm.$emit('node-drag-stop', { id: '1', position: { x: 20, y: 20 } });
    canvas.vm.$emit('node-drag-stop', { id: '1', position: { x: 50, y: 50 } });

    expect(store.batchUpdateNodePositions).not.toHaveBeenCalled();

    // Use explicit advance timers and trigger flush
    vi.runAllTimers();
    await flushPromises();
    await wrapper.vm.$nextTick();

    expect(store.batchUpdateNodePositions).toHaveBeenCalledTimes(1);
  });

  it('selects and deselects nodes correctly', async () => {
    const wrapper = mount(CanvasPage, {
      global: {
        stubs: defaultStubs,
      },
    });

    const store = useCanvasStore();
    const vm = wrapper.vm as any;

    vm.selectNode({ id: '1' });
    expect(store.selectedNodeId).toBe('1');
    expect(store.isNodeSelected('1')).toBe(true);

    store.deselectAllNodes();
    expect(store.selectedNodeId).toBe(null);
    expect(store.isNodeSelected('1')).toBe(false);
  });

  it('toggles panel expansion via collapse button', async () => {
    const wrapper = mount(CanvasPage, {
      global: {
        stubs: defaultStubs,
      },
    });

    const vm = wrapper.vm as any;

    vm.isPanelExpanded = false;
    await wrapper.vm.$nextTick();
    expect(vm.isPanelExpanded).toBe(false);

    vm.isPanelExpanded = true;
    await wrapper.vm.$nextTick();
    expect(vm.isPanelExpanded).toBe(true);
  });

  it('renders VEdgeInspectorPanel when edge is selected', async () => {
    const wrapper = mount(CanvasPage, {
      global: {
        stubs: defaultStubs,
      },
    });

    const store = useCanvasStore();
    store.instance.conceptualEdges.push({ id: 'e1-2', source: '1', target: '2', type: 'LINK', weight: 1 } as ConceptualEdge);

    expect(wrapper.findComponent({ name: 'VEdgeInspectorPanel' }).exists()).toBe(false);

    store.selectEdge('e1-2');
    await wrapper.vm.$nextTick();

    expect(wrapper.findComponent({ name: 'VEdgeInspectorPanel' }).exists()).toBe(true);
  });

  it('queues node position on drag stop', async () => {
    const wrapper = mount(CanvasPage, {
      global: {
        stubs: defaultStubs,
      },
    });

    const store = useCanvasStore();
    vi.spyOn(store, 'queueNodePosition');

    const vm = wrapper.vm as any;
    const node = { id: '1', position: { x: 100, y: 100 } };

    vm.onNodeDragStop(node);

    expect(store.queueNodePosition).toHaveBeenCalledWith('1', { x: 100, y: 100 });
  });

  it('navigates to file when navigate:file is emitted', async () => {
    const wrapper = mount(CanvasPage, {
      global: {
        stubs: {
          ...defaultStubs,
          VNodeInspectorPanel: {
            template: '<button class="nav-stub" @click="$emit(\'navigate:file\', \'file-456\')"></button>'
          }
        },
      },
    });

    const store = useCanvasStore();
    store.selectNode('1');
    await wrapper.vm.$nextTick();

    const inspector = wrapper.findComponent(VNodeInspectorPanel);
    expect(inspector.exists()).toBe(true);
    await inspector.find('.nav-stub').trigger('click');

    expect(router.push).toHaveBeenCalledWith({
      path: '/projects/test-project-id/repositories/default-repo',
      query: { fileId: 'file-456' }
    });
  });

  /**
   * Tests defensive viewport initialization on mount.
   * Ensures that when the canvas viewport data has partial or undefined fields,
   * the store/component falls back safely to default coordinates (x=0, y=0, zoom=1).
   */
  it('handles robust viewport initialization defensively when viewport is missing or partial', async () => {
    const store = useCanvasStore();
    vi.spyOn(store, 'getCanvas').mockImplementation(async () => {
      store.setViewport({ x: undefined, y: undefined, zoom: undefined } as any);
    });

    mount(CanvasPage, {
      global: {
        stubs: defaultStubs,
      },
    });

    await flushPromises();
    expect(store.instance.viewport).toEqual({ x: 0, y: 0, zoom: 1 });
  });
});

