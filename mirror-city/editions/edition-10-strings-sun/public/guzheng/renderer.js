import { createRng, hashString } from '../../../../shared/deterministic.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const TAU = Math.PI * 2;
const INK = '#26363a';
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

function drawBackground(ctx, scene) {
  const p = scene.palette;
  const bg = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  bg.addColorStop(0, '#f5f0e3');
  bg.addColorStop(0.55, '#ebe7d8');
  bg.addColorStop(1, '#c8d6cd');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const glow = ctx.createRadialGradient(960, 390, 40, 960, 470, 940);
  glow.addColorStop(0, 'rgba(255,249,228,0.9)');
  glow.addColorStop(0.55, 'rgba(213,225,211,0.32)');
  glow.addColorStop(1, 'rgba(74,108,105,0.08)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Soft ink washes in the far sky.
  const wash = createRng(hashString(`guzheng-wash:${scene.seed}`));
  for (let i = 0; i < 14; i += 1) {
    const x = wash.next() * WIDTH, y = 120 + wash.next() * 460, r = 140 + wash.next() * 280;
    const g = ctx.createRadialGradient(x, y, 10, x, y, r);
    g.addColorStop(0, i % 2 ? 'rgba(35,80,89,0.05)' : 'rgba(127,158,144,0.08)');
    g.addColorStop(1, 'rgba(35,80,89,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Paper fibers.
  const rng = createRng(1010);
  for (let i = 0; i < 85; i += 1) {
    const x = rng.next() * WIDTH, y = rng.next() * HEIGHT, len = 18 + rng.next() * 86;
    strokeLine(ctx, (c) => {
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + len * 0.5, y + rng.int(-8, 8), x + len, y + rng.int(-3, 3));
    }, i % 3 ? 'rgba(83,103,94,0.045)' : 'rgba(255,255,255,0.16)', 1.5, 0.8);
  }

  // Distant ink hills at the horizon.
  const far = ctx.createLinearGradient(0, 470, 0, 790);
  far.addColorStop(0, 'rgba(47,91,96,0.18)');
  far.addColorStop(1, 'rgba(47,91,96,0.03)');
  ctx.fillStyle = far;
  ctx.beginPath();
  ctx.moveTo(0, 612);
  ctx.bezierCurveTo(240, 492, 430, 570, 610, 510);
  ctx.bezierCurveTo(800, 447, 980, 576, 1160, 515);
  ctx.bezierCurveTo(1390, 438, 1620, 568, 1920, 488);
  ctx.lineTo(1920, 810); ctx.lineTo(0, 810); ctx.closePath();
  ctx.fill();
}

function drawSun(ctx, el, scene) {
  const p = scene.palette;
  const r = 98;
  const halo = ctx.createRadialGradient(0, 0, 16, 0, 0, 230);
  halo.addColorStop(0, 'rgba(255,231,171,0.7)');
  halo.addColorStop(0.55, 'rgba(214,162,88,0.15)');
  halo.addColorStop(1, 'rgba(214,162,88,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(0, 0, 230, 0, TAU); ctx.fill();
  fillShape(ctx, (c) => { c.beginPath(); c.arc(0, 0, r, 0, TAU); }, '#d7a466', { stroke: p[4], lineWidth: 6, alpha: 0.88 });
  fillShape(ctx, (c) => { c.beginPath(); c.arc(-14, -12, r - 19, 0, TAU); }, '#f1cf90', { outline: false, alpha: 0.72 });
  strokeLine(ctx, (c) => { c.beginPath(); c.arc(0, 0, r + 17, 0.4, 5.7); }, p[4], 3.5, 0.48);
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * TAU + (el.variant % 3) * 0.2;
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(Math.cos(a) * (r + 30), Math.sin(a) * (r + 30)); c.lineTo(Math.cos(a) * (r + 52), Math.sin(a) * (r + 52)); }, p[4], 4, 0.44);
  }
}

