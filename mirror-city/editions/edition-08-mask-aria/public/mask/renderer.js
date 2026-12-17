import { createRng, hashString } from '../../../../shared/deterministic.js';
import { drawSichuanMask } from './mask.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const TAU = Math.PI * 2;
const INK = '#110a0b';
const maskCache = new WeakMap();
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

function strokeLine(ctx, drawLine, color, width, alpha = 0.9) {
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

function drawStageBackground(ctx, scene) {
  const p = scene.palette;
  const bg = ctx.createRadialGradient(960, 500, 80, 960, 540, 1200);
  bg.addColorStop(0, '#52171a');
  bg.addColorStop(0.46, '#2a1114');
  bg.addColorStop(1, '#0b0809');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const spot = ctx.createRadialGradient(960, 520, 40, 960, 540, 640);
  spot.addColorStop(0, 'rgba(240,184,80,0.34)');
  spot.addColorStop(0.5, 'rgba(181,31,43,0.16)');
  spot.addColorStop(1, 'rgba(20,10,10,0)');
  ctx.fillStyle = spot;
  ctx.fillRect(170, 90, 1580, 900);

  // Lacquer panels and gold frame.
  ctx.fillStyle = 'rgba(15,7,8,0.56)';
  ctx.fillRect(74, 88, 1772, 900);
  for (let i = 0; i < 6; i += 1) {
    ctx.strokeStyle = i % 2 ? 'rgba(225,171,66,0.22)' : 'rgba(181,31,43,0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(120 + i * 336, 104);
    ctx.lineTo(120 + i * 336, 978);
    ctx.stroke();
  }

  // Top crimson valance with gold fringe.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(WIDTH, 0); ctx.lineTo(WIDTH, 88);
  for (let x = WIDTH; x >= 0; x -= 240) {
    ctx.quadraticCurveTo(x - 120, 164, x - 240, 88);
  }
  ctx.lineTo(0, 88); ctx.closePath();
  const valance = ctx.createLinearGradient(0, 0, 0, 170);
  valance.addColorStop(0, '#4d0c14');
  valance.addColorStop(0.5, '#8f1b28');
  valance.addColorStop(1, '#5a0d16');
  ctx.fillStyle = valance;
  ctx.globalAlpha = 0.96;
  ctx.fill();
  ctx.strokeStyle = p[2];
  ctx.globalAlpha = 0.86;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.restore();

  for (let x = 120; x <= WIDTH - 120; x += 240) {
    dot(ctx, x, 132, 8, p[2], 0.88);
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(x, 138); c.lineTo(x, 196); }, p[2], 4, 0.8);
    fillShape(ctx, (c) => { c.beginPath(); c.moveTo(x - 12, 196); c.lineTo(x + 12, 196); c.lineTo(x + 18, 236); c.lineTo(x - 18, 236); c.closePath(); }, p[2], { lineWidth: 4 });
  }

  // Side pillars.
  [0, WIDTH - 84].forEach((x) => {
    const grad = ctx.createLinearGradient(x, 0, x + 84, 0);
    grad.addColorStop(0, '#280e11');
    grad.addColorStop(0.5, '#7d1722');
    grad.addColorStop(1, '#2a0c11');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, 84, HEIGHT);
    ctx.strokeStyle = p[2];
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 4;
    ctx.strokeRect(x + 10, 0, 64, HEIGHT);
    ctx.globalAlpha = 1;
  });

  // Gold frame and corner cloud ornaments.
  ctx.save();
  ctx.strokeStyle = p[2];
  ctx.globalAlpha = 0.86;
  ctx.lineWidth = 5;
  ctx.strokeRect(28, 28, WIDTH - 56, HEIGHT - 56);
  ctx.lineWidth = 2.5;
  ctx.globalAlpha = 0.68;
  ctx.strokeRect(48, 48, WIDTH - 96, HEIGHT - 96);
  ctx.restore();
  const corners = [[76, 76], [WIDTH - 76, 76], [WIDTH - 76, HEIGHT - 76], [76, HEIGHT - 76]];
  corners.forEach(([cx, cy], index) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(index * Math.PI / 2);
    strokeLine(ctx, (c) => { c.beginPath(); c.arc(-8, 0, 20, 0.3, 4.9); c.arc(16, -2, 13, 0.2, 4.8); }, p[2], 4, 0.86);
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-28, 20); c.quadraticCurveTo(0, 10, 34, 20); }, p[2], 3.5, 0.7);
    ctx.restore();
  });
}

