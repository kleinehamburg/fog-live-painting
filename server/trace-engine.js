export const CANVAS = Object.freeze({ width: 1920, height: 1080, margin: 24 });

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const clamp01 = (value) => Number.isFinite(value) ? clamp(value, 0, 1) : 0;

function smoothHue(previous, target) {
  const delta = ((target - previous + 540) % 360) - 180;
  return (previous + delta * 0.22 + 360) % 360;
}

export function createTraceState({ x = CANVAS.width / 2, y = CANVAS.height / 2, angle = -Math.PI / 2 } = {}) {
  return {
    x: clamp(x, CANVAS.margin, CANVAS.width - CANVAS.margin),
    y: clamp(y, CANVAS.margin, CANVAS.height - CANVAS.margin),
    angle,
    lastPitch: null,
    hue: 220,
    width: 9
  };
}

export function advanceTrace(previous, feature) {
  const level = clamp01(feature?.level);
  const pitch = clamp01(feature?.pitch);
  const centroid = clamp01(feature?.centroid);
  const flux = clamp01(feature?.flux);

  if (!feature?.voiced || level < 0.035) return { state: previous, point: null };

  const priorPitch = previous.lastPitch ?? pitch;
  const turn = clamp((pitch - priorPitch) * 1.1 + flux * 0.75, -0.35, 0.35);
  const angle = previous.angle + turn;
  const step = 3 + 18 * level;

  let vx = Math.cos(angle);
  let vy = Math.sin(angle);
  let x = previous.x + vx * step;
  let y = previous.y + vy * step;

  const right = CANVAS.width - CANVAS.margin;
  const bottom = CANVAS.height - CANVAS.margin;

  if (x < CANVAS.margin) {
    x = CANVAS.margin;
    vx = Math.abs(vx);
  } else if (x > right) {
    x = right;
    vx = -Math.abs(vx);
  }

  if (y < CANVAS.margin) {
    y = CANVAS.margin;
    vy = Math.abs(vy);
  } else if (y > bottom) {
    y = bottom;
    vy = -Math.abs(vy);
  }

  const reflectedAngle = Math.atan2(vy, vx);
  const targetHue = (190 + 140 * centroid + 30 * pitch) % 360;
  const hue = smoothHue(previous.hue, targetHue);
  const targetWidth = 14 - 11 * pitch;
  const width = previous.width * 0.78 + targetWidth * 0.22;

  const state = {
    x,
    y,
    angle: reflectedAngle,
    lastPitch: pitch,
    hue,
    width
  };

  const point = {
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
    width: Number(width.toFixed(2)),
    hue: Number(hue.toFixed(2)),
    lightness: Number((68 - 32 * level).toFixed(2)),
    saturation: Number((42 + 36 * level).toFixed(2)),
    alpha: Number((0.45 + 0.5 * level).toFixed(3))
  };

  return { state, point };
}