function drawRiver(ctx, el, scene) {
  const p = scene.palette;
  const river = (c) => {
    c.beginPath();
    c.moveTo(920, 534);
    c.bezierCurveTo(850, 662, 660, 768, 410, 846);
    c.bezierCurveTo(250, 900, 130, 988, 60, 1080);
    c.lineTo(1860, 1080);
    c.bezierCurveTo(1760, 980, 1580, 898, 1410, 842);
    c.bezierCurveTo(1180, 766, 1040, 660, 990, 534);
    c.closePath();
  };
  const grad = ctx.createLinearGradient(0, 540, 0, 1080);
  grad.addColorStop(0, 'rgba(224,234,226,0.62)');
  grad.addColorStop(0.48, 'rgba(163,196,188,0.62)');
  grad.addColorStop(1, 'rgba(83,132,134,0.58)');
  fillShape(ctx, river, grad, { outline: false, alpha: 0.94 });
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(920, 534); c.bezierCurveTo(850, 662, 660, 768, 410, 846); c.bezierCurveTo(250, 900, 130, 988, 60, 1080); }, p[0], 4.5, 0.54);
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(990, 534); c.bezierCurveTo(1040, 660, 1180, 766, 1410, 842); c.bezierCurveTo(1580, 898, 1760, 980, 1860, 1080); }, p[0], 4.5, 0.54);
  for (let i = 0; i < 9; i += 1) {
    const y = 650 + i * 48;
    const half = 80 + i * 62;
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(960 - half, y); c.bezierCurveTo(960 - half * 0.4, y - 18, 960 + half * 0.4, y + 18, 960 + half, y - 4); }, i % 2 ? p[3] : p[1], 4.2, 0.22 + i * 0.018);
  }
}

function drawMountain(ctx, el, scene) {
  const p = scene.palette;
  const variant = el.variant % 3;
  const shape = (c) => {
    c.beginPath();
    if (variant === 0) {
      c.moveTo(-330, 110);
      c.bezierCurveTo(-250, 22, -198, -68, -150, -122);
      c.lineTo(-88, -188);
      c.quadraticCurveTo(-46, -236, 4, -160);
      c.quadraticCurveTo(46, -108, 82, -132);
      c.quadraticCurveTo(128, -172, 178, -92);
      c.quadraticCurveTo(238, -14, 340, 110);
      c.closePath();
    } else if (variant === 1) {
      c.moveTo(-340, 110);
      c.quadraticCurveTo(-240, 14, -190, -54);
      c.lineTo(-118, -158);
      c.quadraticCurveTo(-72, -224, -24, -152);
      c.quadraticCurveTo(24, -82, 78, -128);
      c.quadraticCurveTo(138, -184, 196, -88);
      c.quadraticCurveTo(256, -16, 342, 110);
      c.closePath();
    } else {
      c.moveTo(-310, 110);
      c.quadraticCurveTo(-240, 34, -186, -42);
      c.quadraticCurveTo(-122, -144, -68, -182);
      c.quadraticCurveTo(-20, -214, 20, -152);
      c.quadraticCurveTo(76, -74, 120, -112);
      c.quadraticCurveTo(178, -160, 232, -58);
      c.quadraticCurveTo(272, 8, 328, 110);
      c.closePath();
    }
  };
  const colors = [p[1], p[0], p[5]];
  const fill = colors[(el.tone + el.variant) % 3];
  fillShape(ctx, shape, fill, { stroke: p[5], lineWidth: 6, alpha: 0.56 + (el.layer === 1 ? 0.14 : 0.02) });
  // Dry-brush ridge strokes.
  ctx.save();
  shape(ctx);
  ctx.clip();
  const rng = createRng(hashString(`guzheng-mountain:${scene.seed}:${el.id}`));
  for (let i = 0; i < 16; i += 1) {
    const x = -260 + rng.next() * 520;
    const y = -180 + rng.next() * 230;
    const len = 24 + rng.next() * 74;
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + len * 0.45, y + rng.int(-18, 18), x + len, y + len * 0.34); }, i % 3 ? 'rgba(241,234,215,0.22)' : 'rgba(27,49,52,0.28)', 3 + rng.next() * 4, 0.74);
  }
  ctx.restore();
  // Mist gathering at the mountain foot.
  const foot = ctx.createLinearGradient(0, 18, 0, 114);
  foot.addColorStop(0, 'rgba(244,241,230,0)');
  foot.addColorStop(1, 'rgba(244,241,230,0.62)');
  ctx.fillStyle = foot;
  ctx.beginPath(); ctx.ellipse(0, 88, 300, 62, 0, 0, TAU); ctx.fill();
  // Small distant pines / brush dots.
  for (let i = -3; i <= 3; i += 1) {
    dot(ctx, i * 56 + (el.tone * 7), 36 + (i % 2) * 28, 6 + (i % 3), p[0], 0.34);
  }
}