function drawColosseum(ctx, el, scene) {
  const p = scene.palette;
  const stone = '#b16c48', light = '#e0ad6a', shadow = '#41201d';
  const facade = (c) => {
    c.beginPath();
    c.moveTo(-285, 0);
    c.lineTo(-270, -220);
    c.quadraticCurveTo(-150, -262, 0, -258);
    c.quadraticCurveTo(136, -258, 246, -228);
    c.lineTo(286, -198); c.lineTo(276, -128); c.lineTo(292, -108); c.lineTo(286, 0);
    c.closePath();
  };
  fillShape(ctx, facade, stone, { lineWidth: 8, alpha: 0.95 });
  ctx.save();
  facade(ctx);
  ctx.clip();
  const grad = ctx.createLinearGradient(-280, -250, 280, 30);
  grad.addColorStop(0, 'rgba(240,186,106,0.55)');
  grad.addColorStop(0.55, 'rgba(120,56,38,0.16)');
  grad.addColorStop(1, 'rgba(25,12,12,0.68)');
  ctx.fillStyle = grad;
  ctx.fillRect(-300, -280, 600, 310);
  ctx.restore();

  for (let tier = 0; tier < 3; tier += 1) {
    const y = -216 + tier * 68;
    const count = 8;
    for (let i = 0; i < count; i += 1) {
      const x = -238 + i * 66;
      if (tier === 2 && i > 4) continue;
      const arch = (c) => {
        c.beginPath();
        c.moveTo(x - 20, y + 50);
        c.lineTo(x - 20, y + 4);
        c.quadraticCurveTo(x, y - 28, x + 20, y + 4);
        c.lineTo(x + 20, y + 50);
        c.closePath();
      };
      fillShape(ctx, arch, '#24110f', { lineWidth: 4, stroke: p[2], alpha: 0.9 });
      strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(x - 20, y + 4); c.quadraticCurveTo(x, y - 28, x + 20, y + 4); }, light, 4, 0.68);
    }
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-270, y + 62); c.quadraticCurveTo(0, y + 38, 274, y + 62); }, p[2], 4.5, 0.72);
  }
  // Broken upper edge and stone texture lines.
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-248, -226); c.lineTo(-210, -194); c.lineTo(-188, -238); c.moveTo(178, -242); c.lineTo(206, -216); c.lineTo(232, -236); }, light, 4, 0.64);
  for (let i = 0; i < 8; i += 1) strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-250 + i * 68, -248); c.lineTo(-240 + i * 68, -30); }, shadow, 3, 0.28);
  fillShape(ctx, (c) => { c.beginPath(); c.rect(-310, -16, 620, 22); }, '#703a2b', { lineWidth: 5 });
}

function drawPisa(ctx, el, scene) {
  const p = scene.palette;
  const ivory = p[3], stone = '#d6c5a3', shadow = '#5e4a3d', gold = p[2];
  ctx.save();
  ctx.rotate(-0.105);
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-112, -24, 224, 34, 8); }, stone, { lineWidth: 6 });
  for (let tier = 0; tier < 6; tier += 1) {
    const y = -60 - tier * 49;
    const w = 96 - tier * 4;
    fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-w, y - 46, w * 2, 46, 6); }, ivory, { lineWidth: 5 });
    for (let i = -3; i <= 3; i += 1) {
      const x = i * (w * 2 / 8);
      const arch = (c) => { c.beginPath(); c.moveTo(x - 8, y - 6); c.lineTo(x - 8, y - 22); c.quadraticCurveTo(x, y - 34, x + 8, y - 22); c.lineTo(x + 8, y - 6); c.closePath(); };
      fillShape(ctx, arch, shadow, { lineWidth: 3, stroke: gold, alpha: 0.82 });
    }
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-w - 6, y - 48); c.lineTo(w + 6, y - 48); }, gold, 4, 0.76);
  }
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-62, -366, 124, 56, 8); }, ivory, { lineWidth: 5 });
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-42, -406, 84, 42, 8); }, stone, { lineWidth: 5 });
  dot(ctx, 0, -410, 8, gold, 0.9);
  for (let i = 0; i < 4; i += 1) fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-26 + i * 18, -394, 10, 26, 5); }, shadow, { lineWidth: 2.5, stroke: gold, alpha: 0.75 });
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-90, -48); c.lineTo(-90, -300); }, gold, 3.5, 0.7);
  ctx.restore();
}

