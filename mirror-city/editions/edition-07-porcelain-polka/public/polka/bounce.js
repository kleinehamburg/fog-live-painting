import { createRng, hashString } from '../../../../shared/deterministic.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const TAU = Math.PI * 2;
const COLS = 30;
const ROWS = 17;
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (value) => { const t = clamp(value); return t * t * (3 - 2 * t); };

export function sampleBounce(seed, progress, { reducedMotion = false } = {}) {
  const p = clamp(progress);
  const cover = smooth(clamp((p - 0.01) / 0.09));
  const pictureAlpha = 1 - smooth(clamp((p - 0.05) / 0.07));
  const wave = clamp((p - 0.12) / 0.78);
  const fade = smooth(clamp((p - 0.90) / 0.10));
  const phase = p < 0.12 ? 'split' : p < 0.90 ? 'bounce' : 'clear';
  return { phase, progress: p, cover, pictureAlpha, wave, fade, reducedMotion };
}

function hexToRgb(hex) {
  const value = Number.parseInt(String(hex).replace('#', ''), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

export function buildBounceMetadata(seed, palette) {
  const rng = createRng(hashString(`polka-bounce:${Number(seed) >>> 0}`));
  const cellW = WIDTH / COLS;
  const cellH = HEIGHT / ROWS;
  const center = WIDTH / 2;
  const dots = [];
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const x = (col + 0.5) * cellW;
      const y = (row + 0.5) * cellH;
      let side;
      if (x < center - cellW * 0.72) side = -1;
      else if (x > center + cellW * 0.72) side = 1;
      else side = (row + col) % 2 ? 1 : -1;
      const distance = Math.min(1, Math.abs(x - center) / center);
      dots.push({
        id: `bounce-${row}-${col}`,
        x, y, row, col, side,
        r: cellW * 0.78 + rng.next() * 4,
        start: 0.12 + distance * 0.16 + rng.next() * 0.04,
        travel: WIDTH * 0.42 + (0.8 + rng.next() * 0.45) * 150,
        bounceHeight: 48 + rng.next() * 82,
        cycles: 2.4 + rng.next() * 1.8,
        gravity: 80 + rng.next() * 140,
        spin: (rng.next() - 0.5) * 4.2,
        highlight: rng.chance(0.34),
        ring: rng.chance(0.22),
        z: rng.next(),
        color: palette[0]
      });
    }
  }
  dots.sort((a, b) => a.z - b.z);
  return dots;
}

export function buildBounceDots(source, scene) {
  const dots = buildBounceMetadata(scene.seed, scene.palette);
  if (!source) return dots;
  const ctx = source.getContext('2d');
  const image = ctx.getImageData(0, 0, WIDTH, HEIGHT).data;
  const palette = scene.palette.map(hexToRgb);
  for (const dot of dots) {
    const px = Math.min(WIDTH - 1, Math.max(0, Math.floor(dot.x)));
    const py = Math.min(HEIGHT - 1, Math.max(0, Math.floor(dot.y)));
    const i = (py * WIDTH + px) * 4;
    const r = image[i], g = image[i + 1], b = image[i + 2];
    let best = 0, bestDistance = Infinity;
    palette.forEach(([pr, pg, pb], index) => {
      const d = (r - pr) * (r - pr) + (g - pg) * (g - pg) + (b - pb) * (b - pb);
      if (d < bestDistance) { bestDistance = d; best = index; }
    });
    dot.color = scene.palette[best];
  }
  return dots;
}

export function drawBounce(ctx, scene, sample, frame = {}) {
  const source = frame.source;
  const dots = frame.dots || [];
  ctx.fillStyle = scene.background;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  if (source && sample.pictureAlpha > 0.001) {
    ctx.save();
    ctx.globalAlpha = sample.pictureAlpha;
    ctx.drawImage(source, 0, 0);
    ctx.restore();
  }

  if (sample.cover <= 0.001) return;

  for (const dot of dots) {
    const local = clamp((sample.progress - dot.start) / 0.58);
    if (local >= 1) continue;
    const ease = sample.reducedMotion ? local : 1 - Math.pow(1 - local, 1.55);
    const radius = dot.r * (0.35 + 0.65 * sample.cover) * (1 - local * 0.16);
    if (radius <= 0.5) continue;
    const x = dot.x + dot.side * ease * dot.travel * (sample.reducedMotion ? 0.8 : 1);
    const bounce = sample.reducedMotion ? 0 : Math.abs(Math.sin(local * dot.cycles * Math.PI)) * dot.bounceHeight * (1 - local * 0.38);
    const gravity = sample.reducedMotion ? 0 : local * local * dot.gravity;
    const y = dot.y - bounce + gravity;
    const alpha = (1 - smooth(clamp((local - 0.78) / 0.22))) * (1 - sample.fade);
    if (alpha <= 0.01) continue;

    const contact = sample.reducedMotion ? 0 : 1 - Math.abs(Math.sin(local * dot.cycles * Math.PI));
    const sx = 1 + contact * 0.11;
    const sy = 1 - contact * 0.11;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = dot.color;
    ctx.beginPath();
    ctx.ellipse(x, y, radius * sx, radius * sy, 0, 0, TAU);
    ctx.fill();
    if (local > 0.12 && dot.ring) {
      ctx.strokeStyle = dot.color === scene.palette[3] ? scene.palette[4] : scene.palette[3];
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    if (local > 0.06 && dot.highlight) {
      ctx.globalAlpha = alpha * 0.72;
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath();
      ctx.arc(x - radius * 0.28, y - radius * 0.28, Math.max(2, radius * 0.2), 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  if (sample.fade > 0) {
    ctx.save();
    ctx.globalAlpha = sample.fade;
    ctx.fillStyle = scene.background;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.restore();
  }
}
