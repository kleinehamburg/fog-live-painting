import { createRng, hashString } from '../../../../shared/deterministic.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const TAU = Math.PI * 2;
const INK = '#0d0809';
const operaCache = new WeakMap();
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

function line(ctx, drawLine, color, width, alpha = 0.9) {
  ctx.save();
  drawLine(ctx);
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

function noteShape(ctx, x, y, scale, color, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.ellipse(0, 0, 10, 7, -0.42, 0, TAU);
  ctx.fill();
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(8, -42);
  ctx.quadraticCurveTo(22, -36, 26, -18);
  ctx.stroke();
  ctx.restore();
}

function drawMoon(ctx, el, scene) {
  const p = scene.palette;
  const glow = ctx.createRadialGradient(0, 0, 20, 0, 0, 190);
  glow.addColorStop(0, 'rgba(255,226,158,0.44)');
  glow.addColorStop(0.55, 'rgba(227,172,78,0.16)');
  glow.addColorStop(1, 'rgba(227,172,78,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-190, -190, 380, 380);
  const disc = ctx.createRadialGradient(-26, -28, 5, 0, 0, 96);
  disc.addColorStop(0, p[3]);
  disc.addColorStop(0.72, p[2]);
  disc.addColorStop(1, '#b78235');
  fillShape(ctx, (c) => { c.beginPath(); c.arc(0, 0, 86, 0, TAU); }, '#e3ac4e', { outline: false });
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, 86, 0, TAU);
  ctx.fillStyle = disc;
  ctx.fill();
  ctx.strokeStyle = p[2];
  ctx.lineWidth = 4;
  ctx.globalAlpha = 0.8;
  ctx.stroke();
  ctx.restore();
}

function drawCloud(ctx, el, scene) {
  const p = scene.palette;
  const path = (c) => {
    c.beginPath();
    c.moveTo(-160, 38);
    c.bezierCurveTo(-194, 34, -198, -16, -152, -20);
    c.bezierCurveTo(-142, -76, -64, -86, -30, -42);
    c.bezierCurveTo(0, -98, 88, -88, 94, -24);
    c.bezierCurveTo(152, -32, 176, 22, 132, 42);
    c.closePath();
  };
  fillShape(ctx, path, '#371a26', { stroke: p[2], lineWidth: 3.5, alpha: 0.82 });
  line(ctx, (c) => { c.beginPath(); c.arc(-88, 0, 28, 0.2, 5.2); c.arc(4, -16, 34, 0.2, 5.2); c.arc(90, 0, 26, 0.2, 5.2); }, p[2], 3.4, 0.56);
  line(ctx, (c) => { c.beginPath(); c.moveTo(-128, 60); c.bezierCurveTo(-60, 44, 40, 70, 126, 52); }, p[2], 3, 0.48);
}

function drawMountain(ctx, el, scene) {
  const p = scene.palette;
  fillShape(ctx, (c) => {
    c.beginPath();
    c.moveTo(-292, 44); c.lineTo(-180, -154); c.lineTo(-76, -42); c.lineTo(30, -224); c.lineTo(138, -58); c.lineTo(214, -142); c.lineTo(304, 44); c.closePath();
  }, '#2a1a2e', { stroke: p[2], lineWidth: 3.5, alpha: 0.82 });
  fillShape(ctx, (c) => {
    c.beginPath();
    c.moveTo(-226, 58); c.lineTo(-92, -92); c.lineTo(0, 12); c.lineTo(88, -112); c.lineTo(188, 32); c.lineTo(244, 58); c.closePath();
  }, '#1d2235', { stroke: p[2], lineWidth: 3, alpha: 0.78 });
  line(ctx, (c) => { c.beginPath(); c.moveTo(-160, -96); c.lineTo(-110, -32); c.lineTo(-74, -58); c.moveTo(28, -162); c.lineTo(62, -96); c.lineTo(98, -120); }, p[2], 3.4, 0.55);
}

function drawPagoda(ctx, el, scene) {
  const p = scene.palette;
  for (let tier = 0; tier < 4; tier += 1) {
    const baseY = -tier * 64;
    const w = 144 - tier * 24, h = 58;
    fillShape(ctx, (c) => { c.beginPath(); c.rect(-w / 2, baseY - h, w, h); }, '#2b2025', { stroke: p[2], lineWidth: 3.6 });
    for (let i = -1; i <= 1; i += 1) fillShape(ctx, (c) => { c.beginPath(); c.roundRect(i * w * 0.28 - 7, baseY - h + 17, 14, 25, 4); }, p[2], { stroke: INK, lineWidth: 2.5, alpha: 0.8 });
    const roofY = baseY - h, half = w / 2;
    fillShape(ctx, (c) => {
      c.beginPath();
      c.moveTo(-half - 58, roofY + 4);
      c.quadraticCurveTo(-half - 20, roofY - 12, -half, roofY - 24);
      c.lineTo(-half + 28, roofY - 56); c.lineTo(half - 28, roofY - 56); c.lineTo(half, roofY - 24);
      c.quadraticCurveTo(half + 20, roofY - 12, half + 58, roofY + 4);
      c.quadraticCurveTo(0, roofY + 18, -half - 58, roofY + 4);
      c.closePath();
    }, p[0], { stroke: p[2], lineWidth: 3.8, alpha: 0.92 });
  }
  line(ctx, (c) => { c.beginPath(); c.moveTo(0, -320); c.lineTo(0, -380); }, p[2], 4.2, 0.8);
  dot(ctx, 0, -388, 9, p[2], 0.9);
}

function drawGreatWall(ctx, el, scene) {
  const p = scene.palette;
  const topY = (x) => -96 - Math.abs(Math.sin(x * 0.0075 + 0.6)) * 66;
  fillShape(ctx, (c) => {
    c.beginPath();
    for (let x = -360; x <= 360; x += 24) { const y = topY(x); if (x === -360) c.moveTo(x, y); else c.lineTo(x, y); }
    c.lineTo(360, 62); c.lineTo(-360, 62); c.closePath();
  }, '#2b2620', { stroke: p[2], lineWidth: 4.5 });
  for (let x = -344; x <= 344; x += 36) fillShape(ctx, (c) => { c.beginPath(); c.rect(x - 10, topY(x) - 28, 20, 28); }, p[0], { stroke: p[2], lineWidth: 3, alpha: 0.9 });
  [-190, 174].forEach((tx) => {
    const ty = topY(tx);
    fillShape(ctx, (c) => { c.beginPath(); c.roundRect(tx - 50, ty - 166, 100, 170, 6); }, '#2d2321', { stroke: p[2], lineWidth: 4 });
    fillShape(ctx, (c) => { c.beginPath(); c.moveTo(tx - 78, ty - 164); c.lineTo(tx - 46, ty - 214); c.lineTo(tx + 46, ty - 214); c.lineTo(tx + 78, ty - 164); c.closePath(); }, p[0], { stroke: p[2], lineWidth: 3.6 });
    fillShape(ctx, (c) => { c.beginPath(); c.roundRect(tx - 16, ty - 110, 32, 42, 5); }, p[2], { stroke: INK, lineWidth: 2.5, alpha: 0.8 });
    dot(ctx, tx, ty - 86, 9, '#ffd37c', 0.86);
  });
  line(ctx, (c) => { c.beginPath(); c.moveTo(-340, topY(-340) + 24); c.lineTo(340, topY(340) + 24); }, p[2], 3.2, 0.45);
}

function drawBamboo(ctx, el, scene) {
  const p = scene.palette;
  const stalks = [[-80, -360, 0.05], [-8, -400, 0], [68, -340, -0.05]];
  stalks.forEach(([x, top, lean], index) => {
    line(ctx, (c) => { c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + lean * 150, top * 0.5, x + lean * 330, top); }, index % 2 ? p[4] : p[2], 15, 0.82);
    for (let y = -68; y > top + 24; y -= 68) line(ctx, (c) => { c.beginPath(); c.moveTo(x + lean * Math.abs(y) * 0.8 - 10, y); c.lineTo(x + lean * Math.abs(y) * 0.8 + 10, y); }, p[2], 3.4, 0.7);
  });
  [[-26, -310, -0.6], [36, -344, 0.5], [-14, -228, -0.8], [76, -270, 0.74], [96, -214, -0.25], [-76, -184, 0.68]].forEach(([x, y, rot], i) => fillShape(ctx, (c) => { c.beginPath(); c.ellipse(x, y, 42, 12, rot, 0, TAU); }, i % 2 ? p[5] : '#366b50', { stroke: p[2], lineWidth: 2.8 }));
}

