import { createRng, hashString } from '../../../../shared/deterministic.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const TAU = Math.PI * 2;
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (value) => { const t = clamp(value); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

const rigCache = new Map();
let stageBackground = null;

function createSurface(width, height) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function sampleExplosion(seed, progress, { reducedMotion = false } = {}) {
  const p = clamp(progress);
  const crack = smooth(clamp(p / 0.2));
  const burst = clamp((p - 0.18) / 0.64);
  const fade = smooth(clamp((p - 0.82) / 0.18));
  const phase = p < 0.19 ? 'crack' : p < 0.83 ? 'shatter' : 'clear';
  return { phase, progress: p, crack, burst, fade, reducedMotion };
}

function edgeTarget(bx, by, angle) {
  const dx = Math.cos(angle), dy = Math.sin(angle);
  let distance = 1400;
  if (dx > 0) distance = Math.min(distance, (WIDTH - bx) / dx);
  if (dx < 0) distance = Math.min(distance, -bx / dx);
  if (dy > 0) distance = Math.min(distance, (HEIGHT - by) / dy);
  if (dy < 0) distance = Math.min(distance, -by / dy);
  return [bx + dx * distance, by + dy * distance];
}

function buildCrackBranches(seed, blast) {
  const rng = createRng(hashString(`porcelain-cracks:${seed}`));
  const branches = [];
  const makeBranch = (startX, startY, targetX, targetY, segments, secondary) => {
    const points = [];
    const baseAngle = Math.atan2(targetY - startY, targetX - startX);
    const length = Math.hypot(targetX - startX, targetY - startY);
    let side = rng.chance(0.5) ? 1 : -1;
    for (let i = 0; i <= segments; i += 1) {
      const t = i / segments;
      const along = length * t;
      const jitter = i === 0 || i === segments ? 0 : (rng.next() * 0.72 + 0.18) * 34 * (i % 2 ? 1 : -1) * side;
      side = -side;
      points.push([startX + Math.cos(baseAngle) * along + Math.cos(baseAngle + Math.PI / 2) * jitter, startY + Math.sin(baseAngle) * along + Math.sin(baseAngle + Math.PI / 2) * jitter]);
    }
    branches.push({ points, secondary, startDelay: secondary ? 0.22 + rng.next() * 0.12 : rng.next() * 0.08 });
  };
  for (let i = 0; i < 9; i += 1) {
    const angle = (i / 9) * TAU + (rng.next() - 0.5) * 0.35;
    const [tx, ty] = edgeTarget(blast.x, blast.y, angle);
    makeBranch(blast.x, blast.y, tx, ty, 11, false);
  }
  for (let i = 0; i < 8; i += 1) {
    const angle = rng.next() * TAU;
    const [tx, ty] = edgeTarget(blast.x, blast.y, angle);
    const offset = 0.35 + rng.next() * 0.42;
    const sx = lerp(blast.x, tx, offset), sy = lerp(blast.y, ty, offset);
    const branchAngle = angle + (rng.chance(0.5) ? 1 : -1) * (0.55 + rng.next() * 0.55);
    const length = 180 + rng.next() * 300;
    makeBranch(sx, sy, sx + Math.cos(branchAngle) * length, sy + Math.sin(branchAngle) * length, 5, true);
  }
  return branches;
}

export function buildPorcelainRig(seed) {
  const key = Number(seed) >>> 0;
  if (rigCache.has(key)) return rigCache.get(key);
  if (rigCache.size > 10) rigCache.clear();
  const rng = createRng(hashString(`porcelain-rig:${key}`));
  const cols = 8, rows = 4;
  const xs = Array.from({ length: cols + 1 }, (_, i) => (WIDTH / cols) * i);
  const ys = Array.from({ length: rows + 1 }, (_, i) => (HEIGHT / rows) * i);
  const grid = [];
  for (let r = 0; r <= rows; r += 1) {
    grid.push([]);
    for (let c = 0; c <= cols; c += 1) {
      const interior = r > 0 && r < rows && c > 0 && c < cols;
      grid[r].push({ x: xs[c] + (interior ? rng.int(-24, 24) : 0), y: ys[r] + (interior ? rng.int(-18, 18) : 0) });
    }
  }
  const blast = { x: WIDTH * (0.5 + (rng.next() - 0.5) * 0.16), y: HEIGHT * (0.48 + (rng.next() - 0.5) * 0.1) };
  const shards = [];
  const addTriangle = (a, b, c) => {
    const src = [a, b, c];
    const scx = (a.x + b.x + c.x) / 3, scy = (a.y + b.y + c.y) / 3;
    const vx = scx - blast.x, vy = scy - blast.y;
    const dist = Math.hypot(vx, vy);
    const baseAngle = dist > 12 ? Math.atan2(vy, vx) : rng.next() * TAU;
    const angle = baseAngle + (rng.next() - 0.5) * 0.34;
    shards.push({
      src,
      center: { x: scx, y: scy },
      dx: Math.cos(angle),
      dy: Math.sin(angle),
      speed: 0.82 + rng.next() * 0.5 + (1 - Math.min(1, dist / 900)) * 0.25,
      delay: clamp(Math.min(1, dist / 1000) * 0.1 + rng.next() * 0.04, 0, 0.14),
      spin: (rng.next() - 0.5) * 4.8,
      tone: rng.next(),
      z: rng.next()
    });
  };
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const tl = grid[r][c], tr = grid[r][c + 1], br = grid[r + 1][c + 1], bl = grid[r + 1][c];
      addTriangle(tl, tr, br);
      addTriangle(tl, br, bl);
    }
  }
  shards.sort((a, b) => a.z - b.z);
  const rig = { blast, shards, cracks: buildCrackBranches(key, blast) };
  rigCache.set(key, rig);
  return rig;
}

