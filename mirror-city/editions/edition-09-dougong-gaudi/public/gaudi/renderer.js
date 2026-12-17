import { createRng, hashString } from '../../../../shared/deterministic.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const TAU = Math.PI * 2;
const INK = '#2b2320';
const sceneCache = new WeakMap();
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function createSurface(width, height) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function fillShape(ctx, pathFn, fill, options = {}) {
  ctx.save();
  pathFn(ctx);
  ctx.fillStyle = fill;
  ctx.globalAlpha = options.alpha ?? 0.96;
  ctx.fill();
  if (options.outline !== false) {
    ctx.strokeStyle = options.stroke || INK;
    ctx.lineWidth = options.lineWidth ?? 6;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

function strokeLine(ctx, pathFn, color, width, alpha = 0.9) {
  ctx.save();
  pathFn(ctx);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

function dot(ctx, x, y, r, color, alpha = 0.9) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function paintMosaic(ctx, pathFn, box, colors, rng, density = 0.72, options = {}) {
  ctx.save();
  pathFn(ctx);
  ctx.clip();
  ctx.fillStyle = options.ground || colors[3];
  ctx.fillRect(box.x, box.y, box.w, box.h);
  const tile = Math.round(38 - clamp(density, 0.45, 0.95) * 16);
  for (let y = box.y; y < box.y + box.h; y += tile) {
    for (let x = box.x; x < box.x + box.w; x += tile) {
      if (rng.next() > density) continue;
      const color = colors[rng.int(0, colors.length - 1)];
      const cx = x + tile * (0.35 + rng.next() * 0.55);
      const cy = y + tile * (0.35 + rng.next() * 0.55);
      const r = tile * (0.38 + rng.next() * 0.25);
      const rot = rng.next() * TAU;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.beginPath();
      if (rng.next() > 0.48) {
        ctx.moveTo(-r, -r * 0.62);
        ctx.lineTo(r * 0.86, -r * 0.45);
        ctx.lineTo(r * 0.55, r * 0.76);
        ctx.lineTo(-r * 0.7, r * 0.58);
      } else {
        ctx.moveTo(-r, 0);
        ctx.lineTo(r * 0.25, -r);
        ctx.lineTo(r, r * 0.25);
        ctx.lineTo(-r * 0.2, r);
      }
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.82 + rng.next() * 0.16;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,247,226,0.3)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();
  strokeLine(ctx, pathFn, INK, options.lineWidth ?? 7, 0.95);
  if (options.accent) strokeLine(ctx, pathFn, options.accent, Math.max(2.5, (options.lineWidth ?? 7) * 0.36), 0.72);
}

function drawMosaicBand(ctx, band) {
  for (let x = -40; x <= WIDTH + 40; x += 34) {
    const y = band.y + Math.sin(x * 0.006 + band.phase) * band.amplitude;
    const rot = Math.cos(x * 0.006 + band.phase) * 0.2;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = band.colors[Math.abs(Math.round(x / 34)) % band.colors.length];
    ctx.globalAlpha = 0.52;
    ctx.beginPath();
    ctx.roundRect(-17, -band.thickness * 0.5, 31, band.thickness, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,207,0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}

function drawBackground(ctx, scene) {
  const p = scene.palette;
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, '#f8f0df');
  sky.addColorStop(0.48, '#e8e6d5');
  sky.addColorStop(0.78, '#b7d5cc');
  sky.addColorStop(1, '#6e9f9a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const sunGlow = ctx.createRadialGradient(scene.seed % 2 ? 360 : 1560, 238, 20, scene.seed % 2 ? 360 : 1560, 238, 720);
  sunGlow.addColorStop(0, 'rgba(255,238,176,0.8)');
  sunGlow.addColorStop(0.45, 'rgba(255,208,108,0.24)');
  sunGlow.addColorStop(1, 'rgba(255,208,108,0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, WIDTH, 880);

  // Soft organic hills.
  const hills = ctx.createLinearGradient(0, 650, 0, HEIGHT);
  hills.addColorStop(0, 'rgba(63,139,114,0.28)');
  hills.addColorStop(1, 'rgba(27,76,82,0.48)');
  ctx.fillStyle = hills;
  ctx.beginPath();
  ctx.moveTo(0, 780);
  ctx.bezierCurveTo(280, 610, 520, 790, 820, 700);
  ctx.bezierCurveTo(1100, 615, 1330, 790, 1620, 690);
  ctx.bezierCurveTo(1760, 645, 1860, 700, 1920, 682);
  ctx.lineTo(1920, 1080); ctx.lineTo(0, 1080); ctx.closePath();
  ctx.fill();

  scene.bands.forEach((band) => drawMosaicBand(ctx, band));

  // Dispersed trencadís fragments in the air.
  const rng = createRng(hashString(`gaudi-sky-shards:${scene.seed}`));
  for (let i = 0; i < 42; i += 1) {
    const x = 70 + rng.next() * (WIDTH - 140);
    const y = 90 + rng.next() * 580;
    const r = 5 + rng.next() * 15;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rng.next() * TAU);
    ctx.fillStyle = scene.tileColors[(i + scene.seed) % scene.tileColors.length];
    ctx.globalAlpha = 0.2 + rng.next() * 0.34;
    ctx.beginPath();
    ctx.moveTo(-r, -r * 0.5); ctx.lineTo(r * 0.86, -r * 0.72); ctx.lineTo(r * 0.62, r * 0.78); ctx.lineTo(-r * 0.56, r * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Subtle Moorish/catenary construction lines.
  ctx.save();
  ctx.strokeStyle = 'rgba(65,80,74,0.09)';
  ctx.lineWidth = 2.5;
  for (let x = 0; x <= WIDTH; x += 120) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + 42, 270, x - 42, 540, x + 18, 790);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSun(ctx, el, scene) {
  const colors = [scene.palette[1], scene.palette[2], scene.palette[3], scene.palette[4], '#f6d45a'];
  const rng = createRng(hashString(`gaudi-sun:${scene.seed}:${el.id}`));
  // Spiralling rays.
  ctx.save();
  for (let i = 0; i < 18; i += 1) {
    const a = (i / 18) * TAU + (el.variant % 3) * 0.12;
    const inner = 112, outer = 112 + (i % 3 === 0 ? 96 : 70);
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - 0.05) * inner, Math.sin(a - 0.05) * inner);
    ctx.quadraticCurveTo(Math.cos(a + 0.12) * (inner + 40), Math.sin(a + 0.12) * (inner + 40), Math.cos(a) * outer, Math.sin(a) * outer);
    ctx.lineTo(Math.cos(a + 0.05) * inner, Math.sin(a + 0.05) * inner);
    ctx.closePath();
    ctx.fillStyle = colors[i % colors.length];
    ctx.globalAlpha = 0.66;
    ctx.fill();
  }
  ctx.restore();
  const disc = (c) => {
    c.beginPath();
    for (let i = 0; i <= 36; i += 1) {
      const a = (i / 36) * TAU;
      const radius = 104 + Math.sin(a * 5 + el.variant) * 8;
      const x = Math.cos(a) * radius, y = Math.sin(a) * radius;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.closePath();
  };
  paintMosaic(ctx, disc, { x: -120, y: -120, w: 240, h: 240 }, colors, rng, 0.8, { ground: '#f2dfaa', accent: scene.palette[2], lineWidth: 7 });
  fillShape(ctx, (c) => { c.beginPath(); c.arc(0, 0, 42, 0, TAU); }, scene.palette[3], { stroke: scene.palette[0], lineWidth: 5 });
  strokeLine(ctx, (c) => { c.beginPath(); c.arc(0, 0, 68, 0.4, 5.7); }, scene.palette[0], 5, 0.66);
}

function drawCloud(ctx, el, scene) {
  const rng = createRng(hashString(`gaudi-cloud:${scene.seed}:${el.id}`));
  const colors = [scene.palette[0], scene.palette[3], '#b8d9d2', scene.palette[4], scene.palette[1]];
  const cloud = (c) => {
    c.beginPath();
    c.moveTo(-196, 38);
    c.bezierCurveTo(-226, 8, -194, -42, -142, -32);
    c.bezierCurveTo(-128, -96, -42, -104, -8, -54);
    c.bezierCurveTo(28, -108, 112, -90, 110, -28);
    c.bezierCurveTo(168, -38, 206, 12, 158, 42);
    c.quadraticCurveTo(0, 72, -196, 38);
    c.closePath();
  };
  paintMosaic(ctx, cloud, { x: -230, y: -110, w: 460, h: 210 }, colors, rng, 0.54, { ground: '#eef1e3', accent: scene.palette[2], lineWidth: 5 });
}

function spirePath(ctx, w, h) {
  ctx.beginPath();
  ctx.moveTo(-w * 0.5, 0);
  ctx.bezierCurveTo(-w * 0.56, -h * 0.26, -w * 0.3, -h * 0.58, -w * 0.16, -h * 0.86);
  ctx.quadraticCurveTo(0, -h, w * 0.16, -h * 0.86);
  ctx.bezierCurveTo(w * 0.3, -h * 0.58, w * 0.56, -h * 0.26, w * 0.5, 0);
  ctx.closePath();
}

function drawSpire(ctx, x, baseY, w, h, colors, seed, density, variant) {
  const rng = createRng(hashString(`gaudi-spire:${seed}:${x}:${h}`));
  ctx.save();
  ctx.translate(x, baseY);
  paintMosaic(ctx, (c) => spirePath(c, w, h), { x: -w * 0.6, y: -h - 16, w: w * 1.2, h: h + 24 }, colors, rng, density, { ground: colors[3], accent: colors[1], lineWidth: 7 });
  // Organic bands and Chinese tiered eaves.
  const tiers = 3 + (variant % 2);
  for (let tier = 0; tier < tiers; tier += 1) {
    const ty = -h * (0.18 + tier * 0.21);
    const half = w * (0.46 - tier * 0.09);
    fillShape(ctx, (c) => {
      c.beginPath();
      c.moveTo(-half, ty);
      c.quadraticCurveTo(-half * 0.58, ty - 12, 0, ty - 20);
      c.quadraticCurveTo(half * 0.58, ty - 12, half, ty);
      c.quadraticCurveTo(half * 0.72, ty + 24, half * 0.45, ty + 18);
      c.quadraticCurveTo(0, ty + 34, -half * 0.45, ty + 18);
      c.quadraticCurveTo(-half * 0.72, ty + 24, -half, ty);
      c.closePath();
    }, colors[(tier + variant) % colors.length], { stroke: INK, lineWidth: 5.5, alpha: 0.95 });
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-half * 0.86, ty - 2); c.quadraticCurveTo(0, ty - 18, half * 0.86, ty - 2); }, '#f7e7c1', 4, 0.74);
  }
  // Bulbous finial.
  fillShape(ctx, (c) => { c.beginPath(); c.ellipse(0, -h + 4, w * 0.12, w * 0.16, 0, 0, TAU); }, colors[2], { stroke: INK, lineWidth: 4.5 });
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(0, -h - 10); c.lineTo(w * 0.08, -h - 58); c.lineTo(0, -h - 94); c.lineTo(-w * 0.08, -h - 58); c.closePath(); }, colors[1], { stroke: INK, lineWidth: 4.5 });
  dot(ctx, 0, -h - 100, 8, colors[0], 0.94);
  ctx.restore();
}

function drawPagoda(ctx, el, scene) {
  const count = clamp(scene.towerCount, 3, 6);
  const palette = [scene.palette[0], scene.palette[1], scene.palette[2], scene.palette[3], scene.palette[4], scene.palette[5]];
  const positions = [];
  for (let i = 0; i < count; i += 1) {
    const t = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
    positions.push({ x: t * (count >= 5 ? 184 : 145), h: 430 - Math.abs(t) * 132 + (i % 2) * 26, w: 130 - Math.abs(t) * 20 });
  }
  positions.sort((a, b) => a.h - b.h);
  positions.forEach((pos, index) => {
    drawSpire(ctx, pos.x, 84, pos.w, pos.h, palette, scene.seed + el.tone, scene.mosaicDensity, index + el.variant);
  });
  // Grounding mosaic plinth.
  const rng = createRng(hashString(`gaudi-pagoda-base:${scene.seed}:${el.id}`));
  const base = (c) => { c.beginPath(); c.ellipse(0, 92, 360, 82, 0, 0, TAU); };
  paintMosaic(ctx, base, { x: -380, y: 0, w: 760, h: 190 }, palette, rng, Math.min(0.75, scene.mosaicDensity), { ground: palette[4], accent: palette[1], lineWidth: 7 });
}

function drawDragon(ctx, el, scene) {
  const rng = createRng(hashString(`gaudi-dragon:${scene.seed}:${el.id}`));
  const colors = [scene.palette[0], scene.palette[1], scene.palette[2], scene.palette[4], scene.palette[3], scene.palette[5], '#d94f5c'];
  const top = [], bottom = [];
  for (let i = 0; i <= 24; i += 1) {
    const t = i / 24;
    const x = -600 + t * 1180;
    const y = Math.sin(t * 3.2 * Math.PI + 0.35) * 92 - t * 28;
    top.push([x, y - 74 + Math.sin(t * 14) * 10]);
    bottom.push([x, y + 64 + Math.cos(t * 12) * 12]);
  }
  const body = (c) => {
    c.beginPath();
    c.moveTo(top[0][0], top[0][1]);
    top.slice(1).forEach(([x, y]) => c.lineTo(x, y));
    bottom.slice().reverse().forEach(([x, y]) => c.lineTo(x, y));
    c.closePath();
  };
  paintMosaic(ctx, body, { x: -650, y: -240, w: 1280, h: 450 }, colors, rng, scene.mosaicDensity, { ground: scene.palette[0], accent: scene.palette[1], lineWidth: 8 });
  // Dorsal spines.
  for (let i = 2; i < top.length - 2; i += 2) {
    const [x, y] = top[i];
    fillShape(ctx, (c) => { c.beginPath(); c.moveTo(x - 20, y + 6); c.lineTo(x, y - 58 - (i % 3) * 10); c.lineTo(x + 22, y + 7); c.closePath(); }, colors[i % 5], { stroke: scene.palette[2], lineWidth: 3.5 });
  }
  // Scales and side fin.
  for (let i = 3; i < top.length - 2; i += 2) {
    const [x, y] = top[i];
    strokeLine(ctx, (c) => { c.beginPath(); c.arc(x, y + 66, 34, 0.1, 2.9); }, i % 2 ? scene.palette[3] : scene.palette[2], 4.5, 0.76);
  }
  // Head at the right.
  fillShape(ctx, (c) => {
    c.beginPath();
    c.moveTo(525, -116);
    c.bezierCurveTo(622, -150, 700, -122, 724, -58);
    c.bezierCurveTo(752, -4, 712, 44, 654, 46);
    c.lineTo(560, 68);
    c.quadraticCurveTo(506, 42, 512, -34);
    c.closePath();
  }, scene.palette[2], { stroke: INK, lineWidth: 8 });
  fillShape(ctx, (c) => { c.beginPath(); c.ellipse(680, -66, 54, 30, 0.14, 0, TAU); }, scene.palette[3], { stroke: INK, lineWidth: 5 });
  dot(ctx, 682, -70, 16, scene.palette[3], 0.98);
  dot(ctx, 686, -72, 8, INK, 1);
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(548, -88); c.bezierCurveTo(510, -154, 462, -170, 430, -132); c.moveTo(584, -102); c.bezierCurveTo(608, -170, 660, -184, 694, -146); }, scene.palette[1], 11, 0.96);
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(690, -24); c.bezierCurveTo(742, 12, 792, 8, 816, -24); c.moveTo(654, 38); c.bezierCurveTo(708, 76, 760, 78, 788, 54); }, scene.palette[2], 6, 0.88);
  for (let i = 0; i < 4; i += 1) fillShape(ctx, (c) => { c.beginPath(); c.moveTo(604 + i * 24, 24); c.lineTo(620 + i * 24, 22); c.lineTo(612 + i * 24, 46); c.closePath(); }, scene.palette[3], { stroke: INK, lineWidth: 3 });
  // Tail ribbon on the left.
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-600, -28); c.bezierCurveTo(-692, -86, -748, -40, -770, 32); c.bezierCurveTo(-716, -2, -684, 38, -632, 18); }, scene.palette[0], 16, 0.94);
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(-770, 32); c.lineTo(-838, 8); c.lineTo(-800, 56); c.lineTo(-854, 84); c.lineTo(-772, 72); c.closePath(); }, scene.palette[2], { stroke: scene.palette[1], lineWidth: 4.5 });
}