function drawDuomo(ctx, el, scene) {
  const p = scene.palette;
  const ivory = p[3], terracotta = '#a94d35', teal = p[4], gold = p[2], shadow = '#41251f';
  // Cathedral nave.
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-190, -120, 380, 124, 8); }, ivory, { lineWidth: 6 });
  for (let i = -2; i <= 2; i += 1) {
    fillShape(ctx, (c) => { c.beginPath(); c.moveTo(i * 62 - 17, -4); c.lineTo(i * 62 - 17, -68); c.quadraticCurveTo(i * 62, -106, i * 62 + 17, -68); c.lineTo(i * 62 + 17, -4); c.closePath(); }, shadow, { lineWidth: 3.5, stroke: gold, alpha: 0.86 });
  }
  // Dome.
  const dome = (c) => {
    c.beginPath();
    c.moveTo(-176, -120);
    c.bezierCurveTo(-176, -252, -78, -314, 0, -344);
    c.bezierCurveTo(78, -314, 176, -252, 176, -120);
    c.closePath();
  };
  fillShape(ctx, dome, terracotta, { lineWidth: 7 });
  for (let i = -2; i <= 2; i += 1) {
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(i * 50, -330); c.bezierCurveTo(i * 70, -256, i * 88, -186, i * 106, -124); }, gold, 5, 0.7);
  }
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-34, -394, 68, 56, 8); }, ivory, { lineWidth: 5 });
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-18, -430, 36, 38, 6); }, terracotta, { lineWidth: 4.5 });
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(0, -486); c.lineTo(12, -430); c.lineTo(-12, -430); c.closePath(); }, gold, { lineWidth: 4 });
  // Campanile.
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(226, -380, 86, 384, 5); }, ivory, { lineWidth: 6 });
  for (let tier = 0; tier < 4; tier += 1) {
    const y = -338 + tier * 82;
    fillShape(ctx, (c) => { c.beginPath(); c.moveTo(244, y + 50); c.lineTo(244, y + 14); c.quadraticCurveTo(269, y - 12, 294, y + 14); c.lineTo(294, y + 50); c.closePath(); }, shadow, { lineWidth: 3.5, stroke: gold, alpha: 0.8 });
  }
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(222, -380); c.lineTo(268, -438); c.lineTo(316, -380); c.closePath(); }, teal, { lineWidth: 5, stroke: gold });
  for (let i = 0; i < 5; i += 1) strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-166 + i * 84, -112); c.lineTo(-166 + i * 84, -14); }, teal, 5, 0.42);
  dot(ctx, 0, -397, 9, gold, 0.92);
  fillShape(ctx, (c) => { c.beginPath(); c.rect(-220, -14, 540, 22); }, '#71533a', { lineWidth: 5 });
}

function drawColumns(ctx, el, scene) {
  const p = scene.palette;
  const ivory = p[3], shadow = '#382623', gold = p[2];
  [-118, 78].forEach((x, index) => {
    fillShape(ctx, (c) => { c.beginPath(); c.rect(x - 28, -16, 56, 22); c.rect(x - 36, -34, 72, 20); }, ivory, { lineWidth: 5 });
    const shaft = (c) => { c.beginPath(); c.rect(x - 22, -264 + index * 22, 44, 232 - index * 22); };
    fillShape(ctx, shaft, ivory, { lineWidth: 5 });
    for (let k = -1; k <= 1; k += 1) strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(x + k * 11, -250 + index * 22); c.lineTo(x + k * 11, -40); }, shadow, 3, 0.56);
    fillShape(ctx, (c) => { c.beginPath(); c.moveTo(x - 42, -264 + index * 22); c.lineTo(x + 42, -264 + index * 22); c.lineTo(x + 32, -292 + index * 22); c.lineTo(x - 32, -292 + index * 22); c.closePath(); }, gold, { lineWidth: 4.5 });
  });
  if (el.variant % 2 === 0) {
    fillShape(ctx, (c) => { c.beginPath(); c.moveTo(-188, -286); c.lineTo(136, -286); c.lineTo(146, -324); c.lineTo(-196, -324); c.closePath(); }, ivory, { lineWidth: 5 });
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-170, -306); c.lineTo(120, -306); }, gold, 4, 0.75);
  }
}

function drawGondola(ctx, el, scene) {
  const p = scene.palette;
  const teal = p[4], gold = p[2], ivory = p[3], dark = '#161417', red = p[0];
  // Canal waves.
  for (let i = 0; i < 3; i += 1) {
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-360, 78 + i * 30); c.bezierCurveTo(-240, 42 + i * 30, -120, 106 + i * 30, 0, 72 + i * 30); c.bezierCurveTo(124, 38 + i * 30, 240, 100 + i * 30, 360, 66 + i * 30); }, i % 2 ? gold : teal, 7, 0.68);
  }
  // Mooring poles.
  [[-230, -120, red], [-184, -170, ivory], [-138, -100, gold]].forEach(([x, top, color]) => {
    fillShape(ctx, (c) => { c.beginPath(); c.roundRect(x - 8, top, 16, -top + 74, 5); }, color, { lineWidth: 4, stroke: dark });
    for (let k = 0; k < 4; k += 1) strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(x - 8, top + 20 + k * 24); c.lineTo(x + 8, top + 30 + k * 24); }, dark, 3, 0.58);
  });
  // Hull.
  const hull = (c) => {
    c.beginPath();
    c.moveTo(-260, 26);
    c.quadraticCurveTo(-130, 92, 26, 82);
    c.quadraticCurveTo(176, 72, 286, -46);
    c.quadraticCurveTo(202, 18, 158, 42);
    c.quadraticCurveTo(30, 114, -104, 88);
    c.quadraticCurveTo(-198, 72, -260, 26);
    c.closePath();
  };
  fillShape(ctx, hull, dark, { lineWidth: 6, stroke: gold });
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-242, 36); c.quadraticCurveTo(-100, 96, 34, 78); c.quadraticCurveTo(170, 62, 272, -32); }, gold, 4, 0.86);
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-86, 30, 148, 34, 14); }, red, { lineWidth: 4, stroke: gold });
  // Gondolier silhouette.
  fillShape(ctx, (c) => { c.beginPath(); c.ellipse(-188, -102, 32, 54, -0.18, 0, TAU); }, '#151315', { lineWidth: 4, stroke: gold });
  dot(ctx, -202, -170, 24, '#e2c49a', 0.95);
  fillShape(ctx, (c) => { c.beginPath(); c.arc(-202, -178, 24, Math.PI, TAU); c.closePath(); }, '#1b181a', { lineWidth: 3 });
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-150, -120); c.lineTo(-92, -240); }, gold, 6, 0.92);
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-92, -240); c.lineTo(-62, -180); }, gold, 5, 0.8);
}

