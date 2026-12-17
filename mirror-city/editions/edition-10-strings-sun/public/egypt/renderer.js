import { createRng, hashString } from '../../../../shared/deterministic.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const TAU = Math.PI * 2;
const INK = '#2a2019';
const STONE = '#d8bd8b';
const STONE_LIGHT = '#efd9aa';
const STONE_DARK = '#9d754d';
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
  ctx.globalAlpha = options.alpha ?? 0.97;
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

function drawBackground(ctx, scene) {
  const p = scene.palette;
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, '#e9c97f');
  sky.addColorStop(0.28, '#f2dfae');
  sky.addColorStop(0.62, '#e6be77');
  sky.addColorStop(1, '#c68d50');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const glow = ctx.createRadialGradient(960, 260, 50, 960, 400, 950);
  glow.addColorStop(0, 'rgba(255,238,168,0.78)');
  glow.addColorStop(0.48, 'rgba(238,184,78,0.18)');
  glow.addColorStop(1, 'rgba(113,62,32,0.06)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Sandstone wall courses.
  ctx.save();
  const rng = createRng(hashString(`egypt-wall:${scene.seed}`));
  for (let row = 0; row < 10; row += 1) {
    const y = 120 + row * 96;
    ctx.strokeStyle = 'rgba(88,53,29,0.14)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WIDTH, y); ctx.stroke();
    const offset = row % 2 ? 90 : 0;
    for (let x = -offset; x < WIDTH; x += 180) {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 96); ctx.stroke();
      if (rng.next() > 0.58) {
        ctx.fillStyle = 'rgba(255,240,198,0.08)';
        ctx.fillRect(x + 4, y + 5, 170, 86);
      }
    }
  }
  ctx.restore();

  // Desert dunes.
  const duneBack = ctx.createLinearGradient(0, 690, 0, HEIGHT);
  duneBack.addColorStop(0, 'rgba(225,173,85,0.66)');
  duneBack.addColorStop(1, 'rgba(140,85,46,0.58)');
  ctx.fillStyle = duneBack;
  ctx.beginPath();
  ctx.moveTo(0, 862);
  ctx.bezierCurveTo(250, 742, 520, 842, 790, 764);
  ctx.bezierCurveTo(1040, 692, 1280, 826, 1540, 742);
  ctx.bezierCurveTo(1710, 687, 1840, 748, 1920, 728);
  ctx.lineTo(1920, 1080); ctx.lineTo(0, 1080); ctx.closePath();
  ctx.fill();

  const duneFront = ctx.createLinearGradient(0, 880, 0, HEIGHT);
  duneFront.addColorStop(0, 'rgba(196,132,65,0.62)');
  duneFront.addColorStop(1, 'rgba(98,55,31,0.74)');
  ctx.fillStyle = duneFront;
  ctx.beginPath();
  ctx.moveTo(0, 968);
  ctx.bezierCurveTo(320, 866, 610, 980, 880, 908);
  ctx.bezierCurveTo(1160, 832, 1450, 966, 1920, 872);
  ctx.lineTo(1920, 1080); ctx.lineTo(0, 1080); ctx.closePath();
  ctx.fill();

  // Nile ribbon at the base.
  const nile = ctx.createLinearGradient(0, 930, 0, HEIGHT);
  nile.addColorStop(0, 'rgba(55,123,136,0.66)');
  nile.addColorStop(1, 'rgba(26,72,84,0.82)');
  ctx.fillStyle = nile;
  ctx.beginPath();
  ctx.moveTo(0, 1000);
  ctx.bezierCurveTo(310, 950, 560, 1018, 870, 982);
  ctx.bezierCurveTo(1190, 944, 1470, 1018, 1920, 956);
  ctx.lineTo(1920, 1080); ctx.lineTo(0, 1080); ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 8; i += 1) {
    const y = 982 + i * 14;
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(110 + i * 40, y); c.bezierCurveTo(430, y - 24, 760, y + 25, 1050, y - 6); c.bezierCurveTo(1370, y - 32, 1650, y + 22, 1810 - i * 20, y - 8); }, i % 2 ? p[1] : '#b8d7ce', 4, 0.24);
  }

  // Painted relief borders on top and bottom.
  ctx.save();
  for (let x = 0; x < WIDTH; x += 68) {
    ctx.fillStyle = p[0];
    ctx.fillRect(x, 0, 34, 28);
    ctx.fillStyle = p[1];
    ctx.fillRect(x + 34, 0, 34, 28);
    ctx.fillStyle = p[2];
    ctx.fillRect(x + 2, HEIGHT - 28, 32, 28);
    ctx.fillStyle = p[3];
    ctx.fillRect(x + 34, HEIGHT - 28, 34, 28);
  }
  ctx.strokeStyle = 'rgba(64,35,19,0.5)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, WIDTH - 20, HEIGHT - 20);
  ctx.restore();
}

