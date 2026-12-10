/**
 * @file collisionService.spec.ts
 * @description Unit tests for collision detection and spiral search avoidance.
 */

import { describe, it, expect } from 'vitest';
import { ViewportBoundaryError } from '@/errors/canvases';
import { checkAABBCollision, findNearestEmptyPosition } from '@/services/collisionService';
import type { ConceptualNode } from '@/interfaces/canvases';

describe('collisionService', () => {
  it('should correctly detect AABB collisions', () => {
    expect(checkAABBCollision(0, 0, 100, 100, 50, 50, 100, 100)).toBe(true);
    expect(checkAABBCollision(0, 0, 100, 100, 200, 200, 100, 100)).toBe(false);
  });

  it('should return original position if no collision', () => {
    const nodes: ConceptualNode[] = [
      { id: '1', label: 'A', type: 'CONCEPT', position: { x: 0, y: 0 }, size: { width: 100, height: 100 } }
    ];
    const pos = findNearestEmptyPosition(300, 300, 100, 100, nodes);
    expect(pos).toEqual({ x: 300, y: 300 });
  });

  it('should find nearest empty position via spiral search when colliding', () => {
    const nodes: ConceptualNode[] = [
      { id: '1', label: 'A', type: 'CONCEPT', position: { x: 0, y: 0 }, size: { width: 100, height: 100 } }
    ];
    const pos = findNearestEmptyPosition(10, 10, 100, 100, nodes);
    expect(pos).not.toEqual({ x: 10, y: 10 });
    // Verify no collision with existing node at resolved position
    expect(checkAABBCollision(pos.x, pos.y, 100, 100, 0, 0, 100, 100)).toBe(false);
  });

  it('should throw error when max iterations reached', () => {
    const nodes: ConceptualNode[] = [
      { id: '1', label: 'A', type: 'CONCEPT', position: { x: 0, y: 0 }, size: { width: 100, height: 100 } }
    ];
    // Pass a very small iteration limit to trigger the error quickly
    expect(() => findNearestEmptyPosition(0, 0, 40, 40, nodes, 5)).toThrow(ViewportBoundaryError);
  });

  it('should handle null or invalid target coordinates gracefully and return default position', () => {
    const nodes: any[] = [];
    const pos = findNearestEmptyPosition(null as any, null as any, 100, 100, nodes);
    expect(pos).toEqual({ x: 0, y: 0 });
  });
});
