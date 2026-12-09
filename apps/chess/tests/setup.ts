import '@/tests/mocks/apiService';
import '@/tests/mocks/webSocketManager';
import '@/tests/mocks/router';

import { config } from '@vue/test-utils'
import { vi, afterEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'

// Initialize pinia for tests
setActivePinia(createPinia())

/**
 * Polyfill for ResizeObserver which is essential for Vue Flow layouts
 * but absent in standard jsdom environments.
 */
class MockResizeObserver {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}
(window as any).ResizeObserver = MockResizeObserver;

/**
 * Safe Polyfill for DOMMatrix.
 * Must include both 2D (a-f) and 3D (m11-m44) properties to prevent
 * matrix-calculators inside UI libraries from falling into infinite loops.
 */
class MockDOMMatrix {
  a = 1; b = 0; c = 0; d = 1; e = 0; f = 0;
  m11 = 1; m12 = 0; m13 = 0; m14 = 0;
  m21 = 0; m22 = 1; m23 = 0; m24 = 0;
  m31 = 0; m32 = 0; m33 = 1; m34 = 0;
  m41 = 0; m42 = 0; m43 = 0; m44 = 1;
  multiply = vi.fn().mockImplementation(() => this);
  translate = vi.fn().mockImplementation(() => this);
  scale = vi.fn().mockImplementation(() => this);
  transformPoint = vi.fn().mockImplementation(() => ({ x: 0, y: 0 }));
}
(window as any).DOMMatrix = MockDOMMatrix;

/**
 * Mock global SVG element methods safely using Object.defineProperty.
 * Avoids prototype pollution that triggers infinite recursions in jsdom.
 */
if (typeof window !== 'undefined') {
  (SVGElement.prototype as any).getBBox = vi.fn().mockReturnValue({
    x: 0,
    y: 0,
    width: 0,
    height: 0,
  })

  (SVGElement.prototype as any).getCTM = vi.fn().mockReturnValue({
    a: 1, b: 0, c: 0, d: 1, e: 0, f: 0,
  })

  (SVGElement.prototype as any).getScreenCTM = vi.fn().mockReturnValue({
    a: 1, b: 0, c: 0, d: 1, e: 0, f: 0,
  })

  Object.defineProperty(SVGElement.prototype, 'ownerSVGElement', {
    get() {
      return {
        createSVGPoint: vi.fn().mockImplementation(() => ({
          x: 0,
          y: 0,
          matrixTransform: vi.fn().mockImplementation(() => ({ x: 0, y: 0 })),
        }))
      }
    },
    configurable: true,
  })
}

/**
 * Vue Test Utils Global Configuration
 */
config.global.stubs = {}

/**
 * Global Reset Hook
 */
afterEach(() => {
  vi.clearAllMocks()
})