function drawSun(ctx, el, scene) {
  const p = scene.palette;
  const r = 92;
  // Winged solar disc.
  [-1, 1].forEach((side) => {
    for (let i = 0; i < 4; i += 1) {
      const spread = 230 - i * 30;
      const y = i * 24 - 22;
      fillShape(ctx, (c) => {
        c.beginPath();
        c.moveTo(side * 82, -8 + y * 0.2);
        c.quadraticCurveTo(side * (spread * 0.62), y - 54 - i * 8, side * spread, y - 4);
        c.quadraticCurveTo(side * (spread * 0.58), y + 18, side * 82, 26 + y * 0.2);
        c.closePath();
      }, i % 2 ? p[0] : p[1], { stroke: p[5], lineWidth: 5, alpha: 0.96 });
      strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(side * 96, 8 + y * 0.2); c.quadraticCurveTo(side * (spread * 0.58), y - 12, side * (spread - 12), y - 2); }, i % 2 ? p[1] : p[3], 4, 0.72);
    }
  });
  const halo = ctx.createRadialGradient(0, 0, 20, 0, 0, 250);
  halo.addColorStop(0, 'rgba(255,234,143,0.86)');
  halo.addColorStop(0.58, 'rgba(255,208,80,0.34)');
  halo.addColorStop(1, 'rgba(255,208,80,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(0, 0, 250, 0, TAU); ctx.fill();
  fillShape(ctx, (c) => { c.beginPath(); c.arc(0, 0, r, 0, TAU); }, p[1], { stroke: p[5], lineWidth: 8 });
  fillShape(ctx, (c) => { c.beginPath(); c.arc(0, 0, r - 18, 0, TAU); }, '#f5db8c', { stroke: p[2], lineWidth: 5 });
  strokeLine(ctx, (c) => { c.beginPath(); c.arc(0, 0, r - 38, 0.4, 5.8); }, p[0], 6, 0.58);
  // Uraeus-like ornamental central stem.
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(-12, r + 4); c.quadraticCurveTo(0, r + 46, 12, r + 4); c.closePath(); }, p[2], { stroke: p[5], lineWidth: 4 });
  dot(ctx, 0, r + 22, 5, p[1], 0.9);
}

function drawColumns(ctx, el, scene) {
  const p = scene.palette;
  // Base and papyrus column shaft.
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-72, -24, 144, 34, 7); }, STONE, { stroke: INK, lineWidth: 6 });
  const shaft = (c) => { c.beginPath(); c.roundRect(-42, -420, 84, 400, 12); };
  fillShape(ctx, shaft, '#caa46d', { stroke: p[5], lineWidth: 7 });
  ctx.save();
  shaft(ctx);
  ctx.clip();
  const shade = ctx.createLinearGradient(-42, 0, 42, 0);
  shade.addColorStop(0, 'rgba(61,37,23,0.38)');
  shade.addColorStop(0.45, 'rgba(255,235,180,0.24)');
  shade.addColorStop(1, 'rgba(73,41,24,0.42)');
  ctx.fillStyle = shade;
  ctx.fillRect(-44, -424, 88, 408);
  ctx.restore();
  // Colored linen bands around the shaft.
  [-360, -250, -140].forEach((y, i) => {
    fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-46, y, 92, 22, 7); }, i % 2 ? p[0] : p[1], { stroke: p[5], lineWidth: 4 });
    for (let k = -2; k <= 2; k += 1) dot(ctx, k * 16, y + 11, 4, i % 2 ? p[1] : p[0], 0.86);
  });
  // Papyrus capital.
  fillShape(ctx, (c) => {
    c.beginPath();
    c.moveTo(-44, -420);
    c.bezierCurveTo(-92, -460, -104, -516, -72, -548);
    c.quadraticCurveTo(-38, -574, 0, -554);
    c.quadraticCurveTo(38, -574, 72, -548);
    c.bezierCurveTo(104, -516, 92, -460, 44, -420);
    c.closePath();
  }, p[4], { stroke: p[5], lineWidth: 7 });
  for (let i = -3; i <= 3; i += 1) {
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(i * 18, -432); c.quadraticCurveTo(i * 28, -506, i * 12, -554); }, i % 2 ? p[1] : p[3], 5, 0.72);
  }
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-82, -570, 164, 24, 8); }, p[1], { stroke: p[5], lineWidth: 5 });
}