function drawWaterfall(ctx, el, scene) {
  const p = scene.palette;
  const fall = (c, offset, width, alpha) => {
    c.beginPath();
    c.moveTo(-28 + offset, -150);
    c.bezierCurveTo(-40 + offset, -30, -20 + offset, 118, -48 + offset, 286);
    c.lineTo(34 + offset, 286);
    c.bezierCurveTo(20 + offset, 128, 42 + offset, -24, 30 + offset, -150);
    c.closePath();
  };
  fillShape(ctx, (c) => fall(c, 0, 70, 1), 'rgba(229,241,237,0.84)', { stroke: p[0], lineWidth: 4.5, alpha: 0.86 });
  for (let i = -2; i <= 2; i += 1) {
    strokeLine(ctx, (c) => {
      c.beginPath();
      c.moveTo(i * 13, -132);
      c.bezierCurveTo(i * 18, -18, i * 7, 138, i * 17, 274);
    }, i % 2 ? p[3] : p[4], 4.5, 0.62);
  }
  // Splash and mist at the foot.
  for (let i = -3; i <= 3; i += 1) {
    dot(ctx, i * 20 + (el.variant * 5), 280 + (i % 2) * 12, 8 + (i % 3) * 3, p[3], 0.56);
  }
  const mist = ctx.createRadialGradient(0, 286, 12, 0, 286, 150);
  mist.addColorStop(0, 'rgba(248,247,238,0.68)');
  mist.addColorStop(1, 'rgba(248,247,238,0)');
  ctx.fillStyle = mist;
  ctx.beginPath(); ctx.ellipse(0, 286, 150, 58, 0, 0, TAU); ctx.fill();
}

function drawPyramid(ctx, el, scene) {
  const p = scene.palette;
  const w = el.variant % 2 ? 190 : 230;
  const h = el.variant % 2 ? 250 : 300;
  const pyramid = (c) => { c.beginPath(); c.moveTo(-w, 54); c.lineTo(0, 54 - h); c.lineTo(w, 54); c.closePath(); };
  fillShape(ctx, pyramid, '#d1ba8d', { stroke: p[5], lineWidth: 6, alpha: 0.92 });
  ctx.save();
  pyramid(ctx);
  ctx.clip();
  ctx.fillStyle = 'rgba(126,92,55,0.28)';
  ctx.beginPath(); ctx.moveTo(0, 54 - h); ctx.lineTo(w, 54); ctx.lineTo(18, 54); ctx.closePath(); ctx.fill();
  for (let i = 1; i < 8; i += 1) {
    const y = 54 - (h * i) / 8;
    const half = (w * i) / 8;
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-half, y); c.lineTo(half, y); }, 'rgba(61,58,44,0.3)', 3.2, 0.72);
  }
  for (let i = -3; i <= 3; i += 1) {
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(i * 28, 54); c.lineTo(i * w * 0.07, 54 - h); }, 'rgba(70,63,47,0.18)', 2.8, 0.7);
  }
  ctx.restore();
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(0, 54 - h); c.lineTo(0, 54); }, 'rgba(50,52,42,0.38)', 3.2, 0.7);
  // Mist at the base.
  ctx.fillStyle = 'rgba(242,239,226,0.52)';
  ctx.beginPath(); ctx.ellipse(0, 62, w + 46, 24, 0, 0, TAU); ctx.fill();
}