function drawBridge(ctx, el, scene) {
  const p = scene.palette;
  const ivory = p[3], teal = p[4], gold = p[2], shadow = '#3d302d';
  const body = (c) => { c.beginPath(); c.moveTo(-320, 0); c.quadraticCurveTo(0, -250, 320, 0); c.lineTo(320, 34); c.quadraticCurveTo(0, -140, -320, 34); c.closePath(); };
  fillShape(ctx, body, ivory, { lineWidth: 6 });
  ctx.save();
  body(ctx);
  ctx.clip();
  const grad = ctx.createLinearGradient(0, -220, 0, 60);
  grad.addColorStop(0, 'rgba(226,170,72,0.32)');
  grad.addColorStop(1, 'rgba(25,40,45,0.45)');
  ctx.fillStyle = grad;
  ctx.fillRect(-340, -240, 680, 300);
  ctx.restore();
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-320, 0); c.quadraticCurveTo(0, -250, 320, 0); }, gold, 5, 0.78);
  for (let i = -5; i <= 5; i += 1) {
    const t = (i + 5) / 10;
    const x = -288 + t * 576;
    const y = -220 * Math.sin(t * Math.PI) * 0.78;
    fillShape(ctx, (c) => { c.beginPath(); c.roundRect(x - 8, y - 28, 16, 46, 4); }, gold, { lineWidth: 3, stroke: INK });
  }
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-292, -18); c.quadraticCurveTo(0, -228, 292, -18); }, teal, 4, 0.66);
  for (let i = 0; i < 3; i += 1) strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-300 + i * 26, 70 + i * 22); c.bezierCurveTo(-180, 50 + i * 22, -70, 86 + i * 22, 42, 66 + i * 22); c.bezierCurveTo(136, 50 + i * 22, 220, 80 + i * 22, 300, 64 + i * 22); }, i % 2 ? gold : teal, 5, 0.62);
}

function drawOlive(ctx, el, scene) {
  const p = scene.palette;
  const leaf = p[4], ivory = p[3], gold = p[2], dark = '#182420';
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-180, 76); c.bezierCurveTo(-80, 32, -22, -50, 58, -72); c.bezierCurveTo(114, -88, 156, -62, 190, -32); }, gold, 10, 0.9);
  const leaves = [[-138, 54, -0.55], [-100, 26, 0.4], [-64, 4, -0.8], [-24, -28, 0.5], [20, -52, -0.6], [64, -74, 0.35], [112, -76, -0.5], [156, -54, 0.45], [-52, 40, 0.7], [72, -22, 0.8]];
  leaves.forEach(([x, y, rot], i) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, 32, 12, 0, 0, TAU);
    ctx.fillStyle = i % 2 ? leaf : ivory;
    ctx.globalAlpha = 0.82;
    ctx.fill();
    ctx.strokeStyle = dark;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.restore();
  });
  [[-86, 44], [8, -28], [104, -62], [144, -38]].forEach(([x, y]) => {
    ctx.beginPath();
    ctx.ellipse(x, y, 11, 14, 0.4, 0, TAU);
    ctx.fillStyle = dark;
    ctx.fill();
    ctx.strokeStyle = gold;
    ctx.lineWidth = 3;
    ctx.stroke();
  });
}