function drawPine(ctx, el, scene) {
  const p = scene.palette;
  line(ctx, (c) => { c.beginPath(); c.moveTo(-176, 96); c.bezierCurveTo(-110, 22, -36, -20, 112, -106); }, '#34201f', 15, 0.95);
  line(ctx, (c) => { c.beginPath(); c.moveTo(-68, -14); c.bezierCurveTo(-118, -38, -150, -74, -160, -118); c.moveTo(12, -40); c.bezierCurveTo(42, -82, 82, -108, 118, -126); }, '#34201f', 8, 0.92);
  [[-160, -118], [-110, -60], [-20, -26], [118, -124], [58, -102], [184, -48]].forEach(([cx, cy], index) => {
    for (let i = 0; i < 11; i += 1) {
      const angle = -2.55 + (i / 10) * 1.9 + (index % 2) * 0.12;
      const len = 48 + (i % 3) * 10;
      line(ctx, (c) => { c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(angle) * len, cy + Math.sin(angle) * len); }, index % 2 ? p[2] : p[4], 3, 0.8);
    }
    dot(ctx, cx, cy, 5.5, p[2], 0.85);
  });
}

function drawPanda(ctx, el, scene) {
  const p = scene.palette;
  const cream = p[3], dark = '#161416', gold = p[2];
  fillShape(ctx, (c) => { c.beginPath(); c.ellipse(-82, -24, 70, 44, -0.1, 0, TAU); c.ellipse(82, -24, 70, 44, 0.1, 0, TAU); }, dark, { stroke: gold, lineWidth: 4.5 });
  fillShape(ctx, (c) => { c.beginPath(); c.ellipse(0, -146, 148, 126, 0, 0, TAU); }, cream, { stroke: dark, lineWidth: 6 });
  fillShape(ctx, (c) => { c.beginPath(); c.ellipse(-120, -126, 48, 78, -0.5, 0, TAU); c.ellipse(120, -126, 48, 78, 0.5, 0, TAU); }, dark, { stroke: gold, lineWidth: 4 });
  fillShape(ctx, (c) => { c.beginPath(); c.arc(-70, -310, 36, 0, TAU); c.arc(70, -310, 36, 0, TAU); }, dark, { stroke: gold, lineWidth: 4 });
  fillShape(ctx, (c) => { c.beginPath(); c.ellipse(0, -260, 108, 94, 0, 0, TAU); }, cream, { stroke: dark, lineWidth: 6 });
  fillShape(ctx, (c) => { c.beginPath(); c.ellipse(-40, -270, 26, 36, -0.55, 0, TAU); c.ellipse(40, -270, 26, 36, 0.55, 0, TAU); }, dark, { stroke: gold, lineWidth: 3 });
  dot(ctx, -38, -274, 10, '#fff8e8', 0.96); dot(ctx, 38, -274, 10, '#fff8e8', 0.96);
  dot(ctx, -38, -274, 4.5, dark, 1); dot(ctx, 38, -274, 4.5, dark, 1);
  dot(ctx, 0, -230, 11, dark, 1);
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(150, -88); c.quadraticCurveTo(190, -220, 236, -344); c.lineTo(260, -338); c.quadraticCurveTo(222, -210, 182, -76); c.closePath(); }, p[5], { stroke: gold, lineWidth: 3.8 });
  line(ctx, (c) => { c.beginPath(); c.moveTo(184, -140); c.quadraticCurveTo(230, -180, 276, -174); c.moveTo(198, -205); c.quadraticCurveTo(156, -242, 122, -242); }, p[5], 8, 0.85);
  for (let i = 0; i < 4; i += 1) line(ctx, (c) => { c.beginPath(); c.moveTo(190 + i * 12, -150 - i * 48); c.lineTo(210 + i * 12, -140 - i * 48); }, gold, 3.5, 0.7);
  // Warm rim light on panda.
  line(ctx, (c) => { c.beginPath(); c.arc(0, -258, 108, 1.6, 3.9); }, gold, 3.5, 0.5);
}

