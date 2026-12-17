import { createRng, hashString } from '../../../../shared/deterministic.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const TAU = Math.PI * 2;
const porcelainCache = new WeakMap();
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function createSurface(width, height) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function porcelainLine(ctx, drawLine, scene, options = {}) {
  const color = options.color || scene.palette[0];
  const width = options.width || 4;
  const alpha = options.alpha ?? 0.86;
  ctx.save();
  drawLine(ctx);
  ctx.strokeStyle = scene.palette[2];
  ctx.globalAlpha = alpha * 0.16;
  ctx.lineWidth = width * 2.15;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();

  ctx.save();
  drawLine(ctx);
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  if (options.highlight !== false) {
    ctx.translate(-1.2, -1.2);
    drawLine(ctx);
    ctx.strokeStyle = 'rgba(255,255,255,0.62)';
    ctx.globalAlpha = alpha * 0.7;
    ctx.lineWidth = Math.max(1, width * 0.28);
    ctx.stroke();
  }
  ctx.restore();
}

function porcelainRibbon(ctx, drawLine, scene, options = {}) {
  const width = options.width || 18;
  const fill = options.fill || scene.palette[4];
  const outline = options.outline || scene.palette[0];
  const alpha = options.alpha ?? 0.94;
  ctx.save();
  drawLine(ctx);
  ctx.strokeStyle = outline;
  ctx.globalAlpha = 0.82;
  ctx.lineWidth = width + 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();

  ctx.save();
  drawLine(ctx);
  ctx.strokeStyle = fill;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();

  if (options.highlight !== false) {
    ctx.save();
    ctx.translate(-1.5, -2);
    drawLine(ctx);
    ctx.strokeStyle = 'rgba(255,255,255,0.64)';
    ctx.globalAlpha = 0.68;
    ctx.lineWidth = Math.max(1.5, width * 0.2);
    ctx.stroke();
    ctx.restore();
  }
}

function porcelainFill(ctx, pathFn, scene, options = {}) {
  const color = options.color || scene.palette[4];
  const alpha = options.alpha ?? 0.82;
  const lineWidth = options.width ?? 5;
  ctx.save();
  pathFn(ctx);
  ctx.fillStyle = scene.palette[3];
  ctx.globalAlpha = 0.24;
  ctx.fill();
  ctx.restore();

  ctx.save();
  pathFn(ctx);
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  ctx.fill();
  ctx.restore();

  if (options.highlight !== false) {
    const [bx, by, bw, bh] = options.bounds || [-200, -200, 400, 400];
    ctx.save();
    pathFn(ctx);
    ctx.clip();
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = scene.palette[4];
    ctx.beginPath();
    ctx.ellipse(bx + bw * 0.28, by + bh * 0.22, bw * 0.44, bh * 0.34, -0.2, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = scene.palette[0];
    ctx.beginPath();
    ctx.ellipse(bx + bw * 0.76, by + bh * 0.8, bw * 0.38, bh * 0.32, -0.25, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  pathFn(ctx);
  ctx.strokeStyle = options.outline || scene.palette[0];
  ctx.globalAlpha = options.outlineAlpha ?? 0.86;
  ctx.lineWidth = lineWidth;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

function porcelainGradient(ctx, pathFn, scene, options = {}) {
  const grad = ctx.createLinearGradient(options.x0 ?? 0, options.y0 ?? -320, options.x1 ?? 0, options.y1 ?? 40);
  grad.addColorStop(0, options.top || scene.palette[1]);
  grad.addColorStop(0.52, options.mid || scene.palette[2]);
  grad.addColorStop(1, options.bottom || scene.palette[3]);
  ctx.save();
  pathFn(ctx);
  ctx.fillStyle = grad;
  ctx.globalAlpha = options.alpha ?? 0.72;
  ctx.fill();
  ctx.restore();
  ctx.save();
  pathFn(ctx);
  ctx.strokeStyle = options.outline || scene.palette[0];
  ctx.globalAlpha = 0.86;
  ctx.lineWidth = options.width ?? 5;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

function dot(ctx, x, y, r, color, alpha = 0.9) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawSun(ctx, el, scene) {
  const grad = ctx.createRadialGradient(-24, -26, 8, 0, 0, 96);
  grad.addColorStop(0, scene.palette[4]);
  grad.addColorStop(0.62, scene.palette[3]);
  grad.addColorStop(1, scene.palette[2]);
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, 94, 0, TAU);
  ctx.fillStyle = grad;
  ctx.globalAlpha = 0.88;
  ctx.fill();
  ctx.strokeStyle = scene.palette[0];
  ctx.globalAlpha = 0.84;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.restore();
  porcelainLine(ctx, (c) => { c.beginPath(); c.arc(0, 0, 68, 0, TAU); }, scene, { width: 3, alpha: 0.52, highlight: false });
  porcelainLine(ctx, (c) => { c.beginPath(); c.arc(0, 0, 38, 0.4, 4.9); }, scene, { width: 2.4, alpha: 0.45, highlight: false });
  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * TAU;
    dot(ctx, Math.cos(angle) * 114, Math.sin(angle) * 105, 5, scene.palette[1], 0.7);
  }
  porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(-132, 46); c.bezierCurveTo(-80, 20, -40, 64, 8, 34); c.bezierCurveTo(48, 10, 96, 52, 140, 28); }, scene, { width: 3.2, alpha: 0.6, highlight: false });
}

function drawCloud(ctx, el, scene) {
  const cloudPath = (c) => {
    c.beginPath();
    c.moveTo(-142, 42);
    c.bezierCurveTo(-178, 42, -184, -6, -144, -12);
    c.bezierCurveTo(-138, -64, -68, -76, -36, -38);
    c.bezierCurveTo(-8, -92, 78, -86, 92, -26);
    c.bezierCurveTo(146, -34, 168, 20, 128, 42);
    c.closePath();
  };
  porcelainFill(ctx, cloudPath, scene, { color: scene.palette[4], bounds: [-180, -90, 350, 140], width: 4.4 });
  porcelainLine(ctx, (c) => { c.beginPath(); c.arc(-84, 2, 28, 0.25, 5.1); c.arc(4, -18, 34, 0.2, 5.2); c.arc(94, 2, 27, 0.3, 5.3); }, scene, { width: 4, alpha: 0.72, highlight: false });
  porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(-104, 58); c.bezierCurveTo(-46, 38, 34, 68, 112, 44); }, scene, { width: 3, alpha: 0.55, highlight: false });
}

function drawMountain(ctx, el, scene) {
  porcelainGradient(ctx, (c) => {
    c.beginPath();
    c.moveTo(-292, 42); c.lineTo(-182, -142); c.lineTo(-76, -42); c.lineTo(28, -214); c.lineTo(132, -62); c.lineTo(214, -146); c.lineTo(306, 42); c.closePath();
  }, scene, { top: scene.palette[1], mid: scene.palette[2], bottom: scene.palette[3], alpha: 0.64 });
  porcelainGradient(ctx, (c) => {
    c.beginPath();
    c.moveTo(-228, 56); c.lineTo(-96, -88); c.lineTo(-2, 10); c.lineTo(88, -108); c.lineTo(188, 32); c.lineTo(244, 56); c.closePath();
  }, scene, { top: scene.palette[2], mid: scene.palette[3], bottom: scene.palette[4], alpha: 0.58 });
  porcelainFill(ctx, (c) => { c.beginPath(); c.moveTo(28, -214); c.lineTo(-8, -158); c.lineTo(18, -170); c.lineTo(38, -142); c.lineTo(62, -166); c.lineTo(86, -134); c.lineTo(74, -188); c.closePath(); }, scene, { color: scene.palette[4], bounds: [-16, -220, 112, 90], width: 3.2, highlight: false });
  porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(-170, -110); c.lineTo(-126, -46); c.lineTo(-78, -80); c.moveTo(30, -150); c.lineTo(66, -86); c.lineTo(102, -112); }, scene, { width: 3, alpha: 0.5, highlight: false });
}