function drawPalm(ctx, el, scene) {
  const p = scene.palette;
  // Trunk.
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-10, 104); c.bezierCurveTo(-4, 38, 18, -18, 26, -72); }, p[5], 22, 0.92);
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-2, 92); c.bezierCurveTo(6, 24, 26, -28, 30, -72); }, p[2], 4, 0.3);
  for (let i = 0; i < 7; i += 1) {
    const y = 72 - i * 22;
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-12 + i * 2, y); c.lineTo(18 + i * 1.2, y - 5); }, p[2], 3.5, 0.62);
  }
  // Fronds.
  const fronds = [[-132, -104, -1], [132, -106, 1], [-102, -156, -1], [104, -154, 1], [-56, -184, -1], [58, -186, 1], [0, -108, 0]];
  fronds.forEach(([tx, ty, side], i) => {
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(26, -72); c.quadraticCurveTo(tx * 0.42, ty - 46, tx, ty); }, i % 2 ? p[0] : p[1], 9, 0.88);
    for (let k = 1; k <= 4; k += 1) {
      const t = k / 5;
      const x = 26 + (tx - 26) * t;
      const y = -72 + (ty + 72) * t - Math.sin(t * Math.PI) * 26;
      strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + side * 20 - 8, y + 24); }, p[0], 4, 0.68);
    }
  });
  dot(ctx, 24, -72, 11, p[4], 0.86);
}

function drawSailboat(ctx, el, scene) {
  const p = scene.palette;
  // Reflection.
  for (let i = 0; i < 3; i += 1) strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-128 + i * 14, 66 + i * 16); c.quadraticCurveTo(0, 84 + i * 16, 138 - i * 16, 62 + i * 16); }, p[0], 5, 0.2 - i * 0.04);
  // Hull.
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(-142, 30); c.quadraticCurveTo(0, 78, 146, 28); c.lineTo(112, 58); c.quadraticCurveTo(0, 88, -112, 58); c.closePath(); }, p[5], { stroke: p[5], lineWidth: 6 });
  // Mast and lateen sail.
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(0, 42); c.lineTo(8, -180); }, p[5], 9, 0.96);
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(8, -176); c.lineTo(140, -58); c.quadraticCurveTo(62, -20, 4, 24); c.closePath(); }, '#f2ead9', { stroke: p[0], lineWidth: 5, alpha: 0.92 });
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(8, -176); c.lineTo(-100, -46); c.quadraticCurveTo(-42, -8, 4, 24); c.closePath(); }, p[2], { stroke: p[0], lineWidth: 4, alpha: 0.66 });
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(8, -176); c.quadraticCurveTo(64, -72, 126, -52); }, p[0], 4, 0.72);
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(0, 42); c.lineTo(-92, 32); c.moveTo(8, -156); c.lineTo(-76, -48); }, p[0], 3.2, 0.6);
  dot(ctx, 10, -178, 7, p[4], 0.9);
}