function drawGreatWall(ctx, el, scene) {
  const rng = createRng(hashString(`gaudi-wall:${scene.seed}:${el.id}`));
  const colors = [scene.palette[2], scene.palette[1], scene.palette[4], scene.palette[3], scene.palette[0], '#d94f5c'];
  const top = [], bottom = [];
  for (let i = 0; i <= 26; i += 1) {
    const t = i / 26;
    const x = -650 + t * 1300;
    const y = Math.sin(t * 2.4 * Math.PI + 0.2) * 58 + 18;
    top.push([x, y - 82]);
    bottom.push([x, y + 86]);
  }
  const wall = (c) => {
    c.beginPath();
    c.moveTo(top[0][0], top[0][1]);
    top.slice(1).forEach(([x, y]) => c.lineTo(x, y));
    bottom.slice().reverse().forEach(([x, y]) => c.lineTo(x, y));
    c.closePath();
  };
  paintMosaic(ctx, wall, { x: -680, y: -100, w: 1360, h: 300 }, colors, rng, scene.mosaicDensity, { ground: scene.palette[2], accent: scene.palette[1], lineWidth: 8 });
  // Crenellations.
  for (let i = 1; i < top.length - 1; i += 1) {
    const [x, y] = top[i];
    fillShape(ctx, (c) => { c.beginPath(); c.roundRect(x - 20, y - 16, 40, 26, 5); }, colors[i % 4], { stroke: INK, lineWidth: 3.5 });
  }
  // Organic watchtowers.
  [-440, 0, 454].forEach((x, index) => {
    const y = Math.sin(((x + 650) / 1300) * 2.4 * Math.PI + 0.2) * 58;
    const h = 160 + (index === 1 ? 36 : 0);
    fillShape(ctx, (c) => {
      c.beginPath();
      c.moveTo(x - 68, y + 50);
      c.bezierCurveTo(x - 74, y - 30, x - 42, y - h, x, y - h - 26);
      c.bezierCurveTo(x + 42, y - h, x + 74, y - 30, x + 68, y + 50);
      c.closePath();
    }, scene.palette[3], { stroke: INK, lineWidth: 7 });
    fillShape(ctx, (c) => {
      c.beginPath();
      c.moveTo(x - 88, y - h + 22);
      c.quadraticCurveTo(x, y - h - 48, x + 88, y - h + 22);
      c.quadraticCurveTo(x + 42, y - h + 44, x, y - h + 34);
      c.quadraticCurveTo(x - 42, y - h + 44, x - 88, y - h + 22);
      c.closePath();
    }, scene.palette[2], { stroke: scene.palette[1], lineWidth: 5 });
    fillShape(ctx, (c) => { c.beginPath(); c.moveTo(x - 20, y + 42); c.lineTo(x - 20, y - 4); c.quadraticCurveTo(x, y - 38, x + 20, y - 4); c.lineTo(x + 20, y + 42); c.closePath(); }, scene.palette[0], { stroke: scene.palette[1], lineWidth: 4 });
    dot(ctx, x, y - h + 58, 10, scene.palette[1], 0.92);
    for (let k = 0; k < 5; k += 1) {
      fillShape(ctx, (c) => { c.beginPath(); c.arc(x + Math.cos(k * TAU / 5 + index) * 40, y - h + 92 + Math.sin(k * TAU / 5) * 28, 7, 0, TAU); }, scene.tileColors[(k + index + scene.seed) % scene.tileColors.length], { stroke: scene.palette[1], lineWidth: 2.5 });
    }
  });
}

