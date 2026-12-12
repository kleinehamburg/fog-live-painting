import { createRng, hashString } from './deterministic.js';

const COLORS = ['#181917', '#8a4036', '#bd7d3f', '#61787d', '#73806d'];

export function createPaintRainState(seed) {
  const rng = createRng(hashString(`${seed}:paint-rain`));
  const drops = Array.from({ length: 260 }, (_, index) => {
    const delay = Math.pow(rng.next(), 0.68) * 0.78;
    const targetY = 130 + rng.next() * 900;
    return {
      id: `drop-${index}`,
      x: 40 + rng.next() * 1840,
      targetY,
      delay,
      size: 2.5 + rng.next() * 24,
      stretch: 20 + rng.next() * 105,
      color: COLORS[index % COLORS.length],
      drift: (rng.next() - 0.5) * 24,
      travel: 0.14 + rng.next() * 0.17,
      landAt: 0,
      splashVectors: Array.from({ length: 10 }, () => ({ angle: rng.next() * Math.PI * 2, distance: 0.35 + rng.next() * 1.3, size: 0.6 + rng.next() * 2.8 }))
    };
  });
  for (const drop of drops) drop.landAt = drop.delay + drop.travel;
  const coverPools = Array.from({ length: 180 }, (_, index) => ({
    id: `pool-${index}`,
    x: rng.int(20, 1900),
    y: rng.int(80, 1040),
    radius: 22 + rng.next() * 50,
    delay: 0.48 + rng.next() * 0.4,
    stretchX: 0.8 + rng.next() * 0.7,
    stretchY: 0.55 + rng.next() * 0.55,
    angle: rng.next() * Math.PI,
    color: COLORS[index % COLORS.length],
    runoff: 8 + rng.next() * 42
  }));
  return { seed, drops, coverPools, colorFields: COLORS };
}

function easeInCubic(value) {
  return value * value * value;
}

function visibleDrops(state, progress) {
  return state.drops.filter((drop) => drop.delay <= progress).map((drop) => {
    const flight = Math.min(1, Math.max(0, (progress - drop.delay) / drop.travel));
    const eased = flight * flight * (3 - 2 * flight);
    const y = -60 + (drop.targetY + 60) * eased;
    const landed = progress >= drop.landAt;
    const wetProgress = landed ? Math.min(1, (progress - drop.landAt) / 0.24) : 0;
    return {
      ...drop,
      flight,
      y: landed ? drop.targetY : y,
      landed,
      wetProgress,
      wetRadius: drop.size * (0.9 + wetProgress * 3.4),
      splashOpacity: landed ? Math.max(0, 1 - wetProgress * 0.7) : 0
    };
  });
}

export function samplePaintRain(state, rawProgress, { reducedMotion = false } = {}) {
  const progress = Math.min(1, Math.max(0, rawProgress));
  if (reducedMotion) {
    return { phase: 'flow', progress, drops: [], splashes: [], wetSpreads: [], splashDots: [], coverOpacity: Math.min(1, progress * 1.15) };
  }
  const drops = visibleDrops(state, progress);
  const landed = drops.filter((drop) => drop.landed);
  const splashes = landed.map((drop) => ({ x: drop.x, y: drop.y, radius: drop.wetRadius, color: drop.color }));
  const wetSpreads = landed.map((drop) => ({ x: drop.x, y: drop.y, radius: drop.wetRadius, color: drop.color, progress: drop.wetProgress }));
  const splashDots = landed.flatMap((drop) => drop.splashVectors.map((vector) => ({
    x: drop.x + Math.cos(vector.angle) * drop.wetRadius * vector.distance,
    y: drop.y + Math.sin(vector.angle) * drop.wetRadius * vector.distance * 0.46,
    radius: vector.size * (0.5 + drop.splashOpacity),
    color: drop.color,
    opacity: drop.splashOpacity
  })));
  const phase = progress < 0.24 ? 'drizzle' : progress < 0.78 ? 'downpour' : 'cover';
  return { phase, progress, drops, splashes, wetSpreads, splashDots, coverOpacity: progress < 0.58 ? progress * 0.35 : Math.min(1, 0.2 + (progress - 0.58) / 0.22) };
}

export function drawPaintRain(ctx, state, rawProgress, { reducedMotion = false } = {}) {
  const sample = samplePaintRain(state, rawProgress, { reducedMotion });
  const progress = sample.progress;
  if (reducedMotion) {
    ctx.save();
    ctx.globalAlpha = sample.coverOpacity;
    state.colorFields.forEach((color, index) => {
      ctx.fillStyle = color;
      const width = 1920 * (0.35 + index * 0.12);
      ctx.fillRect(-80 + index * 330, -100 + progress * (index * 80), width, 1280);
    });
    ctx.restore();
    return sample;
  }

  ctx.save();
  for (const spread of sample.wetSpreads) {
    const glow = ctx.createRadialGradient(spread.x, spread.y, spread.radius * 0.2, spread.x, spread.y, spread.radius * 1.35);
    glow.addColorStop(0, spread.color);
    glow.addColorStop(0.62, spread.color);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.1 + spread.progress * 0.2;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(spread.x, spread.y, spread.radius * 1.35, spread.radius * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const drop of sample.drops) {
    if (drop.landed) continue;
    ctx.globalAlpha = 0.66 + drop.flight * 0.3;
    ctx.strokeStyle = drop.color;
    ctx.fillStyle = drop.color;
    ctx.lineWidth = Math.max(1, drop.size * 0.22);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(drop.x - drop.drift * 0.25, drop.y - drop.stretch);
    ctx.quadraticCurveTo(drop.x + drop.drift * 0.2, drop.y - drop.stretch * 0.35, drop.x, drop.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(drop.x, drop.y, Math.max(1.5, drop.size * 0.22), 0, Math.PI * 2);
    ctx.fill();
  }

  for (const dot of sample.splashDots) {
    ctx.globalAlpha = dot.opacity * 0.85;
    ctx.fillStyle = dot.color;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, dot.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const pool of state.coverPools) {
    if (progress < pool.delay) continue;
    const local = Math.min(1, (progress - pool.delay) / 0.28);
    ctx.save();
    ctx.translate(pool.x, pool.y);
    ctx.rotate(pool.angle);
    ctx.globalAlpha = 0.12 + local * 0.34;
    const gradient = ctx.createRadialGradient(0, 0, pool.radius * 0.18, 0, 0, pool.radius * 1.25);
    gradient.addColorStop(0, pool.color);
    gradient.addColorStop(0.68, pool.color);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.ellipse(0, 0, pool.radius * pool.stretchX * local, pool.radius * pool.stretchY * local, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.1 + local * 0.28;
    ctx.strokeStyle = pool.color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(pool.radius * 0.12, pool.runoff * local * 0.6, 0, pool.runoff * local);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
  return sample;
}