function drawDragon(ctx, el, scene) {
  const p = scene.palette;
  // Egyptianised Chinese dragon: solar serpent with lapis scales and Chinese head.
  const top = [], bottom = [];
  for (let i = 0; i <= 24; i += 1) {
    const t = i / 24;
    const x = -570 + t * 1120;
    const y = Math.sin(t * 3.1 * Math.PI + 0.3) * 92 - t * 20;
    top.push([x, y - 78 + Math.sin(t * 13) * 8]);
    bottom.push([x, y + 68 + Math.cos(t * 11) * 10]);
  }
  const body = (c) => {
    c.beginPath();
    c.moveTo(top[0][0], top[0][1]);
    top.slice(1).forEach(([x, y]) => c.lineTo(x, y));
    bottom.slice().reverse().forEach(([x, y]) => c.lineTo(x, y));
    c.closePath();
  };
  fillShape(ctx, body, p[0], { stroke: p[5], lineWidth: 8 });
  ctx.save();
  body(ctx);
  ctx.clip();
  const grad = ctx.createLinearGradient(0, -180, 0, 190);
  grad.addColorStop(0, 'rgba(255,220,128,0.24)');
  grad.addColorStop(0.48, 'rgba(22,66,80,0.18)');
  grad.addColorStop(1, 'rgba(18,39,50,0.44)');
  ctx.fillStyle = grad;
  ctx.fillRect(-620, -230, 1260, 460);
  for (let i = 0; i < 30; i += 1) {
    const t = i / 29;
    const x = -560 + t * 1090;
    const y = Math.sin(t * 3.1 * Math.PI + 0.3) * 92 - t * 20;
    strokeLine(ctx, (c) => { c.beginPath(); c.arc(x, y + 4, 34, 0.25, 2.88); }, i % 2 ? p[1] : p[3], 4.5, 0.72);
  }
  for (let x = -540; x < 560; x += 58) {
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(x, -180); c.lineTo(x + 24, 190); }, 'rgba(255,231,168,0.26)', 3, 0.62);
  }
  ctx.restore();
  // Dorsal solar spines.
  for (let i = 2; i < top.length - 2; i += 2) {
    const [x, y] = top[i];
    fillShape(ctx, (c) => { c.beginPath(); c.moveTo(x - 20, y + 5); c.lineTo(x, y - 62 - (i % 3) * 12); c.lineTo(x + 22, y + 6); c.closePath(); }, i % 3 === 0 ? p[1] : p[2], { stroke: p[5], lineWidth: 3.5 });
  }
  // Head.
  fillShape(ctx, (c) => {
    c.beginPath();
    c.moveTo(505, -116);
    c.bezierCurveTo(606, -154, 704, -126, 726, -58);
    c.bezierCurveTo(754, -4, 712, 50, 652, 50);
    c.lineTo(554, 72);
    c.quadraticCurveTo(492, 44, 500, -34);
    c.closePath();
  }, p[2], { stroke: p[5], lineWidth: 8 });
  fillShape(ctx, (c) => { c.beginPath(); c.ellipse(684, -68, 52, 28, 0.16, 0, TAU); }, p[1], { stroke: p[5], lineWidth: 5 });
  dot(ctx, 684, -72, 15, '#fff7dd', 0.98);
  dot(ctx, 688, -74, 7.5, p[5], 1);
  // Horns, whiskers and teeth.
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(536, -92); c.bezierCurveTo(502, -162, 448, -184, 414, -144); c.moveTo(578, -106); c.bezierCurveTo(604, -176, 656, -188, 696, -150); }, p[1], 11, 0.96);
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(692, -28); c.bezierCurveTo(748, 12, 802, 6, 832, -28); c.moveTo(654, 40); c.bezierCurveTo(708, 80, 766, 82, 800, 58); }, p[2], 6.5, 0.9);
  for (let i = 0; i < 4; i += 1) fillShape(ctx, (c) => { c.beginPath(); c.moveTo(602 + i * 24, 24); c.lineTo(620 + i * 24, 22); c.lineTo(611 + i * 24, 48); c.closePath(); }, p[3], { stroke: p[5], lineWidth: 3 });
  // Claws below body.
  [[-310, 104, -1], [70, 122, 1], [330, 70, 1]].forEach(([x, y, side], index) => {
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(x, y - 24); c.quadraticCurveTo(x + side * 48, y + 22, x + side * 80, y + 70); }, p[0], 16, 0.96);
    for (let k = -1; k <= 1; k += 1) strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(x + side * 80, y + 70); c.lineTo(x + side * 104 + k * 18, y + 94 + Math.abs(k) * 4); }, p[1], 5.5, 0.88);
    dot(ctx, x, y - 24, 12, p[1], 0.9);
  });
  // Tail flame.
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-570, -22); c.bezierCurveTo(-670, -92, -742, -44, -770, 34); c.bezierCurveTo(-708, -2, -682, 40, -618, 20); }, p[0], 17, 0.94);
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(-770, 34); c.lineTo(-844, 6); c.lineTo(-800, 58); c.lineTo(-860, 88); c.lineTo(-772, 76); c.closePath(); }, p[1], { stroke: p[2], lineWidth: 5 });
}

function drawGreatWall(ctx, el, scene) {
  const p = scene.palette;
  const top = [], bottom = [];
  for (let i = 0; i <= 26; i += 1) {
    const t = i / 26;
    const x = -640 + t * 1280;
    const y = Math.sin(t * 2.3 * Math.PI + 0.2) * 58 + 18;
    top.push([x, y - 84]);
    bottom.push([x, y + 88]);
  }
  const wall = (c) => {
    c.beginPath();
    c.moveTo(top[0][0], top[0][1]);
    top.slice(1).forEach(([x, y]) => c.lineTo(x, y));
    bottom.slice().reverse().forEach(([x, y]) => c.lineTo(x, y));
    c.closePath();
  };
  fillShape(ctx, wall, STONE, { stroke: p[5], lineWidth: 8 });
  ctx.save();
  wall(ctx);
  ctx.clip();
  ctx.fillStyle = 'rgba(144,96,51,0.22)';
  ctx.fillRect(-680, -80, 1360, 300);
  for (let y = -70; y < 170; y += 42) {
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-660, y); c.lineTo(660, y + 18); }, 'rgba(68,43,26,0.28)', 3.5, 0.78);
  }
  for (let x = -620; x < 640; x += 78) {
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(x, -86); c.lineTo(x + 18, 96); }, 'rgba(62,38,23,0.22)', 3, 0.74);
  }
  ctx.restore();
  // Crenellations.
  for (let i = 1; i < top.length - 1; i += 1) {
    const [x, y] = top[i];
    fillShape(ctx, (c) => { c.beginPath(); c.roundRect(x - 22, y - 16, 44, 28, 5); }, i % 2 ? p[1] : STONE_LIGHT, { stroke: p[5], lineWidth: 3.5 });
  }
  // Pylon watchtowers along the wall.
  [-430, 0, 450].forEach((x, index) => {
    const y = Math.sin(((x + 640) / 1280) * 2.3 * Math.PI + 0.2) * 58 + 28;
    const h = 168 + (index === 1 ? 34 : 0);
    fillShape(ctx, (c) => {
      c.beginPath();
      c.moveTo(x - 68, y + 50);
      c.lineTo(x - 48, y - h);
      c.lineTo(x + 48, y - h);
      c.lineTo(x + 68, y + 50);
      c.closePath();
    }, STONE_LIGHT, { stroke: p[5], lineWidth: 7 });
    fillShape(ctx, (c) => { c.beginPath(); c.roundRect(x - 58, y - h - 18, 116, 28, 7); }, p[1], { stroke: p[5], lineWidth: 5 });
    fillShape(ctx, (c) => { c.beginPath(); c.moveTo(x - 22, y + 44); c.lineTo(x - 22, y - 6); c.quadraticCurveTo(x, y - 40, x + 22, y - 6); c.lineTo(x + 22, y + 44); c.closePath(); }, p[0], { stroke: p[1], lineWidth: 4.5 });
    for (let k = 0; k < 5; k += 1) dot(ctx, x - 34 + k * 17, y - h + 58 + (k % 2) * 18, 6, k % 2 ? p[2] : p[0], 0.88);
    for (let k = 0; k < 4; k += 1) fillShape(ctx, (c) => { c.beginPath(); c.roundRect(x - 44 + k * 22, y - h + 104, 13, 30, 4); }, k % 2 ? p[0] : p[2], { stroke: p[5], lineWidth: 2.5 });
  });
}

