const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function createCamera(reducedMotion = false) {
  let userYaw = 0.19;
  let yawTarget = 0.19;
  let pitch = 0.27;
  let pitchTarget = 0.27;
  let zoom = 1.08;
  let offsetX = 0;
  let offsetY = -22;
  let paused = false;

  function tick(delta, time) {
    if (paused) return;
    const factor = 1 - Math.pow(0.001, clamp(delta, 0, 0.1));
    userYaw += (yawTarget - userYaw) * factor;
    pitch += (pitchTarget - pitch) * factor;
    const drift = reducedMotion ? 0 : Math.sin((time / 48) * Math.PI * 2) * 0.026;
    offsetX = reducedMotion ? 0 : Math.sin((time / 31) * Math.PI * 2) * 14;
    offsetY = -22 + (reducedMotion ? 0 : Math.cos((time / 39) * Math.PI * 2) * 5);
    return {
      yaw: clamp(userYaw + drift, -0.07, 0.46),
      pitch,
      zoom,
      offsetX,
      offsetY,
      paused
    };
  }

  return {
    get() {
      const drift = reducedMotion ? 0 : Math.sin(0) * 0.026;
      return {
        yaw: clamp(userYaw + drift, -0.07, 0.46),
        pitch,
        zoom,
        offsetX,
        offsetY,
        paused
      };
    },
    tick,
    drag(dx, dy) {
      yawTarget = clamp(yawTarget + dx * 0.0024, 0.05, 0.41);
      pitchTarget = clamp(pitchTarget + dy * 0.0011, 0.20, 0.38);
    },
    zoom(delta) {
      zoom = clamp(zoom + delta, 0.95, 1.55);
    },
    togglePause() {
      paused = !paused;
      return paused;
    }
  };
}