function drawPanda(ctx, el, scene) {
  const rng = createRng(hashString(`gaudi-panda:${scene.seed}:${el.id}`));
  const cream = scene.palette[3];
  const dark = '#1d2526';
  const colors = [scene.palette[3], scene.palette[1], scene.palette[4], '#faf3df', scene.palette[0]];
  // Mosaic halo.
  const halo = (c) => { c.beginPath(); c.ellipse(0, -146, 202, 228, 0, 0, TAU); };
  paintMosaic(ctx, halo, { x: -220, y: -390, w: 440, h: 490 }, colors, rng, 0.5, { ground: 'rgba(240,234,212,0.64)', accent: scene.palette[2], lineWidth: 7 });
  // Ears.
  [-118, 118].forEach((x) => fillShape(ctx, (c) => { c.beginPath(); c.arc(x, -300, 54, 0, TAU); }, dark, { stroke: scene.palette[1], lineWidth: 5 }));
  // Body and head.
  const body = (c) => { c.beginPath(); c.ellipse(0, 20, 158, 154, 0, 0, TAU); };
  paintMosaic(ctx, body, { x: -180, y: -150, w: 360, h: 350 }, colors, rng, 0.46, { ground: cream, accent: scene.palette[2], lineWidth: 8 });
  const head = (c) => { c.beginPath(); c.ellipse(0, -224, 130, 112, 0, 0, TAU); };
  paintMosaic(ctx, head, { x: -150, y: -350, w: 300, h: 260 }, colors, rng, 0.38, { ground: cream, accent: scene.palette[2], lineWidth: 8 });
  // Patch eyes and limbs.
  [-1, 1].forEach((side) => {
    fillShape(ctx, (c) => { c.beginPath(); c.ellipse(side * 52, -236, 33, 43, side * 0.42, 0, TAU); }, dark, { stroke: scene.palette[1], lineWidth: 4.5 });
    dot(ctx, side * 48, -240, 14, '#fff8e8', 0.98);
    dot(ctx, side * 50, -242, 6, INK, 1);
    fillShape(ctx, (c) => { c.beginPath(); c.ellipse(side * 138, 28, 48, 82, side * 0.42, 0, TAU); }, dark, { stroke: scene.palette[1], lineWidth: 5 });
    fillShape(ctx, (c) => { c.beginPath(); c.ellipse(side * 90, 150, 54, 34, side * 0.2, 0, TAU); }, dark, { stroke: scene.palette[1], lineWidth: 5 });
  });
  fillShape(ctx, (c) => { c.beginPath(); c.ellipse(0, -200, 20, 14, 0, 0, TAU); }, dark, { outline: false });
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(0, -188); c.quadraticCurveTo(-22, -154, -42, -174); c.moveTo(0, -188); c.quadraticCurveTo(22, -154, 42, -174); }, INK, 6, 0.92);
  // Broken-tile collar.
  for (let k = 0; k < 8; k += 1) {
    const a = Math.PI * 0.12 + (k / 7) * Math.PI * 0.76;
    const x = Math.cos(a) * 118, y = -112 + Math.sin(a) * 58;
    fillShape(ctx, (c) => { c.beginPath(); c.moveTo(x - 12, y - 10); c.lineTo(x + 13, y - 7); c.lineTo(x + 8, y + 13); c.lineTo(x - 10, y + 9); c.closePath(); }, scene.tileColors[(k + scene.seed) % scene.tileColors.length], { stroke: scene.palette[1], lineWidth: 3 });
  }
}

