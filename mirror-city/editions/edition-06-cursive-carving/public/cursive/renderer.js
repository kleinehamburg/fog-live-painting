import { createRng, hashString } from '../../../../shared/deterministic.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const TAU = Math.PI * 2;
const paintingCache = new WeakMap();
const paperCache = new WeakMap();

function createSurface(width, height) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function samplePath(points, steps = 9) {
  if (points.length < 2) return points;
  const output = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    for (let j = 0; j < steps; j += 1) {
      const t = j / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      output.push([x, y]);
    }
  }
  output.push(points[points.length - 1]);
  return output;
}

function strokeGeometry(stroke) {
  const sampled = samplePath(stroke.points);
  const points = [];
  let total = 0;
  const cumulative = [0];
  for (let i = 1; i < sampled.length; i += 1) {
    total += Math.hypot(sampled[i][0] - sampled[i - 1][0], sampled[i][1] - sampled[i - 1][1]);
    cumulative.push(total);
  }
  for (let i = 0; i < sampled.length; i += 1) {
    const prev = sampled[Math.max(0, i - 1)];
    const next = sampled[Math.min(sampled.length - 1, i + 1)];
    const dx = next[0] - prev[0];
    const dy = next[1] - prev[1];
    const length = Math.hypot(dx, dy) || 1;
    const nx = -dy / length;
    const ny = dx / length;
    const t = total > 0 ? cumulative[i] / total : i / Math.max(1, sampled.length - 1);
    const profile = 0.12 + 0.88 * Math.pow(Math.max(0, Math.sin(Math.PI * t)), stroke.cap);
    const wobble = 0.9 + 0.1 * Math.sin(t * 15 + stroke.seed);
    const half = stroke.width * profile * wobble * 0.5;
    points.push({ x: sampled[i][0], y: sampled[i][1], nx, ny, half, t });
  }
  return points;
}

function polygonFor(points, scale = 1) {
  const left = points.map((point) => [point.x + point.nx * point.half * scale, point.y + point.ny * point.half * scale]);
  const right = points.map((point) => [point.x - point.nx * point.half * scale, point.y - point.ny * point.half * scale]).reverse();
  return [...left, ...right];
}