function drawFuji(ctx, el, scene) {
  const fujiPath = (c) => {
    c.beginPath();
    c.moveTo(-430, 0);
    c.bezierCurveTo(-278, -76, -164, -176, -78, -326);
    c.lineTo(78, -326);
    c.bezierCurveTo(164, -176, 278, -76, 430, 0);
    c.closePath();
  };
  porcelainGradient(ctx, fujiPath, scene, { top: scene.palette[0], mid: scene.palette[1], bottom: scene.palette[3], alpha: 0.76, width: 5.5 });
  const snow = (c) => {
    c.beginPath();
    c.moveTo(-132, -256); c.lineTo(-78, -326); c.lineTo(78, -326); c.lineTo(132, -256);
    c.lineTo(92, -222); c.lineTo(58, -258); c.lineTo(22, -220); c.lineTo(-16, -260); c.lineTo(-56, -220); c.lineTo(-92, -258); c.closePath();
  };
  porcelainFill(ctx, snow, scene, { color: scene.palette[4], bounds: [-134, -330, 270, 116], width: 3.6, highlight: false });
  porcelainLine(ctx, (c) => {
    c.beginPath();
    c.moveTo(-62, -300); c.bezierCurveTo(-98, -214, -160, -114, -266, -40);
    c.moveTo(58, -298); c.bezierCurveTo(96, -212, 160, -112, 270, -38);
    c.moveTo(-12, -274); c.bezierCurveTo(-38, -180, -64, -90, -128, -10);
    c.moveTo(18, -274); c.bezierCurveTo(42, -180, 68, -88, 132, -8);
  }, scene, { width: 3.2, alpha: 0.43, highlight: false });
  porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(-238, -120); c.bezierCurveTo(-140, -150, -60, -122, 10, -138); c.bezierCurveTo(92, -154, 160, -116, 250, -146); }, scene, { width: 4, alpha: 0.54, highlight: false });
  porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(-190, -76); c.bezierCurveTo(-92, -102, -18, -70, 58, -90); c.bezierCurveTo(124, -108, 182, -74, 232, -92); }, scene, { width: 3, alpha: 0.45, highlight: false });
}

function drawWaveField(ctx, scene) {
  const rows = scene.waveBands;
  for (let row = rows - 1; row >= 0; row -= 1) {
    const y = 902 - row * 54;
    const offset = row % 2 ? 46 : 0;
    const radius = 58;
    ctx.save();
    ctx.fillStyle = scene.palette[3];
    ctx.globalAlpha = 0.16;
    ctx.fillRect(64, y - radius, WIDTH - 128, radius + 20);
    ctx.restore();
    for (let x = 64 + offset; x <= WIDTH - 64; x += 92) {
      for (let ring = 0; ring < 3; ring += 1) {
        const r = radius - ring * 13;
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, r, Math.PI, TAU);
        ctx.fillStyle = scene.palette[4];
        ctx.globalAlpha = 0.72;
        ctx.fill();
        ctx.strokeStyle = scene.palette[0];
        ctx.globalAlpha = 0.72 - ring * 0.09;
        ctx.lineWidth = 3.6 - ring * 0.5;
        ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      ctx.globalAlpha = 0.24;
      ctx.strokeStyle = scene.palette[4];
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x - 2, y - 3, radius - 22, Math.PI * 1.1, Math.PI * 1.75);
      ctx.stroke();
      ctx.restore();
    }
  }
}

function drawPine(ctx, el, scene) {
  porcelainRibbon(ctx, (c) => { c.beginPath(); c.moveTo(-178, 96); c.bezierCurveTo(-112, 20, -36, -22, 112, -108); }, scene, { width: 16, fill: scene.palette[2] });
  porcelainRibbon(ctx, (c) => { c.beginPath(); c.moveTo(-68, -16); c.bezierCurveTo(-118, -40, -150, -76, -160, -120); c.moveTo(12, -42); c.bezierCurveTo(42, -84, 82, -110, 118, -128); }, scene, { width: 9, fill: scene.palette[2] });
  const clusters = [[-162, -120], [-110, -62], [-20, -28], [118, -126], [58, -104], [184, -50]];
  clusters.forEach(([cx, cy], index) => {
    for (let i = 0; i < 11; i += 1) {
      const angle = -2.55 + (i / 10) * 1.9 + (index % 2) * 0.12;
      const length = 48 + (i % 3) * 10;
      porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(angle) * length, cy + Math.sin(angle) * length); }, scene, { width: 3.2, alpha: 0.78, highlight: false });
    }
    dot(ctx, cx, cy, 6, scene.palette[1], 0.8);
  });
}

function drawSakura(ctx, el, scene) {
  porcelainRibbon(ctx, (c) => { c.beginPath(); c.moveTo(-196, 112); c.bezierCurveTo(-108, 46, -62, -52, 28, -70); c.bezierCurveTo(106, -86, 156, -58, 196, -32); }, scene, { width: 14, fill: scene.palette[2] });
  porcelainRibbon(ctx, (c) => { c.beginPath(); c.moveTo(-44, -26); c.bezierCurveTo(-64, -86, -58, -130, -24, -168); c.moveTo(76, -68); c.bezierCurveTo(108, -114, 142, -138, 170, -152); }, scene, { width: 8, fill: scene.palette[2] });
  const blossoms = [[-148, 78, 1.0], [-86, 8, 0.88], [-22, -54, 0.96], [44, -80, 1.06], [118, -72, 0.86], [176, -48, 0.76], [-24, -152, 0.8], [144, -136, 0.72]];
  blossoms.forEach(([bx, by, scale], index) => {
    for (let petal = 0; petal < 5; petal += 1) {
      const angle = (petal / 5) * TAU + index * 0.25;
      const px = bx + Math.cos(angle) * 15 * scale;
      const py = by + Math.sin(angle) * 15 * scale;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(angle + Math.PI / 2);
      ctx.beginPath();
      ctx.ellipse(0, 0, 8.5 * scale, 12.5 * scale, 0, 0, TAU);
      ctx.fillStyle = scene.palette[4];
      ctx.globalAlpha = 0.94;
      ctx.fill();
      ctx.strokeStyle = scene.palette[0];
      ctx.globalAlpha = 0.76;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();
    }
    dot(ctx, bx, by, 4.6 * scale, scene.palette[1], 0.9);
    for (let k = 0; k < 3; k += 1) dot(ctx, bx + Math.cos(k * 2.1) * 8 * scale, by + Math.sin(k * 2.1) * 8 * scale, 1.6, scene.palette[0], 0.75);
  });
  const petals = [[-110, -140], [64, -146], [220, 10], [-188, 156], [98, 102]];
  petals.forEach(([x, y], i) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(i * 0.9);
    ctx.beginPath();
    ctx.ellipse(0, 0, 5, 9, 0, 0, TAU);
    ctx.fillStyle = scene.palette[2];
    ctx.globalAlpha = 0.36;
    ctx.fill();
    ctx.restore();
  });
}