function drawLantern(ctx, el, scene) {
  const rng = createRng(hashString(`gaudi-lantern:${scene.seed}:${el.id}`));
  const colors = [scene.palette[2], scene.palette[1], scene.palette[3], '#d94f5c', scene.palette[0], scene.palette[4]];
  // Sinuous suspension.
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(0, -250); c.bezierCurveTo(34, -170, -34, -134, 0, -86); }, scene.palette[1], 8, 0.92);
  const body = (c) => {
    c.beginPath();
    c.moveTo(0, -88);
    c.bezierCurveTo(-104, -74, -124, 16, -82, 102);
    c.bezierCurveTo(-52, 160, 52, 160, 82, 102);
    c.bezierCurveTo(124, 16, 104, -74, 0, -88);
    c.closePath();
  };
  paintMosaic(ctx, body, { x: -130, y: -100, w: 260, h: 270 }, colors, rng, scene.mosaicDensity, { ground: scene.palette[2], accent: scene.palette[1], lineWidth: 8 });
  // Organic ribs.
  for (let i = -2; i <= 2; i += 1) {
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(i * 12, -84); c.bezierCurveTo(i * 44, -12, i * 44, 76, i * 12, 150); }, i % 2 ? scene.palette[3] : scene.palette[0], 5, 0.58);
  }
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-52, 146, 104, 28, 10); }, scene.palette[1], { stroke: scene.palette[0], lineWidth: 5 });
  for (let i = -2; i <= 2; i += 1) {
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(i * 17, 174); c.quadraticCurveTo(i * 22, 226, i * 9, 280); }, i % 2 ? scene.palette[2] : scene.palette[1], 6, 0.88);
    fillShape(ctx, (c) => { c.beginPath(); c.moveTo(i * 9 - 10, 282); c.lineTo(i * 9 + 10, 282); c.lineTo(i * 9, 318); c.closePath(); }, scene.palette[(i + 4) % 6], { stroke: scene.palette[1], lineWidth: 3 });
  }
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-42, -106, 84, 24, 8); }, scene.palette[1], { stroke: scene.palette[0], lineWidth: 4.5 });
}