function drawPagodaTemple(ctx, el, scene) {
  const p = scene.palette;
  // Stepped sandstone terrace.
  [0, 1, 2].forEach((step) => {
    fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-340 + step * 46, 50 + step * 28, 680 - step * 92, 34, 7); }, step % 2 ? STONE_LIGHT : STONE, { stroke: p[5], lineWidth: 6 });
    for (let x = -300 + step * 46; x < 310 - step * 46; x += 68) strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(x, 54 + step * 28); c.lineTo(x, 80 + step * 28); }, 'rgba(73,45,26,0.34)', 3, 0.72);
  });
  // Central pagoda tower with Chinese upturned eaves and Egyptian masonry.
  let baseY = 54;
  const tiers = 5;
  for (let tier = 0; tier < tiers; tier += 1) {
    const w = 150 - tier * 18;
    const h = 82;
    fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-w * 0.62, baseY - h, w * 1.24, h, 6); }, tier % 2 ? STONE_LIGHT : '#cfaa70', { stroke: p[5], lineWidth: 6 });
    // Arched doorway / niche.
    fillShape(ctx, (c) => { c.beginPath(); c.moveTo(-w * 0.22, baseY - 14); c.lineTo(-w * 0.22, baseY - 46); c.quadraticCurveTo(0, baseY - 70, w * 0.22, baseY - 46); c.lineTo(w * 0.22, baseY - 14); c.closePath(); }, tier === 0 ? p[0] : p[5], { stroke: p[1], lineWidth: 4, alpha: 0.9 });
    // Curved Chinese eave roof.
    fillShape(ctx, (c) => {
      c.beginPath();
      c.moveTo(-w - 54, baseY - h + 4);
      c.quadraticCurveTo(-w * 0.7, baseY - h - 14, 0, baseY - h - 28);
      c.quadraticCurveTo(w * 0.7, baseY - h - 14, w + 54, baseY - h + 4);
      c.quadraticCurveTo(w + 20, baseY - h - 16, w + 4, baseY - h - 38);
      c.lineTo(-w - 4, baseY - h - 38);
      c.quadraticCurveTo(-w - 20, baseY - h - 16, -w - 54, baseY - h + 4);
      c.closePath();
    }, tier % 2 ? p[2] : p[0], { stroke: p[5], lineWidth: 6 });
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-w - 36, baseY - h - 2); c.quadraticCurveTo(0, baseY - h - 26, w + 36, baseY - h - 2); }, p[1], 5, 0.88);
    for (let k = -2; k <= 2; k += 1) dot(ctx, k * (w * 0.34), baseY - h + 18, 5, p[1], 0.86);
    baseY -= h + 30;
  }
  // Solar disc finial.
  dot(ctx, 0, baseY + 8, 18, p[1], 0.96);
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(0, baseY + 26); c.lineTo(0, baseY - 32); }, p[1], 7, 0.92);
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(0, baseY - 70); c.lineTo(22, baseY - 28); c.lineTo(0, baseY - 40); c.lineTo(-22, baseY - 28); c.closePath(); }, p[2], { stroke: p[5], lineWidth: 4.5 });
}

