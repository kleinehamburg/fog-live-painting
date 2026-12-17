import { createRng, hashString } from '../../../../shared/deterministic.js';
import { drawGuzhengScene } from './renderer.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const TAU = Math.PI * 2;
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (value) => { const t = clamp(value); return t * t * (3 - 2 * t); };
export const SWAP_PROGRESS = 0.68;
let mistTexture = null;

function createSurface(width, height) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function buildMistRig(seed = 42) {
  const key = Number(seed) >>> 0;
  const rng = createRng(hashString(`guzheng-mist:${key}`));
  const blobs = Array.from({ length: 22 }, (_, index) => ({
    id: `mist-blob-${index}`,
    x: -120 + rng.next() * (WIDTH + 240),
    y: 80 + rng.next() * (HEIGHT - 160),
    r: 230 + rng.next() * 300,
    speed: 0.16 + rng.next() * 0.36,
    phase: rng.next() * TAU,
    alpha: 0.18 + rng.next() * 0.2
  }));
  const ribbons = Array.from({ length: 7 }, (_, index) => ({
    id: `mist-ribbon-${index}`,
    y: 160 + index * 126 + rng.int(-30, 30),
    amplitude: 26 + rng.next() * 64,
    width: 72 + rng.next() * 120,
    phase: rng.next() * TAU,
    speed: 0.1 + rng.next() * 0.14
  }));
  return { seed: key, width: WIDTH, height: HEIGHT, blobs, ribbons };
}

export function sampleMist(seed, progress, { reducedMotion = false } = {}) {
  const p = clamp(progress);
  const close = smooth(clamp((p - 0.03) / (reducedMotion ? 0.42 : 0.55)));
  const open = smooth(clamp((p - 0.72) / (reducedMotion ? 0.16 : 0.25)));
  const cover = close * (1 - open);
  const density = smooth(clamp(p / (reducedMotion ? 0.4 : 0.5))) * (1 - smooth(clamp((p - 0.72) / 0.26)));
  const hold = smooth(clamp((p - 0.55) / 0.05)) * (1 - smooth(clamp((p - 0.72) / 0.05)));
  const clearAmount = smooth(clamp((p - 0.84) / 0.16));
  const phase = p < 0.56 ? 'gather' : p < 0.72 ? 'hold' : 'clear';
  return {
    progress: p,
    phase,
    cover,
    density,
    hold,
    clearAmount,
    swirl: reducedMotion ? 0 : p * 2.8,
    reducedMotion
  };
}

function getMistTexture() {
  if (mistTexture) return mistTexture;
  mistTexture = createSurface(360, 220);
  const ctx = mistTexture.getContext('2d');
  const grad = ctx.createRadialGradient(180, 110, 8, 180, 110, 170);
  grad.addColorStop(0, 'rgba(255,255,250,0.88)');
  grad.addColorStop(0.48, 'rgba(242,247,240,0.52)');
  grad.addColorStop(1, 'rgba(236,243,237,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 360, 220);
  return mistTexture;
}

export function drawMistCall(ctx, scene, sample, frame = {}) {
  const time = frame.time || 0;
  const reducedMotion = Boolean(sample.reducedMotion);
  drawGuzhengScene(ctx, scene, {
    time,
    intro: 1,
    reducedMotion,
    energy: frame.energy || 0
  });

  if (sample.cover <= 0.002) return;
  const rig = buildMistRig(scene.seed);
  const motion = reducedMotion ? 0 : 1;
  const texture = getMistTexture();
  const opacity = clamp(sample.cover * 1.16);

  // Billowing cloud masses drift across the landscape.
  rig.blobs.forEach((blob, index) => {
    const x = blob.x + Math.sin(time * blob.speed + blob.phase + sample.swirl) * (84 + index % 4 * 16) * motion;
    const y = blob.y + Math.cos(time * blob.speed * 0.8 + blob.phase) * 44 * motion;
    const w = blob.r * (2.1 + sample.cover * 0.5);
    const h = blob.r * (1.15 + sample.cover * 0.3);
    ctx.save();
    ctx.globalAlpha = opacity * blob.alpha * (0.55 + sample.density * 0.8);
    ctx.drawImage(texture, x - w / 2, y - h / 2, w, h);
    ctx.restore();
  });

  // Long silk-like fog ribbons that circle the mountain valley.
  ctx.save();
  ctx.lineCap = 'round';
  rig.ribbons.forEach((ribbon, index) => {
    const shift = Math.sin(time * ribbon.speed + ribbon.phase) * 110 * motion + Math.sin(sample.swirl + index) * 80 * sample.cover;
    const y = ribbon.y + Math.cos(time * ribbon.speed * 0.7 + ribbon.phase) * 28 * motion;
    ctx.beginPath();
    ctx.moveTo(-160 + shift, y);
    ctx.bezierCurveTo(360 + shift, y - ribbon.amplitude, 760 + shift, y + ribbon.amplitude, 1080 + shift, y);
    ctx.bezierCurveTo(1380 + shift, y - ribbon.amplitude, 1680 + shift, y + ribbon.amplitude * 0.82, 2080 + shift, y - 12);
    ctx.strokeStyle = index % 2 ? 'rgba(250,251,245,0.3)' : 'rgba(226,237,232,0.34)';
    ctx.globalAlpha = opacity * (0.5 + sample.density * 0.5);
    ctx.lineWidth = ribbon.width * (0.8 + sample.cover * 0.4);
    ctx.stroke();
  });
  ctx.restore();

  // A dense veil closes the picture at the hold, guaranteeing full coverage.
  const washAlpha = smooth(clamp((sample.cover - 0.34) / 0.56));
  if (washAlpha > 0.002) {
    const wash = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    wash.addColorStop(0, `rgba(230,237,231,${washAlpha * 0.98})`);
    wash.addColorStop(0.45, `rgba(244,245,238,${washAlpha * 0.97})`);
    wash.addColorStop(1, `rgba(220,230,225,${washAlpha * 0.98})`);
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  // Soft concentric swirls at the moment the scene is completely veiled.
  if (sample.hold > 0.01) {
    ctx.save();
    ctx.translate(960, 540);
    for (let i = 0; i < 3; i += 1) {
      const r = 210 + i * 130 + sample.hold * 80;
      ctx.strokeStyle = `rgba(255,255,250,${sample.hold * (0.18 - i * 0.035)})`;
      ctx.lineWidth = 46 - i * 8;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.5, r * 0.72, sample.swirl * 0.12, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

}

export { WIDTH, HEIGHT };