function fillPolygon(ctx, polygon) {
  ctx.beginPath();
  polygon.forEach(([x, y], index) => {
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fill();
}

function drawBrush(ctx, stroke, scene) {
  const points = strokeGeometry(stroke);
  if (points.length < 2) return;
  const main = polygonFor(points, 1);
  const bleed = polygonFor(points, 1.34);
  ctx.save();
  ctx.fillStyle = stroke.color;
  ctx.globalAlpha = stroke.alpha * 0.1;
  fillPolygon(ctx, bleed);
  ctx.globalAlpha = stroke.alpha;
  fillPolygon(ctx, main);
  ctx.beginPath();
  ctx.arc(points[0].x, points[0].y, Math.max(1.5, points[0].half * 0.55), 0, TAU);
  ctx.arc(points[points.length - 1].x, points[points.length - 1].y, Math.max(1, points[points.length - 1].half * 0.45), 0, TAU);
  ctx.fill();

  const rng = createRng(stroke.seed);
  const streaks = 4 + (stroke.seed % 3);
  for (let j = 0; j < streaks; j += 1) {
    const start = Math.floor(points.length * (0.12 + rng.next() * 0.42));
    const length = Math.max(2, Math.floor(points.length * (0.12 + rng.next() * 0.24)));
    const offset = (rng.next() - 0.5) * stroke.width * 0.62;
    const alpha = stroke.alpha * stroke.dry * (0.18 + rng.next() * 0.25);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = scene.paper;
    ctx.lineWidth = Math.max(1.1, stroke.width * (0.035 + rng.next() * 0.04));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    const end = Math.min(points.length - 1, start + length);
    for (let k = start; k <= end; k += 1) {
      const px = points[k].x + points[k].nx * offset;
      const py = points[k].y + points[k].ny * offset;
      if (k === start) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawWash(ctx, wash) {
  ctx.save();
  ctx.globalAlpha = wash.alpha;
  ctx.fillStyle = wash.color;
  ctx.beginPath();
  ctx.ellipse(wash.x, wash.y, wash.rx, wash.ry, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawDot(ctx, dot, index, scene) {
  const seed = hashString(`${scene.seed}:${index}:${dot.x}`);
  const squash = dot.squash || 0.9;
  ctx.save();
  ctx.translate(dot.x, dot.y);
  ctx.rotate(dot.rotation || 0);
  ctx.fillStyle = dot.color;
  ctx.globalAlpha = dot.alpha * 0.14;
  ctx.beginPath();
  ctx.ellipse(0, 0, dot.radius * 1.42, dot.radius * 1.15 * squash, 0, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = dot.alpha;
  ctx.beginPath();
  ctx.ellipse(0, 0, dot.radius, dot.radius * squash, 0, 0, TAU);
  ctx.fill();
  const satellite = 1 + (seed % 3);
  ctx.globalAlpha = dot.alpha * 0.72;
  ctx.beginPath();
  ctx.arc(dot.radius * 1.2, -dot.radius * 0.6, Math.max(1, dot.radius * 0.18), 0, TAU);
  if (satellite > 1) ctx.arc(-dot.radius * 1.1, dot.radius * 0.7, Math.max(1, dot.radius * 0.14), 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawSeal(ctx, seal, index, scene) {
  const seed = hashString(`${scene.seed}:seal:${index}`);
  const size = seal.size;
  const points = [
    [-0.5, -0.48], [-0.42, -0.5], [0.44, -0.49], [0.5, -0.43],
    [0.49, 0.44], [0.43, 0.5], [-0.43, 0.49], [-0.5, 0.42]
  ].map(([x, y], i) => {
    const jitter = ((seed + i * 71) % 13) / 13 - 0.5;
    return [x * size + jitter * 4, y * size + jitter * 3];
  });
  ctx.save();
  ctx.translate(seal.x, seal.y);
  ctx.rotate(seal.rotation * Math.PI / 180);
  ctx.globalAlpha = seal.alpha;
  ctx.fillStyle = scene.seal;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = scene.paper;
  ctx.globalAlpha = seal.alpha * 0.8;
  ctx.lineWidth = Math.max(3, size * 0.045);
  ctx.strokeRect(-size * 0.39, -size * 0.39, size * 0.78, size * 0.78);

  // Non-readable incised marks: open ribbons, arcs and broken bars, never typographic characters.
  ctx.strokeStyle = scene.paper;
  ctx.fillStyle = scene.paper;
  ctx.globalAlpha = seal.alpha * 0.92;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const variant = Math.abs(Number(seal.pattern) || 0) % 5;
  ctx.save();
  ctx.scale(size, size);
  ctx.lineWidth = 0.055;
  ctx.beginPath();
  if (variant === 0) {
    ctx.moveTo(-0.28, -0.2);
    ctx.quadraticCurveTo(-0.08, -0.34, 0.12, -0.12);
    ctx.quadraticCurveTo(0.28, 0.06, 0.08, 0.26);
    ctx.moveTo(-0.22, 0.18);
    ctx.lineTo(0.24, 0.06);
  } else if (variant === 1) {
    ctx.arc(-0.04, 0.02, 0.19, 0.3, 4.9);
    ctx.moveTo(0.18, -0.26);
    ctx.lineTo(-0.2, 0.24);
    ctx.moveTo(-0.24, -0.16);
    ctx.quadraticCurveTo(0.0, 0.02, 0.23, -0.2);
  } else if (variant === 2) {
    ctx.moveTo(-0.26, -0.22);
    ctx.quadraticCurveTo(0.02, -0.02, 0.24, 0.24);
    ctx.moveTo(-0.22, 0.22);
    ctx.quadraticCurveTo(0.03, 0.04, 0.22, -0.22);
    ctx.moveTo(-0.2, 0.02);
    ctx.lineTo(0.2, 0.02);
  } else if (variant === 3) {
    ctx.arc(0, 0, 0.16, 0.5, 4.6);
    ctx.moveTo(-0.26, -0.22);
    ctx.lineTo(0.26, 0.22);
    ctx.moveTo(-0.26, 0.22);
    ctx.lineTo(0.26, -0.22);
  } else {
    ctx.moveTo(-0.26, 0.18);
    ctx.bezierCurveTo(-0.08, -0.28, 0.08, 0.28, 0.26, -0.16);
    ctx.moveTo(-0.22, -0.2);
    ctx.lineTo(0.02, -0.04);
    ctx.moveTo(0.0, 0.06);
    ctx.lineTo(0.22, 0.22);
  }
  ctx.stroke();
  for (let i = 0; i < 3; i += 1) {
    const px = -0.28 + (((seed + i * 37) % 100) / 100) * 0.56;
    const py = -0.28 + (((seed + i * 53) % 100) / 100) * 0.56;
    ctx.beginPath();
    ctx.arc(px, py, 0.028 + (i % 2) * 0.012, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  ctx.globalAlpha = seal.alpha * 0.35;
  ctx.fillStyle = scene.paper;
  for (let i = 0; i < 6; i += 1) {
    const px = (((seed + i * 29) % 100) / 100 - 0.5) * size * 0.78;
    const py = (((seed + i * 43) % 100) / 100 - 0.5) * size * 0.78;
    ctx.beginPath();
    ctx.arc(px, py, 1.2 + (i % 3), 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function paintPaperBase(ctx, scene) {
  ctx.fillStyle = scene.paper;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const glow = ctx.createRadialGradient(960, 500, 80, 960, 540, 1180);
  glow.addColorStop(0, 'rgba(255,251,240,0.46)');
  glow.addColorStop(0.58, 'rgba(255,247,232,0.12)');
  glow.addColorStop(1, 'rgba(128,96,58,0.12)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const rng = createRng(hashString(`paper:${scene.seed}`));
  for (let i = 0; i < 420; i += 1) {
    const x = rng.next() * WIDTH;
    const y = rng.next() * HEIGHT;
    const length = 5 + rng.next() * 23;
    const angle = (rng.next() - 0.5) * 0.7;
    ctx.globalAlpha = 0.035 + rng.next() * 0.065;
    ctx.strokeStyle = rng.chance(0.55) ? '#7e694c' : '#fffdf4';
    ctx.lineWidth = 0.8 + rng.next() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 6; i += 1) {
    const x = rng.next() * WIDTH;
    const y = rng.next() * HEIGHT;
    ctx.fillStyle = i % 2 ? '#9b7a4c' : '#fff8e7';
    ctx.globalAlpha = 0.022 + (i % 3) * 0.01;
    ctx.beginPath();
    ctx.ellipse(x, y, 120 + rng.next() * 180, 60 + rng.next() * 90, rng.next() * TAU, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function getPaintingLayer(scene) {
  let layer = paintingCache.get(scene);
  if (layer) return layer;
  layer = createSurface(WIDTH, HEIGHT);
  const ctx = layer.getContext('2d');
  paintPaperBase(ctx, scene);
  scene.washes.forEach((wash) => drawWash(ctx, wash));
  scene.strokes.forEach((stroke) => drawBrush(ctx, stroke, scene));
  scene.dots.forEach((dot, index) => drawDot(ctx, dot, index, scene));
  scene.seals.forEach((seal, index) => drawSeal(ctx, seal, index, scene));
  const rng = createRng(hashString(`speck:${scene.seed}`));
  for (let i = 0; i < 42; i += 1) {
    ctx.save();
    ctx.globalAlpha = 0.18 + rng.next() * 0.34;
    ctx.fillStyle = scene.ink;
    ctx.beginPath();
    ctx.ellipse(rng.next() * WIDTH, rng.next() * HEIGHT, 1 + rng.next() * 3.2, 0.8 + rng.next() * 2.4, rng.next() * TAU, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  paintingCache.set(scene, layer);
  return layer;
}

export function getCursiveLayer(scene) {
  return getPaintingLayer(scene);
}

export function drawCursiveScene(ctx, scene, frame = {}) {
  const time = frame.time || 0;
  const intro = frame.intro ?? 1;
  const reducedMotion = Boolean(frame.reducedMotion);
  const layer = getPaintingLayer(scene);

  ctx.fillStyle = scene.paper;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const motion = reducedMotion ? 0 : 1;
  const driftX = Math.sin(time * 0.19 + 0.7) * 4.2 * motion;
  const driftY = Math.cos(time * 0.16) * 2.4 * motion;
  const breath = Math.sin(time * 0.22) * 0.003 * motion;
  const scale = 1.012 + breath + (1 - intro) * 0.03;

  ctx.save();
  ctx.globalAlpha = intro;
  ctx.translate(WIDTH / 2 + driftX, HEIGHT / 2 + driftY);
  ctx.scale(scale, scale);
  ctx.translate(-WIDTH / 2, -HEIGHT / 2);
  ctx.drawImage(layer, 0, 0);
  ctx.restore();

  if (!reducedMotion) {
    const sheen = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
    sheen.addColorStop(0, 'rgba(255,248,228,0)');
    sheen.addColorStop(0.48, `rgba(255,248,228,${0.035 + 0.018 * Math.sin(time * 0.35)})`);
    sheen.addColorStop(1, 'rgba(255,248,228,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }
}