function drawCrane(ctx, el, scene) {
  ctx.save();
  ctx.rotate(-0.06);
  const wingPath = (c) => {
    c.beginPath();
    c.moveTo(-16, -12);
    c.bezierCurveTo(-110, -152, -232, -164, -284, -96);
    c.bezierCurveTo(-196, -84, -116, -36, -42, 30);
    c.closePath();
  };
  const wingPath2 = (c) => {
    c.beginPath();
    c.moveTo(6, -8);
    c.bezierCurveTo(92, -170, 218, -178, 278, -112);
    c.bezierCurveTo(188, -96, 108, -42, 38, 28);
    c.closePath();
  };
  porcelainFill(ctx, wingPath, scene, { color: scene.palette[4], bounds: [-290, -170, 270, 210], width: 4.5 });
  porcelainFill(ctx, wingPath2, scene, { color: scene.palette[4], bounds: [-10, -180, 290, 220], width: 4.5 });
  porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(-24, 8); c.bezierCurveTo(-108, -66, -196, -102, -272, -98); c.moveTo(22, 8); c.bezierCurveTo(102, -72, 190, -108, 270, -112); }, scene, { width: 4, alpha: 0.64, highlight: false });
  for (let i = 0; i < 5; i += 1) {
    porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(-72 - i * 26, -40 - i * 10); c.lineTo(-122 - i * 28, -104 - i * 10); c.moveTo(66 + i * 26, -38 - i * 10); c.lineTo(118 + i * 26, -108 - i * 8); }, scene, { width: 2.6, alpha: 0.42, highlight: false });
  }
  porcelainRibbon(ctx, (c) => { c.beginPath(); c.moveTo(52, 20); c.bezierCurveTo(120, -2, 154, 34, 132, 62); }, scene, { width: 12, fill: scene.palette[4] });
  porcelainFill(ctx, (c) => { c.beginPath(); c.ellipse(0, 32, 94, 42, 0.08, 0, TAU); }, scene, { color: scene.palette[4], bounds: [-100, -12, 200, 90], width: 5 });
  porcelainRibbon(ctx, (c) => { c.beginPath(); c.moveTo(122, 58); c.bezierCurveTo(150, 18, 184, 18, 198, 48); c.bezierCurveTo(212, 82, 174, 104, 134, 92); }, scene, { width: 14, fill: scene.palette[4] });
  porcelainFill(ctx, (c) => { c.beginPath(); c.ellipse(136, 92, 29, 19, 0.18, 0, TAU); }, scene, { color: scene.palette[4], bounds: [106, 72, 60, 40], width: 4 });
  porcelainFill(ctx, (c) => { c.beginPath(); c.moveTo(162, 90); c.lineTo(214, 80); c.lineTo(164, 102); c.closePath(); }, scene, { color: scene.palette[1], bounds: [160, 76, 56, 30], width: 3, highlight: false });
  dot(ctx, 137, 86, 10, scene.palette[0], 0.86);
  dot(ctx, 140, 83, 2.5, scene.palette[4], 0.9);
  porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(-52, 60); c.bezierCurveTo(-100, 76, -172, 66, -220, 86); c.moveTo(-40, 72); c.bezierCurveTo(-92, 102, -150, 108, -204, 126); }, scene, { width: 4, alpha: 0.76, highlight: false });
  porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(-16, 50); c.bezierCurveTo(-66, 32, -114, 44, -142, 70); c.moveTo(-4, 54); c.bezierCurveTo(-46, 56, -86, 80, -112, 104); }, scene, { width: 3.4, alpha: 0.64, highlight: false });
  ctx.restore();
}

function drawTorii(ctx, el, scene) {
  const pillar = (x) => (c) => { c.beginPath(); c.roundRect(x, -340, 48, 342, 6); };
  porcelainGradient(ctx, pillar(-164), scene, { x0: -164, x1: -116, y0: -340, y1: 0, top: scene.palette[1], mid: scene.palette[2], bottom: scene.palette[3], alpha: 0.68, width: 4.5 });
  porcelainGradient(ctx, pillar(116), scene, { x0: 116, x1: 164, y0: -340, y1: 0, top: scene.palette[1], mid: scene.palette[2], bottom: scene.palette[3], alpha: 0.68, width: 4.5 });
  porcelainGradient(ctx, (c) => { c.beginPath(); c.moveTo(-286, -372); c.quadraticCurveTo(-220, -350, -150, -356); c.lineTo(150, -356); c.quadraticCurveTo(220, -350, 286, -372); c.lineTo(264, -414); c.quadraticCurveTo(204, -392, 140, -396); c.lineTo(-140, -396); c.quadraticCurveTo(-204, -392, -264, -414); c.closePath(); }, scene, { top: scene.palette[0], mid: scene.palette[1], bottom: scene.palette[2], alpha: 0.75, width: 5 });
  porcelainGradient(ctx, (c) => { c.beginPath(); c.roundRect(-216, -300, 432, 34, 6); }, scene, { top: scene.palette[1], mid: scene.palette[2], bottom: scene.palette[3], alpha: 0.72, width: 4.4 });
  porcelainFill(ctx, (c) => { c.beginPath(); c.roundRect(-42, -356, 84, 72, 5); }, scene, { color: scene.palette[4], bounds: [-44, -358, 88, 76], width: 4 });
  porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(0, -330); c.lineTo(0, -292); c.moveTo(-20, -310); c.lineTo(20, -310); }, scene, { width: 4, alpha: 0.65, highlight: false });
  porcelainFill(ctx, (c) => { c.beginPath(); c.ellipse(-140, 4, 48, 16, 0, 0, TAU); c.ellipse(140, 4, 48, 16, 0, 0, TAU); }, scene, { color: scene.palette[1], bounds: [-190, -16, 380, 40], width: 3.4, highlight: false });
  for (let i = 0; i < 4; i += 1) porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(-246 - i * 8, 38 + i * 18); c.bezierCurveTo(-140, 26 + i * 18, -40, 52 + i * 18, 68, 34 + i * 18); c.bezierCurveTo(146, 22 + i * 18, 206, 44 + i * 18, 254 + i * 6, 32 + i * 18); }, scene, { width: 3.2, alpha: 0.48 - i * 0.06, highlight: false });
}

function drawPagoda(ctx, el, scene) {
  for (let tier = 0; tier < 4; tier += 1) {
    const baseY = -tier * 68;
    const bodyW = 154 - tier * 26;
    const bodyH = 62;
    porcelainFill(ctx, (c) => { c.beginPath(); c.rect(-bodyW / 2, baseY - bodyH, bodyW, bodyH); }, scene, { color: scene.palette[4], bounds: [-bodyW / 2, baseY - bodyH, bodyW, bodyH], width: 4 });
    ctx.save();
    ctx.fillStyle = scene.palette[1];
    ctx.globalAlpha = 0.82;
    ctx.fillRect(-bodyW * 0.16, baseY - bodyH + 16, bodyW * 0.32, bodyH - 28);
    ctx.restore();
    for (let col = -2; col <= 2; col += 1) {
      if (col === 0) continue;
      porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(col * bodyW * 0.17, baseY - bodyH + 9); c.lineTo(col * bodyW * 0.17, baseY - 8); }, scene, { width: 3.2, alpha: 0.55, highlight: false });
    }
    const roofY = baseY - bodyH;
    const half = bodyW / 2;
    porcelainGradient(ctx, (c) => {
      c.beginPath();
      c.moveTo(-half - 60, roofY + 4);
      c.quadraticCurveTo(-half - 20, roofY - 12, -half, roofY - 24);
      c.lineTo(-half + 30, roofY - 56);
      c.lineTo(half - 30, roofY - 56);
      c.lineTo(half, roofY - 24);
      c.quadraticCurveTo(half + 20, roofY - 12, half + 60, roofY + 4);
      c.quadraticCurveTo(0, roofY + 18, -half - 60, roofY + 4);
      c.closePath();
    }, scene, { x0: 0, y0: roofY - 56, x1: 0, y1: roofY + 12, top: scene.palette[1], mid: scene.palette[2], bottom: scene.palette[3], alpha: 0.72, width: 4.4 });
    for (let k = -2; k <= 2; k += 1) porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(k * bodyW * 0.16, roofY - 50); c.lineTo(k * bodyW * 0.22, roofY - 2); }, scene, { width: 2.6, alpha: 0.4, highlight: false });
  }
  porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(0, -340); c.lineTo(0, -392); }, scene, { width: 6, alpha: 0.78 });
  for (let i = 0; i < 4; i += 1) porcelainLine(ctx, (c) => { c.beginPath(); c.arc(0, -360 - i * 10, 15 - i * 2, 0, TAU); }, scene, { width: 3, alpha: 0.7, highlight: false });
}