function drawBench(ctx, el, scene) {
  const rng = createRng(hashString(`gaudi-bench:${scene.seed}:${el.id}`));
  const colors = [scene.palette[1], scene.palette[2], scene.palette[3], scene.palette[4], scene.palette[0], '#d94f5c'];
  const bench = (c) => {
    c.beginPath();
    c.moveTo(-430, -28);
    for (let x = -430; x <= 430; x += 28) {
      const y = Math.sin(x * 0.012 + 0.5) * 48;
      c.lineTo(x, y - 42);
    }
    for (let x = 430; x >= -430; x -= 28) {
      const y = Math.sin(x * 0.012 + 0.5) * 48;
      c.lineTo(x, y + 42);
    }
    c.closePath();
  };
  paintMosaic(ctx, bench, { x: -450, y: -120, w: 900, h: 240 }, colors, rng, scene.mosaicDensity, { ground: scene.palette[3], accent: scene.palette[1], lineWidth: 8 });
  // Wrought-iron back curls.
  for (let x = -390; x <= 390; x += 86) {
    const y = Math.sin(x * 0.012 + 0.5) * 48 - 44;
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x - 26, y - 70, x + 32, y - 120, x + 4, y - 52); c.bezierCurveTo(x - 10, y - 26, x + 11, y - 10, x + 4, y); }, scene.palette[0], 6, 0.84);
    dot(ctx, x + 3, y - 56, 7, scene.palette[2], 0.9);
  }
  [-310, -110, 110, 310].forEach((x) => {
    const y = Math.sin(x * 0.012 + 0.5) * 48 + 42;
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 46); }, scene.palette[0], 8, 0.9);
  });
}

