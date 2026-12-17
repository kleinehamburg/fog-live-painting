import { getWoodLayers, WIDTH, HEIGHT } from './renderer.js';
import { drawHerdAnimal } from './animals.js';

const TAU = Math.PI * 2;
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (value) => { const t = clamp(value); return t * t * (3 - 2 * t); };

export function sampleMigration(seed, progress, { reducedMotion = false } = {}) {
  const p = clamp(progress);
  const phase = p < 0.08 ? 'gather' : p < 0.86 ? 'migrate' : p < 0.94 ? 'empty' : 'fade';
  return {
    phase,
    progress: p,
    push: clamp((p - 0.03) / 0.84),
    herd: clamp(p / 0.9),
    fade: smooth(clamp((p - 0.88) / 0.12)),
    reducedMotion
  };
}

export function drawMigration(ctx, scene, sample, frame = {}) {
  const layers = getWoodLayers(scene);
  ctx.drawImage(layers.background, 0, 0);

  if (sample.progress < 0.004) {
    ctx.drawImage(layers.foreground, 0, 0);
    return;
  }

  const strips = 20;
  const stripW = WIDTH / strips;
  for (let i = strips - 1; i >= 0; i -= 1) {
    const nx = (i + 0.5) / strips;
    const start = 0.03 + nx * 0.4;
    const raw = clamp((sample.progress - start) / 0.43);
    const local = sample.reducedMotion ? raw : smooth(raw);
    const move = local * (WIDTH - i * stripW + stripW + 180);
    const destX = i * stripW + move;
    if (destX > WIDTH + 80) continue;

    const wave = sample.reducedMotion ? 0 : Math.sin(local * Math.PI);
    const dy = -wave * (10 + (i % 3) * 6) - local * 6;
    const rotation = wave * ((i % 2 ? 1 : -1) * 0.018);

    ctx.save();
    ctx.translate(destX + stripW / 2, HEIGHT / 2 + dy);
    ctx.rotate(rotation);
    ctx.drawImage(layers.foreground, i * stripW, 0, stripW + 1.5, HEIGHT, -stripW / 2, -HEIGHT / 2, stripW + 1.5, HEIGHT);
    if (local > 0.01) {
      ctx.fillStyle = `rgba(255,216,148,${0.2 * wave})`;
      ctx.fillRect(-stripW / 2, -HEIGHT / 2, 5, HEIGHT);
      ctx.fillStyle = `rgba(10,5,2,${0.24 * wave})`;
      ctx.fillRect(stripW / 2 - 5, -HEIGHT / 2, 5, HEIGHT);
    }
    ctx.restore();
  }

  if (!sample.reducedMotion && sample.progress > 0.06 && sample.progress < 0.93) {
    ctx.save();
    for (let i = 0; i < 13; i += 1) {
      const travel = ((sample.progress * 1.18 + i / 13) % 1.2);
      const x = -140 + travel * (WIDTH + 280);
      if (x < -70 || x > WIDTH + 70) continue;
      const y = 676 + (i % 4) * 82 + Math.sin(sample.progress * 20 + i) * 10;
      const radius = 16 + (i % 3) * 9;
      ctx.fillStyle = `rgba(213,160,91,${0.1 + (i % 3) * 0.035})`;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, TAU);
      ctx.arc(x + radius * 0.95, y - 6, radius * 0.7, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  const endProgress = 0.91;
  scene.herd.forEach((animal) => {
    const u = clamp((sample.progress - animal.start) / (endProgress - animal.start));
    if (u <= 0 || u >= 1) return;
    const eased = sample.reducedMotion ? u : 0.5 - 0.5 * Math.cos(Math.PI * u);
    const x = -330 + eased * (WIDTH + 700) - animal.order * 18;
    if (x < -440 || x > WIDTH + 440) return;
    drawHerdAnimal(ctx, { ...animal, x }, scene, sample);
  });

  if (sample.fade > 0) {
    ctx.save();
    ctx.globalAlpha = sample.fade;
    ctx.fillStyle = '#eadcc0';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.restore();
  }
}
