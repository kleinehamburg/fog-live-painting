import { hashString } from '../../../../shared/deterministic.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const BANDS = 40;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (v) => { const t = clamp(v); return t * t * (3 - 2 * t); };
const rand = (seed, index) => (hashString(`${seed}:${index}`) % 10000) / 10000;

export function samplePopMelt(seed, progress, { reducedMotion = false } = {}) {
  const p = clamp(progress);
  const travel = Math.pow(clamp(p / 0.84), 1.08);
  const front = -0.08 + travel * 1.28;
  const phase = p < 0.08 ? 'soften' : p < 0.82 ? 'collapse' : 'drain';
  const collapse = clamp(travel);
  const curtain = smooth(clamp((p - 0.02) / 0.18)) * (1 - smooth(clamp((p - 0.84) / 0.16)));
  const fade = smooth(clamp((p - 0.82) / 0.18));
  const itemAlpha = 1 - smooth(clamp((p - 0.62) / 0.32));
  const drip = reducedMotion ? 0 : Math.pow(collapse, 0.82) * 250;

  return {
    phase,
    progress: p,
    front,
    frontY: front * HEIGHT,
    collapse,
    curtain,
    fade,
    drip,
    sag: reducedMotion ? 0 : smooth(clamp((p - 0.01) / 0.16)),
    reducedMotion,
    merge: collapse,
    itemAlpha,
    poolAlpha: curtain
  };
}