function getStageBackground() {
  if (stageBackground) return stageBackground;
  stageBackground = createSurface(WIDTH, HEIGHT);
  const ctx = stageBackground.getContext('2d');
  ctx.fillStyle = '#edf3f1';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const glow = ctx.createRadialGradient(960, 500, 80, 960, 540, 1180);
  glow.addColorStop(0, 'rgba(255,255,255,0.72)');
  glow.addColorStop(0.62, 'rgba(224,238,244,0.22)');
  glow.addColorStop(1, 'rgba(107,144,181,0.24)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const rng = createRng(1707);
  for (let i = 0; i < 220; i += 1) {
    ctx.fillStyle = i % 3 ? '#ffffff' : '#7ca3c9';
    ctx.globalAlpha = 0.16 + rng.next() * 0.18;
    ctx.beginPath();
    ctx.arc(rng.next() * WIDTH, rng.next() * HEIGHT, 0.8 + rng.next() * 2, 0, TAU);
    ctx.fill();
  }
  return stageBackground;
}

function drawCracks(ctx, cracks, progress, blast) {
  if (progress <= 0) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const branch of cracks) {
    const span = 1 - branch.startDelay;
    const fraction = clamp((progress - branch.startDelay) / span);
    if (fraction <= 0) continue;
    const points = branch.points;
    const count = Math.max(2, Math.ceil(points.length * fraction));
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < count; i += 1) ctx.lineTo(points[i][0], points[i][1]);
    ctx.strokeStyle = 'rgba(78,116,160,0.24)';
    ctx.lineWidth = branch.secondary ? 7 : 12;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < count; i += 1) ctx.lineTo(points[i][0], points[i][1]);
    ctx.strokeStyle = branch.secondary ? 'rgba(12,33,65,0.8)' : 'rgba(7,21,48,0.94)';
    ctx.lineWidth = branch.secondary ? 3.4 : 6.2;
    ctx.stroke();
    ctx.save();
    ctx.translate(-1.8, -1.8);
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < count; i += 1) ctx.lineTo(points[i][0], points[i][1]);
    ctx.strokeStyle = 'rgba(255,255,255,0.82)';
    ctx.lineWidth = branch.secondary ? 1.4 : 2.4;
    ctx.stroke();
    ctx.restore();
  }
  if (progress > 0.55) {
    const glow = ctx.createRadialGradient(blast.x, blast.y, 0, blast.x, blast.y, 240);
    glow.addColorStop(0, `rgba(255,255,255,${0.22 * (progress - 0.55) / 0.45})`);
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(blast.x - 250, blast.y - 250, 500, 500);
  }
  ctx.restore();
}

