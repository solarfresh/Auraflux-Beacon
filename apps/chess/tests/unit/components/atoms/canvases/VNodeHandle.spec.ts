import { describe, it, expect, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import VNodeHandle from '@/components/atoms/canvases/VNodeHandle.vue';

// Mocking @xyflow/vue Handle
vi.mock('@xyflow/vue', () => ({
  Handle: {
    name: 'Handle',
    template: '<div class="mock-handle"></div>'
  }
}));

describe('VNodeHandle', () => {
  it('renders correctly with required props', () => {
    const wrapper = mount(VNodeHandle, {
      props: { id: 'test-handle', position: 'top', type: 'source' }
    });
    expect(wrapper.find('.mock-handle').exists()).toBe(true);
  });
});
