import VTextarea from '@auraflux/design-system/components/atoms/forms/VTextarea.vue';
import { flushPromises, mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';

describe('VTextarea', () => {
  it('does not auto-grow by default', () => {
    const wrapper = mount(VTextarea, {
      props: { modelValue: 'hello' },
    });
    const textarea = wrapper.find('textarea');
    expect(textarea.classes()).toContain('resize-y');
    expect(textarea.classes()).not.toContain('overflow-hidden');
    expect((textarea.element as HTMLTextAreaElement).style.height).toBe('');
  });

  it('auto-grow sets height from scrollHeight and disables manual resize', async () => {
    const wrapper = mount(VTextarea, {
      props: { modelValue: 'line one\nline two', autoGrow: true },
    });
    const textarea = wrapper.find('textarea');
    const el = textarea.element as HTMLTextAreaElement;
    Object.defineProperty(el, 'scrollHeight', { value: 96, configurable: true });

    await textarea.trigger('input');

    expect(el.style.height).toBe('96px');
    expect(textarea.classes()).toContain('overflow-hidden');
    expect(textarea.classes()).toContain('resize-none');
    expect(wrapper.emitted('update:modelValue')).toBeTruthy();
  });

  it('auto-grow readjusts when modelValue changes externally', async () => {
    const wrapper = mount(VTextarea, {
      props: { modelValue: 'short', autoGrow: true },
    });
    const el = wrapper.find('textarea').element as HTMLTextAreaElement;
    Object.defineProperty(el, 'scrollHeight', { value: 144, configurable: true });

    await wrapper.setProps({ modelValue: 'much\nlonger\ncontent\nhere' });
    await flushPromises();

    expect(el.style.height).toBe('144px');
  });
});