function drawBridge(ctx, el, scene) {
  porcelainGradient(ctx, (c) => { c.beginPath(); c.moveTo(-380, 0); c.quadraticCurveTo(0, -168, 380, 0); c.lineTo(380, 44); c.quadraticCurveTo(0, -98, -380, 44); c.closePath(); }, scene, { x0: 0, y0: -150, x1: 0, y1: 50, top: scene.palette[1], mid: scene.palette[2], bottom: scene.palette[3], alpha: 0.62, width: 4.5 });
  porcelainRibbon(ctx, (c) => { c.beginPath(); c.moveTo(-390, -8); c.quadraticCurveTo(0, -184, 390, -8); }, scene, { width: 16, fill: scene.palette[4] });
  porcelainRibbon(ctx, (c) => { c.beginPath(); c.moveTo(-372, -44); c.quadraticCurveTo(0, -220, 372, -44); }, scene, { width: 7, fill: scene.palette[4] });
  for (let i = -5; i <= 5; i += 1) {
    const t = (i + 5) / 10;
    const x = -372 + t * 744;
    const y = -44 - Math.sin(t * Math.PI) * 150;
    porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 48); }, scene, { width: 4, alpha: 0.78, highlight: false });
  }
  porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(-390, 48); c.bezierCurveTo(-270, 30, -180, 66, -70, 46); c.bezierCurveTo(40, 26, 130, 64, 250, 44); c.bezierCurveTo(316, 34, 358, 50, 392, 42); }, scene, { width: 3.4, alpha: 0.48, highlight: false });
  for (let i = 0; i < 3; i += 1) porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(-300 + i * 34, 78 + i * 16); c.bezierCurveTo(-190, 64 + i * 16, -112, 94 + i * 16, -14, 78 + i * 16); c.bezierCurveTo(78, 62 + i * 16, 176, 92 + i * 16, 270, 76 + i * 16); }, scene, { width: 3, alpha: 0.36 - i * 0.05, highlight: false });
}

function drawBoat(ctx, el, scene) {
  porcelainFill(ctx, (c) => { c.beginPath(); c.moveTo(-150, 0); c.quadraticCurveTo(-90, 64, 0, 64); c.quadraticCurveTo(98, 64, 158, 0); c.lineTo(116, -8); c.quadraticCurveTo(0, 16, -116, -8); c.closePath(); }, scene, { color: scene.palette[4], bounds: [-156, -12, 320, 80], width: 4.6 });
  porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(-116, 24); c.quadraticCurveTo(0, 46, 118, 24); }, scene, { width: 3.4, alpha: 0.6, highlight: false });
  porcelainRibbon(ctx, (c) => { c.beginPath(); c.moveTo(0, -4); c.lineTo(0, -176); }, scene, { width: 8, fill: scene.palette[2] });
  porcelainFill(ctx, (c) => { c.beginPath(); c.moveTo(4, -170); c.quadraticCurveTo(98, -128, 122, -32); c.lineTo(4, -34); c.closePath(); }, scene, { color: scene.palette[4], bounds: [4, -170, 120, 138], width: 4 });
  porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(18, -150); c.quadraticCurveTo(70, -112, 90, -44); c.moveTo(16, -116); c.lineTo(108, -66); }, scene, { width: 3, alpha: 0.58, highlight: false });
  porcelainFill(ctx, (c) => { c.beginPath(); c.moveTo(-8, -146); c.quadraticCurveTo(-72, -112, -90, -36); c.lineTo(-8, -36); c.closePath(); }, scene, { color: scene.palette[3], bounds: [-92, -146, 84, 112], width: 3.8 });
  for (let i = 0; i < 3; i += 1) porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(-190, 88 + i * 18); c.bezierCurveTo(-108, 74 + i * 18, -42, 102 + i * 18, 32, 86 + i * 18); c.bezierCurveTo(98, 72 + i * 18, 154, 94 + i * 18, 210, 82 + i * 18); }, scene, { width: 3, alpha: 0.44 - i * 0.06, highlight: false });
  dot(ctx, -122, -92, 10, scene.palette[1], 0.78);
  porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(-122, -88); c.lineTo(-122, 0); }, scene, { width: 3, alpha: 0.62, highlight: false });
}

function drawSkyline(ctx, el, scene) {
  const buildings = [[-290, -250, 92], [-176, -360, 84], [-62, -292, 76], [46, -430, 90], [136, -310, 74]];
  buildings.forEach(([x, top, width], index) => {
    porcelainGradient(ctx, (c) => { c.beginPath(); c.roundRect(x, top, width, -top + 4, 6); }, scene, { x0: x, x1: x + width, y0: top, y1: 0, top: scene.palette[1], mid: scene.palette[2], bottom: scene.palette[3], alpha: 0.64 - index * 0.03, width: 4.2 });
    for (let row = 0; row < 7; row += 1) {
      for (let col = 0; col < 3; col += 1) {
        const wx = x + 12 + col * (width - 24) / 3;
        const wy = top + 24 + row * 44;
        if (wy > -16) continue;
        ctx.save();
        ctx.fillStyle = scene.palette[0];
        ctx.globalAlpha = 0.5;
        ctx.fillRect(wx, wy, 12, 22);
        ctx.restore();
      }
    }
  });
  porcelainLine(ctx, (c) => {
    c.beginPath();
    c.moveTo(190, 0); c.lineTo(232, -330); c.lineTo(274, 0);
    c.moveTo(204, -90); c.lineTo(260, -90);
    c.moveTo(214, -180); c.lineTo(252, -180);
    c.moveTo(222, -246); c.lineTo(244, -246);
    c.moveTo(232, -330); c.lineTo(232, -426);
  }, scene, { width: 6, alpha: 0.82 });
  porcelainFill(ctx, (c) => { c.beginPath(); c.roundRect(206, -344, 52, 28, 5); c.roundRect(202, -168, 60, 22, 4); }, scene, { color: scene.palette[4], bounds: [200, -346, 66, 202], width: 3.6, highlight: false });
  porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(208, -272); c.lineTo(256, -112); c.moveTo(256, -272); c.lineTo(208, -112); }, scene, { width: 2.6, alpha: 0.48, highlight: false });
  porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(-350, 12); c.lineTo(350, 12); }, scene, { width: 4, alpha: 0.62, highlight: false });
}