function drawTemple(ctx, el, scene) {
  const p = scene.palette;
  // Central doorway and lintel.
  fillShape(ctx, (c) => { c.beginPath(); c.rect(-92, -122, 184, 34); }, p[2], { stroke: p[5], lineWidth: 6 });
  fillShape(ctx, (c) => { c.beginPath(); c.rect(-58, -88, 116, 190); }, p[0], { stroke: p[5], lineWidth: 5, alpha: 0.88 });
  // Tapered pylon towers.
  [-1, 1].forEach((side) => {
    const x = side * 102;
    fillShape(ctx, (c) => {
      c.beginPath();
      c.moveTo(x - 78, 102);
      c.lineTo(x - 54, -132);
      c.lineTo(x + 54, -132);
      c.lineTo(x + 78, 102);
      c.closePath();
    }, '#d0b88a', { stroke: p[5], lineWidth: 7 });
    fillShape(ctx, (c) => {
      c.beginPath();
      c.moveTo(x - 68, -132);
      c.lineTo(x + 68, -132);
      c.lineTo(x + 56, -164);
      c.lineTo(x - 56, -164);
      c.closePath();
    }, p[2], { stroke: p[5], lineWidth: 5 });
    for (let i = 0; i < 4; i += 1) {
      const yy = 62 - i * 48;
      strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(x - 52 + i * 2, yy); c.lineTo(x + 52 - i * 2, yy); }, 'rgba(68,62,46,0.34)', 4, 0.8);
    }
    // Abstract hieroglyph-like relief blocks, no readable inscription.
    for (let k = 0; k < 6; k += 1) {
      const gx = x - 34 + (k % 2) * 38;
      const gy = -98 + Math.floor(k / 2) * 50;
      fillShape(ctx, (c) => { c.beginPath(); c.roundRect(gx, gy, 18, 26, 4); }, k % 2 ? p[4] : p[0], { stroke: p[5], lineWidth: 2.8 });
      dot(ctx, gx + 9, gy + 13, 3, p[3], 0.72);
    }
  });
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-210, 104); c.lineTo(210, 104); }, p[5], 10, 0.92);
}

function drawMinaret(ctx, el, scene) {
  const p = scene.palette;
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(-46, 104); c.lineTo(-32, -120); c.lineTo(32, -120); c.lineTo(46, 104); c.closePath(); }, '#d2ba8d', { stroke: p[5], lineWidth: 6 });
  for (let i = 0; i < 3; i += 1) {
    const y = -2 - i * 48;
    fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-54, y, 108, 15, 7); }, p[0], { stroke: p[2], lineWidth: 4 });
    fillShape(ctx, (c) => { c.beginPath(); c.moveTo(-34, y - 1); c.lineTo(-20, y - 26); c.lineTo(0, y - 10); c.lineTo(20, y - 26); c.lineTo(34, y - 1); c.closePath(); }, p[2], { stroke: p[5], lineWidth: 3.5 });
  }
  fillShape(ctx, (c) => { c.beginPath(); c.ellipse(0, -144, 42, 32, 0, Math.PI, TAU); c.lineTo(42, -120); c.lineTo(-42, -120); c.closePath(); }, p[4], { stroke: p[5], lineWidth: 5 });
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(0, -176); c.lineTo(0, -222); }, p[2], 5, 0.9);
  dot(ctx, 0, -226, 8, p[2], 0.9);
  // Arched windows.
  for (let i = 0; i < 3; i += 1) {
    const y = 58 - i * 58;
    fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-10, y, 20, 28, 9); }, p[5], { outline: false, alpha: 0.76 });
  }
}

function drawBirds(ctx, el, scene) {
  const p = scene.palette;
  const birds = [[-90, 8, 1], [-36, -18, 0.8], [22, 14, 0.92], [76, -8, 0.74], [120, 24, 0.58]];
  birds.forEach(([x, y, s], i) => {
    const wing = 18 * s;
    strokeLine(ctx, (c) => {
      c.beginPath();
      c.moveTo(x - wing, y + 5 * s);
      c.quadraticCurveTo(x - wing * 0.42, y - 14 * s, x, y);
      c.quadraticCurveTo(x + wing * 0.42, y - 14 * s, x + wing, y + 5 * s);
    }, i % 2 ? p[0] : p[5], 4.5 * s, 0.72);
  });
}

