export class CanvasLoadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CanvasLoadError';
  }
}

export class ViewportBoundaryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ViewportBoundaryError';
  }
}
