import { defaultStubs, mockConceptualMapContext } from './CanvasPage.setup';

import CanvasPage from '@/components/pages/CanvasPage.vue';
import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';

describe('CanvasPage.connections.spec.ts', () => {
  it('rejects self-loop connections', async () => {
    const wrapper = mount(CanvasPage, {
      global: {
        stubs: defaultStubs,
      },
    });

    const vm = wrapper.vm as any;
    const warnSpy = vi.spyOn(console, 'warn');

    vm.onConnect({ source: '1', target: '1' });

    expect(warnSpy).toHaveBeenCalledWith('Reject self-loop connection');
    expect(mockConceptualMapContext.addEdge).not.toHaveBeenCalled();

    warnSpy.mockRestore();
  });

  it('rejects self-loop edge updates', async () => {
    const wrapper = mount(CanvasPage, {
      global: {
        stubs: defaultStubs,
      },
    });

    const vm = wrapper.vm as any;
    const warnSpy = vi.spyOn(console, 'warn');

    vm.onEdgeUpdate({ id: 'edge-1' }, { source: '1', target: '1' });

    expect(warnSpy).toHaveBeenCalledWith('Reject self-loop connection');
    warnSpy.mockRestore();
  });
});