function drawDragon(ctx, el, scene) {
  const p = scene.palette;
  const points = [[-400, -30, 70, 54], [-302, -110, 78, 60], [-196, -42, 84, 62], [-88, -112, 86, 62], [22, -18, 88, 64], [136, 58, 86, 62], [246, -14, 82, 58], [350, -88, 76, 54], [438, -28, 68, 48]];
  points.forEach(([x, y, rx, ry], i) => {
    const fill = i % 2 ? p[0] : p[2];
    fillShape(ctx, (c) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); }, fill, { stroke: goldRim(p), lineWidth: 5.5 });
    for (let k = 0; k < 4; k += 1) line(ctx, (c) => { c.beginPath(); c.arc(x - 28 + k * 18, y - 6, 14, 0.2, 2.8); }, i % 2 ? p[2] : p[0], 3, 0.58);
  });
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(394, -66); c.quadraticCurveTo(480, -112, 552, -60); c.quadraticCurveTo(590, -28, 548, 12); c.quadraticCurveTo(480, 44, 408, 10); c.closePath(); }, p[2], { stroke: goldRim(p), lineWidth: 5.5 });
  fillShape(ctx, (c) => { c.beginPath(); c.ellipse(542, -14, 44, 30, 0.15, 0, TAU); }, p[0], { stroke: p[2], lineWidth: 4 });
  dot(ctx, 520, -76, 16, p[3], 0.96); dot(ctx, 522, -78, 8, p[0], 1);
  for (let i = 0; i < 4; i += 1) fillShape(ctx, (c) => { c.beginPath(); c.moveTo(500 + i * 12, 8); c.lineTo(512 + i * 12, 8); c.lineTo(506 + i * 12, 28); c.closePath(); }, p[3], { stroke: p[2], lineWidth: 2.5 });
  line(ctx, (c) => { c.beginPath(); c.moveTo(466, -82); c.lineTo(484, -138); c.moveTo(496, -82); c.lineTo(532, -122); }, p[2], 7, 0.9);
  line(ctx, (c) => { c.beginPath(); c.moveTo(520, -52); c.bezierCurveTo(560, -80, 602, -72, 628, -98); c.moveTo(540, 0); c.bezierCurveTo(586, 14, 602, 42, 624, 62); }, p[3], 4, 0.76);
  fillShape(ctx, (c) => { c.beginPath(); c.arc(640, -128, 40, 0, TAU); }, p[2], { stroke: goldRim(p), lineWidth: 4.5 });
  dot(ctx, 642, -130, 12, p[3], 0.92);
  [[2, 74], [4, 68], [6, 62]].forEach(([index, y]) => { const [x] = points[index]; fillShape(ctx, (c) => { c.beginPath(); c.ellipse(x, y, 34, 20, 0.4, 0, TAU); }, p[0], { stroke: p[2], lineWidth: 3.5 }); for (let k = 0; k < 3; k += 1) line(ctx, (c) => { c.beginPath(); c.moveTo(x - 18 + k * 16, y + 18); c.lineTo(x - 18 + k * 16, y + 44); }, p[2], 4, 0.82); });
}

function goldRim(p) { return p[2]; }

function drawSkyline(ctx, el, scene) {
  const p = scene.palette;
  const towers = [[-280, -246, 82], [-172, -342, 76], [-64, -286, 70], [40, -408, 82], [126, -298, 68]];
  towers.forEach(([x, top, w], index) => {
    fillShape(ctx, (c) => { c.beginPath(); c.roundRect(x, top, w, -top + 4, 6); }, index % 2 ? '#23283b' : '#2c1e30', { stroke: p[2], lineWidth: 3.8 });
    for (let r = 0; r < 7; r += 1) for (let col = 0; col < 3; col += 1) { const wy = top + 24 + r * 42; if (wy > -14) continue; dot(ctx, x + 14 + col * (w - 28) / 3, wy, 5, p[2], 0.68); }
  });
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(188, -330, 72, 334, 4); }, '#2c1c2b', { stroke: p[2], lineWidth: 4 });
  for (let i = 0; i < 4; i += 1) fillShape(ctx, (c) => { c.beginPath(); c.moveTo(176, -292 + i * 70); c.lineTo(224, -348 + i * 70); c.lineTo(272, -292 + i * 70); c.closePath(); }, p[0], { stroke: p[2], lineWidth: 3.2 });
  line(ctx, (c) => { c.beginPath(); c.moveTo(-340, 14); c.lineTo(340, 14); }, p[2], 4, 0.66);
}

function drawBridge(ctx, el, scene) {
  const p = scene.palette;
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(-430, 0); c.quadraticCurveTo(0, -180, 430, 0); c.lineTo(430, 46); c.quadraticCurveTo(0, -106, -430, 46); c.closePath(); }, '#2c2025', { stroke: p[2], lineWidth: 4.5 });
  line(ctx, (c) => { c.beginPath(); c.moveTo(-420, -8); c.quadraticCurveTo(0, -196, 420, -8); }, p[2], 5, 0.82);
  for (let i = -5; i <= 5; i += 1) {
    const t = (i + 5) / 10, x = -392 + t * 784, y = -92 - Math.sin(t * Math.PI) * 62;
    fillShape(ctx, (c) => { c.beginPath(); c.roundRect(x - 7, y, 14, 54, 4); }, p[0], { stroke: p[2], lineWidth: 2.5 });
  }
  for (let i = 0; i < 3; i += 1) line(ctx, (c) => { c.beginPath(); c.moveTo(-400, 68 + i * 22); c.bezierCurveTo(-260, 48 + i * 22, -140, 86 + i * 22, -20, 66 + i * 22); c.bezierCurveTo(100, 48 + i * 22, 240, 84 + i * 22, 400, 62 + i * 22); }, i % 2 ? p[2] : p[4], 4.2, 0.56 - i * 0.08);
}