function drawPyramids(ctx, el, scene) {
  const p = scene.palette;
  const items = [[-120, 54, 185, 250], [130, 62, 145, 196], [10, 38, 96, 130]];
  items.forEach(([x, baseY, half, height], index) => {
    const pyramid = (c) => { c.beginPath(); c.moveTo(x - half, baseY); c.lineTo(x, baseY - height); c.lineTo(x + half, baseY); c.closePath(); };
    fillShape(ctx, pyramid, index % 2 ? STONE_LIGHT : '#d1ad72', { stroke: p[5], lineWidth: 7 });
    ctx.save();
    pyramid(ctx);
    ctx.clip();
    ctx.fillStyle = 'rgba(101,62,35,0.28)';
    ctx.beginPath(); ctx.moveTo(x, baseY - height); ctx.lineTo(x + half, baseY); ctx.lineTo(x + 16, baseY); ctx.closePath(); ctx.fill();
    for (let k = 1; k < 8; k += 1) {
      const y = baseY - (height * k) / 8;
      const hw = (half * k) / 8;
      strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(x - hw, y); c.lineTo(x + hw, y); }, 'rgba(70,45,29,0.28)', 3.5, 0.72);
    }
    ctx.restore();
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(x, baseY - height); c.lineTo(x, baseY); }, 'rgba(55,38,28,0.34)', 3.2, 0.7);
    dot(ctx, x, baseY - height + 8, 8, p[1], 0.92);
  });
  ctx.fillStyle = 'rgba(255,228,159,0.22)';
  ctx.beginPath(); ctx.ellipse(0, 66, 280, 24, 0, 0, TAU); ctx.fill();
}

function drawSphinx(ctx, el, scene) {
  const p = scene.palette;
  // Recumbent lion body and paws.
  fillShape(ctx, (c) => { c.beginPath(); c.ellipse(-40, 38, 242, 86, 0, 0, TAU); }, '#c9a36b', { stroke: p[5], lineWidth: 8 });
  [-156, 96].forEach((x, i) => fillShape(ctx, (c) => { c.beginPath(); c.roundRect(x, 76, 108, 38, 18); }, i ? '#d6b47c' : '#c69e65', { stroke: p[5], lineWidth: 6 }));
  // Tail.
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-260, 42); c.bezierCurveTo(-330, 18, -330, -36, -282, -42); }, p[5], 13, 0.9);
  // Nemes headdress and face.
  fillShape(ctx, (c) => {
    c.beginPath();
    c.moveTo(136, -34);
    c.quadraticCurveTo(92, -110, 162, -174);
    c.quadraticCurveTo(234, -200, 280, -140);
    c.lineTo(246, -32);
    c.lineTo(312, 48);
    c.lineTo(212, 56);
    c.lineTo(160, 16);
    c.closePath();
  }, p[1], { stroke: p[5], lineWidth: 8 });
  fillShape(ctx, (c) => { c.beginPath(); c.ellipse(214, -110, 58, 68, 0.08, 0, TAU); }, '#b78152', { stroke: p[5], lineWidth: 6 });
  fillShape(ctx, (c) => { c.beginPath(); c.arc(214, -128, 62, Math.PI, TAU); c.lineTo(268, -110); c.quadraticCurveTo(214, -150, 156, -112); c.closePath(); }, p[0], { stroke: p[5], lineWidth: 5 });
  // Face details.
  dot(ctx, 196, -112, 6, p[5], 0.94); dot(ctx, 238, -112, 6, p[5], 0.94);
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(180, -128); c.quadraticCurveTo(196, -138, 210, -128); c.moveTo(226, -128); c.quadraticCurveTo(240, -138, 254, -128); }, p[5], 4.5, 0.88);
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(218, -106); c.lineTo(210, -76); c.lineTo(230, -76); }, p[5], 4.5, 0.86);
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(186, -58); c.quadraticCurveTo(220, -42, 250, -60); }, p[5], 5, 0.86);
  // Striped nemes lappets.
  for (let i = 0; i < 4; i += 1) strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(154 + i * 20, -146 + i * 10); c.lineTo(132 + i * 12, 34); }, i % 2 ? p[0] : p[2], 6, 0.72);
  for (let i = 0; i < 4; i += 1) strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(272 - i * 12, -132 + i * 12); c.lineTo(304 - i * 10, 28); }, i % 2 ? p[0] : p[2], 6, 0.72);
  // Sacred beard and chest collar.
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(210, -50); c.lineTo(226, -50); c.lineTo(224, 16); c.lineTo(210, 34); c.closePath(); }, p[0], { stroke: p[5], lineWidth: 4 });
  for (let i = 0; i < 5; i += 1) fillShape(ctx, (c) => { c.beginPath(); c.ellipse(-40 + i * 32, -14 + Math.abs(i - 2) * 8, 18, 10, 0, 0, TAU); }, i % 2 ? p[0] : p[1], { stroke: p[5], lineWidth: 3 });
  // Stone base.
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-330, 106, 680, 38, 8); }, STONE, { stroke: p[5], lineWidth: 7 });
}

