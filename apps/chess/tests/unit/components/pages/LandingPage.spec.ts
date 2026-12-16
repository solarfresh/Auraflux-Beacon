import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import LandingPage from '@/components/pages/LandingPage.vue';

const loginUser = vi.fn();
const routerPush = vi.fn();

vi.mock('@auraflux/shared-core/stores/auth', () => ({
  useAuthStore: () => ({ loginUser }),
}));

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: routerPush }),
}));

const stubs = {
  VBox: { template: '<div><slot /></div>' },
  VStack: { template: '<div><slot /></div>' },
  VCluster: { template: '<div><slot /></div>' },
  VTypography: { template: '<span><slot /></span>' },
  VIcon: { template: '<span></span>' },
  VAlert: { template: '<div role="alert"><slot /></div>' },
  VForm: {
    template: '<form @submit.prevent="$emit(\'submit\')"><slot /></form>',
    emits: ['submit'],
  },
  VFormField: {
    template: '<div><slot :id="label" /></div>',
    props: ['label'],
  },
  VInput: {
    template:
      '<input :id="id" :type="type" :value="modelValue" :disabled="disabled" @input="$emit(\'update:modelValue\', $event.target.value)" />',
    props: ['id', 'type', 'modelValue', 'disabled'],
    emits: ['update:modelValue'],
  },
  VButton: {
    template:
      '<button :type="type" :disabled="disabled || loading"><slot /></button>',
    props: ['type', 'disabled', 'loading'],
  },
};

async function mountAndFill() {
  const wrapper = mount(LandingPage, { global: { stubs } });
  const inputs = wrapper.findAll('input');
  await inputs[0].setValue('alice');
  await inputs[1].setValue('secret');
  return wrapper;
}

describe('LandingPage.spec.ts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('redirects to /projects/ after a successful login', async () => {
    loginUser.mockResolvedValue(true);
    const wrapper = await mountAndFill();

    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(loginUser).toHaveBeenCalledWith('alice', 'secret');
    expect(routerPush).toHaveBeenCalledWith('/projects/');
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
  });

  it('shows an error and does not redirect after a failed login', async () => {
    loginUser.mockResolvedValue(false);
    const wrapper = await mountAndFill();

    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(routerPush).not.toHaveBeenCalled();
    expect(wrapper.find('[role="alert"]').text()).toContain(
      'Invalid username or password.'
    );
  });

  it('locks the form while submitting and ignores repeat submits', async () => {
    let resolveLogin: (value: boolean) => void = () => {};
    loginUser.mockImplementation(
      () => new Promise<boolean>((resolve) => { resolveLogin = resolve; })
    );
    const wrapper = await mountAndFill();

    await wrapper.find('form').trigger('submit');
    await wrapper.find('form').trigger('submit');

    expect(loginUser).toHaveBeenCalledTimes(1);
    expect(wrapper.find('button').attributes('disabled')).toBeDefined();
    for (const input of wrapper.findAll('input')) {
      expect(input.attributes('disabled')).toBeDefined();
    }

    resolveLogin(true);
    await flushPromises();
    expect(routerPush).toHaveBeenCalledWith('/projects/');
  });
});
