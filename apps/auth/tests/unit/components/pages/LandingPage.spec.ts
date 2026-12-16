import { flushPromises, mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';

import LandingPage from '@/components/pages/LandingPage.vue';

const { loginUser, goHome } = vi.hoisted(() => ({
  loginUser: vi.fn(),
  goHome: vi.fn(),
}));

vi.mock('@auraflux/shared-core/stores/auth', () => ({
  useAuthStore: () => ({ loginUser }),
}));

vi.mock('@/utils/navigation', () => ({ goHome }));

function mountPage() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: LandingPage }],
  });
  return mount(LandingPage, { global: { plugins: [router] } });
}

async function fillAndSubmit(wrapper: ReturnType<typeof mountPage>) {
  await wrapper.get('#username').setValue('huang');
  await wrapper.get('#password').setValue('secret');
  await wrapper.get('form').trigger('submit');
}

describe('LandingPage login form', () => {
  beforeEach(() => {
    loginUser.mockReset();
    goHome.mockClear();
  });

  it('redirects to HOME after a successful login', async () => {
    loginUser.mockResolvedValue(true);
    const wrapper = mountPage();

    await fillAndSubmit(wrapper);
    await flushPromises();

    expect(loginUser).toHaveBeenCalledWith('huang', 'secret');
    expect(goHome).toHaveBeenCalledTimes(1);
  });

  it('shows the error and stays when login fails', async () => {
    loginUser.mockRejectedValue(new Error('Invalid username or password.'));
    const wrapper = mountPage();

    await fillAndSubmit(wrapper);
    await flushPromises();

    expect(wrapper.get('[role="alert"]').text()).toContain(
      'Invalid username or password.',
    );
    expect(goHome).not.toHaveBeenCalled();
  });

  it('does not submit twice while a login is in flight', async () => {
    let resolveLogin: (value: boolean) => void = () => {};
    loginUser.mockImplementation(
      () => new Promise<boolean>((resolve) => { resolveLogin = resolve; }),
    );
    const wrapper = mountPage();

    await fillAndSubmit(wrapper);
    await wrapper.get('form').trigger('submit');

    expect(loginUser).toHaveBeenCalledTimes(1);
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeDefined();

    resolveLogin(true);
    await flushPromises();
  });
});