function drawMoka(ctx, el, scene) {
  const p = scene.palette;
  const ivory = p[3], teal = p[4], gold = p[2], dark = '#211b1a';
  // Steam.
  for (let i = 0; i < 3; i += 1) strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-34 + i * 28, -214); c.bezierCurveTo(-64 + i * 28, -258, -8 + i * 28, -282, -38 + i * 28, -326); }, ivory, 4, 0.38);
  // Base and body.
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(-76, 0); c.lineTo(-60, -118); c.lineTo(60, -118); c.lineTo(76, 0); c.closePath(); }, teal, { lineWidth: 6 });
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(-64, -118); c.lineTo(-52, -218); c.lineTo(52, -218); c.lineTo(64, -118); c.closePath(); }, ivory, { lineWidth: 6 });
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(-52, -218); c.lineTo(-34, -244); c.lineTo(34, -244); c.lineTo(52, -218); c.closePath(); }, gold, { lineWidth: 5 });
  dot(ctx, 0, -258, 14, dark, 0.95);
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(64, -182); c.lineTo(128, -216); c.lineTo(146, -194); }, gold, 13, 0.9);
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-62, -196); c.bezierCurveTo(-128, -198, -134, -124, -74, -112); }, dark, 14, 0.9);
  for (let i = 0; i < 3; i += 1) strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-50 + i * 30, -112); c.lineTo(-54 + i * 30, -18); }, dark, 3, 0.4);
  // Espresso cup.
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(108, 0); c.lineTo(98, -54); c.lineTo(186, -54); c.lineTo(176, 0); c.closePath(); }, ivory, { lineWidth: 5 });
  fillShape(ctx, (c) => { c.beginPath(); c.ellipse(142, -54, 44, 13, 0, 0, TAU); }, dark, { lineWidth: 4, stroke: gold });
  strokeLine(ctx, (c) => { c.beginPath(); c.arc(188, -26, 24, -1.4, 1.4); }, ivory, 8, 0.86);
}

function drawCar(ctx, el, scene) {
  const p = scene.palette;
  const red = p[0], ivory = p[3], gold = p[2], dark = '#151315';
  for (let i = 0; i < 4; i += 1) strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-420 - i * 38, -90 - i * 28); c.lineTo(-620 - i * 38, -90 - i * 28); }, gold, 4.5, 0.42 - i * 0.07);
  const body = (c) => {
    c.beginPath();
    c.moveTo(-260, -12);
    c.quadraticCurveTo(-238, -66, -154, -84);
    c.quadraticCurveTo(-86, -130, 18, -128);
    c.quadraticCurveTo(106, -126, 174, -82);
    c.lineTo(264, -60);
    c.quadraticCurveTo(312, -42, 304, -12);
    c.closePath();
  };
  fillShape(ctx, body, red, { lineWidth: 7 });
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(-94, -88); c.quadraticCurveTo(-44, -144, 18, -140); c.quadraticCurveTo(76, -138, 126, -86); c.closePath(); }, '#21191c', { lineWidth: 5, stroke: gold });
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(-78, -90); c.quadraticCurveTo(-40, -130, 8, -128); c.quadraticCurveTo(48, -126, 86, -88); c.closePath(); }, '#33515c', { lineWidth: 3.5, stroke: ivory, alpha: 0.7 });
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-242, -34); c.lineTo(276, -34); }, gold, 4.5, 0.76);
  for (const wx of [-158, 168]) {
    fillShape(ctx, (c) => { c.beginPath(); c.arc(wx, -8, 46, 0, TAU); }, dark, { lineWidth: 5, stroke: gold });
    fillShape(ctx, (c) => { c.beginPath(); c.arc(wx, -8, 20, 0, TAU); }, gold, { lineWidth: 3, stroke: dark });
  }
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(230, -64); c.lineTo(286, -48); c.lineTo(274, -30); c.lineTo(222, -42); c.closePath(); }, ivory, { lineWidth: 3.5 });
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-12, -112); c.lineTo(-12, -34); c.moveTo(88, -108); c.lineTo(88, -34); }, ivory, 3, 0.45);
}

function drawMusic(ctx, el, scene) {
  const p = scene.palette;
  const gold = p[2], ivory = p[3];
  for (let i = 0; i < 3; i += 1) {
    strokeLine(ctx, (c) => {
      c.beginPath();
      c.moveTo(-360, 20 + i * 11);
      c.bezierCurveTo(-190, -80 + i * 11, 40, 96 + i * 11, 220, -18 + i * 11);
      c.bezierCurveTo(296, -62 + i * 11, 344, -50 + i * 11, 376, -10 + i * 11);
    }, gold, 3.5, 0.58);
  }
  const notes = [[-242, -44, 24], [-122, 22, 22], [26, 48, 25], [174, -26, 23], [292, -68, 20]];
  notes.forEach(([x, y, r]) => {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.72, -0.4, 0, TAU);
    ctx.fillStyle = ivory;
    ctx.globalAlpha = 0.92;
    ctx.fill();
    ctx.strokeStyle = gold;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(x + r * 0.8, y); c.lineTo(x + r * 0.8, y - 84); c.quadraticCurveTo(x + 44, y - 70, x + 50, y - 42); }, gold, 5, 0.82);
  });
  strokeLine(ctx, (c) => { c.beginPath(); c.arc(-310, 20, 56, 0.4, 5.7); }, gold, 8, 0.72);
}