function drawTrain(ctx, el, scene) {
  porcelainRibbon(ctx, (c) => { c.beginPath(); c.moveTo(-470, 12); c.lineTo(470, 12); }, scene, { width: 7, fill: scene.palette[2], highlight: false });
  porcelainRibbon(ctx, (c) => { c.beginPath(); c.moveTo(-470, 28); c.lineTo(470, 28); }, scene, { width: 4, fill: scene.palette[3], highlight: false });
  for (let x = -440; x <= 440; x += 46) porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(x, 2); c.lineTo(x + 12, 34); }, scene, { width: 3, alpha: 0.64, highlight: false });
  const body = (c) => {
    c.beginPath();
    c.moveTo(-420, 0);
    c.lineTo(-420, -132);
    c.quadraticCurveTo(-404, -178, -330, -180);
    c.lineTo(260, -180);
    c.quadraticCurveTo(390, -174, 470, -78);
    c.quadraticCurveTo(504, -24, 450, 0);
    c.closePath();
  };
  porcelainGradient(ctx, body, scene, { x0: 0, y0: -180, x1: 0, y1: 0, top: scene.palette[4], mid: scene.palette[3], bottom: scene.palette[2], alpha: 0.82, width: 5 });
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-412, -38); ctx.lineTo(430, -38); ctx.lineTo(450, -16); ctx.lineTo(-412, -8); ctx.closePath();
  ctx.fillStyle = scene.palette[1];
  ctx.globalAlpha = 0.78;
  ctx.fill();
  ctx.restore();
  for (let i = 0; i < 9; i += 1) {
    const x = -376 + i * 68;
    porcelainFill(ctx, (c) => { c.beginPath(); c.roundRect(x, -142, 46, 52, 9); }, scene, { color: scene.palette[1], bounds: [x, -142, 46, 52], width: 3.4, highlight: false });
    porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(x + 5, -132); c.lineTo(x + 40, -132); }, scene, { width: 2.4, alpha: 0.72, highlight: false });
  }
  porcelainFill(ctx, (c) => { c.beginPath(); c.moveTo(320, -148); c.quadraticCurveTo(404, -130, 442, -72); c.lineTo(354, -66); c.closePath(); }, scene, { color: scene.palette[2], bounds: [320, -150, 124, 86], width: 3.6, highlight: false });
  for (const wx of [-300, -164, -22, 128, 284]) porcelainFill(ctx, (c) => { c.beginPath(); c.arc(wx, 0, 32, 0, TAU); }, scene, { color: scene.palette[1], bounds: [wx - 34, -34, 68, 68], width: 4 });
  porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(-240, -182); c.lineTo(-200, -226); c.lineTo(-100, -226); c.lineTo(-64, -182); }, scene, { width: 3.6, alpha: 0.7, highlight: false });
  for (let i = 0; i < 4; i += 1) porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(-520 - i * 20, -58 - i * 24); c.lineTo(-692 - i * 22, -58 - i * 24); }, scene, { width: 3.8, alpha: 0.46 - i * 0.05, highlight: false });
  dot(ctx, 446, -46, 8, scene.palette[1], 0.84);
}

function drawTeahouse(ctx, el, scene) {
  porcelainGradient(ctx, (c) => { c.beginPath(); c.rect(-280, -34, 560, 38); }, scene, { top: scene.palette[2], mid: scene.palette[3], bottom: scene.palette[4], alpha: 0.7, width: 4.5 });
  porcelainFill(ctx, (c) => { c.beginPath(); c.rect(-224, -190, 448, 156); }, scene, { color: scene.palette[4], bounds: [-224, -190, 448, 156], width: 4.6 });
  for (let i = 0; i < 5; i += 1) {
    const x = -206 + i * 98;
    porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(x, -180); c.lineTo(x, -40); c.moveTo(x + 76, -180); c.lineTo(x + 76, -40); c.moveTo(x, -180); c.lineTo(x + 76, -180); c.moveTo(x, -112); c.lineTo(x + 76, -112); c.moveTo(x, -40); c.lineTo(x + 76, -40); }, scene, { width: 3.6, alpha: 0.74, highlight: false });
  }
  porcelainGradient(ctx, (c) => { c.beginPath(); c.moveTo(-330, -190); c.quadraticCurveTo(-270, -206, -218, -234); c.lineTo(-140, -300); c.lineTo(140, -300); c.lineTo(218, -234); c.quadraticCurveTo(270, -206, 330, -190); c.quadraticCurveTo(0, -142, -330, -190); c.closePath(); }, scene, { x0: 0, y0: -300, x1: 0, y1: -170, top: scene.palette[0], mid: scene.palette[1], bottom: scene.palette[2], alpha: 0.72, width: 5 });
  porcelainGradient(ctx, (c) => { c.beginPath(); c.moveTo(-198, -300); c.lineTo(-112, -350); c.lineTo(112, -350); c.lineTo(198, -300); c.quadraticCurveTo(0, -270, -198, -300); c.closePath(); }, scene, { x0: 0, y0: -350, x1: 0, y1: -280, top: scene.palette[1], mid: scene.palette[2], bottom: scene.palette[3], alpha: 0.68, width: 4.4 });
  for (let i = -3; i <= 3; i += 1) porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(i * 44, -294); c.lineTo(i * 56, -182); }, scene, { width: 2.6, alpha: 0.44, highlight: false });
  porcelainFill(ctx, (c) => { c.beginPath(); c.ellipse(0, -36, 62, 16, 0, 0, TAU); }, scene, { color: scene.palette[3], bounds: [-64, -54, 128, 36], width: 3.4, highlight: false });
  porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(-218, -36); c.lineTo(-220, 12); c.moveTo(218, -36); c.lineTo(220, 12); }, scene, { width: 5, alpha: 0.72, highlight: false });
}

function drawTeaBowl(ctx, el, scene) {
  const bowl = (c) => {
    c.beginPath();
    c.moveTo(-224, -150);
    c.bezierCurveTo(-198, -38, -128, 26, 0, 34);
    c.bezierCurveTo(128, 26, 198, -38, 224, -150);
    c.closePath();
  };
  porcelainGradient(ctx, bowl, scene, { x0: 0, y0: -150, x1: 0, y1: 34, top: scene.palette[3], mid: scene.palette[4], bottom: scene.palette[2], alpha: 0.84, width: 5 });
  porcelainFill(ctx, (c) => { c.beginPath(); c.ellipse(0, -150, 224, 52, 0, 0, TAU); }, scene, { color: scene.palette[4], bounds: [-224, -202, 448, 104], width: 5 });
  porcelainFill(ctx, (c) => { c.beginPath(); c.ellipse(0, -148, 184, 36, 0, 0, TAU); }, scene, { color: scene.palette[1], bounds: [-184, -184, 368, 72], width: 4, highlight: false });
  porcelainLine(ctx, (c) => { c.beginPath(); c.ellipse(0, -148, 144, 25, 0, 0, TAU); c.ellipse(0, -148, 88, 14, 0, 0, TAU); }, scene, { width: 3.2, alpha: 0.54, highlight: false });
  for (let i = 0; i < 9; i += 1) {
    const x = -180 + i * 45;
    const y = -112 + Math.abs(i - 4) * 4;
    porcelainLine(ctx, (c) => { c.beginPath(); c.arc(x, y, 18, 0.2, 2.9); }, scene, { width: 3.2, alpha: 0.64, highlight: false });
  }
  for (let i = 0; i < 3; i += 1) porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(-150 + i * 28, -100 + i * 26); c.quadraticCurveTo(-30 + i * 24, -70 + i * 26, 160 - i * 30, -104 + i * 24); }, scene, { width: 3, alpha: 0.46, highlight: false });
  porcelainFill(ctx, (c) => { c.beginPath(); c.ellipse(0, 34, 86, 15, 0, 0, TAU); }, scene, { color: scene.palette[3], bounds: [-90, 18, 180, 34], width: 3.6, highlight: false });
  for (let i = 0; i < 4; i += 1) porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(-110 + i * 58, -214); c.bezierCurveTo(-90 + i * 58, -268, -140 + i * 58, -296, -100 + i * 58, -336); }, scene, { width: 4, alpha: 0.28 + i * 0.04, highlight: false });
}

