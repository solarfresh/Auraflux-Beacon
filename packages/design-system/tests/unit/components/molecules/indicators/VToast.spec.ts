import { mount } from '@vue/test-utils';
import { describe, it, expect } from 'vitest';
import VToast from '@auraflux/design-system/components/molecules/indicators/VToast.vue';
import VAlert from '@auraflux/design-system/components/molecules/indicators/VAlert.vue';

describe('VToast', () => {
  it('renders each toast message', () => {
    const wrapper = mount(VToast, {
      props: {
        toasts: [
          { id: 1, message: 'Saved successfully.', intent: 'success' as const },
          { id: 2, message: 'Execution failed.', intent: 'danger' as const },
        ],
      },
    });
    expect(wrapper.text()).toContain('Saved successfully.');
    expect(wrapper.text()).toContain('Execution failed.');
    expect(wrapper.findAllComponents(VAlert)).toHaveLength(2);
  });

  it('renders no alert for an empty list', () => {
    const wrapper = mount(VToast, { props: { toasts: [] } });
    expect(wrapper.findAllComponents(VAlert)).toHaveLength(0);
  });

  it('defaults intent to info when not provided', () => {
    const wrapper = mount(VToast, {
      props: { toasts: [{ id: 1, message: 'Note' }] },
    });
    expect(wrapper.findComponent(VAlert).props('intent')).toBe('info');
  });
});