function drawTree(ctx, el, scene) {
  const p = scene.palette;
  const rng = createRng(hashString(`gaudi-tree:${scene.seed}:${el.id}`));
  // Tree-like branching column.
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(-38, 128); c.bezierCurveTo(-26, 10, -30, -120, 0, -210); c.bezierCurveTo(30, -120, 26, 10, 38, 128); c.closePath(); }, p[2], { stroke: p[0], lineWidth: 6 });
  [-1, 1].forEach((side) => {
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(side * 8, -158); c.bezierCurveTo(side * 54, -200, side * 90, -234, side * 138, -256); }, p[0], 11, 0.94);
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(side * 12, -82); c.bezierCurveTo(side * 70, -116, side * 114, -128, side * 168, -142); }, p[0], 8, 0.88);
  });
  const canopy = (c) => {
    c.beginPath();
    c.ellipse(0, -258, 224, 124, 0, 0, TAU);
    c.ellipse(-154, -204, 112, 76, -0.2, 0, TAU);
    c.ellipse(154, -204, 112, 76, 0.2, 0, TAU);
  };
  paintMosaic(ctx, canopy, { x: -250, y: -400, w: 500, h: 300 }, [p[4], p[0], p[1], p[3], '#6bb09b', p[5]], rng, 0.56, { ground: p[4], accent: p[2], lineWidth: 7 });
  // Small mosaic fruit/eyes.
  for (let i = 0; i < 6; i += 1) dot(ctx, -150 + i * 60, -246 + (i % 2) * 36, 9, i % 2 ? p[1] : p[2], 0.88);
}

function drawMushroom(ctx, el, scene) {
  const p = scene.palette;
  const rng = createRng(hashString(`gaudi-mushroom:${scene.seed}:${el.id}`));
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(-54, 112); c.bezierCurveTo(-40, 0, -54, -76, -42, -132); c.lineTo(42, -132); c.bezierCurveTo(54, -76, 40, 0, 54, 112); c.closePath(); }, p[3], { stroke: p[0], lineWidth: 7 });
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(-28, 104); c.lineTo(-28, 18); c.quadraticCurveTo(0, -22, 28, 18); c.lineTo(28, 104); c.closePath(); }, p[0], { stroke: p[1], lineWidth: 5 });
  const cap = (c) => {
    c.beginPath();
    c.moveTo(-148, -112);
    c.bezierCurveTo(-124, -228, 124, -228, 148, -112);
    c.quadraticCurveTo(96, -62, 0, -68);
    c.quadraticCurveTo(-96, -62, -148, -112);
    c.closePath();
  };
  paintMosaic(ctx, cap, { x: -164, y: -230, w: 328, h: 190 }, [p[2], p[1], p[0], p[4], p[3], p[5]], rng, scene.mosaicDensity, { ground: p[2], accent: p[1], lineWidth: 8 });
  fillShape(ctx, (c) => { c.beginPath(); c.arc(0, -240, 24, 0, TAU); }, p[1], { stroke: p[0], lineWidth: 5 });
  for (let i = -1; i <= 1; i += 1) {
    fillShape(ctx, (c) => { c.beginPath(); c.roundRect(i * 48 - 14, -76, 28, 54, 8); }, p[1], { stroke: p[0], lineWidth: 4 });
  }
}

function drawBridge(ctx, el, scene) {
  const rng = createRng(hashString(`gaudi-bridge:${scene.seed}:${el.id}`));
  const p = scene.palette;
  const deck = (c) => {
    c.beginPath();
    c.moveTo(-470, 8);
    c.quadraticCurveTo(0, -128, 470, 8);
    c.lineTo(470, 62);
    c.quadraticCurveTo(0, -62, -470, 62);
    c.closePath();
  };
  paintMosaic(ctx, deck, { x: -490, y: -140, w: 980, h: 240 }, [p[2], p[1], p[3], p[4], p[0], '#d94f5c'], rng, scene.mosaicDensity, { ground: p[3], accent: p[1], lineWidth: 8 });
  // Catenary arch underneath.
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-420, 60); c.quadraticCurveTo(0, -122, 420, 60); }, p[0], 12, 0.9);
  // Wrought-iron rail.
  for (let i = -6; i <= 6; i += 1) {
    const t = (i + 6) / 12;
    const x = -400 + t * 800;
    const y = 2 - Math.sin(t * Math.PI) * 74;
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x - 18, y - 42, x + 24, y - 54, x, y - 72); }, p[0], 5.5, 0.86);
    dot(ctx, x, y - 74, 6, p[2], 0.9);
  }
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-450, -10); c.quadraticCurveTo(0, -142, 450, -10); }, p[1], 7, 0.82);
}

