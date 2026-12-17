import { createRng, hashString } from '../../../../shared/deterministic.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const COLS = 5;
const ROWS = 4;
const TAU = Math.PI * 2;
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (value) => { const t = clamp(value); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

const triangleCache = new Map();
let stageBackground = null;

function createSurface(width, height) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function sampleCrumple(seed, progress, { reducedMotion = false } = {}) {
  const p = clamp(progress);
  const fold = smooth(clamp((p - 0.04) / 0.68));
  const ballIn = smooth(clamp((p - 0.60) / 0.16));
  const ballOut = smooth(clamp((p - 0.88) / 0.12));
  const fade = smooth(clamp((p - 0.90) / 0.10));
  const phase = p < 0.10 ? 'lift' : p < 0.70 ? 'crumple' : p < 0.90 ? 'ball' : 'clear';
  return { phase, progress: p, fold, ballIn, ballOut, fade, reducedMotion };
}

function rotateVector(x, y, angle) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return [x * cos - y * sin, x * sin + y * cos];
}

export function buildCrumpleTriangles(seed) {
  const key = Number(seed) >>> 0;
  if (triangleCache.has(key)) return triangleCache.get(key);
  if (triangleCache.size > 12) triangleCache.clear();

  const rng = createRng(hashString(`crumple:${key}`));
  const xs = Array.from({ length: COLS + 1 }, (_, i) => (WIDTH / COLS) * i);
  const ys = Array.from({ length: ROWS + 1 }, (_, i) => (HEIGHT / ROWS) * i);
  const triangles = [];

  const addTriangle = (a, b, c) => {
    const src = [a, b, c].map(([x, y]) => ({ x, y }));
    const scx = (src[0].x + src[1].x + src[2].x) / 3;
    const scy = (src[0].y + src[1].y + src[2].y) / 3;
    const edgeNorm = clamp(Math.hypot((scx - WIDTH / 2) / (WIDTH / 2), (scy - HEIGHT / 2) / (HEIGHT / 2)), 0, 1);
    const start = 0.02 + (1 - edgeNorm) * 0.08 + rng.next() * 0.035;
    const angle = Math.atan2(scy - HEIGHT / 2, scx - WIDTH / 2) + (rng.next() - 0.5) * 0.85;
    const radius = 26 + rng.next() * 142;
    const targetCx = WIDTH / 2 + Math.cos(angle) * radius;
    const targetCy = HEIGHT / 2 + Math.sin(angle) * radius * 0.82;
    const shrink = 0.18 + rng.next() * 0.18;
    const spin = (rng.next() - 0.5) * 3.1;
    const target = src.map((vertex) => {
      const [rx, ry] = rotateVector((vertex.x - scx) * shrink, (vertex.y - scy) * shrink, spin);
      return { x: targetCx + rx, y: targetCy + ry };
    });
    triangles.push({
      src,
      target,
      start,
      bulgeX: (rng.next() - 0.5) * 56,
      bulgeY: -(24 + rng.next() * 52),
      tone: rng.next(),
      z: rng.next()
    });
  };

  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const x0 = xs[col], x1 = xs[col + 1];
      const y0 = ys[row], y1 = ys[row + 1];
      addTriangle([x0, y0], [x1, y0], [x1, y1]);
      addTriangle([x0, y0], [x1, y1], [x0, y1]);
    }
  }
  triangles.sort((a, b) => a.z - b.z);
  triangleCache.set(key, triangles);
  return triangles;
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
  const e = dst[0].x - a * src[0].x - c * src[0].y;
  const f = dst[0].y - b * src[0].x - d * src[0].y;
  return [a, b, c, d, e, f];
}

function expandedTriangle(points, amount) {
  const cx = (points[0].x + points[1].x + points[2].x) / 3;
  const cy = (points[0].y + points[1].y + points[2].y) / 3;
  return points.map((point) => {
    const dx = point.x - cx, dy = point.y - cy;
    const length = Math.hypot(dx, dy) || 1;
    return { x: point.x + (dx / length) * amount, y: point.y + (dy / length) * amount };
  });
}

