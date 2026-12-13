import type { Meta, StoryObj } from '@storybook/vue3';
import VToast, { type VToastProps } from '@auraflux/design-system/components/molecules/indicators/VToast.vue';

const meta = {
  title: 'Molecules/Indicators/VToast',
  component: VToast,
  tags: ['autodocs'],
  args: {
    toasts: [
      { id: 1, message: 'Saved successfully.', intent: 'success' },
      { id: 2, message: 'No new nodes were produced.', intent: 'info' },
      { id: 3, message: 'Execution failed. Please try again.', intent: 'danger' },
    ],
  },
} satisfies Meta<VToastProps>;

export default meta;
type Story = StoryObj<typeof VToast>;

export const Default: Story = {};