function drawLotus(ctx, el, scene) {
  const p = scene.palette;
  // Lily pads.
  [[-64, 18, 52, 18, -0.1], [56, 28, 44, 16, 0.18], [0, -8, 36, 13, -0.2]].forEach(([x, y, rx, ry, rot], i) => {
    fillShape(ctx, (c) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); }, i % 2 ? p[1] : p[0], { stroke: p[5], lineWidth: 3.5, alpha: 0.82 });
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + rx * 0.72, y - ry * 0.28); }, p[4], 3, 0.74);
  });
  // Flower petals.
  const petals = [[0, -32, -0.18], [-24, -18, -0.58], [24, -18, 0.58], [-12, -48, -0.28], [12, -48, 0.28]];
  petals.forEach(([x, y, rot], i) => {
    fillShape(ctx, (c) => { c.beginPath(); c.ellipse(x, y, 13, 27, rot, 0, TAU); }, i % 2 ? '#f3d6c4' : '#e5b09e', { stroke: p[4], lineWidth: 3 });
  });
  dot(ctx, 0, -26, 7, p[2], 0.94);
}

function drawGuzheng(ctx, el, scene) {
  const p = scene.palette;
  // Stone / water platform.
  const platform = ctx.createLinearGradient(0, 44, 0, 112);
  platform.addColorStop(0, 'rgba(34,49,49,0.16)');
  platform.addColorStop(1, 'rgba(34,49,49,0)');
  ctx.fillStyle = platform;
  ctx.beginPath(); ctx.ellipse(0, 78, 368, 42, 0, 0, TAU); ctx.fill();

  // Lacquered soundboard.
  const body = (c) => {
    c.beginPath();
    c.moveTo(-326, -26);
    c.quadraticCurveTo(-304, -80, -230, -76);
    c.lineTo(238, -67);
    c.quadraticCurveTo(318, -62, 340, -18);
    c.quadraticCurveTo(342, 42, 292, 55);
    c.lineTo(-244, 60);
    c.quadraticCurveTo(-322, 56, -338, 14);
    c.closePath();
  };
  fillShape(ctx, body, p[1], { stroke: p[5], lineWidth: 9, alpha: 0.98 });
  ctx.save();
  body(ctx);
  ctx.clip();
  const sheen = ctx.createLinearGradient(0, -78, 0, 62);
  sheen.addColorStop(0, 'rgba(241,222,178,0.3)');
  sheen.addColorStop(0.42, 'rgba(83,123,111,0.05)');
  sheen.addColorStop(1, 'rgba(17,34,38,0.46)');
  ctx.fillStyle = sheen;
  ctx.fillRect(-350, -90, 710, 170);
  ctx.restore();

  // Gold end caps and sound hole.
  [-310, 310].forEach((x) => fillShape(ctx, (c) => { c.beginPath(); c.roundRect(x - 22, -68, 44, 122, 14); }, p[2], { stroke: p[5], lineWidth: 5 }));
  fillShape(ctx, (c) => { c.beginPath(); c.ellipse(-198, 0, 26, 18, 0, 0, TAU); }, p[5], { stroke: p[2], lineWidth: 4 });
  fillShape(ctx, (c) => { c.beginPath(); c.ellipse(214, 2, 22, 16, 0, 0, TAU); }, p[5], { stroke: p[2], lineWidth: 4 });

  // Decorative cloud inlay.
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-128, 38); c.bezierCurveTo(-72, 18, -32, 52, 22, 34); c.bezierCurveTo(72, 18, 110, 52, 160, 32); }, p[2], 4.5, 0.58);

  // 21 strings across the soundboard.
  for (let i = 0; i < 21; i += 1) {
    const y = -44 + i * 4.2;
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-280, y); c.lineTo(282, y - 1.2); }, i % 3 === 0 ? '#fff1c9' : 'rgba(243,228,194,0.82)', i % 4 === 0 ? 2.2 : 1.45, 0.86);
    // Movable bridges arranged along a diagonal, as on a guzheng.
    const bx = -146 + i * 14.6 + (i % 3) * 3.5;
    fillShape(ctx, (c) => {
      c.beginPath();
      c.moveTo(bx - 7, y + 5);
      c.lineTo(bx, y - 10);
      c.lineTo(bx + 8, y + 5);
      c.closePath();
    }, i % 2 ? p[2] : p[3], { stroke: p[5], lineWidth: 2.4, alpha: 0.96 });
  }

  // Small tuning pegs.
  for (let i = 0; i < 7; i += 1) {
    const y = -42 + i * 14;
    fillShape(ctx, (c) => { c.beginPath(); c.arc(-294, y, 5.5, 0, TAU); }, p[2], { stroke: p[5], lineWidth: 2.2 });
  }
}