function drawTrain(ctx, el, scene) {
  const p = scene.palette;
  const body = (c) => {
    c.beginPath();
    c.moveTo(-420, 0); c.lineTo(-420, -128);
    c.quadraticCurveTo(-404, -176, -330, -178); c.lineTo(260, -178);
    c.quadraticCurveTo(392, -170, 468, -76); c.quadraticCurveTo(504, -24, 448, 0); c.closePath();
  };
  fillShape(ctx, body, p[3], { stroke: p[2], lineWidth: 5.5, alpha: 0.94 });
  line(ctx, (c) => { c.beginPath(); c.moveTo(-410, -38); c.lineTo(438, -38); }, p[0], 10, 0.82);
  for (let i = 0; i < 8; i += 1) fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-372 + i * 76, -138, 44, 48, 8); }, p[4], { stroke: p[2], lineWidth: 3, alpha: 0.9 });
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(322, -146); c.quadraticCurveTo(402, -128, 440, -72); c.lineTo(354, -66); c.closePath(); }, p[4], { stroke: p[2], lineWidth: 3.2 });
  for (const wx of [-296, -150, 0, 150, 294]) fillShape(ctx, (c) => { c.beginPath(); c.arc(wx, 0, 30, 0, TAU); }, '#151315', { stroke: p[2], lineWidth: 4 });
  line(ctx, (c) => { c.beginPath(); c.moveTo(-520, 30); c.lineTo(520, 30); }, p[2], 4, 0.62);
  for (let i = 0; i < 4; i += 1) line(ctx, (c) => { c.beginPath(); c.moveTo(-490 - i * 34, -54 - i * 28); c.lineTo(-680 - i * 34, -54 - i * 28); }, p[2], 3.5, 0.42 - i * 0.06);
  dot(ctx, 448, -44, 10, '#ffe6a8', 0.9);
}

function drawLantern(ctx, el, scene) {
  const p = scene.palette;
  line(ctx, (c) => { c.beginPath(); c.moveTo(0, -44); c.lineTo(0, 24); }, p[2], 4, 0.8);
  const glow = ctx.createRadialGradient(0, 88, 4, 0, 88, 94);
  glow.addColorStop(0, 'rgba(255,170,64,0.46)'); glow.addColorStop(1, 'rgba(255,170,64,0)');
  ctx.fillStyle = glow; ctx.fillRect(-100, 0, 200, 200);
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-26, 18, 52, 15, 5); }, p[2], { lineWidth: 3.4 });
  fillShape(ctx, (c) => { c.beginPath(); c.ellipse(0, 88, 46, 60, 0, 0, TAU); }, p[0], { stroke: p[2], lineWidth: 5.5 });
  for (let i = -1; i <= 1; i += 1) line(ctx, (c) => { c.beginPath(); c.moveTo(i * 18, 34); c.quadraticCurveTo(i * 30, 88, i * 18, 144); }, p[2], 3.4, 0.68);
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-26, 140, 52, 14, 4); }, p[2], { lineWidth: 3.4 });
  for (let i = -1; i <= 1; i += 1) line(ctx, (c) => { c.beginPath(); c.moveTo(i * 10, 154); c.quadraticCurveTo(i * 16, 194, i * 6, 224); }, p[2], 3.4, 0.78);
}

function drawTeaHouse(ctx, el, scene) {
  const p = scene.palette;
  fillShape(ctx, (c) => { c.beginPath(); c.rect(-286, -34, 572, 38); }, '#2e2221', { stroke: p[2], lineWidth: 4.5 });
  fillShape(ctx, (c) => { c.beginPath(); c.rect(-220, -192, 440, 158); }, '#2c2123', { stroke: p[2], lineWidth: 4.5 });
  for (let i = 0; i < 5; i += 1) {
    const x = -202 + i * 98;
    fillShape(ctx, (c) => { c.beginPath(); c.rect(x, -178, 74, 132); }, 'rgba(217,160,74,0.28)', { stroke: p[2], lineWidth: 3.2, outline: true });
    line(ctx, (c) => { c.beginPath(); c.moveTo(x, -112); c.lineTo(x + 74, -112); c.moveTo(x + 37, -178); c.lineTo(x + 37, -46); }, p[2], 2.8, 0.62);
  }
  fillShape(ctx, (c) => {
    c.beginPath();
    c.moveTo(-334, -192); c.quadraticCurveTo(-272, -208, -220, -236); c.lineTo(-142, -304); c.lineTo(142, -304); c.lineTo(220, -236);
    c.quadraticCurveTo(272, -208, 334, -192); c.quadraticCurveTo(0, -142, -334, -192); c.closePath();
  }, p[0], { stroke: p[2], lineWidth: 5.2 });
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(-200, -304); c.lineTo(-112, -354); c.lineTo(112, -354); c.lineTo(200, -304); c.quadraticCurveTo(0, -272, -200, -304); c.closePath(); }, '#77202b', { stroke: p[2], lineWidth: 4.5 });
  for (let i = -3; i <= 3; i += 1) line(ctx, (c) => { c.beginPath(); c.moveTo(i * 46, -298); c.lineTo(i * 58, -184); }, p[2], 2.8, 0.46);
  fillShape(ctx, (c) => { c.beginPath(); c.ellipse(0, -34, 64, 16, 0, 0, TAU); }, p[2], { stroke: INK, lineWidth: 3.2, alpha: 0.7 });
  for (let i = 0; i < 31; i += 1) { const x = -250 + i * 17; const y = -34 + Math.sin(i * 0.8) * 4; dot(ctx, x, y, 1, p[3], 0.5); }
}

function drawTeaBowl(ctx, el, scene) {
  const p = scene.palette;
  fillShape(ctx, (c) => {
    c.beginPath();
    c.moveTo(-170, -112); c.bezierCurveTo(-146, -26, -96, 26, 0, 32); c.bezierCurveTo(96, 26, 146, -26, 170, -112); c.closePath();
  }, p[3], { stroke: p[2], lineWidth: 5 });
  fillShape(ctx, (c) => { c.beginPath(); c.ellipse(0, -112, 170, 40, 0, 0, TAU); }, p[3], { stroke: p[2], lineWidth: 4.5 });
  fillShape(ctx, (c) => { c.beginPath(); c.ellipse(0, -110, 138, 27, 0, 0, TAU); }, p[5], { stroke: p[2], lineWidth: 3.4, alpha: 0.75 });
  line(ctx, (c) => { c.beginPath(); c.ellipse(0, -110, 104, 18, 0, 0, TAU); c.ellipse(0, -110, 62, 10, 0, 0, TAU); }, p[2], 3, 0.56);
  for (let i = 0; i < 3; i += 1) line(ctx, (c) => { c.beginPath(); c.moveTo(-96 + i * 26, -118 + i * 24); c.quadraticCurveTo(-20 + i * 20, -96 + i * 24, 126 - i * 24, -122 + i * 22); }, p[2], 3, 0.46);
  for (let i = 0; i < 4; i += 1) line(ctx, (c) => { c.beginPath(); c.moveTo(-84 + i * 46, -168); c.bezierCurveTo(-62 + i * 46, -218, -108 + i * 46, -240, -74 + i * 46, -280); }, p[2], 3.6, 0.26 + i * 0.03);
}