function drawLantern(ctx, el, scene) {
  const p = scene.palette;
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(0, -40); c.lineTo(0, 26); }, p[2], 4, 0.82);
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-26, 20, 52, 16, 5); }, p[2], { lineWidth: 3.5 });
  const glow = ctx.createRadialGradient(0, 92, 4, 0, 92, 92);
  glow.addColorStop(0, 'rgba(255,177,66,0.45)');
  glow.addColorStop(1, 'rgba(255,177,66,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-100, 0, 200, 200);
  fillShape(ctx, (c) => { c.beginPath(); c.ellipse(0, 92, 48, 62, 0, 0, TAU); }, p[0], { lineWidth: 6 });
  for (let i = -1; i <= 1; i += 1) strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(i * 20, 36); c.quadraticCurveTo(i * 34, 92, i * 20, 150); }, p[2], 3.6, 0.7);
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-27, 146, 54, 14, 4); }, p[2], { lineWidth: 3.5 });
  for (let i = -1; i <= 1; i += 1) strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(i * 10, 160); c.quadraticCurveTo(i * 16, 204, i * 6, 232); }, p[2], 3.6, 0.8);
  dot(ctx, 0, 92, 11, p[3], 0.82);
}

function drawFan(ctx, el, scene) {
  const p = scene.palette;
  const shape = (c) => {
    c.beginPath();
    c.moveTo(0, 16);
    c.arc(0, 16, 172, Math.PI * 1.2, Math.PI * 1.8);
    c.closePath();
  };
  fillShape(ctx, shape, p[3], { lineWidth: 6 });
  for (let i = 0; i <= 7; i += 1) {
    const angle = Math.PI * 1.2 + (i / 7) * Math.PI * 0.6;
    const color = i % 3 === 0 ? p[0] : (i % 3 === 1 ? p[4] : p[2]);
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(0, 16); c.lineTo(Math.cos(angle) * 168, 16 + Math.sin(angle) * 168); }, color, 4.2, 0.82);
  }
  for (let i = 0; i < 3; i += 1) {
    strokeLine(ctx, (c) => { c.beginPath(); c.arc(0, 16, 112 + i * 16, Math.PI * 1.25, Math.PI * 1.75); }, i === 1 ? p[0] : p[2], 3.5, 0.52);
  }
  dot(ctx, 0, 16, 15, p[2], 0.95);
}

function drawFlame(ctx, el, scene) {
  const p = scene.palette;
  const strength = scene.flameIntensity;
  const flames = [[-110, 0, 1.0, p[1]], [-52, 22, 1.23, p[0]], [58, 18, 1.14, p[0]], [118, 0, 0.9, p[1]]];
  flames.forEach(([x, y, s, color], index) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-64, -48, -54, -132, 2, -192);
    ctx.bezierCurveTo(8, -130, 58, -132, 42, -56);
    ctx.bezierCurveTo(70, -70, 86, -34, 52, 0);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.72 + strength * 0.2;
    ctx.fill();
    ctx.strokeStyle = p[2];
    ctx.lineWidth = 4;
    ctx.globalAlpha = 0.82;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.bezierCurveTo(-24, -58, -20, -98, 0, -134);
    ctx.bezierCurveTo(14, -88, 30, -92, 26, -44);
    ctx.strokeStyle = p[2];
    ctx.lineWidth = 3.5;
    ctx.globalAlpha = 0.66;
    ctx.stroke();
    ctx.restore();
  });
}

