import { createRng, hashString } from '../../../../shared/deterministic.js';
import { drawOperaScene } from './renderer.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const TAU = Math.PI * 2;
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (value) => { const t = clamp(value); return t * t * (3 - 2 * t); };
export const SWAP_PROGRESS = 0.7;
let curtainTexture = null;

function createSurface(width, height) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function sampleCurtain(seed, progress, { reducedMotion = false } = {}) {
  const p = clamp(progress);
  const bow = smooth(clamp(p / 0.06)) * (1 - smooth(clamp((p - 0.15) / 0.14)));
  const close = smooth(clamp((p - 0.12) / 0.48));
  const open = smooth(clamp((p - 0.8) / 0.2));
  const cover = close * (1 - open);
  const hold = smooth(clamp((p - 0.58) / 0.04)) * (1 - smooth(clamp((p - 0.79) / 0.04)));
  const bloom = Math.sin(clamp((p - 0.8) / 0.2) * Math.PI);
  const phase = p < 0.12 ? 'bow' : p < 0.6 ? 'close' : p < 0.8 ? 'hold' : 'open';
  return { phase, progress: p, bow, close, open, cover, hold, bloom, reducedMotion };
}

function getCurtainTexture() {
  if (curtainTexture) return curtainTexture;
  curtainTexture = createSurface(WIDTH, HEIGHT);
  const ctx = curtainTexture.getContext('2d');
  const rng = createRng(1808);
  ctx.fillStyle = '#57101a';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Vertical velvet pleats.
  for (let x = 0; x < WIDTH; x += 72) {
    const grad = ctx.createLinearGradient(x, 0, x + 72, 0);
    const shade = 0.82 + rng.next() * 0.32;
    grad.addColorStop(0, '#35070d');
    grad.addColorStop(0.38, `rgba(${Math.round(142 * shade)},${Math.round(25 * shade)},${Math.round(39 * shade)},1)`);
    grad.addColorStop(0.62, '#8d1b29');
    grad.addColorStop(1, '#39080f');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, 72, HEIGHT);
  }
  for (let i = 0; i < 26; i += 1) {
    const x = 28 + i * 76;
    ctx.save();
    ctx.strokeStyle = i % 2 ? 'rgba(255,144,132,0.16)' : 'rgba(25,3,8,0.5)';
    ctx.lineWidth = i % 2 ? 5 : 8;
    ctx.beginPath();
    ctx.moveTo(x, 130);
    ctx.bezierCurveTo(x + 16, 360, x - 16, 740, x + 8, HEIGHT);
    ctx.stroke();
    ctx.restore();
  }

  // Bottom shadow and sheen.
  const bottom = ctx.createLinearGradient(0, 620, 0, HEIGHT);
  bottom.addColorStop(0, 'rgba(15,2,5,0)');
  bottom.addColorStop(1, 'rgba(15,2,5,0.56)');
  ctx.fillStyle = bottom;
  ctx.fillRect(0, 620, WIDTH, 460);
  const sheen = ctx.createLinearGradient(0, 0, WIDTH, 0);
  sheen.addColorStop(0, 'rgba(0,0,0,0.26)');
  sheen.addColorStop(0.48, 'rgba(255,170,150,0.08)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Scalloped top valance with gold fringe.
  const swags = 6;
  const swagW = WIDTH / swags;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(WIDTH, 0);
  ctx.lineTo(WIDTH, 126);
  for (let i = swags - 1; i >= 0; i -= 1) {
    ctx.quadraticCurveTo(i * swagW + swagW / 2, 214, i * swagW, 126);
  }
  ctx.closePath();
  const valance = ctx.createLinearGradient(0, 0, 0, 214);
  valance.addColorStop(0, '#3a070e');
  valance.addColorStop(0.45, '#8d1a28');
  valance.addColorStop(1, '#4a0a13');
  ctx.fillStyle = valance;
  ctx.fill();
  ctx.strokeStyle = '#e3ac4e';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.restore();

  for (let i = 0; i < swags; i += 1) {
    const x = i * swagW + swagW / 2;
    ctx.strokeStyle = '#e3ac4e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, 166);
    ctx.lineTo(x, 224);
    ctx.stroke();
    ctx.fillStyle = '#e3ac4e';
    ctx.beginPath();
    ctx.moveTo(x - 15, 224);
    ctx.lineTo(x + 15, 224);
    ctx.lineTo(x + 21, 274);
    ctx.lineTo(x - 21, 274);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5b2318';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // Gold bottom trim.
  ctx.fillStyle = '#cf9a43';
  ctx.fillRect(0, HEIGHT - 34, WIDTH, 16);
  ctx.fillRect(0, HEIGHT - 14, WIDTH, 10);
  for (let x = 0; x < WIDTH; x += 26) {
    ctx.fillStyle = '#f2cc7f';
    ctx.beginPath();
    ctx.arc(x + 13, HEIGHT - 10, 4, 0, TAU);
    ctx.fill();
  }
  return curtainTexture;
}

function drawBowingFigure(ctx, x, y, scale, index) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(-0.08 + (index % 3 - 1) * 0.04);
  ctx.fillStyle = '#160f14';
  ctx.strokeStyle = '#e3ac4e';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(0, -88, 42, 72, 0.18, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(18, -164, 25, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e3ac4e';
  ctx.globalAlpha = 0.58;
  ctx.beginPath();
  ctx.ellipse(4, -110, 7, 30, 0.16, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 0.9;
  ctx.strokeStyle = '#e3ac4e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-26, -126);
  ctx.quadraticCurveTo(-78, -96, -52, -56);
  ctx.moveTo(34, -122);
  ctx.quadraticCurveTo(74, -84, 46, -52);
  ctx.stroke();
  ctx.restore();
}

function drawLaurelEmblem(ctx, alpha, scene) {
  const p = scene.palette;
  ctx.save();
  const glow = ctx.createRadialGradient(960, 510, 20, 960, 510, 380);
  glow.addColorStop(0, `rgba(255,215,140,${0.24 * alpha})`);
  glow.addColorStop(1, 'rgba(255,215,140,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(560, 110, 800, 800);
  ctx.globalAlpha = alpha;
  ctx.translate(960, 510);

  // Laurel wreath.
  [-1, 1].forEach((side) => {
    for (let i = 0; i < 11; i += 1) {
      const t = i / 10;
      const angle = side * (1.35 - t * 2.2);
      const radius = 150 + Math.sin(t * Math.PI) * 20;
      const x = Math.sin(angle) * radius * side;
      const y = -Math.cos(angle) * radius + 20;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle * 0.9 + side * 0.45);
      ctx.fillStyle = i % 3 === 0 ? p[3] : p[2];
      ctx.strokeStyle = '#3a1a12';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 11, 24, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  });

  ctx.strokeStyle = p[2];
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, 112, 0, TAU);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 124, 0, TAU);
  ctx.stroke();

  // Original lyre emblem.
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-44, 62);
  ctx.bezierCurveTo(-76, 10, -60, -64, -28, -92);
  ctx.moveTo(44, 62);
  ctx.bezierCurveTo(76, 10, 60, -64, 28, -92);
  ctx.moveTo(-42, -48);
  ctx.lineTo(42, -48);
  ctx.stroke();
  ctx.lineWidth = 3.5;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * 13, -44);
    ctx.lineTo(i * 9, 58);
    ctx.stroke();
  }
  ctx.fillStyle = p[2];
  ctx.beginPath();
  ctx.arc(0, 68, 15, 0, TAU);
  ctx.fill();
  ctx.fillStyle = p[3];
  ctx.beginPath();
  ctx.arc(0, -108, 9, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function drawCurtainCall(ctx, scene, sample, frame = {}) {
  const p = scene.palette;
  drawOperaScene(ctx, scene, { time: frame.time || 0, intro: 1, reducedMotion: sample.reducedMotion, energy: frame.energy || 0 });

  if (sample.close > 0.01) {
    ctx.save();
    ctx.fillStyle = 'rgba(8,4,6,0.32)';
    ctx.globalAlpha = sample.close;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.restore();
  }

  if (sample.bow > 0.01) {
    ctx.save();
    ctx.globalAlpha = sample.bow;
    [740, 850, 960, 1070, 1180].forEach((x, index) => drawBowingFigure(ctx, x, 918, 0.92 + (index % 2) * 0.05, index));
    ctx.restore();
  }

  const panelW = WIDTH * 0.54;
  const inner = panelW * sample.cover;
  if (sample.cover > 0.002) {
    const texture = getCurtainTexture();
    ctx.drawImage(texture, 0, 0, WIDTH / 2, HEIGHT, inner - panelW, 0, panelW, HEIGHT);
    ctx.drawImage(texture, WIDTH / 2, 0, WIDTH / 2, HEIGHT, WIDTH - inner, 0, panelW, HEIGHT);

    const braidAlpha = sample.cover * (1 - smooth(clamp((sample.cover - 0.94) / 0.06)));
    if (braidAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = braidAlpha;
      const braid = (x, direction) => {
        const shade = ctx.createLinearGradient(x - direction * 70, 0, x, 0);
        shade.addColorStop(0, 'rgba(12,2,5,0)');
        shade.addColorStop(1, 'rgba(12,2,5,0.44)');
        ctx.fillStyle = shade;
        ctx.fillRect(Math.min(x, x - direction * 70), 130, 70, HEIGHT - 130);
        ctx.fillStyle = p[2];
        ctx.fillRect(x - 8, 130, 16, HEIGHT - 130);
        ctx.fillStyle = '#f1ca7e';
        for (let y = 156; y < HEIGHT; y += 44) {
          ctx.beginPath();
          ctx.arc(x, y, 7, 0, TAU);
          ctx.fill();
        }
      };
      braid(inner, 1);
      braid(WIDTH - inner, -1);
      ctx.restore();
    }

    if (sample.cover > 0.88) {
      ctx.save();
      ctx.fillStyle = `rgba(18,3,7,${0.42 * clamp((sample.cover - 0.88) / 0.12)})`;
      ctx.fillRect(956, 130, 8, HEIGHT - 130);
      ctx.restore();
    }
  }

  if (sample.hold > 0.01) drawLaurelEmblem(ctx, sample.hold, scene);

  if (sample.bloom > 0.01) {
    ctx.save();
    const bloom = ctx.createRadialGradient(960, 520, 20, 960, 520, 760);
    bloom.addColorStop(0, `rgba(255,222,150,${0.25 * sample.bloom})`);
    bloom.addColorStop(1, 'rgba(255,222,150,0)');
    ctx.fillStyle = bloom;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    const rng = createRng(hashString(`curtain-petals:${scene.seed}`));
    for (let i = 0; i < 18; i += 1) {
      const angle = rng.next() * TAU;
      const radius = 80 + sample.bloom * (220 + rng.next() * 620);
      const x = 960 + Math.cos(angle) * radius;
      const y = 520 + Math.sin(angle) * radius * 0.62;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle + sample.bloom * 2.4);
      ctx.fillStyle = i % 3 === 0 ? p[3] : (i % 3 === 1 ? p[2] : p[1]);
      ctx.globalAlpha = sample.bloom * (0.3 + rng.next() * 0.35);
      ctx.beginPath();
      ctx.ellipse(0, 0, 7 + rng.next() * 8, 3 + rng.next() * 4, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
}
