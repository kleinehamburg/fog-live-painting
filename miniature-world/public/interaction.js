function logicalPoint(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * 1920,
    y: ((event.clientY - rect.top) / rect.height) * 1080
  };
}

export function createInteraction({
  canvas,
  camera,
  renderer,
  onOpen,
  onPauseChange,
  onHover,
  onToggleUi,
  onFullscreen,
  onClose,
  onDissolve
}) {
  const pointers = new Map();
  let dragging = false;
  let moved = 0;
  let last = null;
  let lastPinchDistance = 0;

  function updateHover(point) {
    const hit = renderer.hitTest(point.x, point.y, camera.get());
    canvas.style.cursor = dragging ? 'grabbing' : hit ? 'pointer' : 'grab';
    onHover(hit, point);
    return hit;
  }

  canvas.addEventListener('pointerdown', (event) => {
    const point = logicalPoint(event, canvas);
    pointers.set(event.pointerId, point);
    canvas.setPointerCapture?.(event.pointerId);
    dragging = pointers.size === 1;
    moved = 0;
    last = point;
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      lastPinchDistance = Math.hypot(a.x - b.x, a.y - b.y);
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    const point = logicalPoint(event, canvas);
    if (pointers.has(event.pointerId)) pointers.set(event.pointerId, point);

    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      if (lastPinchDistance) camera.zoom((distance - lastPinchDistance) * 0.0014);
      lastPinchDistance = distance;
      return;
    }

    if (dragging && last) {
      const dx = point.x - last.x;
      const dy = point.y - last.y;
      moved += Math.abs(dx) + Math.abs(dy);
      camera.drag(dx, dy);
      last = point;
      onHover(null, point);
      return;
    }

    updateHover(point);
  });

  function finishPointer(event) {
    const point = logicalPoint(event, canvas);
    if (dragging && moved < 7) {
      const hit = renderer.hitTest(point.x, point.y, camera.get());
      if (hit) onOpen(hit);
    }
    pointers.delete(event.pointerId);
    dragging = pointers.size === 1;
    last = pointers.size === 1 ? [...pointers.values()][0] : null;
    lastPinchDistance = 0;
    if (!pointers.size) updateHover(point);
  }

  canvas.addEventListener('pointerup', finishPointer);
  canvas.addEventListener('pointercancel', finishPointer);
  canvas.addEventListener('pointerleave', () => {
    if (!pointers.size) {
      onHover(null, null);
      canvas.style.cursor = 'grab';
    }
  });

  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    camera.zoom(event.deltaY < 0 ? 0.07 : -0.07);
  }, { passive: false });

  window.addEventListener('keydown', (event) => {
    const tag = event.target?.tagName;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;
    if (event.code === 'Space') {
      event.preventDefault();
      onPauseChange(camera.togglePause());
    } else if (event.key.toLowerCase() === 'h') {
      onToggleUi();
    } else if (event.key.toLowerCase() === 'f') {
      onFullscreen();
    } else if (event.key.toLowerCase() === 'd') {
      onDissolve?.();
    } else if (event.key === 'Escape') {
      onClose();
    }
  });
}