function drawArcade(ctx, el, scene) {
  const p = scene.palette;
  const rng = createRng(hashString(`gaudi-arcade:${scene.seed}:${el.id}`));
  const count = clamp(scene.archCount, 4, 7);
  const total = 820;
  const bay = total / count;
  // Wavy mosaic roof.
  const roof = (c) => {
    c.beginPath();
    c.moveTo(-total / 2 - 40, -104);
    for (let x = -total / 2 - 40; x <= total / 2 + 40; x += 34) {
      const y = -108 + Math.sin(x * 0.012 + 0.5) * 24;
      c.lineTo(x, y);
    }
    for (let x = total / 2 + 40; x >= -total / 2 - 40; x -= 34) {
      const y = -58 + Math.sin(x * 0.012 + 0.5) * 18;
      c.lineTo(x, y);
    }
    c.closePath();
  };
  paintMosaic(ctx, roof, { x: -470, y: -150, w: 940, h: 130 }, [p[1], p[2], p[3], p[4], p[0], p[5]], rng, scene.mosaicDensity, { ground: p[1], accent: p[2], lineWidth: 7 });
  // Undulating columns.
  for (let i = 0; i <= count; i += 1) {
    const x = -total / 2 + i * bay;
    const sway = Math.sin(i * 1.4 + 0.4) * 16;
    fillShape(ctx, (c) => {
      c.beginPath();
      c.moveTo(x - 24, 204);
      c.bezierCurveTo(x - 14 + sway, 88, x - 18 - sway, -20, x - 26, -74);
      c.lineTo(x + 26, -74);
      c.bezierCurveTo(x + 18 - sway, -20, x + 14 + sway, 88, x + 24, 204);
      c.closePath();
    }, i % 2 ? p[3] : p[2], { stroke: p[0], lineWidth: 6 });
    for (let k = 0; k < 4; k += 1) dot(ctx, x + Math.sin(k * 1.7) * 8, 160 - k * 70, 6, p[1], 0.88);
  }
  // Catenary arches.
  for (let i = 0; i < count; i += 1) {
    const x = -total / 2 + bay * (i + 0.5);
    const arch = (c) => {
      c.beginPath();
      c.moveTo(x - bay * 0.36, 204);
      c.lineTo(x - bay * 0.36, 30);
      c.bezierCurveTo(x - bay * 0.48, -44, x + bay * 0.48, -44, x + bay * 0.36, 30);
      c.lineTo(x + bay * 0.36, 204);
      c.closePath();
    };
    fillShape(ctx, arch, 'rgba(19,50,55,0.72)', { stroke: p[2], lineWidth: 5.5 });
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(x - bay * 0.32, 188); c.lineTo(x - bay * 0.32, 28); c.bezierCurveTo(x - bay * 0.44, -36, x + bay * 0.44, -36, x + bay * 0.32, 28); c.lineTo(x + bay * 0.32, 188); }, p[3], 4, 0.66);
    if (i % 2 === 0) {
      const lx = x, ly = -82 + Math.sin(x * 0.012 + 0.5) * 16;
      strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx, ly + 46); }, p[0], 5, 0.84);
      fillShape(ctx, (c) => { c.beginPath(); c.ellipse(lx, ly + 78, 24, 32, 0, 0, TAU); }, p[2], { stroke: p[1], lineWidth: 4 });
    }
  }
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-total / 2 - 30, 204); c.lineTo(total / 2 + 30, 204); }, p[0], 11, 0.9);
}

function drawSkyline(ctx, el, scene) {
  const p = scene.palette;
  const rng = createRng(hashString(`gaudi-skyline:${scene.seed}:${el.id}`));
  const colors = [p[0], p[1], p[2], p[3], p[4], p[5], '#d94f5c'];
  const towers = [
    [-350, 92, 260, 0.058], [-190, 120, 350, 0.036], [-20, 142, 470, 0.018],
    [164, 126, 392, -0.032], [340, 98, 298, -0.064]
  ];
  towers.forEach(([x, w, h, tilt], index) => {
    ctx.save();
    ctx.translate(x, 118);
    ctx.rotate(tilt);
    const shape = (c) => {
      c.beginPath();
      c.moveTo(-w * 0.5, 0);
      c.bezierCurveTo(-w * 0.54, -h * 0.34, -w * 0.3, -h * 0.7, -w * 0.1, -h * 0.9);
      c.quadraticCurveTo(0, -h, w * 0.12, -h * 0.9);
      c.bezierCurveTo(w * 0.32, -h * 0.68, w * 0.56, -h * 0.32, w * 0.5, 0);
      c.closePath();
    };
    paintMosaic(ctx, shape, { x: -w * 0.62, y: -h - 10, w: w * 1.24, h: h + 20 }, [colors[(index + 1) % 7], colors[(index + 2) % 7], colors[(index + 4) % 7], colors[3], colors[0], colors[2]], rng, scene.mosaicDensity * 0.86, { ground: index % 2 ? p[3] : p[1], accent: p[2], lineWidth: 6 });
    // Organic balconies / windows.
    for (let k = 0; k < 4; k += 1) {
      const wy = -h * (0.2 + k * 0.18);
      const ww = w * (0.32 - k * 0.04);
      fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-ww / 2, wy, ww, 18, 9); }, p[1], { stroke: p[2], lineWidth: 3 });
      dot(ctx, 0, wy + 9, 5, p[3], 0.92);
    }
    // Parabolic roof pieces.
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-w * 0.26, -h * 0.74); c.quadraticCurveTo(0, -h * 1.04, w * 0.26, -h * 0.74); }, p[2], 8, 0.9);
    dot(ctx, 0, -h * 0.98, 9, p[1], 0.94);
    ctx.restore();
  });
  // Two mushroom chimneys.
  [[-460, 120, 0.68], [450, 128, 0.76]].forEach(([x, y, s], i) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    fillShape(ctx, (c) => { c.beginPath(); c.moveTo(-30, 0); c.lineTo(-24, -112); c.lineTo(24, -112); c.lineTo(30, 0); c.closePath(); }, p[3], { stroke: p[0], lineWidth: 6 });
    fillShape(ctx, (c) => { c.beginPath(); c.moveTo(-82, -112); c.bezierCurveTo(-68, -188, 68, -188, 82, -112); c.quadraticCurveTo(0, -78, -82, -112); c.closePath(); }, i ? p[2] : p[1], { stroke: p[0], lineWidth: 6 });
    dot(ctx, 0, -194, 12, p[2], 0.9);
    ctx.restore();
  });
  // Wavy base terrace.
  const base = (c) => { c.beginPath(); c.ellipse(0, 126, 520, 64, 0, 0, TAU); };
  paintMosaic(ctx, base, { x: -540, y: 64, w: 1080, h: 140 }, colors, rng, 0.62, { ground: p[4], accent: p[1], lineWidth: 7 });
}

