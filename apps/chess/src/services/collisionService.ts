import type { ConceptualNode } from '@/interfaces/canvases';
import { ViewportBoundaryError } from '@/errors/canvases';

export const DEFAULT_NODE_WIDTH = 200;
export const DEFAULT_NODE_HEIGHT = 100;
export const STEP_SIZE = 50;
export const MAX_ITERATIONS = 100;

export const checkAABBCollision = (
  x1: number, y1: number, w1: number, h1: number,
  x2: number, y2: number, w2: number, h2: number
): boolean => {
  return x1 < x2 + w2 && x1 + w1 > x2 && y1 < y2 + h2 && y1 + h1 > y2;
};

export const findNearestEmptyPosition = (
  targetX: number,
  targetY: number,
  width: number,
  height: number,
  nodes: ConceptualNode[],
  maxIterations: number = MAX_ITERATIONS
): { x: number; y: number } => {
  const hasCollision = (nx: number, ny: number) => {
    for (const node of nodes) {
      const nx2 = node.position?.x ?? 0;
      const ny2 = node.position?.y ?? 0;
      const nw2 = node.size?.width ?? DEFAULT_NODE_WIDTH;
      const nh2 = node.size?.height ?? DEFAULT_NODE_HEIGHT;
      if (checkAABBCollision(nx, ny, width, height, nx2, ny2, nw2, nh2)) {
        return true;
      }
    }
    return false;
  };

  if (targetX == null || targetY == null || isNaN(targetX) || isNaN(targetY)) {
    return { x: 0, y: 0 };
  }

  if (!hasCollision(targetX, targetY)) {
    return { x: targetX, y: targetY };
  }

  let iterations = 0;
  let step = 1;
  let x = targetX;
  let y = targetY;

  while (iterations < maxIterations) {
    const directions = [
      { dx: STEP_SIZE, dy: 0 },
      { dx: 0, dy: STEP_SIZE },
      { dx: -STEP_SIZE, dy: 0 },
      { dx: 0, dy: -STEP_SIZE }
    ];

    for (const dir of directions) {
      for (let i = 0; i < step; i++) {
        iterations++;
        if (iterations > maxIterations) {
          throw new ViewportBoundaryError('Viewport boundary exceeded during spiral search for empty position.');
        }

        x += dir.dx;
        y += dir.dy;

        if (!hasCollision(x, y)) {
          return { x, y };
        }
      }
    }
    step++;
  }

  throw new ViewportBoundaryError('Viewport boundary exceeded during spiral search for empty position.');
};