function drawTeapot(ctx, el, scene) {
  porcelainGradient(ctx, (c) => { c.beginPath(); c.ellipse(0, -140, 154, 128, 0, 0, TAU); }, scene, { x0: -150, x1: 150, y0: -268, y1: -12, top: scene.palette[4], mid: scene.palette[3], bottom: scene.palette[2], alpha: 0.82, width: 5 });
  porcelainRibbon(ctx, (c) => { c.beginPath(); c.moveTo(130, -156); c.bezierCurveTo(210, -172, 236, -128, 250, -72); }, scene, { width: 26, fill: scene.palette[4] });
  porcelainRibbon(ctx, (c) => { c.beginPath(); c.moveTo(-130, -164); c.bezierCurveTo(-238, -212, -256, -98, -162, -72); }, scene, { width: 22, fill: scene.palette[4] });
  porcelainFill(ctx, (c) => { c.beginPath(); c.ellipse(0, -264, 96, 24, 0, 0, TAU); }, scene, { color: scene.palette[4], bounds: [-98, -290, 196, 52], width: 4.4 });
  porcelainFill(ctx, (c) => { c.beginPath(); c.ellipse(0, -294, 24, 16, 0, 0, TAU); }, scene, { color: scene.palette[2], bounds: [-26, -312, 52, 36], width: 3.6 });
  for (let i = 0; i < 5; i += 1) porcelainLine(ctx, (c) => { c.beginPath(); c.arc(-110 + i * 55, -138 + (i % 2) * 12, 28, 0.2, 3.1); }, scene, { width: 3.2, alpha: 0.6, highlight: false });
  porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(-112, -96); c.quadraticCurveTo(0, -62, 112, -96); }, scene, { width: 4, alpha: 0.58, highlight: false });
  for (let i = 0; i < 3; i += 1) porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(214 + i * 12, -142); c.bezierCurveTo(238 + i * 10, -192, 198 + i * 8, -216, 228 + i * 8, -252); }, scene, { width: 4, alpha: 0.34, highlight: false });
}

function drawBamboo(ctx, el, scene) {
  const stalks = [[-88, -380, 0.04], [-12, -420, 0], [68, -356, -0.05]];
  stalks.forEach(([x, top, lean], index) => {
    porcelainRibbon(ctx, (c) => { c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + lean * 170, top * 0.5, x + lean * 360, top); }, scene, { width: 16, fill: index % 2 ? scene.palette[4] : scene.palette[3] });
    for (let y = -66; y > top + 22; y -= 66) {
      const sx = x + lean * (Math.abs(y) * 0.86);
      porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(sx - 11, y); c.lineTo(sx + 11, y); }, scene, { width: 3.6, alpha: 0.72, highlight: false });
    }
  });
  const leaves = [[-24, -326, -0.62], [36, -360, 0.5], [-16, -236, -0.82], [76, -278, 0.76], [98, -222, -0.25], [-78, -188, 0.68], [20, -142, -0.35]];
  leaves.forEach(([x, y, rot], index) => {
    porcelainFill(ctx, (c) => { c.beginPath(); c.ellipse(x, y, 43, 12, rot, 0, TAU); }, scene, { color: index % 2 ? scene.palette[3] : scene.palette[4], bounds: [x - 46, y - 24, 92, 48], width: 3.2 });
  });
}

function drawKoi(ctx, el, scene) {
  porcelainFill(ctx, (c) => { c.beginPath(); c.moveTo(-108, 0); c.bezierCurveTo(-44, -56, 54, -46, 96, 0); c.bezierCurveTo(54, 46, -44, 56, -108, 0); c.closePath(); }, scene, { color: scene.palette[4], bounds: [-110, -58, 210, 116], width: 4.2 });
  porcelainFill(ctx, (c) => { c.beginPath(); c.moveTo(-102, 0); c.lineTo(-190, -58); c.quadraticCurveTo(-154, -4, -192, 54); c.closePath(); }, scene, { color: scene.palette[3], bounds: [-194, -60, 94, 116], width: 3.8 });
  porcelainFill(ctx, (c) => { c.beginPath(); c.moveTo(20, -28); c.quadraticCurveTo(50, -92, 108, -66); c.quadraticCurveTo(74, -26, 52, -4); c.closePath(); c.moveTo(4, 30); c.quadraticCurveTo(24, 92, 84, 72); c.quadraticCurveTo(52, 34, 38, 10); c.closePath(); }, scene, { color: scene.palette[3], bounds: [-6, -94, 118, 170], width: 3.4 });
  for (let i = 0; i < 5; i += 1) porcelainLine(ctx, (c) => { c.beginPath(); c.arc(-34 + i * 22, 0, 20, -0.9, 0.9); }, scene, { width: 2.8, alpha: 0.58, highlight: false });
  dot(ctx, 72, -8, 8, scene.palette[0], 0.86);
  dot(ctx, 74, -10, 2.2, scene.palette[4], 0.9);
  porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(72, 12); c.quadraticCurveTo(92, 18, 98, 4); }, scene, { width: 2.6, alpha: 0.7, highlight: false });
  [[-176, -72, 8], [-148, -54, 5], [-126, -92, 4]].forEach(([x, y, r]) => dot(ctx, x, y, r, scene.palette[2], 0.45));
}

function drawLantern(ctx, el, scene) {
  porcelainRibbon(ctx, (c) => { c.beginPath(); c.moveTo(-64, 0); c.quadraticCurveTo(-20, -24, 34, -4); }, scene, { width: 8, fill: scene.palette[2] });
  porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(34, -4); c.lineTo(34, 42); }, scene, { width: 3.4, alpha: 0.68, highlight: false });
  porcelainFill(ctx, (c) => { c.beginPath(); c.ellipse(34, 94, 44, 54, 0, 0, TAU); }, scene, { color: scene.palette[4], bounds: [-12, 38, 92, 112], width: 4.4 });
  porcelainFill(ctx, (c) => { c.beginPath(); c.roundRect(14, 38, 40, 14, 4); c.roundRect(14, 138, 40, 14, 4); }, scene, { color: scene.palette[1], bounds: [14, 38, 40, 114], width: 3.4, highlight: false });
  for (let i = -1; i <= 1; i += 1) porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(34 + i * 18, 54); c.quadraticCurveTo(34 + i * 30, 94, 34 + i * 18, 134); }, scene, { width: 3, alpha: 0.56, highlight: false });
  porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(34, 152); c.lineTo(22, 192); c.moveTo(34, 152); c.lineTo(38, 198); c.moveTo(34, 152); c.lineTo(50, 194); }, scene, { width: 3.4, alpha: 0.66, highlight: false });
  dot(ctx, 34, 94, 7, scene.palette[1], 0.72);
}