function drawElement(ctx, el, scene) {
  const draw = {
    sun: drawSun, cloud: drawCloud, pagoda: drawPagoda, dragon: drawDragon,
    'great-wall': drawGreatWall, panda: drawPanda, lantern: drawLantern,
    bench: drawBench, tree: drawTree, mushroom: drawMushroom, bridge: drawBridge,
    arcade: drawArcade, skyline: drawSkyline
  }[el.type] || drawCloud;
  ctx.save();
  ctx.translate(el.x, el.y);
  ctx.rotate((el.rotation || 0) * Math.PI / 180);
  ctx.scale(el.flip ? -el.scale : el.scale, el.scale);
  draw(ctx, el, scene);
  ctx.restore();
}

function paintShard(ctx, shard, alpha = 1) {
  ctx.save();
  ctx.translate(shard.x, shard.y);
  ctx.rotate(shard.rotation);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = shard.color;
  const s = shard.size;
  ctx.beginPath();
  ctx.moveTo(-s, -s * 0.48);
  ctx.lineTo(s * 0.86, -s * 0.76);
  ctx.lineTo(s * 0.62, s * 0.8);
  ctx.lineTo(-s * 0.68, s * 0.56);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,247,226,0.62)';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.restore();
}

function paintGaudiScene(ctx, scene) {
  drawBackground(ctx, scene);
  scene.elements.forEach((element) => drawElement(ctx, element, scene));

  // Foreground tile fragments and soft Mediterranean vignette.
  scene.shards.filter((shard) => shard.layer === 2).forEach((shard) => paintShard(ctx, shard, 0.68));
  const rng = createRng(hashString(`gaudi-specks:${scene.seed}`));
  for (let i = 0; i < 36; i += 1) {
    dot(ctx, 80 + rng.next() * (WIDTH - 160), 100 + rng.next() * (HEIGHT - 200), 2 + rng.next() * 4, scene.palette[i % 6], 0.28 + rng.next() * 0.32);
  }
  const vignette = ctx.createRadialGradient(960, 540, 400, 960, 540, 1160);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(22,37,40,0.43)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

export function getGaudiLayer(scene) {
  let layer = sceneCache.get(scene);
  if (!layer) {
    layer = createSurface(WIDTH, HEIGHT);
    paintGaudiScene(layer.getContext('2d'), scene);
    sceneCache.set(scene, layer);
  }
  return layer;
}

export function drawGaudiScene(ctx, scene, frame = {}) {
  const time = frame.time || 0;
  const intro = frame.intro ?? 1;
  const reducedMotion = Boolean(frame.reducedMotion);
  const layer = getGaudiLayer(scene);
  ctx.fillStyle = '#14343c';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const motion = reducedMotion ? 0 : 1;
  const driftX = Math.sin(time * 0.2 + 0.5) * 3.5 * motion;
  const driftY = Math.cos(time * 0.17) * 2.4 * motion;
  const scale = 1.008 + Math.sin(time * 0.27) * 0.0025 * motion + (1 - intro) * 0.024;
  ctx.save();
  ctx.globalAlpha = intro;
  ctx.translate(WIDTH / 2 + driftX, HEIGHT / 2 + driftY);
  ctx.scale(scale, scale);
  ctx.translate(-WIDTH / 2, -HEIGHT / 2);
  ctx.drawImage(layer, 0, 0);
  ctx.restore();

  if (!reducedMotion) {
    const glow = ctx.createRadialGradient(960 + Math.sin(time * 0.22) * 60, 420, 40, 960, 500, 760);
    glow.addColorStop(0, `rgba(255,226,146,${0.024 + 0.022 * Math.sin(time * 0.4)})`);
    glow.addColorStop(1, 'rgba(255,226,146,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    const floating = scene.shards.slice(0, 12);
    floating.forEach((shard, index) => {
      ctx.save();
      ctx.translate(shard.x + Math.sin(time * 0.28 + shard.phase) * 18, shard.y + Math.cos(time * 0.34 + shard.phase) * 14);
      ctx.rotate(shard.rotation + time * 0.13 * (index % 2 ? 1 : -1));
      ctx.globalAlpha = intro * (0.18 + 0.14 * Math.sin(time * 0.5 + shard.phase));
      ctx.fillStyle = shard.color;
      const s = shard.size * 0.7;
      ctx.beginPath();
      ctx.moveTo(-s, -s * 0.5); ctx.lineTo(s * 0.8, -s * 0.7); ctx.lineTo(s * 0.6, s * 0.8); ctx.lineTo(-s * 0.7, s * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
  }
}

export { WIDTH, HEIGHT };