function tracePolygon(ctx, points) {
  ctx.beginPath();
  points.forEach((point, index) => {
    if (index === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  });
  ctx.closePath();
}

function drawTriangleImage(ctx, source, src, dest) {
  const matrix = affineFor(src, dest);
  if (!matrix) return;
  const clip = expandedTriangle(dest, 1.2);
  ctx.save();
  tracePolygon(ctx, clip);
  ctx.clip();
  ctx.setTransform(...matrix);
  ctx.drawImage(source, 0, 0);
  ctx.restore();
}

function getStageBackground() {
  if (stageBackground) return stageBackground;
  stageBackground = createSurface(WIDTH, HEIGHT);
  const ctx = stageBackground.getContext('2d');
  ctx.fillStyle = '#e6d8be';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const glow = ctx.createRadialGradient(960, 500, 80, 960, 540, 1180);
  glow.addColorStop(0, 'rgba(255,249,234,0.54)');
  glow.addColorStop(0.62, 'rgba(245,234,212,0.12)');
  glow.addColorStop(1, 'rgba(102,75,43,0.18)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const rng = createRng(1606);
  for (let i = 0; i < 280; i += 1) {
    const x = rng.next() * WIDTH, y = rng.next() * HEIGHT;
    const length = 5 + rng.next() * 20, angle = (rng.next() - 0.5) * 0.7;
    ctx.strokeStyle = rng.chance(0.55) ? '#735d43' : '#fffaf0';
    ctx.globalAlpha = 0.03 + rng.next() * 0.055;
    ctx.lineWidth = 0.8 + rng.next();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
    ctx.stroke();
  }
  return stageBackground;
}

function drawPaperBall(ctx, scene, sample, seed) {
  const alpha = sample.ballIn * (1 - sample.ballOut);
  if (alpha <= 0.001) return;
  const scale = (0.88 + 0.12 * sample.ballIn) * (1 - 0.32 * sample.ballOut);
  const wobble = sample.reducedMotion ? 0 : (1 - sample.ballOut) * 1.8;
  const cx = WIDTH / 2 + Math.sin(sample.progress * 56) * 5 * wobble;
  const cy = HEIGHT / 2 + Math.sin(sample.progress * 41 + 1.1) * 4 * wobble - 8 * sample.ballOut;
  const rng = createRng(hashString(`ball:${seed}`));

  ctx.save();
  ctx.globalAlpha = alpha * 0.24;
  ctx.fillStyle = '#2d1d0e';
  ctx.beginPath();
  ctx.ellipse(cx + 26 * scale, cy + 62 * scale, 208 * scale, 54 * scale, 0, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = alpha * 0.12;
  ctx.beginPath();
  ctx.ellipse(cx + 12 * scale, cy + 48 * scale, 244 * scale, 70 * scale, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;

  const basePoints = [];
  for (let i = 0; i < 24; i += 1) {
    const angle = (i / 24) * TAU;
    const radius = 146 + rng.next() * 38;
    basePoints.push({ x: Math.cos(angle) * radius, y: Math.sin(angle) * radius * 0.88 });
  }
  tracePolygon(ctx, basePoints);
  ctx.fillStyle = '#f5ecd9';
  ctx.fill();
  ctx.strokeStyle = '#3a2817';
  ctx.lineWidth = 7;
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.save();
  tracePolygon(ctx, basePoints);
  ctx.clip();

  const shades = ['#fbf6e7', '#eaddc6', '#d9c8a9', '#c9b48e', '#f1e5cf', '#e3d2b5'];
  for (let i = 0; i < 28; i += 1) {
    const a = (i / 28) * TAU + (rng.next() - 0.5) * 0.25;
    const r1 = 150 + rng.next() * 34;
    const r2 = 42 + rng.next() * 95;
    const r3 = 34 + rng.next() * 86;
    const points = [
      { x: Math.cos(a) * r1, y: Math.sin(a) * r1 * 0.88 },
      { x: Math.cos(a + 0.24) * r2, y: Math.sin(a + 0.24) * r2 * 0.88 },
      { x: Math.cos(a - 0.2) * r3, y: Math.sin(a - 0.2) * r3 * 0.88 }
    ];
    tracePolygon(ctx, points);
    ctx.fillStyle = shades[i % shades.length];
    ctx.globalAlpha = alpha * (0.6 + rng.next() * 0.26);
    ctx.fill();
    ctx.strokeStyle = 'rgba(59,40,22,0.48)';
    ctx.lineWidth = 2.2 + rng.next() * 1.6;
    ctx.stroke();
  }

  ctx.globalAlpha = alpha * 0.36;
  ctx.strokeStyle = '#282119';
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i += 1) {
    const y = -120 + i * 34 + rng.next() * 16;
    ctx.lineWidth = 8 + rng.next() * 13;
    ctx.beginPath();
    ctx.moveTo(-168, y + (rng.next() - 0.5) * 40);
    ctx.bezierCurveTo(-80, y - 20 + rng.next() * 40, 70, y + 18 - rng.next() * 36, 165, y + (rng.next() - 0.5) * 36);
    ctx.stroke();
  }

  ctx.globalAlpha = alpha * 0.32;
  ctx.fillStyle = '#973a2c';
  for (let i = 0; i < 3; i += 1) {
    ctx.save();
    ctx.translate(-80 + rng.next() * 150, -60 + rng.next() * 130);
    ctx.rotate((rng.next() - 0.5) * 1.1);
    ctx.fillRect(-28, -14, 56 + rng.next() * 24, 24 + rng.next() * 14);
    ctx.restore();
  }

  for (let i = 0; i < 34; i += 1) {
    const angle = rng.next() * TAU;
    const r1 = 150 + rng.next() * 25;
    const r2 = 16 + rng.next() * 124;
    const x1 = Math.cos(angle) * r1, y1 = Math.sin(angle) * r1 * 0.88;
    const x2 = Math.cos(angle + 1.5 + (rng.next() - 0.5) * 0.8) * r2;
    const y2 = Math.sin(angle + 1.5 + (rng.next() - 0.5) * 0.8) * r2 * 0.88;
    const mx = (x1 + x2) / 2 + (rng.next() - 0.5) * 28;
    const my = (y1 + y2) / 2 + (rng.next() - 0.5) * 28;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(mx, my);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(255,250,238,0.46)' : 'rgba(60,42,24,0.46)';
    ctx.lineWidth = 1.8 + rng.next() * 2.4;
    ctx.stroke();
  }

  const shade = ctx.createLinearGradient(-150, -150, 170, 170);
  shade.addColorStop(0, 'rgba(255,250,238,0.18)');
  shade.addColorStop(0.5, 'rgba(255,250,238,0)');
  shade.addColorStop(1, 'rgba(45,30,15,0.26)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = shade;
  ctx.fillRect(-210, -210, 420, 420);
  ctx.restore();

  const flaps = [
    [[-176, -32], [-205, -84], [-142, -98]],
    [[150, -102], [202, -130], [166, -58]],
    [[-148, 100], [-194, 139], [-118, 135]],
    [[122, 122], [164, 160], [94, 152]]
  ];
  flaps.forEach((points, index) => {
    tracePolygon(ctx, points.map(([x, y]) => ({ x, y })));
    ctx.fillStyle = index % 2 ? '#efe2c9' : '#f7efdd';
    ctx.globalAlpha = alpha;
    ctx.fill();
    ctx.strokeStyle = '#49321d';
    ctx.lineWidth = 5;
    ctx.stroke();
  });

  ctx.globalAlpha = alpha * 0.62;
  ctx.beginPath();
  ctx.arc(0, 0, 174, Math.PI * 1.08, Math.PI * 1.64);
  ctx.strokeStyle = '#fffaf0';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.restore();
}

function drawScraps(ctx, scene, sample) {
  if (sample.reducedMotion || sample.progress < 0.22 || sample.progress > 0.94) return;
  const visibility = Math.sin(clamp((sample.progress - 0.22) / 0.72) * Math.PI);
  if (visibility <= 0.02) return;
  const rng = createRng(hashString(`scraps:${scene.seed}`));
  ctx.save();
  for (let i = 0; i < 11; i += 1) {
    const angle = rng.next() * TAU;
    const radius = 170 + sample.progress * (300 + rng.next() * 320);
    const x = WIDTH / 2 + Math.cos(angle) * radius;
    const y = HEIGHT / 2 + Math.sin(angle) * radius * 0.65 - Math.sin(sample.progress * Math.PI) * (40 + rng.next() * 80);
    const size = 7 + rng.next() * 15;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sample.progress * (3 + i) + rng.next() * TAU);
    ctx.globalAlpha = visibility * (0.38 + rng.next() * 0.34);
    ctx.fillStyle = i % 4 === 0 ? scene.seal : (i % 2 ? '#f6eedc' : '#d8c7a7');
    ctx.beginPath();
    ctx.moveTo(-size, -size * 0.45);
    ctx.lineTo(size * 0.8, -size * 0.7);
    ctx.lineTo(size * 0.55, size * 0.75);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export function drawCrumple(ctx, scene, sample, frame = {}) {
  ctx.drawImage(getStageBackground(), 0, 0);
  const source = frame.source;

  if (source) {
    if (sample.fold < 0.004 && sample.ballIn <= 0) {
      ctx.drawImage(source, 0, 0);
    } else {
      const triangles = buildCrumpleTriangles(scene.seed);
      for (const triangle of triangles) {
        const local = sample.reducedMotion ? sample.fold : smooth(clamp((sample.progress - triangle.start) / 0.58));
        const wave = sample.reducedMotion ? 0 : Math.sin(local * Math.PI);
        const dest = triangle.src.map((vertex, index) => ({
          x: lerp(vertex.x, triangle.target[index].x, local) + triangle.bulgeX * wave,
          y: lerp(vertex.y, triangle.target[index].y, local) + triangle.bulgeY * wave
        }));
        drawTriangleImage(ctx, source, triangle.src, dest);

        const expanded = expandedTriangle(dest, 0.3);
        if (triangle.tone < 0.45) {
          tracePolygon(ctx, expanded);
          ctx.fillStyle = `rgba(34,23,12,${0.05 + local * 0.24})`;
          ctx.fill();
        } else if (triangle.tone > 0.55) {
          tracePolygon(ctx, expanded);
          ctx.fillStyle = `rgba(255,249,235,${0.03 + local * 0.16})`;
          ctx.fill();
        }

        if (local > 0.04) {
          tracePolygon(ctx, dest);
          ctx.strokeStyle = `rgba(57,39,21,${0.08 + local * 0.54})`;
          ctx.lineWidth = 2 + local * 1.8;
          ctx.lineJoin = 'round';
          ctx.stroke();
          if (triangle.tone > 0.5) {
            ctx.save();
            ctx.translate(-1.5, -2);
            tracePolygon(ctx, dest);
            ctx.strokeStyle = `rgba(255,249,234,${local * 0.3})`;
            ctx.lineWidth = 1.4;
            ctx.stroke();
            ctx.restore();
          }
        }
      }
    }
  }

  drawScraps(ctx, scene, sample);
  drawPaperBall(ctx, scene, sample, scene.seed);

  if (sample.fade > 0) {
    ctx.save();
    ctx.globalAlpha = sample.fade;
    ctx.fillStyle = '#eadcc0';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.restore();
  }
}