function drawStaves(ctx, scene) {
  const p = scene.palette;
  scene.staves.forEach((stave, index) => {
    for (let lineIndex = 0; lineIndex < 4; lineIndex += 1) {
      line(ctx, (c) => {
        c.beginPath();
        c.moveTo(130, stave.y + lineIndex * 11);
        c.bezierCurveTo(520, stave.y - stave.amplitude + lineIndex * 11, 1280, stave.y + stave.amplitude + lineIndex * 11, 1790, stave.y - stave.amplitude * 0.4 + lineIndex * 11);
      }, p[2], stave.width, 0.32);
    }
    for (let i = 0; i < 5; i += 1) {
      const t = 0.13 + i * 0.18;
      const x = 130 + t * 1660;
      const y = stave.y + Math.sin(t * 7.4 + stave.phase + index) * stave.amplitude * 0.75 + (i % 2) * 20;
      noteShape(ctx, x, y, 0.8, p[2], 0.55);
    }
  });
}

function drawChorus(ctx, scene) {
  const p = scene.palette;
  const positions = [[1160, 742, 0.9], [1270, 752, 0.96], [1380, 744, 0.88], [1490, 756, 0.82]];
  positions.forEach(([x, y, s], index) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    fillShape(ctx, (c) => { c.beginPath(); c.moveTo(-34, 0); c.lineTo(34, 0); c.lineTo(46, -178); c.lineTo(22, -210); c.lineTo(-22, -210); c.lineTo(-46, -178); c.closePath(); }, index % 2 ? '#25202b' : '#1e1a24', { stroke: p[2], lineWidth: 3.5, alpha: 0.88 });
    fillShape(ctx, (c) => { c.beginPath(); c.arc(0, -230, 26, 0, TAU); }, '#d6ae82', { stroke: INK, lineWidth: 3, alpha: 0.9 });
    fillShape(ctx, (c) => { c.beginPath(); c.arc(0, -242, 27, Math.PI, TAU); c.closePath(); }, '#1c161c', { outline: false });
    fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-44, -132, 88, 56, 5); }, 'rgba(235,194,120,0.2)', { stroke: p[2], lineWidth: 3.2 });
    line(ctx, (c) => { c.beginPath(); c.arc(0, -236, 24, 1.9, 3.9); }, p[2], 3, 0.64);
    ctx.restore();
  });
}

function drawStageFloor(ctx, scene) {
  const p = scene.palette;
  const floor = ctx.createLinearGradient(0, 690, 0, 930);
  floor.addColorStop(0, '#3a1e20');
  floor.addColorStop(0.55, '#5c3028');
  floor.addColorStop(1, '#2e1818');
  ctx.fillStyle = floor;
  ctx.beginPath();
  ctx.moveTo(105, 690); ctx.lineTo(1815, 690); ctx.lineTo(1920, 930); ctx.lineTo(0, 930); ctx.closePath();
  ctx.fill();
  for (let i = -7; i <= 7; i += 1) line(ctx, (c) => { c.beginPath(); c.moveTo(960 + i * 55, 690); c.lineTo(960 + i * 138, 930); }, p[2], 2.8, 0.34);
  for (let j = 0; j < 4; j += 1) { const y = 720 + j * 52; line(ctx, (c) => { c.beginPath(); c.moveTo(80, y); c.lineTo(1840, y); }, '#1f1113', 3.2, 0.46); }
  const pool = ctx.createRadialGradient(960, 790, 30, 960, 800, 520);
  pool.addColorStop(0, 'rgba(255,211,131,0.34)');
  pool.addColorStop(1, 'rgba(255,211,131,0)');
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(105, 690); ctx.lineTo(1815, 690); ctx.lineTo(1920, 930); ctx.lineTo(0, 930); ctx.closePath();
  ctx.clip();
  ctx.fillStyle = pool;
  ctx.fillRect(0, 690, WIDTH, 250);
  ctx.restore();
}