function affineFor(src, dst) {
  const u1x = src[1].x - src[0].x, u1y = src[1].y - src[0].y;
  const u2x = src[2].x - src[0].x, u2y = src[2].y - src[0].y;
  const v1x = dst[1].x - dst[0].x, v1y = dst[1].y - dst[0].y;
  const v2x = dst[2].x - dst[0].x, v2y = dst[2].y - dst[0].y;
  const det = u1x * u2y - u2x * u1y;
  if (Math.abs(det) < 0.0001) return null;
  const a = (v1x * u2y - v2x * u1y) / det;
  const c = (v2x * u1x - v1x * u2x) / det;
  const b = (v1y * u2y - v2y * u1y) / det;
  const d = (v2y * u1x - v1y * u2x) / det;
  return [a, b, c, d, dst[0].x - a * src[0].x - c * src[0].y, dst[0].y - b * src[0].x - d * src[0].y];
}

function expandedTriangle(points, amount) {
  const cx = (points[0].x + points[1].x + points[2].x) / 3;
  const cy = (points[0].y + points[1].y + points[2].y) / 3;
  return points.map((point) => {
    const dx = point.x - cx, dy = point.y - cy;
    const length = Math.hypot(dx, dy) || 1;
    return { x: point.x + dx / length * amount, y: point.y + dy / length * amount };
  });
}

function rotateVector(x, y, angle) {
  const cos = Math.cos(angle), sin = Math.sin(angle);
  return [x * cos - y * sin, x * sin + y * cos];
}

function drawShard(ctx, source, shard, dest, alpha) {
  const matrix = affineFor(shard.src, dest);
  if (!matrix) return;
  const clip = expandedTriangle(dest, 1.3);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(clip[0].x, clip[0].y);
  ctx.lineTo(clip[1].x, clip[1].y);
  ctx.lineTo(clip[2].x, clip[2].y);
  ctx.closePath();
  ctx.clip();
  ctx.setTransform(...matrix);
  ctx.drawImage(source, 0, 0);
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,0.82)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(dest[0].x, dest[0].y);
  ctx.lineTo(dest[1].x, dest[1].y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(15,39,78,0.56)';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(dest[1].x, dest[1].y);
  ctx.lineTo(dest[2].x, dest[2].y);
  ctx.lineTo(dest[0].x, dest[0].y);
  ctx.stroke();
  ctx.restore();
}

