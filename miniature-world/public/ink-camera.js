const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function createInkCamera({ canvas = { width: 1920, height: 1080 } } = {}) {
  let zoom = 0.9;
  let x = 0;
  let y = 0;
  let paused = false;
  let driftTime = 0;

  function limits(nextZoom = zoom) {
    return {
      maxX: canvas.width * Math.abs(1 - 1 / nextZoom) / 2,
      maxY: canvas.height * Math.abs(1 - 1 / nextZoom) / 2
    };
  }

  function clampPosition() {
    const { maxX, maxY } = limits();
    x = clamp(x, -maxX, maxX);
    y = clamp(y, -maxY, maxY);
  }

  function get() {
    const { maxX, maxY } = limits();
    return { x, y, zoom, paused, maxX, maxY };
  }

  return {
    get,
    tick(delta) {
      if (paused) return get();
      driftTime += Math.max(0, delta);
      const { maxX, maxY } = limits();
      const driftX = Math.sin(driftTime * 0.08) * Math.min(8, maxX);
      const driftY = Math.cos(driftTime * 0.06) * Math.min(4, maxY);
      return { ...get(), x: clamp(x + driftX, -maxX, maxX), y: clamp(y + driftY, -maxY, maxY), driftX, driftY };
    },
    drag(dx, dy) {
      x += dx / zoom;
      y += dy / zoom;
      clampPosition();
    },
    pan(dx, dy) {
      this.drag(dx, dy);
    },
    zoom(delta) {
      zoom = clamp(zoom + delta, 0.9, 2.2);
      clampPosition();
    },
    reset() {
      x = 0;
      y = 0;
      zoom = 0.9;
      paused = false;
    },
    togglePause() {
      paused = !paused;
      return paused;
    }
  };
}