function drawTenor(ctx, scene) {
  const p = scene.palette;
  ctx.save();
  ctx.translate(960, 898);
  // Warm rim/spotlight behind the singer.
  const halo = ctx.createRadialGradient(0, -190, 20, 0, -190, 360);
  halo.addColorStop(0, 'rgba(255,214,132,0.28)');
  halo.addColorStop(1, 'rgba(255,214,132,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(-380, -580, 760, 760);

  // Tailcoat and legs.
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(-82, -6); c.lineTo(-70, -240); c.lineTo(70, -240); c.lineTo(82, -6); c.lineTo(50, -4); c.lineTo(36, -188); c.lineTo(0, -188); c.lineTo(-36, -188); c.lineTo(-50, -4); c.closePath(); }, '#121116', { stroke: p[2], lineWidth: 4.5 });
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(-96, -236); c.lineTo(96, -236); c.lineTo(108, -344); c.lineTo(46, -390); c.lineTo(-46, -390); c.lineTo(-108, -344); c.closePath(); }, '#19161d', { stroke: p[2], lineWidth: 4.5 });
  // White shirt front and bow tie.
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(-34, -374); c.lineTo(34, -374); c.lineTo(22, -242); c.lineTo(-22, -242); c.closePath(); }, p[3], { stroke: INK, lineWidth: 3.2 });
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(-28, -382); c.lineTo(0, -368); c.lineTo(28, -382); c.lineTo(24, -356); c.lineTo(0, -366); c.lineTo(-24, -356); c.closePath(); }, '#111015', { outline: false });
  // Extended arm and gloved hand.
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(74, -330); c.bezierCurveTo(172, -354, 232, -418, 286, -466); c.lineTo(314, -434); c.bezierCurveTo(248, -370, 176, -298, 90, -272); c.closePath(); }, '#18161d', { stroke: p[2], lineWidth: 4.5 });
  fillShape(ctx, (c) => { c.beginPath(); c.ellipse(306, -452, 34, 22, -0.62, 0, TAU); }, p[3], { stroke: p[2], lineWidth: 3.4 });
  // Other arm at chest.
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(-76, -330); c.bezierCurveTo(-136, -302, -126, -260, -60, -264); c.lineTo(-28, -290); c.closePath(); }, '#18161d', { stroke: p[2], lineWidth: 4.5 });
  fillShape(ctx, (c) => { c.beginPath(); c.ellipse(-40, -268, 24, 18, 0.2, 0, TAU); }, p[3], { stroke: p[2], lineWidth: 3.2 });
  // Head tilted back in song.
  ctx.save();
  ctx.translate(0, -410);
  ctx.rotate(-0.16);
  fillShape(ctx, (c) => { c.beginPath(); c.ellipse(0, 0, 54, 68, 0, 0, TAU); }, '#d5aa7d', { stroke: INK, lineWidth: 4 });
  fillShape(ctx, (c) => { c.beginPath(); c.arc(0, -36, 55, Math.PI * 0.94, Math.PI * 2.06); c.quadraticCurveTo(52, -34, 22, -18); c.quadraticCurveTo(-22, -32, -52, -16); c.closePath(); }, '#1a1419', { outline: false });
  fillShape(ctx, (c) => { c.beginPath(); c.ellipse(0, 20, 14, 22, 0.12, 0, TAU); }, '#3b1c1e', { stroke: INK, lineWidth: 3 });
  fillShape(ctx, (c) => { c.beginPath(); c.ellipse(0, 45, 20, 11, 0, 0, TAU); }, '#8d342e', { stroke: INK, lineWidth: 2.8 });
  line(ctx, (c) => { c.beginPath(); c.moveTo(-34, -8); c.quadraticCurveTo(-20, -22, -6, -12); c.moveTo(34, -8); c.quadraticCurveTo(20, -22, 6, -12); }, INK, 3.5, 0.82);
  ctx.restore();

  // Rim light.
  line(ctx, (c) => { c.beginPath(); c.moveTo(-86, -260); c.bezierCurveTo(-100, -312, -68, -370, -34, -390); }, p[2], 5, 0.68);
  line(ctx, (c) => { c.beginPath(); c.moveTo(82, -256); c.bezierCurveTo(100, -306, 62, -362, 34, -382); }, p[1], 4.5, 0.62);
  // Vocal arcs.
  for (let i = 0; i < 4; i += 1) line(ctx, (c) => { c.beginPath(); c.arc(92, -432, 58 + i * 34, -1.1, 0.2); }, p[2], 4.5 - i * 0.5, 0.65 - i * 0.12);
  ctx.restore();
}

function drawProscenium(ctx, scene) {
  const p = scene.palette;
  // Outer gilded arch and walls.
  ctx.save();
  ctx.strokeStyle = p[2];
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(84, 930); ctx.lineTo(84, 290); ctx.quadraticCurveTo(960, 36, 1836, 290); ctx.lineTo(1836, 930);
  ctx.stroke();
  ctx.strokeStyle = '#7d1b26';
  ctx.lineWidth = 32;
  ctx.globalAlpha = 0.55;
  ctx.stroke();
  ctx.restore();
  // Side velvet curtains.
  [0, 1].forEach((side) => {
    ctx.save();
    ctx.translate(side === 0 ? 0 : WIDTH, 0);
    ctx.scale(side === 0 ? 1 : -1, 1);
    const curtain = ctx.createLinearGradient(0, 0, 260, 0);
    curtain.addColorStop(0, '#3b0910'); curtain.addColorStop(0.42, '#8f1927'); curtain.addColorStop(1, '#4a0b14');
    fillShape(ctx, (c) => {
      c.beginPath();
      c.moveTo(0, 0); c.lineTo(232, 0);
      c.bezierCurveTo(210, 240, 330, 390, 168, 610);
      c.bezierCurveTo(130, 690, 84, 760, 80, 930);
      c.lineTo(0, 930); c.closePath();
    }, '#7b1623', { outline: false, alpha: 0.96 });
    ctx.fillStyle = curtain;
    ctx.globalAlpha = 0.78;
    ctx.fillRect(0, 0, 232, 930);
    for (let i = 0; i < 5; i += 1) line(ctx, (c) => { c.beginPath(); c.moveTo(28 + i * 40, 0); c.bezierCurveTo(60 + i * 28, 260, 150 + i * 18, 430, 78 + i * 34, 920); }, i % 2 ? '#ca3341' : '#2d070d', 5, 0.42);
    line(ctx, (c) => { c.beginPath(); c.moveTo(0, 590); c.quadraticCurveTo(130, 624, 250, 558); }, p[2], 9, 0.88);
    dot(ctx, 248, 558, 15, p[2], 0.92);
    ctx.restore();
  });

  // Gilded opera boxes on both sides.
  [0, 1].forEach((side) => {
    ctx.save();
    ctx.translate(side === 0 ? 0 : WIDTH, 0);
    ctx.scale(side === 0 ? 1 : -1, 1);
    for (let tier = 0; tier < 2; tier += 1) {
      const y = 370 + tier * 180;
      fillShape(ctx, (c) => { c.beginPath(); c.roundRect(76, y, 250, 74, 12); }, '#4c1c1e', { stroke: p[2], lineWidth: 5 });
      fillShape(ctx, (c) => { c.beginPath(); c.roundRect(90, y + 54, 222, 24, 8); }, p[2], { stroke: INK, lineWidth: 3.2 });
      for (let i = 0; i < 5; i += 1) line(ctx, (c) => { c.beginPath(); c.moveTo(104 + i * 42, y + 54); c.lineTo(104 + i * 42, y + 80); }, p[0], 4, 0.62);
      for (let i = 0; i < 3; i += 1) fillShape(ctx, (c) => { c.beginPath(); c.ellipse(132 + i * 64, y + 34, 18, 30, 0, 0, TAU); }, '#17131a', { stroke: p[2], lineWidth: 2.5, alpha: 0.84 });
    }
    ctx.restore();
  });

  // Top valance with swags and tassels.
  const valance = ctx.createLinearGradient(0, 0, 0, 180);
  valance.addColorStop(0, '#440910'); valance.addColorStop(0.45, '#941a28'); valance.addColorStop(1, '#560c15');
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(WIDTH, 0); ctx.lineTo(WIDTH, 168);
  for (let x = WIDTH; x >= 0; x -= 320) ctx.quadraticCurveTo(x - 160, 246, x - 320, 168);
  ctx.lineTo(0, 168); ctx.closePath();
  ctx.fillStyle = valance;
  ctx.globalAlpha = 0.96;
  ctx.fill();
  ctx.strokeStyle = p[2];
  ctx.lineWidth = 7;
  ctx.globalAlpha = 0.9;
  ctx.stroke();
  ctx.globalAlpha = 1;
  for (let x = 160; x <= WIDTH - 160; x += 320) {
    dot(ctx, x, 214, 11, p[2], 0.92);
    line(ctx, (c) => { c.beginPath(); c.moveTo(x, 222); c.lineTo(x, 280); }, p[2], 4.5, 0.8);
    fillShape(ctx, (c) => { c.beginPath(); c.moveTo(x - 14, 280); c.lineTo(x + 14, 280); c.lineTo(x + 20, 320); c.lineTo(x - 20, 320); c.closePath(); }, p[2], { lineWidth: 3.8 });
  }

  // Chandelier.
  ctx.save();
  ctx.translate(960, 162);
  line(ctx, (c) => { c.beginPath(); c.moveTo(0, -160); c.lineTo(0, -36); }, p[2], 9, 0.9);
  for (let i = -3; i <= 3; i += 1) {
    const x = i * 54;
    line(ctx, (c) => { c.beginPath(); c.moveTo(0, -38); c.quadraticCurveTo(x * 0.6, -4 - Math.abs(i) * 7, x, -18); }, p[2], 6, 0.92);
    fillShape(ctx, (c) => { c.beginPath(); c.roundRect(x - 8, -74, 16, 36, 5); }, p[3], { stroke: p[2], lineWidth: 3.2 });
    dot(ctx, x, -78, 8, '#ffe4a4', 0.92);
    line(ctx, (c) => { c.beginPath(); c.moveTo(x, -36); c.lineTo(x, 22 + (i % 2) * 14); }, p[2], 3.2, 0.72);
    dot(ctx, x, 26 + (i % 2) * 14, 5, p[3], 0.82);
  }
  ctx.restore();
}