function drawBarge(ctx, el, scene) {
  const p = scene.palette;
  // Nile reflection.
  for (let i = 0; i < 3; i += 1) strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-300 + i * 28, 98 + i * 16); c.quadraticCurveTo(0, 122 + i * 16, 300 - i * 24, 88 + i * 16); }, p[0], 6, 0.24 - i * 0.05);
  // Papyrus-shaped hull.
  fillShape(ctx, (c) => {
    c.beginPath();
    c.moveTo(-326, 34);
    c.bezierCurveTo(-190, 98, 170, 98, 326, 28);
    c.bezierCurveTo(250, 72, 194, 84, 144, 84);
    c.lineTo(-144, 84);
    c.bezierCurveTo(-220, 84, -274, 66, -326, 34);
    c.closePath();
  }, '#6f4229', { stroke: p[5], lineWidth: 8 });
  // Upturned bow/stern ornaments.
  [-1, 1].forEach((side) => {
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(side * 300, 38); c.bezierCurveTo(side * 356, 4, side * 366, -50, side * 332, -82); }, p[1], 12, 0.94);
    dot(ctx, side * 332, -84, 10, p[2], 0.9);
  });
  // Chinese pavilion on the barge.
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-126, -34, 252, 76, 10); }, STONE_LIGHT, { stroke: p[5], lineWidth: 7 });
  [-78, 0, 78].forEach((x) => fillShape(ctx, (c) => { c.beginPath(); c.roundRect(x - 11, -24, 22, 56, 5); }, p[2], { stroke: p[5], lineWidth: 4 }));
  [-1, 1].forEach((side) => {
    fillShape(ctx, (c) => {
      c.beginPath();
      c.moveTo(side * 144, -40);
      c.quadraticCurveTo(side * 86, -66, side * 72, -118);
      c.quadraticCurveTo(side * 20, -110, 0, -122);
      c.quadraticCurveTo(-side * 56, -106, -side * 144, -40);
      c.quadraticCurveTo(-side * 96, -48, -side * 74, -28);
      c.lineTo(side * 74, -28);
      c.quadraticCurveTo(side * 96, -48, side * 144, -40);
      c.closePath();
    }, p[0], { stroke: p[5], lineWidth: 6, alpha: 0.4 });
  });
  fillShape(ctx, (c) => {
    c.beginPath();
    c.moveTo(-156, -38);
    c.quadraticCurveTo(-76, -78, 0, -94);
    c.quadraticCurveTo(76, -78, 156, -38);
    c.quadraticCurveTo(84, -52, 0, -36);
    c.quadraticCurveTo(-84, -52, -156, -38);
    c.closePath();
  }, p[2], { stroke: p[5], lineWidth: 6 });
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-132, -44); c.quadraticCurveTo(0, -80, 132, -44); }, p[1], 5, 0.86);
  dot(ctx, 0, -104, 14, p[1], 0.96);
  // Oars and waterline.
  for (let i = -3; i <= 3; i += 1) strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(i * 58, 66); c.lineTo(i * 78, 120); }, p[1], 5.5, 0.8);
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-280, 98); c.quadraticCurveTo(0, 128, 282, 92); }, p[1], 6, 0.62);
}

function drawSkyline(ctx, el, scene) {
  const p = scene.palette;
  // Chinese skyline rebuilt as Egyptian pylons, obelisks and temple towers.
  const towers = [[-390, -220, 220, 18], [-240, -294, 280, -12], [-70, -384, 300, 8], [110, -318, 282, -16], [286, -230, 238, 20]];
  towers.forEach(([x, top, w, tilt], index) => {
    ctx.save();
    ctx.translate(x, 64);
    ctx.rotate(tilt * 0.004);
    fillShape(ctx, (c) => {
      c.beginPath();
      c.moveTo(-w * 0.42, 0);
      c.lineTo(-w * 0.28, top);
      c.lineTo(w * 0.28, top);
      c.lineTo(w * 0.42, 0);
      c.closePath();
    }, index % 2 ? '#cda66d' : STONE_LIGHT, { stroke: p[5], lineWidth: 7 });
    // Chinese upturned roof crowns.
    fillShape(ctx, (c) => {
      c.beginPath();
      c.moveTo(-w * 0.52, top + 8);
      c.quadraticCurveTo(-w * 0.24, top - 12, 0, top - 28);
      c.quadraticCurveTo(w * 0.24, top - 12, w * 0.52, top + 8);
      c.quadraticCurveTo(w * 0.18, top - 8, 0, top - 2);
      c.quadraticCurveTo(-w * 0.18, top - 8, -w * 0.52, top + 8);
      c.closePath();
    }, index % 2 ? p[0] : p[2], { stroke: p[5], lineWidth: 6 });
    // Windows and colored bands.
    for (let k = 0; k < 5; k += 1) {
      const yy = top + 42 + k * 48;
      strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-w * 0.34, yy); c.lineTo(w * 0.34, yy); }, k % 2 ? p[1] : p[0], 5, 0.68);
      for (let j = -1; j <= 1; j += 1) fillShape(ctx, (c) => { c.beginPath(); c.roundRect(j * w * 0.18 - 8, yy + 9, 16, 24, 7); }, p[0], { stroke: p[1], lineWidth: 2.5 });
    }
    // Obelisk finial.
    fillShape(ctx, (c) => { c.beginPath(); c.moveTo(-12, top - 28); c.lineTo(0, top - 80); c.lineTo(12, top - 28); c.closePath(); }, p[1], { stroke: p[5], lineWidth: 4 });
    dot(ctx, 0, top - 84, 8, p[1], 0.94);
    ctx.restore();
  });
  // Shared sandstone plinth.
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-510, 64, 1020, 46, 9); }, STONE, { stroke: p[5], lineWidth: 7 });
  for (let x = -470; x < 480; x += 74) strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(x, 68); c.lineTo(x + 14, 106); }, 'rgba(74,46,28,0.36)', 3.5, 0.76);
}