function drawChips(ctx, scene, sample, rig) {
  if (sample.burst <= 0.02) return;
  const rng = createRng(hashString(`porcelain-chips:${scene.seed}`));
  const colors = [scene.palette[4], scene.palette[3], scene.palette[1], scene.palette[0]];
  const ease = sample.reducedMotion ? sample.burst : 1 - Math.pow(1 - sample.burst, 2.2);
  for (let i = 0; i < 82; i += 1) {
    const angle = rng.next() * TAU;
    const speed = 540 + rng.next() * 1200;
    const size = 3.5 + rng.next() * 11;
    const spin = (rng.next() - 0.5) * 5;
    const gravity = sample.reducedMotion ? 0 : sample.burst * sample.burst * 150;
    const x = rig.blast.x + Math.cos(angle) * ease * speed;
    const y = rig.blast.y + Math.sin(angle) * ease * speed + gravity;
    if (x < -40 || x > WIDTH + 40 || y < -40 || y > HEIGHT + 40) continue;
    const alpha = (1 - smooth(clamp((sample.burst - 0.7) / 0.3))) * (0.42 + rng.next() * 0.45);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(spin * ease);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.moveTo(-size, size * 0.4);
    ctx.lineTo(size * 0.7, -size * 0.5);
    ctx.lineTo(size * 0.25, size * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

export function drawPorcelainExplosion(ctx, scene, sample, frame = {}) {
  const source = frame.source;
  const rig = buildPorcelainRig(scene.seed);

  if (source && sample.phase === 'crack') {
    const shake = (1 - sample.progress / 0.19) * 2.6;
    const dx = Math.sin(sample.progress * 96) * shake;
    const dy = Math.cos(sample.progress * 79) * shake;
    ctx.drawImage(getStageBackground(), 0, 0);
    ctx.save();
    ctx.translate(WIDTH / 2 + dx, HEIGHT / 2 + dy);
    ctx.scale(1.006, 1.006);
    ctx.translate(-WIDTH / 2, -HEIGHT / 2);
    ctx.drawImage(source, 0, 0);
    drawCracks(ctx, rig.cracks, sample.crack, rig.blast);
    ctx.restore();
    return;
  }

  ctx.drawImage(getStageBackground(), 0, 0);
  if (sample.fade >= 0.999) return;

  if (source && sample.burst <= 0.0001) {
    ctx.drawImage(source, 0, 0);
    drawCracks(ctx, rig.cracks, 1, rig.blast);
    return;
  }

  if (source) {
    for (const shard of rig.shards) {
      const local = sample.reducedMotion ? sample.burst : clamp((sample.burst - shard.delay) / (1 - shard.delay));
      const ease = sample.reducedMotion ? local : 1 - Math.pow(1 - local, 2.6);
      const travel = ease * (sample.reducedMotion ? 360 : 460 + shard.speed * 380);
      const gravity = sample.reducedMotion ? 0 : local * local * 90;
      const dcx = shard.center.x + shard.dx * travel;
      const dcy = shard.center.y + shard.dy * travel + gravity;
      if (dcx < -700 || dcx > WIDTH + 700 || dcy < -700 || dcy > HEIGHT + 700) continue;
      const scale = 1 + (sample.reducedMotion ? 0 : Math.sin(local * Math.PI) * 0.14) - local * 0.24;
      const rotation = sample.reducedMotion ? 0 : shard.spin * ease;
      const dest = shard.src.map((vertex) => {
        const [rx, ry] = rotateVector((vertex.x - shard.center.x) * scale, (vertex.y - shard.center.y) * scale, rotation);
        return { x: dcx + rx, y: dcy + ry };
      });
      const alpha = 1 - smooth(clamp((local - 0.64) / 0.36));
      if (alpha > 0.01) drawShard(ctx, source, shard, dest, alpha);
    }
  }

  const ringT = clamp((sample.progress - 0.18) / 0.34);
  if (ringT > 0 && ringT < 1) {
    const radius = 90 + (1 - Math.pow(1 - ringT, 2)) * 1950;
    ctx.save();
    ctx.globalAlpha = (1 - ringT) * 0.62;
    ctx.strokeStyle = '#f8fcff';
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.arc(rig.blast.x, rig.blast.y, radius, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = scene.palette[1];
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(rig.blast.x, rig.blast.y, radius + 8, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  drawChips(ctx, scene, sample, rig);

  if (sample.burst < 0.1) {
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = ((0.1 - sample.burst) / 0.1) * 0.22;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.restore();
  }

  if (sample.fade > 0) {
    ctx.save();
    ctx.globalAlpha = sample.fade;
    ctx.fillStyle = '#edf3f1';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.restore();
  }
}