function drawElement(ctx, el, scene) {
  const draw = {
    sun: drawSun, river: drawRiver, mountain: drawMountain, waterfall: drawWaterfall,
    pyramid: drawPyramid, palm: drawPalm, sailboat: drawSailboat, temple: drawTemple,
    minaret: drawMinaret, birds: drawBirds, lotus: drawLotus, guzheng: drawGuzheng
  }[el.type] || drawMountain;
  ctx.save();
  ctx.translate(el.x, el.y);
  ctx.rotate((el.rotation || 0) * Math.PI / 180);
  ctx.scale(el.flip ? -el.scale : el.scale, el.scale);
  draw(ctx, el, scene);
  ctx.restore();
}

function drawMistBands(ctx, scene, time, reducedMotion) {
  scene.mistBands.forEach((band, index) => {
    const motion = reducedMotion ? 0 : 1;
    const shift = Math.sin(time * band.speed + band.phase) * 90 * motion;
    const y = band.y + Math.cos(time * band.speed * 0.8 + band.phase) * 10 * motion;
    const path = (c) => {
      c.beginPath();
      c.moveTo(-120 + shift, y + 12);
      c.bezierCurveTo(320 + shift, y - band.amplitude, 760 + shift, y + band.amplitude, 1080 + shift, y);
      c.bezierCurveTo(1390 + shift, y - band.amplitude, 1710 + shift, y + band.amplitude * 0.7, 2040 + shift, y - 8);
      c.lineTo(2040 + shift, y + band.thickness);
      c.bezierCurveTo(1660 + shift, y + band.amplitude + band.thickness, 1340 + shift, y - band.amplitude * 0.4 + band.thickness, 980 + shift, y + band.thickness * 0.6);
      c.bezierCurveTo(600 + shift, y + band.amplitude + band.thickness, 280 + shift, y - band.amplitude * 0.6 + band.thickness, -120 + shift, y + band.thickness);
      c.closePath();
    };
    const grad = ctx.createLinearGradient(0, y - band.amplitude, 0, y + band.thickness + band.amplitude);
    grad.addColorStop(0, 'rgba(248,247,238,0)');
    grad.addColorStop(0.5, `rgba(248,247,238,${band.alpha})`);
    grad.addColorStop(1, 'rgba(248,247,238,0)');
    fillShape(ctx, path, grad, { outline: false, alpha: 0.88 });
  });
}