function drawChrysanthemum(ctx, el, scene) {
  const flower = (cx, cy, scale, petals) => {
    for (let ring = 0; ring < 3; ring += 1) {
      const count = petals - ring * 3;
      const length = 46 - ring * 9;
      for (let i = 0; i < count; i += 1) {
        const angle = (i / count) * TAU + ring * 0.17;
        ctx.save();
        ctx.translate(cx + Math.cos(angle) * (12 + ring * 9) * scale, cy + Math.sin(angle) * (12 + ring * 9) * scale);
        ctx.rotate(angle + Math.PI / 2);
        ctx.beginPath();
        ctx.ellipse(0, -length * 0.3 * scale, (9 - ring * 1.8) * scale, length * 0.5 * scale, 0, 0, TAU);
        ctx.fillStyle = scene.palette[4];
        ctx.globalAlpha = 0.94;
        ctx.fill();
        ctx.strokeStyle = scene.palette[0];
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.restore();
      }
    }
    dot(ctx, cx, cy, 13 * scale, scene.palette[1], 0.86);
    for (let i = 0; i < 8; i += 1) dot(ctx, cx + Math.cos(i * TAU / 8) * 6 * scale, cy + Math.sin(i * TAU / 8) * 6 * scale, 1.7, scene.palette[4], 0.8);
  };
  flower(0, 0, 1.0, 18);
  flower(128, 64, 0.72, 15);
  flower(-122, 74, 0.66, 15);
  porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(-120, 120); c.quadraticCurveTo(-80, 180, -92, 228); c.moveTo(96, 116); c.quadraticCurveTo(70, 188, 86, 236); }, scene, { width: 5, alpha: 0.72, highlight: false });
  [[-150, 152, -0.7], [138, 166, 0.65], [-56, 208, 0.5], [64, 202, -0.55]].forEach(([x, y, rot]) => porcelainFill(ctx, (c) => { c.beginPath(); c.ellipse(x, y, 38, 13, rot, 0, TAU); }, scene, { color: scene.palette[3], bounds: [x - 40, y - 24, 80, 48], width: 2.8 }));
}

function drawFan(ctx, el, scene) {
  const fanShape = (c) => {
    c.beginPath();
    c.moveTo(0, 70);
    c.arc(0, 70, 214, Math.PI * 1.18, Math.PI * 1.82);
    c.closePath();
  };
  porcelainGradient(ctx, fanShape, scene, { x0: -200, x1: 200, y0: -140, y1: 70, top: scene.palette[4], mid: scene.palette[3], bottom: scene.palette[2], alpha: 0.8, width: 4.6 });
  for (let i = 0; i <= 8; i += 1) {
    const angle = Math.PI * 1.18 + (i / 8) * Math.PI * 0.64;
    porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(0, 70); c.lineTo(Math.cos(angle) * 210, 70 + Math.sin(angle) * 210); }, scene, { width: 3.4, alpha: 0.68, highlight: false });
  }
  porcelainLine(ctx, (c) => { c.beginPath(); c.arc(0, 70, 196, Math.PI * 1.2, Math.PI * 1.8); }, scene, { width: 4, alpha: 0.72, highlight: false });
  porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(-128, -20); c.bezierCurveTo(-62, -56, -26, -4, 24, -42); c.bezierCurveTo(66, -72, 98, -22, 138, -50); c.moveTo(-86, 16); c.bezierCurveTo(-26, -12, 16, 32, 66, 4); }, scene, { width: 3.2, alpha: 0.54, highlight: false });
  dot(ctx, 0, 70, 12, scene.palette[1], 0.86);
  porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(0, 82); c.lineTo(0, 126); }, scene, { width: 5, alpha: 0.7, highlight: false });
}

function drawFigure(ctx, el, scene) {
  const variant = el.variant % 3;
  porcelainFill(ctx, (c) => { c.beginPath(); c.moveTo(-46, -14); c.lineTo(46, -14); c.lineTo(74, -176); c.lineTo(0, -212); c.lineTo(-74, -176); c.closePath(); }, scene, { color: scene.palette[4], bounds: [-76, -214, 152, 204], width: 4.4 });
  porcelainFill(ctx, (c) => { c.beginPath(); c.roundRect(-76, -184, 152, 30, 6); }, scene, { color: scene.palette[1], bounds: [-76, -184, 152, 30], width: 3.4, highlight: false });
  porcelainFill(ctx, (c) => { c.beginPath(); c.arc(0, -248, 36, 0, TAU); }, scene, { color: scene.palette[4], bounds: [-38, -286, 76, 76], width: 4 });
  porcelainFill(ctx, (c) => { c.beginPath(); c.arc(0, -266, 40, Math.PI, TAU); c.closePath(); }, scene, { color: scene.palette[0], bounds: [-42, -306, 84, 44], width: 3.6, highlight: false });
  dot(ctx, -12, -248, 3.2, scene.palette[0], 0.9);
  dot(ctx, 12, -248, 3.2, scene.palette[0], 0.9);
  porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(0, -238); c.quadraticCurveTo(-6, -230, 0, -226); }, scene, { width: 2.4, alpha: 0.72, highlight: false });
  porcelainRibbon(ctx, (c) => { c.beginPath(); c.moveTo(-62, -168); c.bezierCurveTo(-112, -140, -112, -90, -82, -66); }, scene, { width: 22, fill: scene.palette[4] });
  porcelainRibbon(ctx, (c) => { c.beginPath(); c.moveTo(62, -168); c.bezierCurveTo(112, -144, 118, -104, 92, -76); }, scene, { width: 22, fill: scene.palette[4] });
  for (let i = 0; i < 3; i += 1) porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(-44 + i * 28, -120 - i * 22); c.lineTo(20 + i * 22, -102 - i * 22); }, scene, { width: 3, alpha: 0.46, highlight: false });
  if (variant === 0) porcelainFill(ctx, (c) => { c.beginPath(); c.arc(-96, -74, 30, 0, TAU); }, scene, { color: scene.palette[4], bounds: [-128, -106, 64, 64], width: 3.4 });
  else if (variant === 1) porcelainFill(ctx, (c) => { c.beginPath(); c.moveTo(-98, -92); c.lineTo(-32, -118); c.lineTo(-72, -64); c.closePath(); }, scene, { color: scene.palette[3], bounds: [-100, -120, 70, 60], width: 3, highlight: false });
  else porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(92, -76); c.lineTo(118, -20); }, scene, { width: 4, alpha: 0.68, highlight: false });
  porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(-28, -12); c.lineTo(-34, 14); c.moveTo(28, -12); c.lineTo(34, 14); }, scene, { width: 8, alpha: 0.82, highlight: false });
}

function drawElement(ctx, el, scene) {
  const draw = {
    sun: drawSun, cloud: drawCloud, mountain: drawMountain, fuji: drawFuji, pine: drawPine, sakura: drawSakura,
    crane: drawCrane, torii: drawTorii, pagoda: drawPagoda, bridge: drawBridge, boat: drawBoat, skyline: drawSkyline,
    train: drawTrain, teahouse: drawTeahouse, 'tea-bowl': drawTeaBowl, teapot: drawTeapot, bamboo: drawBamboo,
    koi: drawKoi, lantern: drawLantern, chrysanthemum: drawChrysanthemum, fan: drawFan, figure: drawFigure
  }[el.type] || drawCloud;
  ctx.save();
  ctx.translate(el.x, el.y);
  ctx.scale(el.flip ? -el.scale : el.scale, el.scale);
  draw(ctx, el, scene);
  ctx.restore();
}