function drawFootlights(ctx, scene) {
  const p = scene.palette;
  fillShape(ctx, (c) => { c.beginPath(); c.rect(70, 922, WIDTH - 140, 18); }, '#1a1012', { stroke: p[2], lineWidth: 3.5 });
  for (let x = 130; x <= WIDTH - 130; x += 110) {
    const glow = ctx.createRadialGradient(x, 914, 2, x, 914, 36);
    glow.addColorStop(0, 'rgba(255,218,142,0.7)'); glow.addColorStop(1, 'rgba(255,218,142,0)');
    ctx.fillStyle = glow; ctx.fillRect(x - 38, 876, 76, 76);
    dot(ctx, x, 914, 8, '#ffe1a1', 0.95);
  }
}

function drawOrchestraPit(ctx, scene) {
  const p = scene.palette;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 952); ctx.quadraticCurveTo(960, 900, WIDTH, 952); ctx.lineTo(WIDTH, HEIGHT); ctx.lineTo(0, HEIGHT); ctx.closePath();
  const pit = ctx.createLinearGradient(0, 930, 0, HEIGHT);
  pit.addColorStop(0, '#2a1518'); pit.addColorStop(1, '#0d0809');
  ctx.fillStyle = pit;
  ctx.fill();
  ctx.strokeStyle = p[2];
  ctx.lineWidth = 8;
  ctx.globalAlpha = 0.9;
  ctx.stroke();
  ctx.restore();
  // Front rail gold inlay.
  line(ctx, (c) => { c.beginPath(); c.moveTo(40, 964); c.quadraticCurveTo(960, 914, 1880, 964); }, p[2], 4.5, 0.65);

  // Conductor silhouette.
  const cx = 760, cy = 1006;
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(cx - 48, cy + 54); c.lineTo(cx - 36, cy - 42); c.lineTo(cx + 36, cy - 42); c.lineTo(cx + 48, cy + 54); c.closePath(); }, '#111015', { stroke: p[2], lineWidth: 3.5 });
  fillShape(ctx, (c) => { c.beginPath(); c.arc(cx, cy - 74, 28, 0, TAU); }, '#d6b18a', { stroke: p[2], lineWidth: 3 });
  fillShape(ctx, (c) => { c.beginPath(); c.arc(cx, cy - 86, 29, Math.PI, TAU); c.closePath(); }, '#171318', { outline: false });
  line(ctx, (c) => { c.beginPath(); c.moveTo(cx + 30, cy - 24); c.lineTo(cx + 96, cy - 96); }, p[3], 7, 0.92);
  line(ctx, (c) => { c.beginPath(); c.moveTo(cx + 96, cy - 96); c.lineTo(cx + 124, cy - 128); }, p[2], 4, 0.9);
  line(ctx, (c) => { c.beginPath(); c.moveTo(cx - 30, cy - 22); c.lineTo(cx - 82, cy - 78); }, p[3], 6, 0.84);
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(cx - 88, cy - 6, 176, 60, 8); }, '#20151a', { stroke: p[2], lineWidth: 3.5 });

  // Musicians and music stands.
  [[420, 1012], [560, 1018], [1160, 1016], [1320, 1010], [1480, 1018]].forEach(([x, y], index) => {
    fillShape(ctx, (c) => { c.beginPath(); c.ellipse(x, y, 34, 46, index % 2 ? 0.1 : -0.1, 0, TAU); }, '#151219', { stroke: p[2], lineWidth: 3 });
    fillShape(ctx, (c) => { c.beginPath(); c.arc(x, y - 62, 23, 0, TAU); }, '#caa27a', { stroke: p[2], lineWidth: 2.8, alpha: 0.9 });
    line(ctx, (c) => { c.beginPath(); c.moveTo(x - 42, y - 8); c.lineTo(x - 82, y - 44); c.moveTo(x + 40, y - 10); c.lineTo(x + 76, y - 34); }, p[2], 4, 0.7);
    line(ctx, (c) => { c.beginPath(); c.moveTo(x + 56, y + 24); c.lineTo(x + 56, y - 18); c.lineTo(x + 98, y - 24); c.lineTo(x + 98, y + 18); }, p[2], 3.2, 0.62);
    fillShape(ctx, (c) => { c.beginPath(); c.roundRect(x + 62, y - 26, 32, 8, 3); }, p[3], { outline: false });
    dot(ctx, x + 78, y - 22, 4, '#ffe1a1', 0.86);
  });
}

