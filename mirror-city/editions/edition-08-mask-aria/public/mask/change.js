import { drawSichuanMask } from './mask.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const TAU = Math.PI * 2;
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (value) => { const t = clamp(value); return t * t * (3 - 2 * t); };

export function sampleMaskChange(seed, progress, { reducedMotion = false } = {}) {
  const p = clamp(progress);
  const t = clamp(p / 0.78);
  const cycles = reducedMotion ? 5 : 11;
  const cycle = Math.pow(t, 1.85) * cycles;
  const step = Math.min(cycles, Math.floor(cycle));
  const local = cycle - step;
  const appear = smooth(clamp((p - 0.02) / 0.08));
  const flash = (1 - clamp(local / 0.32)) * appear * (1 - smooth(clamp((p - 0.75) / 0.06)));
  const zoom = smooth(clamp((p - 0.58) / 0.22));
  const vanish = smooth(clamp((p - 0.78) / 0.22));
  return {
    phase: p < 0.78 ? 'change' : 'vanish',
    progress: p,
    cycle,
    step,
    local,
    flash,
    appear,
    zoom,
    vanish,
    cycles,
    reducedMotion
  };
}

function lookFor(step, offset = 0) {
  const index = (step + offset) % 12;
  return { paletteIndex: index % 6, variant: (index + Math.floor(index / 6)) % 6 };
}

function drawBurstRays(ctx, paletteIndex, strength) {
  if (strength <= 0.02) return;
  const colors = ['#f7ead1', '#e2aa3e', '#c92a35'];
  ctx.save();
  ctx.translate(960, 540);
  ctx.rotate(strength * 0.6);
  for (let i = 0; i < 18; i += 1) {
    const angle = (i / 18) * TAU;
    const inner = 220 + (i % 3) * 50;
    const outer = 680 + (i % 4) * 130;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
    ctx.lineTo(Math.cos(angle + 0.035) * outer, Math.sin(angle + 0.035) * outer);
    ctx.lineTo(Math.cos(angle - 0.035) * outer, Math.sin(angle - 0.035) * outer);
    ctx.closePath();
    ctx.fillStyle = colors[(i + paletteIndex) % colors.length];
    ctx.globalAlpha = strength * (0.12 + (i % 3) * 0.045);
    ctx.fill();
  }
  ctx.restore();
}

export function drawMaskChange(ctx, scene, sample, frame = {}) {
  const source = frame.source;
  ctx.fillStyle = '#100a0b';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  if (sample.phase === 'vanish') {
    const glow = ctx.createRadialGradient(960, 540, 20, 960, 540, 820);
    glow.addColorStop(0, 'rgba(238,178,72,0.28)');
    glow.addColorStop(1, 'rgba(16,10,11,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    const finalLook = lookFor(sample.step);
    const scale = 5.8 + sample.vanish * 0.55;
    drawSichuanMask(ctx, {
      x: 960, y: 540, scale, rotation: 0, flip: false,
      paletteIndex: finalLook.paletteIndex, variant: finalLook.variant,
      alpha: 1 - sample.vanish
    });
    if (sample.vanish > 0.25) {
      ctx.save();
      ctx.fillStyle = '#100a0b';
      ctx.globalAlpha = smooth(clamp((sample.vanish - 0.25) / 0.75));
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.restore();
    }
    return;
  }

  if (!source || sample.appear <= 0.001) {
    if (source) ctx.drawImage(source, 0, 0);
    return;
  }

  const heroLook = lookFor(sample.step);
  const palette = sample.step % 6;
  const imageScale = 1.012 + (sample.step % 3) * 0.011 + sample.zoom * 0.075;
  const dx = Math.sin(sample.step * 2.3) * 10 * (1 - sample.zoom);
  const dy = Math.cos(sample.step * 1.7) * 7 * (1 - sample.zoom);
  const rotation = Math.sin(sample.step * 1.3) * 0.012 * (1 - sample.zoom);

  ctx.save();
  ctx.translate(WIDTH / 2 + dx, HEIGHT / 2 + dy);
  ctx.rotate(rotation);
  ctx.scale(imageScale, imageScale);
  ctx.drawImage(source, -WIDTH / 2, -HEIGHT / 2, WIDTH, HEIGHT);
  ctx.restore();

  // Whole-picture color flash for each face change.
  ctx.save();
  ctx.fillStyle = ['#c92a35', '#171214', '#1d686b', '#274e9c', '#dda33a', '#f0e5cf'][palette];
  ctx.globalAlpha = 0.1 + sample.flash * 0.12 + sample.zoom * 0.08;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = '#fff1d2';
  ctx.globalAlpha = sample.flash * 0.13;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.restore();

  drawBurstRays(ctx, palette, sample.flash);

  if (sample.zoom < 0.995) {
    const sideAlpha = (1 - sample.zoom) * sample.appear;
    const leftLook = lookFor(sample.step, 2);
    const rightLook = lookFor(sample.step, 4);
    drawSichuanMask(ctx, {
      x: 430, y: 540 + (sample.step % 2 ? 18 : -12), scale: 0.58 + (sample.step % 2) * 0.07,
      rotation: -0.06, flip: false, paletteIndex: leftLook.paletteIndex, variant: leftLook.variant, alpha: sideAlpha * 0.92
    });
    drawSichuanMask(ctx, {
      x: 1490, y: 540 + (sample.step % 2 ? -14 : 20), scale: 0.58 + (sample.step % 3) * 0.045,
      rotation: 0.06, flip: true, paletteIndex: rightLook.paletteIndex, variant: rightLook.variant, alpha: sideAlpha * 0.92
    });
  }

  const heroScale = 1.24 + (sample.step % 3) * 0.05 + sample.zoom * 4.55;
  drawSichuanMask(ctx, {
    x: 960, y: 540 + (1 - sample.zoom) * 12,
    scale: heroScale,
    rotation: Math.sin(sample.step * 1.9) * 0.02 * (1 - sample.zoom),
    flip: sample.step % 4 === 3,
    paletteIndex: heroLook.paletteIndex,
    variant: heroLook.variant,
    alpha: 0.96
  });
}