function drawTricolor(ctx, el, scene) {
  const gold = scene.palette[2];
  const dark = '#1a1113';
  const bands = scene.tricolor || ['#1e7a4c', '#f5efe0', '#c42832'];
  const ribbon = (c) => {
    c.beginPath();
    c.moveTo(-236, -52);
    c.bezierCurveTo(-130, -84, 136, -76, 236, -48);
    c.lineTo(216, 68);
    c.bezierCurveTo(112, 42, -122, 44, -218, 72);
    c.closePath();
  };

  ctx.save();
  ctx.translate(0, 16);
  ctx.fillStyle = 'rgba(8,4,5,0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 62, 258, 36, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  fillShape(ctx, ribbon, dark, { lineWidth: 7, alpha: 0.96 });
  ctx.save();
  ribbon(ctx);
  ctx.clip();
  bands.forEach((color, index) => {
    const left = -236 + index * 158;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(left, -86);
    ctx.bezierCurveTo(left + 44, -70, left + 52, -8, left + 48, 92);
    ctx.lineTo(left + 166, 92);
    ctx.bezierCurveTo(left + 158, -12, left + 154, -70, left + 164, -86);
    ctx.closePath();
    ctx.fill();
  });

  // Silk folds and woven highlights.
  for (let i = 0; i < 6; i += 1) {
    const x = -202 + i * 80;
    strokeLine(ctx, (c) => {
      c.beginPath();
      c.moveTo(x, -76);
      c.bezierCurveTo(x + 22, -26, x - 18, 20, x + 10, 78);
    }, i % 2 ? 'rgba(255,255,255,0.34)' : 'rgba(18,9,10,0.32)', 12, 0.78);
  }
  ctx.restore();

  fillShape(ctx, ribbon, 'transparent', { lineWidth: 6, stroke: gold, alpha: 1 });
  strokeLine(ctx, (c) => {
    c.beginPath();
    c.moveTo(-224, -42);
    c.bezierCurveTo(-112, -70, 118, -66, 224, -38);
  }, '#fff0bf', 4, 0.72);
  strokeLine(ctx, (c) => {
    c.beginPath();
    c.moveTo(-208, 58);
    c.bezierCurveTo(-100, 34, 108, 34, 208, 54);
  }, gold, 4, 0.86);

  // Gold finials at both ends.
  [-244, 244].forEach((x, index) => {
    fillShape(ctx, (c) => { c.beginPath(); c.arc(x, 8, 15, 0, TAU); }, gold, { lineWidth: 4, stroke: dark });
    dot(ctx, x - 4, 3, 4, '#fff0bf', 0.88);
    strokeLine(ctx, (c) => {
      c.beginPath();
      c.moveTo(x, 24);
      c.quadraticCurveTo(x + (index ? 18 : -18), 54, x + (index ? -8 : 8), 82);
    }, gold, 5, 0.84);
  });

  if (el.tone % 2 === 0) {
    for (const [x, y] of [[-194, 18], [192, 14], [0, -42]]) {
      dot(ctx, x, y, 7, '#ffe8a5', 0.86);
      dot(ctx, x - 2, y - 2, 2.5, '#ffffff', 0.86);
    }
  }
}

function drawCloud(ctx, el, scene) {
  const p = scene.palette;
  const cloudPath = (c) => {
    c.beginPath();
    c.moveTo(-160, 34);
    c.bezierCurveTo(-188, 28, -188, -18, -148, -22);
    c.bezierCurveTo(-138, -74, -64, -80, -32, -42);
    c.bezierCurveTo(-2, -92, 82, -82, 86, -22);
    c.bezierCurveTo(140, -30, 166, 16, 132, 36);
    c.quadraticCurveTo(0, 60, -160, 34);
    c.closePath();
  };
  fillShape(ctx, cloudPath, p[0], { lineWidth: 5, stroke: p[2], alpha: 0.8 });
  strokeLine(ctx, (c) => { c.beginPath(); c.arc(-88, -2, 28, 0.2, 5.1); c.arc(2, -18, 34, 0.2, 5.2); c.arc(88, -2, 26, 0.3, 5.2); }, p[2], 4, 0.8);
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-128, 58); c.bezierCurveTo(-60, 44, 42, 68, 124, 50); }, p[2], 3.5, 0.7);
}

function drawElement(ctx, el, scene) {
  const draw = {
    colosseum: drawColosseum, pisa: drawPisa, duomo: drawDuomo, columns: drawColumns, gondola: drawGondola,
    bridge: drawBridge, olive: drawOlive, moka: drawMoka, car: drawCar, music: drawMusic, lantern: drawLantern,
    fan: drawFan, flame: drawFlame, cloud: drawCloud, tricolor: drawTricolor
  }[el.type] || drawCloud;
  ctx.save();
  ctx.translate(el.x, el.y);
  ctx.rotate((el.rotation || 0) * Math.PI / 180);
  ctx.scale(el.flip ? -el.scale : el.scale, el.scale);
  draw(ctx, el, scene);
  ctx.restore();
}

function drawRibbons(ctx, scene) {
  scene.ribbons.forEach((ribbon, index) => {
    const path = (c) => {
      c.beginPath();
      c.moveTo(-60, ribbon.y + Math.sin(ribbon.phase) * ribbon.amplitude * 0.3);
      c.bezierCurveTo(420, ribbon.y - ribbon.amplitude, 1180, ribbon.y + ribbon.amplitude, 1980, ribbon.y - ribbon.amplitude * 0.45);
    };
    strokeLine(ctx, path, ribbon.color, ribbon.width, ribbon.alpha);
    ctx.save();
    ctx.translate(-2, -4);
    path(ctx);
    ctx.strokeStyle = 'rgba(255,239,204,0.36)';
    ctx.lineWidth = Math.max(3, ribbon.width * 0.18);
    ctx.stroke();
    ctx.restore();
    if (index < 3) {
      for (let k = 0; k < 7; k += 1) {
        const x = 160 + k * 255;
        const y = ribbon.y + Math.sin(k * 0.9 + ribbon.phase) * ribbon.amplitude * 0.64;
        dot(ctx, x, y, 5 + (k % 3), scene.palette[2], 0.56);
      }
    }
  });
}