function drawObelisks(ctx, el, scene) {
  const p = scene.palette;
  const obelisk = (c) => {
    c.beginPath();
    c.moveTo(-44, 96);
    c.lineTo(-24, -228);
    c.lineTo(0, -272);
    c.lineTo(24, -228);
    c.lineTo(44, 96);
    c.closePath();
  };
  fillShape(ctx, obelisk, '#cfa970', { stroke: p[5], lineWidth: 7 });
  ctx.save();
  obelisk(ctx);
  ctx.clip();
  ctx.fillStyle = 'rgba(117,72,39,0.22)';
  ctx.fillRect(0, -280, 60, 390);
  ctx.restore();
  // Gold cap.
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(-24, -226); c.lineTo(0, -276); c.lineTo(24, -226); c.closePath(); }, p[1], { stroke: p[5], lineWidth: 5 });
  // Abstract geometric relief marks, no readable inscription.
  for (let i = 0; i < 6; i += 1) {
    const y = -176 + i * 42;
    strokeLine(ctx, (c) => { c.beginPath(); c.arc(0, y, 10, 0, TAU); }, i % 2 ? p[0] : p[2], 4, 0.82);
    fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-6, y + 15, 12, 12, 3); }, p[1], { stroke: p[5], lineWidth: 2.2 });
  }
  // Chinese cloud-scroll accent.
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-18, 58); c.bezierCurveTo(-42, 34, 40, 44, 16, 22); c.bezierCurveTo(-12, 2, 32, 4, 8, -18); }, p[2], 4.5, 0.76);
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-72, 90, 144, 34, 7); }, STONE, { stroke: p[5], lineWidth: 6 });
}

function drawScarab(ctx, el, scene) {
  const p = scene.palette;
  // Wings behind.
  [-1, 1].forEach((side) => fillShape(ctx, (c) => { c.beginPath(); c.ellipse(side * 74, 2, 78, 34, side * 0.22, 0, TAU); }, side > 0 ? p[0] : '#2a8393', { stroke: p[5], lineWidth: 5 }));
  // Body and head.
  fillShape(ctx, (c) => { c.beginPath(); c.ellipse(0, 10, 52, 68, 0, 0, TAU); }, p[0], { stroke: p[5], lineWidth: 6 });
  fillShape(ctx, (c) => { c.beginPath(); c.ellipse(0, -52, 34, 24, 0, 0, TAU); }, p[1], { stroke: p[5], lineWidth: 5 });
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-22, -68); c.quadraticCurveTo(-48, -92, -54, -60); c.moveTo(22, -68); c.quadraticCurveTo(48, -92, 54, -60); }, p[1], 6, 0.94);
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(0, -32); c.lineTo(0, 68); }, p[1], 5, 0.86);
  for (let i = -2; i <= 2; i += 1) strokeLine(ctx, (c) => { c.beginPath(); c.arc(i * 14, 16, 24, 0.2, 2.92); }, p[1], 4, 0.72);
  // Solar disc held above.
  fillShape(ctx, (c) => { c.beginPath(); c.arc(0, -112, 28, 0, TAU); }, p[1], { stroke: p[5], lineWidth: 5 });
}

function drawLotus(ctx, el, scene) {
  const p = scene.palette;
  // Stems.
  [[-42, 54], [0, 24], [42, 58]].forEach(([x, y], i) => {
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(x * 0.3, 76); c.quadraticCurveTo(x, 26, x, y - 14); }, i % 2 ? p[4] : '#2f7663', 8, 0.92);
    fillShape(ctx, (c) => { c.beginPath(); c.ellipse(x + (i === 0 ? -26 : i === 2 ? 26 : 0), y + 16, 42, 16, i === 0 ? -0.2 : i === 2 ? 0.2 : 0, 0, TAU); }, p[4], { stroke: p[5], lineWidth: 4, alpha: 0.9 });
    const cy = y - 24;
    [-0.5, 0, 0.5].forEach((rot, k) => fillShape(ctx, (c) => { c.beginPath(); c.ellipse(x + (k - 1) * 12, cy, 12, 30, rot, 0, TAU); }, k === 1 ? p[1] : p[3], { stroke: p[5], lineWidth: 3.5 }));
    dot(ctx, x, cy + 6, 7, p[2], 0.92);
  });
}

function drawRelief(ctx, el, scene) {
  const p = scene.palette;
  const v = el.variant % 8;
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-42, -26, 84, 52, 9); }, v % 2 ? p[0] : p[2], { stroke: p[5], lineWidth: 5 });
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-33, -18, 66, 36, 6); }, p[3], { stroke: p[1], lineWidth: 3.5, alpha: 0.92 });
  ctx.save();
  ctx.strokeStyle = p[5];
  ctx.fillStyle = p[0];
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  if (v === 0) {
    ctx.beginPath(); ctx.ellipse(0, -2, 14, 20, 0, 0, TAU); ctx.stroke();
    dot(ctx, 0, -2, 5, p[2], 0.94);
  } else if (v === 1) {
    ctx.beginPath(); ctx.moveTo(-24, 10); ctx.lineTo(-8, -12); ctx.lineTo(6, 10); ctx.lineTo(20, -10); ctx.stroke();
  } else if (v === 2) {
    ctx.beginPath(); ctx.arc(0, 0, 16, 0.3, 5.7); ctx.stroke();
    dot(ctx, 0, 0, 6, p[2], 0.92);
  } else if (v === 3) {
    ctx.beginPath(); ctx.moveTo(-18, 8); ctx.quadraticCurveTo(0, -22, 18, 8); ctx.quadraticCurveTo(0, 2, -18, 8); ctx.stroke();
    dot(ctx, 0, -2, 4, p[2], 0.92);
  } else if (v === 4) {
    ctx.beginPath(); ctx.moveTo(-18, 12); ctx.lineTo(0, -14); ctx.lineTo(18, 12); ctx.moveTo(-27, 1); ctx.lineTo(-18, 12); ctx.moveTo(27, 1); ctx.lineTo(18, 12); ctx.stroke();
  } else if (v === 5) {
    ctx.beginPath(); ctx.moveTo(-22, 0); ctx.bezierCurveTo(-12, -16, 4, -16, 12, 0); ctx.bezierCurveTo(20, 14, 4, 16, -12, 6); ctx.stroke();
  } else if (v === 6) {
    for (let i = -2; i <= 2; i += 1) dot(ctx, i * 10, (i % 2) * 6 - 3, 4, i % 2 ? p[2] : p[0], 0.8);
  } else {
    ctx.beginPath(); ctx.moveTo(-20, 8); ctx.quadraticCurveTo(-14, -18, 0, -4); ctx.quadraticCurveTo(14, -18, 20, 8); ctx.stroke();
  }
  ctx.restore();
}