function drawElement(ctx, el, scene) {
  const draw = {
    moon: drawMoon, cloud: drawCloud, mountain: drawMountain, pagoda: drawPagoda, 'great-wall': drawGreatWall,
    bamboo: drawBamboo, pine: drawPine, panda: drawPanda, dragon: drawDragon, skyline: drawSkyline, bridge: drawBridge,
    train: drawTrain, lantern: drawLantern, 'tea-house': drawTeaHouse, 'tea-bowl': drawTeaBowl
  }[el.type] || drawCloud;
  ctx.save();
  ctx.translate(el.x, el.y);
  ctx.scale(el.flip ? -el.scale : el.scale, el.scale);
  draw(ctx, el, scene);
  ctx.restore();
}

function paintOperaScene(ctx, scene) {
  const p = scene.palette;
  // Dramatic opera sky.
  const sky = ctx.createLinearGradient(0, 0, 0, 780);
  sky.addColorStop(0, '#121326');
  sky.addColorStop(0.48, '#33203b');
  sky.addColorStop(0.82, '#6a2735');
  sky.addColorStop(1, '#2a1520');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Backdrop light pools.
  const glow = ctx.createRadialGradient(960, 430, 40, 960, 470, 740);
  glow.addColorStop(0, 'rgba(240,184,96,0.28)');
  glow.addColorStop(0.58, 'rgba(120,52,70,0.12)');
  glow.addColorStop(1, 'rgba(15,10,20,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, 900);

  scene.elements.forEach((element) => drawElement(ctx, element, scene));
  drawStaves(ctx, scene);
  drawChorus(ctx, scene);
  drawStageFloor(ctx, scene);
  drawTenor(ctx, scene);
  drawProscenium(ctx, scene);
  drawFootlights(ctx, scene);
  drawOrchestraPit(ctx, scene);

  // Stage lighting and vignette.
  const warm = ctx.createLinearGradient(0, 0, 620, 920);
  warm.addColorStop(0, 'rgba(255,215,138,0.22)');
  warm.addColorStop(0.5, 'rgba(255,215,138,0.04)');
  warm.addColorStop(1, 'rgba(255,215,138,0)');
  ctx.fillStyle = warm;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const cool = ctx.createLinearGradient(WIDTH, 0, WIDTH - 520, 920);
  cool.addColorStop(0, 'rgba(112,152,205,0.16)');
  cool.addColorStop(1, 'rgba(112,152,205,0)');
  ctx.fillStyle = cool;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const vignette = ctx.createRadialGradient(960, 520, 300, 960, 540, 1140);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(5,3,6,0.64)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const rng = createRng(hashString(`opera-specks:${scene.seed}`));
  for (let i = 0; i < 42; i += 1) {
    dot(ctx, 100 + rng.next() * (WIDTH - 200), 120 + rng.next() * (HEIGHT - 240), 1.5 + rng.next() * 3.5, i % 3 ? p[2] : p[3], 0.2 + rng.next() * 0.36);
  }
  scene.petals.forEach((petal) => {
    ctx.save();
    ctx.translate(petal.x, petal.y);
    ctx.rotate(petal.phase);
    ctx.fillStyle = petal.color;
    ctx.globalAlpha = 0.42;
    ctx.beginPath();
    ctx.ellipse(0, 0, petal.r, petal.r * 0.46, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  });
}

export function getOperaLayer(scene) {
  let layer = operaCache.get(scene);
  if (!layer) {
    layer = createSurface(WIDTH, HEIGHT);
    paintOperaScene(layer.getContext('2d'), scene);
    operaCache.set(scene, layer);
  }
  return layer;
}

export function drawOperaScene(ctx, scene, frame = {}) {
  const time = frame.time || 0;
  const intro = frame.intro ?? 1;
  const reducedMotion = Boolean(frame.reducedMotion);
  const energy = clamp(frame.energy || 0, 0, 1);
  const layer = getOperaLayer(scene);

  ctx.fillStyle = '#0d0809';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const motion = reducedMotion ? 0 : 1;
  const driftX = Math.sin(time * 0.18 + 0.4) * 3.4 * motion;
  const driftY = Math.cos(time * 0.15) * 2.2 * motion;
  const scale = 1.01 + Math.sin(time * 0.22) * 0.002 * motion + (1 - intro) * 0.024;

  ctx.save();
  ctx.globalAlpha = intro;
  ctx.translate(WIDTH / 2 + driftX, HEIGHT / 2 + driftY);
  ctx.scale(scale, scale);
  ctx.translate(-WIDTH / 2, -HEIGHT / 2);
  ctx.drawImage(layer, 0, 0);
  ctx.restore();

  // Dynamic floating notes, lifted by the live tenor phrase.
  const noteBoost = 0.34 + energy * 0.56;
  for (let i = 0; i < 13; i += 1) {
    const baseX = 270 + i * 115;
    const baseY = 520 + Math.sin(i * 1.7) * 150;
    const phase = i * 1.13;
    const x = baseX + Math.cos(time * 0.35 + phase) * (18 + energy * 26) * motion;
    const y = baseY + Math.sin(time * 0.46 + phase) * (22 + energy * 30) * motion;
    noteShape(ctx, x, y, 0.65 + (i % 3) * 0.12, scene.palette[2], intro * noteBoost * (0.45 + (i % 3) * 0.16));
  }

  // Drifting petals near the stage front.
  const petals = reducedMotion ? scene.petals.slice(0, 4) : scene.petals.slice(0, 10);
  petals.forEach((petal, index) => {
    const x = petal.x + Math.sin(time * petal.speed + petal.phase) * 44 * motion;
    const y = reducedMotion ? petal.y : 120 + ((petal.y + time * (14 + petal.speed * 18)) % 760);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(petal.phase + time * petal.speed * (0.4 + energy * 0.5) * motion);
    ctx.fillStyle = petal.color;
    ctx.globalAlpha = intro * (0.32 + energy * 0.24);
    ctx.beginPath();
    ctx.ellipse(0, 0, petal.r * 1.15, petal.r * 0.5, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  });

  const shimmer = ctx.createRadialGradient(960 + Math.sin(time * 0.3) * 80, 640, 40, 960, 650, 720);
  shimmer.addColorStop(0, `rgba(255,220,150,${0.035 + energy * 0.08 + 0.02 * Math.sin(time * 0.5)})`);
  shimmer.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = shimmer;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

export { WIDTH, HEIGHT };
