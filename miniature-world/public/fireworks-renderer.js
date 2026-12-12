import { sampleDissolve } from './dissolve.js';

const PAPER = '#eee7d8';

function drawInkBleeds(ctx, state, progress) {
  if (!state.inkBleeds) return;
  const local = Math.min(1, progress / 0.55);
  ctx.save();
  for (const bleed of state.inkBleeds) {
    const t = Math.max(0, Math.min(1, (local - bleed.delay) / (1 - bleed.delay)));
    ctx.globalAlpha = 0.08 * (1 - t * 0.55);
    ctx.fillStyle = bleed.tone;
    ctx.beginPath();
    ctx.arc(bleed.x, bleed.y, bleed.radius * (0.4 + t), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawInkDrops(ctx, state, progress) {
  if (!state.inkDrops) return;
  const local = Math.max(0, Math.min(1, (progress - 0.16) / 0.55));
  ctx.save();
  for (const drop of state.inkDrops) {
    const t = Math.max(0, Math.min(1, (local - drop.delay) / (1 - drop.delay)));
    const x = drop.x + drop.dx * t;
    const y = drop.y + drop.dy * t + 74 * t * t;
    ctx.globalAlpha = drop.opacity * (1 - t * 0.6);
    ctx.fillStyle = '#292a26';
    ctx.beginPath();
    ctx.arc(x, y, drop.size * (1 - t * 0.35), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFiberStrands(ctx, state, progress) {
  if (!state.fiberStrands) return;
  const local = Math.max(0, Math.min(1, (progress - 0.12) / 0.6));
  ctx.save();
  ctx.strokeStyle = '#69675c';
  ctx.lineWidth = 0.8;
  for (const strand of state.fiberStrands) {
    const t = Math.max(0, Math.min(1, (local - strand.delay) / (1 - strand.delay)));
    ctx.globalAlpha = 0.32 * (1 - t * 0.7);
    ctx.beginPath();
    ctx.moveTo(strand.x, strand.y);
    ctx.lineTo(strand.x + Math.cos(strand.angle) * strand.length * (0.4 + t), strand.y + Math.sin(strand.angle) * strand.length * (0.4 + t));
    ctx.stroke();
  }
  ctx.restore();
}

function drawPaperShards(ctx, state, progress) {
  const local = Math.max(0, Math.min(1, (progress - 0.22) / 0.55));
  ctx.save();
  ctx.globalAlpha = 0.42 * (1 - local * 0.72);
  for (const shard of state.paperShards) {
    const t = Math.max(0, Math.min(1, (local - shard.delay) / (1 - shard.delay)));
    const x = shard.x + shard.dx * t;
    const y = shard.y + shard.dy * t + 90 * t * t;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(shard.rotation + t * 2.6);
    ctx.fillStyle = shard.color;
    ctx.strokeStyle = 'rgba(52, 58, 59, 0.52)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-shard.size, -shard.size * 0.45);
    ctx.lineTo(shard.size, -shard.size * 0.65);
    ctx.lineTo(shard.size * 0.72, shard.size * 0.55);
    ctx.lineTo(-shard.size * 0.8, shard.size * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawBursts(ctx, state, progress) {
  ctx.save();
  ctx.lineCap = 'round';
  for (const burst of state.bursts) {
    const t = Math.max(0, Math.min(1, (progress - 0.28 - burst.delay) / 0.38));
    if (t <= 0) continue;
    const fade = Math.max(0, 1 - Math.max(0, t - 0.72) / 0.28);
    ctx.globalAlpha = 0.75 * fade;
    for (const particle of burst.particles) {
      const distance = particle.speed * Math.sin(Math.min(1, t) * Math.PI * 0.5);
      const x = burst.x + Math.cos(particle.angle) * distance;
      const y = burst.y + Math.sin(particle.angle) * distance + particle.gravity * t * t;
      ctx.strokeStyle = particle.color;
      ctx.fillStyle = particle.color;
      ctx.lineWidth = particle.size;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - Math.cos(particle.angle) * 7, y - Math.sin(particle.angle) * 7);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, particle.size * 0.75, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawSmoke(ctx, state, progress) {
  const t = Math.max(0, Math.min(1, (progress - 0.3) / 0.64));
  if (t <= 0) return;
  ctx.save();
  ctx.globalAlpha = 0.055 * (1 - t * 0.65);
  for (const cloud of state.smoke) {
    ctx.fillStyle = cloud.color;
    ctx.beginPath();
    ctx.arc(cloud.x + cloud.driftX * t, cloud.y + cloud.driftY * t, cloud.radius * (0.7 + t * 0.8), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawFireworks(ctx, state, rawProgress, { reducedMotion = false } = {}) {
  const progress = Math.min(1, Math.max(0, rawProgress));
  const sample = sampleDissolve(state, progress, { reducedMotion });
  if (reducedMotion) {
    ctx.save();
    ctx.globalAlpha = Math.sin(progress * Math.PI) * 0.72;
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, 1920, 1080);
    ctx.restore();
    return sample;
  }
  drawSmoke(ctx, state, progress);
  drawInkBleeds(ctx, state, progress);
  drawInkDrops(ctx, state, progress);
  drawFiberStrands(ctx, state, progress);
  drawPaperShards(ctx, state, progress);
  drawBursts(ctx, state, progress);
  if (sample.phase === 'reform') {
    ctx.save();
    ctx.globalAlpha = Math.min(1, sample.inkOpacity);
    ctx.strokeStyle = 'rgba(52, 58, 59, 0.22)';
    ctx.lineWidth = 0.8;
    for (let index = 0; index < 28; index += 1) {
      const y = 240 + index * 18;
      ctx.beginPath();
      ctx.moveTo(300, y);
      ctx.lineTo(300 + 220 * sample.inkOpacity, y);
      ctx.stroke();
    }
    ctx.restore();
  }
  return sample;
}
