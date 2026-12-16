import VConceptualEdge from '@/components/organisms/canvases/VConceptualEdge.vue';
import { Position } from '@xyflow/vue';
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';

const mountEdge = (overrides: Record<string, any> = {}) =>
  mount(VConceptualEdge as any, {
    props: {
      id: 'e1',
      source: '1',
      target: '2',
      type: 'default',
      markerStart: '',
      markerEnd: '',
      sourceX: 0,
      sourceY: 0,
      targetX: 100,
      targetY: 100,
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
      selected: false,
      data: {
        type: 'REF',
        status: 'DRAFT',
        weight: 1,
        evidence: 'Evidence text',
      },
      ...overrides,
    },
    global: {
      stubs: {
        BaseEdge: true,
        EdgeLabelRenderer: { template: '<div><slot /></div>' },
        VBox: { template: '<div><slot /></div>' },
        VCluster: { template: '<div><slot /></div>' },
        VBadge: { template: '<span class="v-badge-stub"><slot /></span>' },
        VIcon: { props: ['name'], template: '<i class="v-icon-stub" :data-name="name" />' },
        VTypography: { template: '<span><slot /></span>' },
        VTooltip: {
          props: ['content'],
          template: '<div class="v-tooltip-stub" :data-content="content"><slot /></div>',
        },
      },
    },
  });

describe('VConceptualEdge', () => {
  it('should render correctly when selected is false', () => {
    expect(mountEdge().exists()).toBe(true);
  });

  it('should render correctly when selected is true', () => {
    expect(mountEdge({ selected: true }).exists()).toBe(true);
  });

  it('shows type before label when both are present', () => {
    const wrapper = mountEdge({ label: 'supports' });
    expect(wrapper.find('.v-badge-stub').text()).toContain('REF');
    expect(wrapper.text()).toContain('supports');
  });

  it('shows rationale in a tooltip on hover', () => {
    const wrapper = mountEdge({
      label: 'supports',
      data: { type: 'REF', weight: 1, rationale: 'Because the evidence cites it' },
    });
    const tooltip = wrapper.find('.v-tooltip-stub');
    expect(tooltip.exists()).toBe(true);
    expect(tooltip.attributes('data-content')).toBe('Because the evidence cites it');
    expect(tooltip.text()).toContain('REF');
    expect(tooltip.text()).toContain('supports');
  });

  it('renders no tooltip without rationale', () => {
    const wrapper = mountEdge({ label: 'supports' });
    expect(wrapper.find('.v-tooltip-stub').exists()).toBe(false);
    expect(wrapper.find('.v-badge-stub').text()).toContain('REF');
    expect(wrapper.text()).toContain('supports');
  });

  it.each([
    ['REF', 'Link'],
    ['TRIGGERS', 'Bolt'],
    ['CONSTRAINS', 'LockClosed'],
  ])('shows %s with the %s icon in the badge', (type, icon) => {
    const wrapper = mountEdge({ data: { type, weight: 1 } });
    expect(wrapper.find('.v-icon-stub').attributes('data-name')).toBe(icon);
    expect(wrapper.find('.v-badge-stub').text()).toContain(type);
  });

  it('shows a text-only badge for unknown types', () => {
    const wrapper = mountEdge({ data: { type: 'LINK', weight: 1 } });
    expect(wrapper.find('.v-icon-stub').exists()).toBe(false);
    expect(wrapper.find('.v-badge-stub').text()).toContain('LINK');
  });
});