function drawElement(ctx, el, scene) {
  const draw = {
    sun: drawSun, columns: drawColumns, dragon: drawDragon, 'great-wall': drawGreatWall,
    'pagoda-temple': drawPagodaTemple, pyramids: drawPyramids, sphinx: drawSphinx,
    barge: drawBarge, skyline: drawSkyline, obelisks: drawObelisks, scarab: drawScarab,
    lotus: drawLotus, relief: drawRelief
  }[el.type] || drawRelief;
  ctx.save();
  ctx.translate(el.x, el.y);
  ctx.rotate((el.rotation || 0) * Math.PI / 180);
  ctx.scale(el.flip ? -el.scale : el.scale, el.scale);
  draw(ctx, el, scene);
  ctx.restore();
}

function paintEgyptScene(ctx, scene) {
  drawBackground(ctx, scene);
  scene.elements.forEach((element) => drawElement(ctx, element, scene));

  // Fine sand and gold flecks.
  const rng = createRng(hashString(`egypt-specks:${scene.seed}`));
  for (let i = 0; i < 44; i += 1) {
    dot(ctx, 70 + rng.next() * (WIDTH - 140), 90 + rng.next() * (HEIGHT - 180), 2 + rng.next() * 4.5, i % 3 ? scene.palette[1] : scene.palette[3], 0.26 + rng.next() * 0.36);
  }
  const vignette = ctx.createRadialGradient(960, 520, 420, 960, 540, 1160);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(54,28,14,0.46)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

export function getEgyptLayer(scene) {
  let layer = sceneCache.get(scene);
  if (!layer) {
    layer = createSurface(WIDTH, HEIGHT);
    paintEgyptScene(layer.getContext('2d'), scene);
    sceneCache.set(scene, layer);
  }
  return layer;
}

export function drawEgyptScene(ctx, scene, frame = {}) {
  const time = frame.time || 0;
  const intro = frame.intro ?? 1;
  const reducedMotion = Boolean(frame.reducedMotion);
  const layer = getEgyptLayer(scene);
  ctx.fillStyle = '#2b1c12';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const motion = reducedMotion ? 0 : 1;
  const driftX = Math.sin(time * 0.18 + 0.4) * 3.2 * motion;
  const driftY = Math.cos(time * 0.16) * 2.2 * motion;
  const scale = 1.008 + Math.sin(time * 0.24) * 0.0022 * motion + (1 - intro) * 0.024;
  ctx.save();
  ctx.globalAlpha = intro;
  ctx.translate(WIDTH / 2 + driftX, HEIGHT / 2 + driftY);
  ctx.scale(scale, scale);
  ctx.translate(-WIDTH / 2, -HEIGHT / 2);
  ctx.drawImage(layer, 0, 0);
  ctx.restore();

  // Dynamic golden sunbeams and drifting dust.
  const shimmer = ctx.createRadialGradient(960 + Math.sin(time * 0.2) * 46, 210, 30, 960, 300, 820);
  shimmer.addColorStop(0, `rgba(255,226,133,${0.06 + 0.045 * Math.sin(time * 0.38)})`);
  shimmer.addColorStop(1, 'rgba(255,226,133,0)');
  ctx.fillStyle = shimmer;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  if (!reducedMotion) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i += 1) {
      const a = 0.45 + i * 0.16 + Math.sin(time * 0.22 + i) * 0.03;
      const x1 = 960 + Math.cos(a) * 110, y1 = 210 + Math.sin(a) * 110;
      const x2 = 960 + Math.cos(a) * 1100, y2 = 210 + Math.sin(a) * 1100;
      strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); }, '#f5c95f', 32, 0.035 + 0.015 * Math.sin(time * 0.4 + i));
    }
    ctx.restore();
    const rng = createRng(2020);
    for (let i = 0; i < 16; i += 1) {
      const x = 100 + rng.next() * (WIDTH - 200) + Math.sin(time * 0.25 + i) * 20;
      const y = 140 + rng.next() * (HEIGHT - 300) + Math.cos(time * 0.32 + i) * 14;
      dot(ctx, x, y, 2 + (i % 3) * 1.8, i % 2 ? scene.palette[1] : scene.palette[3], intro * (0.18 + 0.16 * Math.sin(time * 0.6 + i)));
    }
  }
}

export { WIDTH, HEIGHT };