function drawLiquidCurtain(ctx, collage, sample, seed) {
  if (sample.curtain <= 0.001 || sample.frontY <= 0) return;

  const colors = collage.palette;
  const frontY = clamp(sample.frontY, 0, HEIGHT + 150);
  const stripes = 12;
  ctx.save();
  for (let i = 0; i < stripes; i += 1) {
    const cx = (i + 0.5) * (WIDTH / stripes) + (rand(seed, i) - 0.5) * 70;
    const half = (WIDTH / stripes) * 0.74;
    const sway = sample.reducedMotion ? 0 : Math.sin(sample.progress * 19 + i * 1.7) * 24;
    const bottom = frontY + (rand(seed, i + 30) - 0.5) * 54 + (i % 3 - 1) * 14;
    ctx.fillStyle = colors[(i + 1) % 5];
    ctx.globalAlpha = sample.curtain * (0.26 + (i % 3) * 0.06);
    ctx.beginPath();
    ctx.moveTo(cx - half, -24);
    ctx.bezierCurveTo(cx - half + sway, bottom * 0.34, cx - half - sway * 0.8, bottom * 0.76, cx - half * 0.78, bottom);
    ctx.bezierCurveTo(cx - half * 0.35, bottom + 28, cx + half * 0.35, bottom + 28, cx + half * 0.78, bottom);
    ctx.bezierCurveTo(cx + half + sway * 0.8, bottom * 0.76, cx + half - sway, bottom * 0.34, cx + half, -24);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawMeltFront(ctx, collage, sample, seed) {
  if (sample.curtain <= 0.001 || sample.frontY <= -30 || sample.frontY >= HEIGHT + 130) return;

  const colors = collage.palette;
  const frontY = sample.frontY;
  const lobes = 18;
  ctx.save();
  for (let i = 0; i < lobes; i += 1) {
    const x = (i + 0.5) * (WIDTH / lobes);
    const y = frontY + Math.sin(i * 1.6 + sample.progress * 16) * 16 + (rand(seed, i + 80) - 0.5) * 18;
    const radius = 24 + rand(seed, i + 120) * 30;
    ctx.fillStyle = colors[i % 5];
    ctx.globalAlpha = sample.curtain * (0.28 + (i % 4) * 0.05);
    ctx.beginPath();
    ctx.ellipse(x, y, radius * 1.35, radius * 0.82, Math.sin(i) * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.globalAlpha = sample.curtain * 0.72;
  ctx.strokeStyle = '#fff8e8';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 40; i += 1) {
    const x = (i / 40) * WIDTH;
    const y = frontY + Math.sin(i * 0.8 + sample.progress * 18) * 14 + Math.sin(i * 0.27) * 7;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

function drawDrips(ctx, collage, sample, seed) {
  if (sample.reducedMotion || sample.curtain <= 0.002 || sample.frontY <= 10) return;

  const colors = collage.palette;
  const count = 16;
  ctx.save();
  for (let i = 0; i < count; i += 1) {
    const x = ((i + 0.5) / count) * WIDTH + (rand(seed, i + 200) - 0.5) * 98;
    const length = 36 + rand(seed, i + 240) * 130 + sample.drip * (0.55 + rand(seed, i + 280) * 0.7);
    const top = sample.frontY + Math.sin(i * 2.1 + sample.progress * 11) * 12 - 16;
    const bottom = top + length;
    const bulbRadius = 15 + rand(seed, i + 320) * 12;
    const bulbY = bottom - bulbRadius;

    ctx.fillStyle = colors[(i + 2) % 5];
    ctx.globalAlpha = sample.curtain * (0.72 + rand(seed, i + 360) * 0.22);
    ctx.beginPath();
    ctx.moveTo(x - 14, top);
    ctx.bezierCurveTo(x - 12, top + length * 0.35, x - 10, bulbY - bulbRadius * 0.55, x - bulbRadius, bulbY);
    ctx.arc(x, bulbY, bulbRadius, Math.PI, 0, true);
    ctx.bezierCurveTo(x + 10, bulbY - bulbRadius * 0.55, x + 12, top + length * 0.35, x + 14, top);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255,248,232,0.55)';
    ctx.beginPath();
    ctx.ellipse(x - bulbRadius * 0.3, bulbY - bulbRadius * 0.16, bulbRadius * 0.22, bulbRadius * 0.36, -0.4, 0, Math.PI * 2);
    ctx.fill();

    const dropStart = 0.12 + rand(seed, i + 400) * 0.24;
    const dropProgress = clamp((sample.progress - dropStart) / 0.58);
    if (dropProgress > 0 && dropProgress < 1) {
      const dropY = bottom + 24 + dropProgress * 155;
      if (dropY < HEIGHT + 40) {
        ctx.fillStyle = colors[(i + 2) % 5];
        ctx.globalAlpha = sample.curtain * Math.sin(dropProgress * Math.PI) * 0.86;
        ctx.beginPath();
        ctx.ellipse(x + Math.sin(i) * 10, dropY, 7 + rand(seed, i + 440) * 4, 13 + rand(seed, i + 460) * 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

export function drawPopMelt(ctx, collage, sample, frame = {}) {
  const source = frame.source;
  const seed = collage.seed;

  ctx.fillStyle = '#f5ecd8';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  if (!source) {
    drawLiquidCurtain(ctx, collage, sample, seed);
    drawMeltFront(ctx, collage, sample, seed);
    drawDrips(ctx, collage, sample, seed);
    return;
  }

  const frontY = sample.frontY;
  const bandH = HEIGHT / BANDS;
  const soften = sample.reducedMotion ? 0 : sample.sag;

  // Intact lower picture: bands near the descending front sag and stretch downward.
  for (let i = BANDS - 1; i >= 0; i -= 1) {
    const srcY = i * bandH;
    const center = srcY + bandH / 2;
    if (center < frontY) continue;
    const distance = center - frontY;
    const near = clamp(1 - distance / 220) * soften;
    const sagY = near * near * (10 + sample.collapse * 34) + (sample.reducedMotion ? 0 : Math.sin(i * 1.7 + sample.progress * 16) * near * 5);
    const stretch = 1 + near * 0.15;
    ctx.drawImage(source, 0, srcY, WIDTH, bandH, 0, srcY + sagY, WIDTH, bandH * stretch + 1);
  }

  drawLiquidCurtain(ctx, collage, sample, seed);

  // Melted upper picture: the image hangs, stretches like syrup and slides down.
  for (let i = 0; i < BANDS; i += 1) {
    const srcY = i * bandH;
    const center = srcY + bandH / 2;
    if (center >= frontY) continue;

    const meltAge = clamp((frontY - center) / (HEIGHT * 0.62));
    const drop = sample.reducedMotion ? 0 : Math.pow(meltAge, 1.35) * 310 + meltAge * 80;
    const destY = srcY + drop;
    const stretch = 1 + (sample.reducedMotion ? 0.08 : meltAge * 1.55);
    const scaleX = 1 - (sample.reducedMotion ? 0.02 : meltAge * 0.16);
    const destW = WIDTH * scaleX;
    const destX = (WIDTH - destW) / 2 + (sample.reducedMotion ? 0 : Math.sin(i * 1.3 + sample.progress * 12) * meltAge * 12);
    const alpha = (1 - smooth(clamp((meltAge - 0.52) / 0.48))) * (1 - sample.fade) * sample.itemAlpha;
    if (alpha <= 0.005) continue;

    ctx.save();
    ctx.globalAlpha = alpha * 0.92;
    ctx.drawImage(source, 0, srcY, WIDTH, bandH, destX, destY, destW, bandH * stretch + 1);
    ctx.restore();
  }

  drawMeltFront(ctx, collage, sample, seed);
  drawDrips(ctx, collage, sample, seed);

  if (sample.fade > 0) {
    ctx.save();
    ctx.globalAlpha = sample.fade * 0.96;
    ctx.fillStyle = '#f5ecd8';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.restore();
  }
}