function borderPattern(ctx, scene, pattern, x, y, index, horizontal = true) {
  const unit = 32;
  ctx.save();
  ctx.translate(x, y);
  if (!horizontal) ctx.rotate(Math.PI / 2);
  ctx.strokeStyle = scene.palette[0];
  ctx.fillStyle = scene.palette[4];
  ctx.lineWidth = 3.2;
  ctx.globalAlpha = 0.82;
  if (pattern === 'wave') {
    for (let ring = 0; ring < 3; ring += 1) {
      ctx.beginPath();
      ctx.arc(0, 0, unit - ring * 8, Math.PI, TAU);
      ctx.fillStyle = ring % 2 ? scene.palette[3] : scene.palette[4];
      ctx.fill();
      ctx.stroke();
    }
  } else if (pattern === 'lotus') {
    ctx.beginPath();
    ctx.moveTo(-unit, 16);
    ctx.quadraticCurveTo(-unit * 0.9, -24, 0, -36);
    ctx.quadraticCurveTo(unit * 0.9, -24, unit, 16);
    ctx.quadraticCurveTo(0, 28, -unit, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-unit * 0.45, 12);
    ctx.quadraticCurveTo(0, -28, unit * 0.45, 12);
    ctx.stroke();
  } else if (pattern === 'cloud') {
    ctx.beginPath();
    ctx.arc(-18, 0, 18, Math.PI * 0.45, Math.PI * 1.9);
    ctx.arc(12, -4, 21, Math.PI * 0.85, Math.PI * 2.35);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-30, 18);
    ctx.quadraticCurveTo(0, 10, 32, 18);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-28, -18); ctx.lineTo(28, -18); ctx.lineTo(28, 18);
    ctx.lineTo(-12, 18); ctx.lineTo(-12, -2); ctx.lineTo(12, -2);
    ctx.stroke();
  }
  if (index % 4 === 0) {
    ctx.fillStyle = scene.palette[1];
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawBorder(ctx, scene) {
  const p = scene.palette;
  const pattern = scene.borderType;
  ctx.save();
  ctx.fillStyle = p[4];
  ctx.fillRect(0, 0, WIDTH, 44);
  ctx.fillRect(0, HEIGHT - 44, WIDTH, 44);
  ctx.fillRect(0, 0, 44, HEIGHT);
  ctx.fillRect(WIDTH - 44, 0, 44, HEIGHT);

  ctx.fillStyle = p[3];
  ctx.globalAlpha = 0.46;
  ctx.fillRect(54, 54, WIDTH - 108, 48);
  ctx.fillRect(54, HEIGHT - 102, WIDTH - 108, 48);
  ctx.fillRect(54, 102, 38, HEIGHT - 204);
  ctx.fillRect(WIDTH - 92, 102, 38, HEIGHT - 204);
  ctx.restore();

  for (let i = 0; i < 2; i += 1) {
    ctx.save();
    ctx.strokeStyle = p[0];
    ctx.globalAlpha = i ? 0.56 : 0.86;
    ctx.lineWidth = i ? 2.2 : 5;
    ctx.strokeRect(24 + i * 15, 24 + i * 15, WIDTH - 48 - i * 30, HEIGHT - 48 - i * 30);
    ctx.restore();
  }

  let index = 0;
  for (let x = 96; x <= WIDTH - 96; x += 76) {
    borderPattern(ctx, scene, pattern, x, 78, index++, true);
    borderPattern(ctx, scene, pattern, x, HEIGHT - 78, index++, true);
  }
  for (let y = 150; y <= HEIGHT - 150; y += 76) {
    borderPattern(ctx, scene, pattern, 73, y, index++, false);
    borderPattern(ctx, scene, pattern, WIDTH - 73, y, index++, false);
  }

  const corners = [[82, 82], [WIDTH - 82, 82], [WIDTH - 82, HEIGHT - 82], [82, HEIGHT - 82]];
  corners.forEach(([cx, cy]) => {
    porcelainFill(ctx, (c) => { c.beginPath(); c.arc(cx, cy, 34, 0, TAU); }, scene, { color: p[3], bounds: [cx - 36, cy - 36, 72, 72], width: 4 });
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * TAU;
      porcelainFill(ctx, (c) => { c.beginPath(); c.ellipse(cx + Math.cos(angle) * 18, cy + Math.sin(angle) * 18, 6, 13, angle + Math.PI / 2, 0, TAU); }, scene, { color: p[4], bounds: [cx - 34, cy - 34, 68, 68], width: 2.4, highlight: false });
    }
    dot(ctx, cx, cy, 7, p[1], 0.86);
  });

  porcelainLine(ctx, (c) => { c.beginPath(); c.moveTo(96, 106); c.lineTo(WIDTH - 96, 106); c.moveTo(96, HEIGHT - 106); c.lineTo(WIDTH - 96, HEIGHT - 106); }, scene, { width: 2.6, alpha: 0.66, highlight: false });
}

function paintPorcelainBase(ctx, scene) {
  ctx.fillStyle = scene.palette[4];
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const glaze = ctx.createRadialGradient(960, 500, 100, 960, 540, 1180);
  glaze.addColorStop(0, 'rgba(255,255,255,0.62)');
  glaze.addColorStop(0.58, 'rgba(231,242,246,0.24)');
  glaze.addColorStop(1, 'rgba(126,160,194,0.26)');
  ctx.fillStyle = glaze;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const rng = createRng(hashString(`porcelain-base:${scene.seed}`));
  for (let i = 0; i < 460; i += 1) {
    const x = rng.next() * WIDTH, y = rng.next() * HEIGHT;
    const radius = 0.5 + rng.next() * 2.1;
    ctx.fillStyle = rng.chance(0.55) ? scene.palette[2] : scene.palette[4];
    ctx.globalAlpha = 0.06 + rng.next() * 0.09;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 5; i += 1) {
    const x = 320 + i * 330, y = 260 + (i % 2) * 420;
    const pool = ctx.createRadialGradient(x, y, 0, x, y, 220);
    pool.addColorStop(0, scene.palette[3]);
    pool.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = pool;
    ctx.fillRect(x - 230, y - 230, 460, 460);
  }
  ctx.globalAlpha = 1;
}

function paintPorcelainScene(ctx, scene) {
  paintPorcelainBase(ctx, scene);
  drawWaveField(ctx, scene);
  scene.elements.forEach((element) => drawElement(ctx, element, scene));
  drawBorder(ctx, scene);

  const rng = createRng(hashString(`porcelain-specks:${scene.seed}`));
  for (let i = 0; i < 28; i += 1) {
    const x = 84 + rng.next() * (WIDTH - 168);
    const y = 84 + rng.next() * (HEIGHT - 168);
    ctx.save();
    ctx.globalAlpha = 0.12 + rng.next() * 0.18;
    ctx.fillStyle = scene.palette[1];
    ctx.beginPath();
    ctx.arc(x, y, 1.2 + rng.next() * 2.4, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

export function getPorcelainLayer(scene) {
  let layer = porcelainCache.get(scene);
  if (!layer) {
    layer = createSurface(WIDTH, HEIGHT);
    paintPorcelainScene(layer.getContext('2d'), scene);
    porcelainCache.set(scene, layer);
  }
  return layer;
}

export function drawPorcelainScene(ctx, scene, frame = {}) {
  const time = frame.time || 0;
  const intro = frame.intro ?? 1;
  const reducedMotion = Boolean(frame.reducedMotion);
  const layer = getPorcelainLayer(scene);

  ctx.fillStyle = scene.palette[4];
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const motion = reducedMotion ? 0 : 1;
  const driftX = Math.sin(time * 0.17 + 0.5) * 3.4 * motion;
  const driftY = Math.cos(time * 0.14) * 2 * motion;
  const scale = 1.01 + Math.sin(time * 0.2) * 0.002 * motion + (1 - intro) * 0.022;

  ctx.save();
  ctx.globalAlpha = intro;
  ctx.translate(WIDTH / 2 + driftX, HEIGHT / 2 + driftY);
  ctx.scale(scale, scale);
  ctx.translate(-WIDTH / 2, -HEIGHT / 2);
  ctx.drawImage(layer, 0, 0);
  ctx.restore();

  if (!reducedMotion) {
    const shift = Math.sin(time * 0.16) * 180;
    const sheen = ctx.createLinearGradient(-200 + shift, 0, 700 + shift, HEIGHT);
    sheen.addColorStop(0, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.48, `rgba(255,255,255,${0.05 + 0.018 * Math.sin(time * 0.4)})`);
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }
}

export { WIDTH, HEIGHT };