function paintMaskScene(ctx, scene) {
  drawStageBackground(ctx, scene);
  const back = scene.elements.filter((element) => element.layer <= 1);
  const mid = scene.elements.filter((element) => element.layer === 2);
  const front = scene.elements.filter((element) => element.layer >= 6);
  back.forEach((element) => drawElement(ctx, element, scene));
  drawRibbons(ctx, scene);
  mid.forEach((element) => drawElement(ctx, element, scene));

  // Supporting masks behind the hero face.
  scene.masks.filter((mask) => !mask.isHero).forEach((mask) => {
    drawSichuanMask(ctx, {
      x: mask.x, y: mask.y, scale: mask.scale, rotation: (mask.rotation || 0) * Math.PI / 180,
      flip: mask.flip, paletteIndex: mask.paletteIndex, variant: mask.variant
    });
  });

  const hero = scene.masks.find((mask) => mask.isHero);
  if (hero) {
    const halo = ctx.createRadialGradient(hero.x, hero.y - 30, 60, hero.x, hero.y - 30, 520);
    halo.addColorStop(0, 'rgba(255,206,112,0.26)');
    halo.addColorStop(1, 'rgba(255,206,112,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(hero.x - 530, hero.y - 560, 1060, 1080);
    drawSichuanMask(ctx, {
      x: hero.x, y: hero.y, scale: hero.scale, rotation: (hero.rotation || 0) * Math.PI / 180,
      flip: hero.flip, paletteIndex: hero.paletteIndex, variant: hero.variant
    });
  }

  front.forEach((element) => drawElement(ctx, element, scene));

  // Foreground gold dust and lacquer vignette.
  const rng = createRng(hashString(`mask-specks:${scene.seed}`));
  for (let i = 0; i < 36; i += 1) {
    const x = 90 + rng.next() * (WIDTH - 180), y = 110 + rng.next() * (HEIGHT - 220);
    const r = 2 + rng.next() * 5;
    dot(ctx, x, y, r, i % 3 ? scene.palette[2] : scene.palette[3], 0.28 + rng.next() * 0.4);
  }
  const vignette = ctx.createRadialGradient(960, 540, 360, 960, 540, 1120);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(7,4,5,0.54)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

export function getMaskLayer(scene) {
  let layer = maskCache.get(scene);
  if (!layer) {
    layer = createSurface(WIDTH, HEIGHT);
    paintMaskScene(layer.getContext('2d'), scene);
    maskCache.set(scene, layer);
  }
  return layer;
}

export function drawMaskScene(ctx, scene, frame = {}) {
  const time = frame.time || 0;
  const intro = frame.intro ?? 1;
  const reducedMotion = Boolean(frame.reducedMotion);
  const layer = getMaskLayer(scene);

  ctx.fillStyle = '#100a0b';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const motion = reducedMotion ? 0 : 1;
  const driftX = Math.sin(time * 0.25 + 0.4) * 3.6 * motion;
  const driftY = Math.cos(time * 0.21) * 2.4 * motion;
  const scale = 1.008 + Math.sin(time * 0.34) * 0.0025 * motion + (1 - intro) * 0.024;

  ctx.save();
  ctx.globalAlpha = intro;
  ctx.translate(WIDTH / 2 + driftX, HEIGHT / 2 + driftY);
  ctx.scale(scale, scale);
  ctx.translate(-WIDTH / 2, -HEIGHT / 2);
  ctx.drawImage(layer, 0, 0);
  ctx.restore();

  if (!reducedMotion) {
    const glow = ctx.createRadialGradient(960 + Math.sin(time * 0.27) * 90, 480, 30, 960, 520, 760);
    glow.addColorStop(0, `rgba(255,201,102,${0.035 + 0.025 * Math.sin(time * 0.45)})`);
    glow.addColorStop(1, 'rgba(255,201,102,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const rng = createRng(1808);
    for (let i = 0; i < 12; i += 1) {
      const baseX = 160 + rng.next() * (WIDTH - 320);
      const baseY = 180 + rng.next() * (HEIGHT - 360);
      const phase = rng.next() * TAU;
      const x = baseX + Math.cos(time * 0.3 + phase) * 20;
      const y = baseY + Math.sin(time * 0.42 + phase) * 16;
      dot(ctx, x, y, 3 + (i % 3) * 2, i % 2 ? scene.palette[2] : scene.palette[3], intro * (0.35 + 0.25 * Math.sin(time * 0.8 + i)));
    }
  }
}

export { WIDTH, HEIGHT };
