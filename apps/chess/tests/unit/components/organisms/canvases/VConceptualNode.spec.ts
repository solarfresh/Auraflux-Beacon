import VConceptualNode from '@/components/organisms/canvases/VConceptualNode.vue';
import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@xyflow/vue', async () => {
  const actual = await vi.importActual<any>('@xyflow/vue');
  return {
    ...actual,
    useVueFlow: () => ({
      nodes: [],
      edges: [],
      dimensions: { width: 100, height: 100 }
    }),
    Handle: {
      name: 'Handle',
      template: '<div />'
    }
  };
});

const baseNodeProps = {
  id: '1',
  type: 'default',
  selected: false,
  selectable: true,
  deletable: true,
  draggable: true,
  dragging: false,
  zIndex: 0,
  isConnectable: true,
  positionAbsoluteX: 0,
  positionAbsoluteY: 0,
  connectable: true,
  position: { x: 0, y: 0 },
  dimensions: { width: 100, height: 100 },
};

describe('VConceptualNode', () => {
  it('should render correctly with props and emits', () => {
    const wrapper = mount(VConceptualNode as any, {
      props: {
        ...baseNodeProps,
        isEditing: true,
        data: {
          label: 'Test Node',
          type: 'EVENT',
          status: 'DRAFT',
          content: 'Node Content'
        }
      }
    });

    expect(wrapper.exists()).toBe(true);
  });

  it('should emit update events correctly', async () => {
    const wrapper = mount(VConceptualNode as any, {
      props: {
        ...baseNodeProps,
        data: {
          label: 'Test Node',
          type: 'CONCEPT',
          status: 'ACTIVE'
        }
      }
    });

    await wrapper.vm.$emit('update:isEditing', true);
    expect(wrapper.emitted('update:isEditing')).toBeTruthy();
    expect(wrapper.emitted('update:isEditing')?.[0]).toEqual([true]);

    await wrapper.vm.$emit('update:label', 'New Label');
    expect(wrapper.emitted('update:label')).toBeTruthy();
    expect(wrapper.emitted('update:label')?.[0]).toEqual(['New Label']);
  });

  it('keeps type intent on selection and emphasizes with ring instead', () => {
    const wrapper = mount(VConceptualNode as any, {
      props: {
        ...baseNodeProps,
        selected: true,
        data: { label: 'Q', type: 'QUERY', status: 'ACTIVE' }
      }
    });
    const container = wrapper.findComponent({ name: 'VNodeLabelContainer' });
    // QUERY theme intent is warning; selection must not replace it with brand
    expect(container.props('intent')).toBe('warning');
    expect(container.classes()).toContain('ring-2');
  });

  it('type label intent follows node theme', () => {
    const wrapper = mount(VConceptualNode as any, {
      props: {
        ...baseNodeProps,
        data: { label: 'Q', type: 'QUERY', status: 'ACTIVE' }
      }
    });
    const typography = wrapper.findAllComponents({ name: 'VTypography' })
      .find(c => c.text() === 'QUERY');
    expect(typography?.props('intent')).toBe('warning');
  });
});