function paintGuzhengScene(ctx, scene) {
  drawBackground(ctx, scene);
  const back = scene.elements.filter((element) => element.layer <= 1);
  const front = scene.elements.filter((element) => element.layer >= 2);
  back.forEach((element) => drawElement(ctx, element, scene));
  drawMistBands(ctx, scene, 0, true);
  front.forEach((element) => drawElement(ctx, element, scene));

  // Foreground ink flecks and paper vignette.
  const rng = createRng(hashString(`guzheng-specks:${scene.seed}`));
  for (let i = 0; i < 34; i += 1) {
    dot(ctx, 70 + rng.next() * (WIDTH - 140), 100 + rng.next() * (HEIGHT - 200), 1.8 + rng.next() * 4, i % 3 ? scene.palette[0] : scene.palette[2], 0.18 + rng.next() * 0.24);
  }
  const vignette = ctx.createRadialGradient(960, 540, 430, 960, 540, 1180);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(28,49,48,0.38)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

export function getGuzhengLayer(scene) {
  let layer = sceneCache.get(scene);
  if (!layer) {
    layer = createSurface(WIDTH, HEIGHT);
    paintGuzhengScene(layer.getContext('2d'), scene);
    sceneCache.set(scene, layer);
  }
  return layer;
}

export function drawGuzhengScene(ctx, scene, frame = {}) {
  const time = frame.time || 0;
  const intro = frame.intro ?? 1;
  const reducedMotion = Boolean(frame.reducedMotion);
  const energy = clamp(frame.energy || 0, 0, 1);
  const layer = getGuzhengLayer(scene);

  ctx.fillStyle = '#1f3437';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const motion = reducedMotion ? 0 : 1;
  const driftX = Math.sin(time * 0.2 + 0.4) * 3.4 * motion;
  const driftY = Math.cos(time * 0.17) * 2.3 * motion;
  const scale = 1.008 + Math.sin(time * 0.26) * 0.0023 * motion + (1 - intro) * 0.024;

  ctx.save();
  ctx.globalAlpha = intro;
  ctx.translate(WIDTH / 2 + driftX, HEIGHT / 2 + driftY);
  ctx.scale(scale, scale);
  ctx.translate(-WIDTH / 2, -HEIGHT / 2);
  ctx.drawImage(layer, 0, 0);
  ctx.restore();

  // Dynamic mist bands.
  ctx.save();
  ctx.globalAlpha = intro;
  drawMistBands(ctx, scene, time, reducedMotion);
  ctx.restore();

  // Expanding water ripples.
  if (!reducedMotion) {
    scene.ripples.forEach((ripple, index) => {
      const radius = ripple.r + ((time * ripple.speed * 22 + index * 7) % 54);
      const alpha = ripple.alpha * (1 - ((radius - ripple.r) / 55));
      ctx.save();
      ctx.strokeStyle = scene.palette[3];
      ctx.globalAlpha = Math.max(0, alpha) * intro;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(ripple.x, ripple.y, radius, radius * 0.34, 0, 0, TAU);
      ctx.stroke();
      ctx.restore();
    });
  }

  // Animated string shimmer above the guzheng, lifted by the live sound level.
  const instrument = scene.elements.find((element) => element.type === 'guzheng');
  if (instrument) {
    ctx.save();
    ctx.globalAlpha = intro;
    ctx.translate(instrument.x + driftX * 0.35, instrument.y + driftY * 0.35);
    ctx.rotate((instrument.rotation || 0) * Math.PI / 180);
    ctx.scale(instrument.flip ? -instrument.scale : instrument.scale, instrument.scale);
    const amplitude = 0.45 + energy * 5.2;
    for (let i = 0; i < 7; i += 1) {
      const y = -32 + i * 10.5;
      ctx.beginPath();
      for (let x = -260; x <= 260; x += 14) {
        const wave = Math.sin(x * 0.036 + time * (3.2 + energy * 3.8) + i * 1.1) * amplitude * (0.45 + Math.sin((x + 260) / 520 * Math.PI) * 0.55);
        const yy = y + wave;
        if (x === -260) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
      }
      ctx.strokeStyle = i % 2 ? '#ffe8a8' : '#f7e0a1';
      ctx.globalAlpha = intro * (0.12 + energy * 0.54);
      ctx.lineWidth = 1.7;
      ctx.stroke();
    }
    // Sound rings when the guzheng is audible.
    if (energy > 0.03) {
      for (let i = 0; i < 3; i += 1) {
        const r = 180 + i * 68 + ((time * 48) % 68);
        ctx.strokeStyle = '#f2d28a';
        ctx.globalAlpha = intro * energy * (0.34 - i * 0.08);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 8, r, r * 0.28, 0, 0, TAU);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Floating light motes.
  if (!reducedMotion) {
    const rng = createRng(1810);
    for (let i = 0; i < 12; i += 1) {
      const x = 130 + rng.next() * (WIDTH - 260) + Math.sin(time * 0.3 + i) * 18;
      const y = 160 + rng.next() * (HEIGHT - 330) + Math.cos(time * 0.36 + i) * 14;
      dot(ctx, x, y, 2.5 + (i % 3) * 1.6, i % 2 ? scene.palette[2] : scene.palette[3], intro * (0.22 + 0.16 * Math.sin(time * 0.66 + i)));
    }
  }
}

export { WIDTH, HEIGHT };
