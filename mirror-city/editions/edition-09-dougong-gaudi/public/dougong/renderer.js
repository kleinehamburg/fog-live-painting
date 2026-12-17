import { createRng, hashString } from '../../../../shared/deterministic.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const TAU = Math.PI * 2;
const INK = '#211916';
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
  const bg = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  bg.addColorStop(0, '#f5ecda');
  bg.addColorStop(0.55, '#eddfc4');
  bg.addColorStop(1, '#d8be97');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const glow = ctx.createRadialGradient(960, 440, 40, 960, 480, 900);
  glow.addColorStop(0, 'rgba(255,246,216,0.72)');
  glow.addColorStop(0.55, 'rgba(228,177,83,0.13)');
  glow.addColorStop(1, 'rgba(92,61,38,0.04)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Architectural construction grid.
  ctx.save();
  ctx.strokeStyle = 'rgba(69,48,33,0.085)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= WIDTH; x += 96) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, HEIGHT); ctx.stroke();
  }
  for (let y = 0; y <= HEIGHT; y += 96) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WIDTH, y); ctx.stroke();
  }
  ctx.restore();

  // Distant Spanish hills in an ink-wash register.
  const hillBack = ctx.createLinearGradient(0, 720, 0, HEIGHT);
  hillBack.addColorStop(0, 'rgba(66,91,83,0.26)');
  hillBack.addColorStop(1, 'rgba(47,54,46,0.08)');
  ctx.fillStyle = hillBack;
  ctx.beginPath();
  ctx.moveTo(0, 860);
  ctx.bezierCurveTo(260, 720, 450, 840, 680, 760);
  ctx.bezierCurveTo(900, 690, 1160, 820, 1390, 742);
  ctx.bezierCurveTo(1600, 675, 1780, 790, 1920, 735);
  ctx.lineTo(1920, 1080); ctx.lineTo(0, 1080); ctx.closePath();
  ctx.fill();

  const hillFront = ctx.createLinearGradient(0, 850, 0, HEIGHT);
  hillFront.addColorStop(0, 'rgba(169,90,53,0.28)');
  hillFront.addColorStop(1, 'rgba(89,58,40,0.13)');
  ctx.fillStyle = hillFront;
  ctx.beginPath();
  ctx.moveTo(0, 948);
  ctx.bezierCurveTo(300, 838, 590, 945, 870, 882);
  ctx.bezierCurveTo(1180, 810, 1450, 938, 1920, 844);
  ctx.lineTo(1920, 1080); ctx.lineTo(0, 1080); ctx.closePath();
  ctx.fill();

  // Subtle hand-drawn paper fibers.
  const rng = createRng(9091);
  ctx.save();
  for (let i = 0; i < 80; i += 1) {
    const x = rng.next() * WIDTH, y = rng.next() * HEIGHT, len = 20 + rng.next() * 90;
    ctx.strokeStyle = i % 3 ? 'rgba(93,68,44,0.045)' : `rgba(255,255,255,0.12)`;
    ctx.lineWidth = 1 + rng.next() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len * 0.5, y + rng.int(-12, 12), x + len, y + rng.int(-4, 4));
    ctx.stroke();
  }
  ctx.restore();

  // Tile-like geometric frame hints at Spanish azulejo without imitating a specific work.
  ctx.save();
  ctx.globalAlpha = 0.3;
  for (let x = 34; x < WIDTH - 34; x += 52) {
    ctx.strokeStyle = p[4];
    ctx.lineWidth = 3;
    ctx.strokeRect(x, 30, 34, 34);
    ctx.strokeStyle = p[2];
    ctx.beginPath();
    ctx.moveTo(x + 17, 36); ctx.lineTo(x + 30, 47); ctx.lineTo(x + 17, 58); ctx.lineTo(x + 4, 47); ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

function drawRoof(ctx, el, scene) {
  const p = scene.palette;
  const roof = (c) => {
    c.beginPath();
    c.moveTo(-700, -18);
    c.quadraticCurveTo(-735, -86, -770, -146);
    c.quadraticCurveTo(-420, -126, 0, -142);
    c.quadraticCurveTo(420, -126, 770, -146);
    c.quadraticCurveTo(735, -86, 700, -18);
    c.lineTo(652, 18);
    c.quadraticCurveTo(0, 72, -652, 18);
    c.closePath();
  };
  fillShape(ctx, roof, p[1], { lineWidth: 9, alpha: 0.97 });
  ctx.save();
  roof(ctx);
  ctx.clip();
  const sheen = ctx.createLinearGradient(0, -150, 0, 60);
  sheen.addColorStop(0, 'rgba(255,234,176,0.2)');
  sheen.addColorStop(0.45, 'rgba(14,26,28,0.26)');
  sheen.addColorStop(1, 'rgba(9,17,18,0.55)');
  ctx.fillStyle = sheen;
  ctx.fillRect(-800, -170, 1600, 260);

  for (let i = -8; i <= 8; i += 1) {
    const x = i * 82;
    strokeLine(ctx, (c) => {
      c.beginPath();
      c.moveTo(x * 0.82, -138);
      c.quadraticCurveTo(x, -70, x * 1.06, 62);
    }, i % 3 === 0 ? p[2] : 'rgba(245,231,204,0.34)', i % 3 === 0 ? 5 : 3, i % 3 === 0 ? 0.56 : 0.44);
  }
  for (let y = -104; y < 40; y += 34) {
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-760, y); c.quadraticCurveTo(0, y + 46, 760, y); }, 'rgba(9,18,18,0.36)', 3, 0.55);
  }
  ctx.restore();

  // Upturned ridge ornaments and eave scrolls.
  [-770, 770].forEach((x, index) => {
    const side = index === 0 ? -1 : 1;
    strokeLine(ctx, (c) => {
      c.beginPath();
      c.moveTo(x, -144);
      c.bezierCurveTo(x + side * 28, -188, x + side * 66, -208, x + side * 88, -178);
      c.bezierCurveTo(x + side * 60, -186, x + side * 40, -170, x + side * 34, -154);
    }, p[2], 11, 0.95);
    fillShape(ctx, (c) => { c.beginPath(); c.arc(x + side * 14, -144, 16, 0, TAU); }, p[0], { stroke: p[2], lineWidth: 4 });
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(x, -128); c.lineTo(x, -84); }, p[2], 5, 0.82);
    for (let k = 0; k < 4; k += 1) dot(ctx, x, -72 + k * 24, 7, k % 2 ? p[2] : p[3], 0.8);
  });

  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-655, 14); c.quadraticCurveTo(-330, 56, 0, 48); c.quadraticCurveTo(330, 56, 655, 14); }, p[2], 7, 0.88);
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-62, -166, 124, 42, 16); }, p[0], { stroke: p[2], lineWidth: 5 });
  for (let i = -2; i <= 2; i += 1) dot(ctx, i * 22, -145, 5, p[2], 0.9);
}

function drawBeam(ctx, el, scene) {
  const p = scene.palette;
  const body = (c) => { c.beginPath(); c.roundRect(-700, -34, 1400, 68, 14); };
  fillShape(ctx, body, p[0], { lineWidth: 8, alpha: 0.97 });
  ctx.save();
  body(ctx);
  ctx.clip();
  const shade = ctx.createLinearGradient(0, -34, 0, 34);
  shade.addColorStop(0, 'rgba(255,210,124,0.24)');
  shade.addColorStop(0.5, 'rgba(89,22,20,0.04)');
  shade.addColorStop(1, 'rgba(21,16,16,0.36)');
  ctx.fillStyle = shade;
  ctx.fillRect(-710, -38, 1420, 76);
  ctx.restore();
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-678, -22); c.lineTo(678, -22); }, p[2], 4, 0.86);
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-678, 22); c.lineTo(678, 22); }, p[2], 4, 0.72);
  for (let x = -610; x <= 610; x += 122) {
    strokeLine(ctx, (c) => {
      c.beginPath();
      c.moveTo(x - 32, 0);
      c.bezierCurveTo(x - 18, -26, x + 18, -26, x + 32, 0);
      c.bezierCurveTo(x + 18, 26, x - 18, 26, x - 32, 0);
    }, p[2], 4.5, 0.78);
    dot(ctx, x, 0, 6, p[3], 0.86);
  }
  [-704, 704].forEach((x) => {
    fillShape(ctx, (c) => { c.beginPath(); c.arc(x, 0, 20, 0, TAU); }, p[2], { lineWidth: 5 });
    dot(ctx, x - 5, -5, 5, p[3], 0.9);
  });
}

function drawColumns(ctx, el, scene) {
  const p = scene.palette;
  // Stone plinth.
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-68, -24, 136, 32, 7); }, p[3], { lineWidth: 6 });
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-52, -52, 104, 32, 6); }, p[4], { lineWidth: 5 });
  // Lacquer shaft.
  const shaft = (c) => { c.beginPath(); c.roundRect(-34, -468, 68, 424, 12); };
  fillShape(ctx, shaft, p[0], { lineWidth: 8 });
  ctx.save();
  shaft(ctx);
  ctx.clip();
  const sheen = ctx.createLinearGradient(-34, 0, 34, 0);
  sheen.addColorStop(0, 'rgba(22,12,12,0.44)');
  sheen.addColorStop(0.44, 'rgba(255,208,122,0.23)');
  sheen.addColorStop(1, 'rgba(38,14,14,0.46)');
  ctx.fillStyle = sheen;
  ctx.fillRect(-36, -472, 72, 432);
  ctx.restore();
  [-418, -78].forEach((y) => {
    fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-42, y - 13, 84, 26, 7); }, p[2], { lineWidth: 4 });
  });
  // Bracket capital.
  fillShape(ctx, (c) => { c.beginPath(); c.moveTo(-78, -470); c.lineTo(78, -470); c.lineTo(58, -504); c.lineTo(-58, -504); c.closePath(); }, p[1], { stroke: p[2], lineWidth: 5 });
  for (let i = -2; i <= 2; i += 1) dot(ctx, i * 24, -486, 5, p[2], 0.86);
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-18, -372); c.quadraticCurveTo(0, -338, 18, -372); c.quadraticCurveTo(0, -398, -18, -372); }, p[2], 5, 0.78);
}

function drawDougongBracket(ctx, el, scene) {
  const p = scene.palette;
  const tiers = clamp(Number(el.tiers) || 3, 2, 5);
  const paletteIndex = Number.isInteger(el.paletteIndex) ? el.paletteIndex : (el.tone || 0);
  const colors = [p[0], p[1], p[4], p[5], p[2]];
  const base = 78;

  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = '#17100e';
  ctx.beginPath();
  ctx.ellipse(0, base + 16, 170, 24, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Bottom bearing block, the dou.
  fillShape(ctx, (c) => {
    c.beginPath();
    c.moveTo(-58, base + 10);
    c.lineTo(58, base + 10);
    c.lineTo(46, base - 32);
    c.lineTo(-46, base - 32);
    c.closePath();
  }, p[2], { lineWidth: 7 });
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-22, base - 20, 44, 20, 4); }, p[0], { lineWidth: 4 });

  for (let tier = 0; tier < tiers; tier += 1) {
    const y = base - 42 - tier * 60;
    const width = 330 + tier * 44 + (el.variant % 2) * 18;
    const half = width / 2;
    const fill = colors[(paletteIndex + tier) % colors.length];
    const arm = (c) => {
      c.beginPath();
      c.moveTo(-half, y + 2);
      c.quadraticCurveTo(-half + 38, y + 24, -half + 82, y + 2);
      c.lineTo(half - 82, y + 2);
      c.quadraticCurveTo(half - 38, y + 24, half, y + 2);
      c.lineTo(half - 12, y + 38);
      c.quadraticCurveTo(half - 62, y + 58, half - 104, y + 38);
      c.lineTo(-half + 104, y + 38);
      c.quadraticCurveTo(-half + 62, y + 58, -half + 12, y + 38);
      c.closePath();
    };
    fillShape(ctx, arm, fill, { lineWidth: 8 });
    strokeLine(ctx, (c) => {
      c.beginPath();
      c.moveTo(-half + 56, y + 12);
      c.quadraticCurveTo(0, y + 30, half - 56, y + 12);
    }, tier % 2 ? p[3] : p[2], 4.5, 0.76);
    strokeLine(ctx, (c) => {
      c.beginPath();
      c.moveTo(-half + 20, y + 34);
      c.quadraticCurveTo(0, y + 48, half - 20, y + 34);
    }, 'rgba(34,22,18,0.42)', 3.5, 0.86);

    // Three interlocking dou blocks on each tier.
    [-half * 0.72, 0, half * 0.72].forEach((x, index) => {
      const bw = index === 1 ? 50 : 40;
      fillShape(ctx, (c) => {
        c.beginPath();
        c.moveTo(x - bw * 0.42, y - 18);
        c.lineTo(x + bw * 0.42, y - 18);
        c.lineTo(x + bw * 0.55, y + 12);
        c.lineTo(x - bw * 0.55, y + 12);
        c.closePath();
      }, index === 1 ? p[3] : p[2], { lineWidth: 6 });
      fillShape(ctx, (c) => { c.beginPath(); c.roundRect(x - bw * 0.25, y - 10, bw * 0.5, 14, 3); }, p[0], { lineWidth: 3 });
      dot(ctx, x, y - 2, 3.4, p[2], 0.88);
    });

    // Carved end scrolls.
    [-1, 1].forEach((side) => {
      const sx = side * (half - 18);
      strokeLine(ctx, (c) => {
        c.beginPath();
        c.arc(sx, y + 12, 18, side > 0 ? 0.3 : 1.4, side > 0 ? 4.9 : 5.9);
      }, p[2], 4.5, 0.82);
    });
  }

  // Top cap and gold pin.
  const topY = base - 42 - tiers * 60;
  fillShape(ctx, (c) => {
    c.beginPath();
    c.moveTo(-64, topY + 8);
    c.lineTo(64, topY + 8);
    c.lineTo(46, topY - 24);
    c.lineTo(-46, topY - 24);
    c.closePath();
  }, p[2], { lineWidth: 7 });
  dot(ctx, 0, topY - 8, 9, p[3], 0.95);

  // Woodgrain cues.
  for (let i = 0; i < 6; i += 1) {
    const gy = base - 20 - i * 42;
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-180 + i * 14, gy); c.lineTo(-110 + i * 10, gy + 8); }, 'rgba(33,23,18,0.2)', 2.4, 0.62);
  }
}

function drawSun(ctx, el, scene) {
  const p = scene.palette;
  const r = 112;
  const rays = 18;
  ctx.save();
  for (let i = 0; i < rays; i += 1) {
    const a = (i / rays) * TAU + (el.variant % 3) * 0.06;
    const inner = r + 18, outer = r + (i % 3 === 0 ? 98 : 72);
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - 0.055) * inner, Math.sin(a - 0.055) * inner);
    ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
    ctx.lineTo(Math.cos(a + 0.055) * inner, Math.sin(a + 0.055) * inner);
    ctx.closePath();
    ctx.fillStyle = i % 3 === 0 ? p[0] : p[2];
    ctx.globalAlpha = 0.62;
    ctx.fill();
  }
  ctx.restore();
  const glow = ctx.createRadialGradient(0, 0, 20, 0, 0, r + 76);
  glow.addColorStop(0, 'rgba(255,237,167,0.7)');
  glow.addColorStop(1, 'rgba(255,201,92,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, r + 76, 0, TAU); ctx.fill();
  fillShape(ctx, (c) => { c.beginPath(); c.arc(0, 0, r, 0, TAU); }, p[2], { lineWidth: 8 });
  fillShape(ctx, (c) => { c.beginPath(); c.arc(0, 0, r - 20, 0, TAU); }, '#f6e5ac', { stroke: p[0], lineWidth: 5 });
  strokeLine(ctx, (c) => { c.beginPath(); c.arc(0, 0, r - 44, 0.5, 5.5); }, p[0], 7, 0.72);
  strokeLine(ctx, (c) => { c.beginPath(); c.arc(0, 0, r - 66, 2.2, 7.2); }, p[4], 4, 0.68);
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * TAU;
    dot(ctx, Math.cos(a) * (r - 34), Math.sin(a) * (r - 34), 5, i % 2 ? p[0] : p[4], 0.82);
  }
}

function drawWindmill(ctx, el, scene) {
  const p = scene.palette;
  // Low hill.
  fillShape(ctx, (c) => { c.beginPath(); c.ellipse(0, 66, 230, 54, 0, 0, TAU); }, p[4], { lineWidth: 6, alpha: 0.72 });
  // Tower.
  fillShape(ctx, (c) => {
    c.beginPath();
    c.moveTo(-74, 54);
    c.lineTo(-54, -148);
    c.lineTo(54, -148);
    c.lineTo(74, 54);
    c.closePath();
  }, p[3], { lineWidth: 7 });
  fillShape(ctx, (c) => {
    c.beginPath();
    c.moveTo(-66, -148);
    c.quadraticCurveTo(0, -224, 66, -148);
    c.closePath();
  }, p[0], { lineWidth: 7 });
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-22, -8, 44, 62, 16); }, p[1], { lineWidth: 5 });
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-15, -102, 30, 34, 5); }, p[1], { lineWidth: 4 });
  dot(ctx, 0, -146, 12, p[2], 0.95);
  // Sails with lattice blades.
  const angle = -0.28 + (el.variant % 4) * 0.13;
  ctx.save();
  ctx.translate(0, -146);
  ctx.rotate(angle);
  for (let i = 0; i < 4; i += 1) {
    ctx.save();
    ctx.rotate(i * Math.PI / 2);
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -218); }, INK, 10, 0.96);
    fillShape(ctx, (c) => { c.beginPath(); c.rect(-54, -214, 54, 86); }, 'rgba(246,235,211,0.86)', { stroke: p[2], lineWidth: 5 });
    for (let k = 1; k <= 3; k += 1) {
      strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-54, -214 + k * 21); c.lineTo(0, -214 + k * 21); }, p[2], 4, 0.72);
    }
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-27, -214); c.lineTo(-27, -128); }, p[2], 4, 0.68);
    ctx.restore();
  }
  ctx.restore();
  dot(ctx, 0, -146, 18, p[2], 0.96);
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-54, -86); c.quadraticCurveTo(0, -102, 54, -86); }, p[2], 6, 0.66);
}

function drawGuitar(ctx, el, scene) {
  const p = scene.palette;
  const wood = p[5];
  const gold = p[2];
  // Neck and headstock.
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-17, -226, 34, 205, 8); }, '#3b2520', { stroke: INK, lineWidth: 6 });
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-29, -276, 58, 66, 12); }, p[0], { stroke: gold, lineWidth: 5 });
  [-1, 1].forEach((side) => {
    for (let k = 0; k < 3; k += 1) {
      fillShape(ctx, (c) => { c.beginPath(); c.arc(side * 40, -262 + k * 18, 7, 0, TAU); }, gold, { stroke: INK, lineWidth: 3 });
    }
  });
  // Body: two organic bouts.
  const body = (c) => {
    c.beginPath();
    c.moveTo(0, -62);
    c.bezierCurveTo(-90, -74, -114, -22, -87, 30);
    c.bezierCurveTo(-62, 70, -126, 98, -108, 157);
    c.bezierCurveTo(-92, 208, -42, 222, 0, 224);
    c.bezierCurveTo(42, 222, 92, 208, 108, 157);
    c.bezierCurveTo(126, 98, 62, 70, 87, 30);
    c.bezierCurveTo(114, -22, 90, -74, 0, -62);
    c.closePath();
  };
  fillShape(ctx, body, wood, { lineWidth: 8 });
  ctx.save();
  body(ctx);
  ctx.clip();
  const shade = ctx.createLinearGradient(-90, 0, 110, 0);
  shade.addColorStop(0, 'rgba(25,14,12,0.3)');
  shade.addColorStop(0.45, 'rgba(255,208,111,0.2)');
  shade.addColorStop(1, 'rgba(33,15,12,0.36)');
  ctx.fillStyle = shade;
  ctx.fillRect(-130, -80, 260, 320);
  ctx.restore();
  fillShape(ctx, (c) => { c.beginPath(); c.arc(0, 24, 38, 0, TAU); }, '#2a1918', { stroke: gold, lineWidth: 7 });
  for (let i = 0; i < 18; i += 1) {
    const a = (i / 18) * TAU;
    dot(ctx, Math.cos(a) * 52, 24 + Math.sin(a) * 52, 4.2, i % 2 ? p[0] : gold, 0.86);
  }
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-44, 154, 88, 18, 7); }, '#2c1a19', { stroke: gold, lineWidth: 4 });
  for (let i = -2; i <= 2; i += 1) {
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(i * 7, -218); c.lineTo(i * 10, 164); }, 'rgba(247,236,208,0.82)', 2.1, 0.86);
  }
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-26, -62); c.quadraticCurveTo(0, -44, 26, -62); }, gold, 5, 0.8);
}

function drawFan(ctx, el, scene) {
  const p = scene.palette;
  const colors = [p[0], p[2], p[4], p[5], p[3]];
  const radius = 176;
  const start = Math.PI * 1.16;
  const end = Math.PI * 1.84;
  const segments = 8;
  for (let i = 0; i < segments; i += 1) {
    const a0 = start + (i / segments) * (end - start);
    const a1 = start + ((i + 1) / segments) * (end - start);
    const shape = (c) => {
      c.beginPath();
      c.moveTo(0, 34);
      c.lineTo(Math.cos(a0) * radius, 34 + Math.sin(a0) * radius);
      c.arc(0, 34, radius, a0, a1);
      c.closePath();
    };
    fillShape(ctx, shape, colors[(i + el.tone) % colors.length], { lineWidth: 5, alpha: 0.94 });
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(0, 34); c.lineTo(Math.cos(a1) * radius, 34 + Math.sin(a1) * radius); }, p[2], 5, 0.88);
  }
  // Scalloped outer lace.
  for (let i = 0; i <= segments; i += 1) {
    const a = start + (i / segments) * (end - start);
    dot(ctx, Math.cos(a) * (radius - 10), 34 + Math.sin(a) * (radius - 10), 7, p[3], 0.92);
  }
  fillShape(ctx, (c) => { c.beginPath(); c.arc(0, 34, 17, 0, TAU); }, p[2], { lineWidth: 5 });
  for (let i = -2; i <= 2; i += 1) {
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(0, 66); c.lineTo(i * 16, 176); }, p[2], 5, 0.86);
    dot(ctx, i * 16, 178, 6, p[0], 0.84);
  }
}

function drawBull(ctx, el, scene) {
  const p = scene.palette;
  // Crimson cape behind the bull.
  fillShape(ctx, (c) => {
    c.beginPath();
    c.moveTo(-260, 48);
    c.bezierCurveTo(-160, -38, 20, -78, 244, -34);
    c.bezierCurveTo(170, 14, 110, 78, 34, 126);
    c.bezierCurveTo(-84, 112, -176, 94, -260, 48);
    c.closePath();
  }, p[0], { stroke: p[2], lineWidth: 6, alpha: 0.78 });
  const dark = '#1c1617';
  // Legs.
  [[-92, 58, -128, 178], [-34, 76, -50, 188], [64, 66, 86, 184], [122, 38, 158, 170]].forEach(([x0, y0, x1, y1]) => {
    fillShape(ctx, (c) => {
      c.beginPath();
      c.moveTo(x0 - 22, y0);
      c.lineTo(x0 + 22, y0);
      c.lineTo(x1 + 15, y1);
      c.lineTo(x1 - 16, y1);
      c.closePath();
    }, dark, { stroke: p[2], lineWidth: 4.5 });
  });
  // Body.
  fillShape(ctx, (c) => { c.beginPath(); c.ellipse(-20, 24, 166, 84, -0.06, 0, TAU); }, dark, { stroke: p[2], lineWidth: 6 });
  // Shoulder and head.
  fillShape(ctx, (c) => { c.beginPath(); c.ellipse(126, -34, 72, 84, 0.28, 0, TAU); }, dark, { stroke: p[2], lineWidth: 6 });
  fillShape(ctx, (c) => {
    c.beginPath();
    c.moveTo(146, -98);
    c.quadraticCurveTo(224, -116, 242, -54);
    c.quadraticCurveTo(260, -22, 222, 4);
    c.lineTo(156, 14);
    c.closePath();
  }, dark, { stroke: p[2], lineWidth: 6 });
  // Horns.
  [-1, 1].forEach((side) => {
    strokeLine(ctx, (c) => {
      c.beginPath();
      c.moveTo(170 + side * 22, -96);
      c.bezierCurveTo(172 + side * 64, -142, 236 + side * 58, -154, 252 + side * 50, -112);
    }, p[3], 13, 0.96);
    strokeLine(ctx, (c) => {
      c.beginPath();
      c.moveTo(170 + side * 22, -96);
      c.bezierCurveTo(172 + side * 64, -142, 236 + side * 58, -154, 252 + side * 50, -112);
    }, INK, 4, 0.86);
  });
  // Tail and eye.
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-174, 2); c.bezierCurveTo(-236, -12, -248, 46, -210, 86); }, dark, 11, 0.94);
  dot(ctx, 218, -54, 9, p[3], 0.96);
  dot(ctx, 220, -55, 4, p[0], 1);
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(206, -12); c.quadraticCurveTo(228, -4, 244, -18); }, p[2], 4, 0.74);
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-150, 22); c.bezierCurveTo(-60, -34, 54, -28, 112, 20); }, 'rgba(219,170,67,0.42)', 5, 0.72);
}

function drawAlhambra(ctx, el, scene) {
  const p = scene.palette;
  const width = 540;
  const arches = 3 + (el.variant % 2);
  // Platform.
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-width / 2 - 28, 60, width + 56, 34, 8); }, p[3], { lineWidth: 7 });
  // Facade and roof band.
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-width / 2, -82, width, 146, 12); }, p[3], { lineWidth: 8 });
  fillShape(ctx, (c) => { c.beginPath(); c.roundRect(-width / 2 - 24, -120, width + 48, 48, 10); }, p[0], { stroke: p[2], lineWidth: 6 });
  for (let x = -width / 2 + 8; x < width / 2 - 8; x += 34) {
    strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(x, -108); c.lineTo(x + 16, -92); c.lineTo(x, -76); c.lineTo(x - 16, -92); c.closePath(); }, p[2], 4, 0.86);
  }
  // Horseshoe arcade.
  const bay = width / arches;
  for (let i = 0; i < arches; i += 1) {
    const cx = -width / 2 + bay * (i + 0.5);
    const arch = (c) => {
      c.beginPath();
      c.moveTo(cx - bay * 0.31, 58);
      c.lineTo(cx - bay * 0.31, -8);
      c.bezierCurveTo(cx - bay * 0.47, -42, cx - bay * 0.26, -82, cx, -82);
      c.bezierCurveTo(cx + bay * 0.26, -82, cx + bay * 0.47, -42, cx + bay * 0.31, -8);
      c.lineTo(cx + bay * 0.31, 58);
      c.closePath();
    };
    fillShape(ctx, arch, p[1], { lineWidth: 6, alpha: 0.94 });
    strokeLine(ctx, (c) => {
      c.beginPath();
      c.moveTo(cx - bay * 0.28, 52);
      c.lineTo(cx - bay * 0.28, -8);
      c.bezierCurveTo(cx - bay * 0.44, -38, cx - bay * 0.22, -74, cx, -74);
      c.bezierCurveTo(cx + bay * 0.22, -74, cx + bay * 0.44, -38, cx + bay * 0.28, -8);
      c.lineTo(cx + bay * 0.28, 52);
    }, p[2], 4.5, 0.82);
    // Slim paired columns.
    fillShape(ctx, (c) => { c.beginPath(); c.roundRect(cx - bay * 0.38, -16, 10, 76, 4); }, p[3], { stroke: p[2], lineWidth: 3.5 });
    fillShape(ctx, (c) => { c.beginPath(); c.roundRect(cx + bay * 0.34, -16, 10, 76, 4); }, p[3], { stroke: p[2], lineWidth: 3.5 });
    if (i === Math.floor(arches / 2)) {
      for (let k = 0; k < 4; k += 1) dot(ctx, cx + Math.cos(k * TAU / 4) * 26, -30 + Math.sin(k * TAU / 4) * 26, 5, p[2], 0.86);
    }
  }
  // Courtyard reflection.
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-width / 2 + 12, 79); c.lineTo(width / 2 - 12, 79); }, p[4], 4, 0.64);
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-width / 2 + 50, 98); c.lineTo(width / 2 - 50, 98); }, p[2], 3.5, 0.56);
}

function drawOlive(ctx, el, scene) {
  const p = scene.palette;
  // Ceramic amphora behind the branch.
  fillShape(ctx, (c) => {
    c.beginPath();
    c.moveTo(-46, 44);
    c.bezierCurveTo(-86, 74, -76, 146, -38, 164);
    c.lineTo(38, 164);
    c.bezierCurveTo(76, 146, 86, 74, 46, 44);
    c.closePath();
  }, p[5], { stroke: p[2], lineWidth: 6, alpha: 0.88 });
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-62, 96); c.quadraticCurveTo(0, 118, 62, 96); }, p[2], 5, 0.72);
  // Branch stems.
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-150, 94); c.bezierCurveTo(-86, 18, 16, -42, 150, -138); }, '#4d4d35', 10, 0.94);
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-64, 42); c.bezierCurveTo(0, -24, 82, -74, 170, -70); }, '#4d4d35', 8, 0.9);
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-96, 64); c.bezierCurveTo(-146, 14, -166, -42, -132, -96); }, '#4d4d35', 7, 0.88);
  // Leaves and olives.
  const leaves = [[-128, -94, -0.8], [-70, -12, -0.45], [-12, -48, 0.4], [46, -96, 0.5], [106, -120, 0.75], [154, -138, 0.9], [74, -58, 0.2], [152, -72, 0.6], [24, -62, -0.2], [-42, 18, 0.5], [-148, 32, -0.7]];
  leaves.forEach(([x, y, rot], i) => {
    fillShape(ctx, (c) => { c.beginPath(); c.ellipse(x, y, 38, 12, rot, 0, TAU); }, i % 3 === 0 ? p[4] : '#66845f', { stroke: p[1], lineWidth: 3 });
  });
  [[-84, 16], [-28, 36], [24, -18], [82, -82], [130, -58], [160, -108], [-132, -46], [38, 28]].forEach(([x, y], i) => {
    fillShape(ctx, (c) => { c.beginPath(); c.ellipse(x, y, 13, 17, -0.2, 0, TAU); }, i % 3 === 0 ? p[5] : '#222b23', { stroke: p[2], lineWidth: 3 });
    dot(ctx, x - 4, y - 5, 3.2, p[3], 0.75);
  });
}

function drawCloud(ctx, el, scene) {
  const p = scene.palette;
  const cloud = (c) => {
    c.beginPath();
    c.moveTo(-168, 38);
    c.bezierCurveTo(-202, 30, -200, -18, -156, -24);
    c.bezierCurveTo(-146, -78, -70, -86, -34, -46);
    c.bezierCurveTo(0, -96, 86, -86, 90, -24);
    c.bezierCurveTo(148, -32, 174, 18, 138, 38);
    c.quadraticCurveTo(0, 66, -168, 38);
    c.closePath();
  };
  fillShape(ctx, cloud, p[3], { lineWidth: 5, stroke: p[2], alpha: 0.82 });
  strokeLine(ctx, (c) => { c.beginPath(); c.arc(-94, 0, 28, 0.2, 5.1); c.arc(2, -18, 34, 0.2, 5.2); c.arc(92, 0, 26, 0.3, 5.2); }, p[0], 5, 0.72);
  strokeLine(ctx, (c) => { c.beginPath(); c.moveTo(-136, 62); c.bezierCurveTo(-62, 48, 48, 72, 132, 52); }, p[2], 4, 0.68);
}

function drawElement(ctx, el, scene) {
  const draw = {
    roof: drawRoof, beam: drawBeam, columns: drawColumns, bracket: drawDougongBracket,
    sun: drawSun, windmill: drawWindmill, guitar: drawGuitar, fan: drawFan, bull: drawBull,
    alhambra: drawAlhambra, olive: drawOlive, cloud: drawCloud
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
      c.moveTo(-70, ribbon.y + Math.sin(ribbon.phase) * ribbon.amplitude * 0.24);
      c.bezierCurveTo(410, ribbon.y - ribbon.amplitude, 1200, ribbon.y + ribbon.amplitude, 1990, ribbon.y - ribbon.amplitude * 0.42);
    };
    strokeLine(ctx, path, ribbon.color, ribbon.width, ribbon.alpha);
    ctx.save();
    ctx.translate(-3, -5);
    path(ctx);
    ctx.strokeStyle = 'rgba(255,244,210,0.32)';
    ctx.lineWidth = Math.max(3, ribbon.width * 0.18);
    ctx.stroke();
    ctx.restore();
    if (index < 3) {
      for (let k = 0; k < 7; k += 1) {
        const x = 160 + k * 255;
        const y = ribbon.y + Math.sin(k * 0.9 + ribbon.phase) * ribbon.amplitude * 0.62;
        dot(ctx, x, y, 5 + (k % 3), scene.palette[2], 0.52);
      }
    }
  });
}

function paintDougongScene(ctx, scene) {
  drawBackground(ctx, scene);
  drawRibbons(ctx, scene);
  scene.elements.forEach((element) => drawElement(ctx, element, scene));

  // Floating gold flecks and a soft architectural vignette.
  const rng = createRng(hashString(`dougong-specks:${scene.seed}`));
  for (let i = 0; i < 42; i += 1) {
    const x = 80 + rng.next() * (WIDTH - 160);
    const y = 90 + rng.next() * (HEIGHT - 180);
    dot(ctx, x, y, 2 + rng.next() * 4.5, i % 3 ? scene.palette[2] : scene.palette[3], 0.28 + rng.next() * 0.36);
  }
  const vignette = ctx.createRadialGradient(960, 540, 420, 960, 540, 1160);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(56,35,23,0.4)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

export function getDougongLayer(scene) {
  let layer = sceneCache.get(scene);
  if (!layer) {
    layer = createSurface(WIDTH, HEIGHT);
    paintDougongScene(layer.getContext('2d'), scene);
    sceneCache.set(scene, layer);
  }
  return layer;
}

export function drawDougongScene(ctx, scene, frame = {}) {
  const time = frame.time || 0;
  const intro = frame.intro ?? 1;
  const reducedMotion = Boolean(frame.reducedMotion);
  const layer = getDougongLayer(scene);
  ctx.fillStyle = '#211613';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const motion = reducedMotion ? 0 : 1;
  const driftX = Math.sin(time * 0.22 + 0.3) * 3.4 * motion;
  const driftY = Math.cos(time * 0.19) * 2.2 * motion;
  const scale = 1.008 + Math.sin(time * 0.3) * 0.0022 * motion + (1 - intro) * 0.024;
  ctx.save();
  ctx.globalAlpha = intro;
  ctx.translate(WIDTH / 2 + driftX, HEIGHT / 2 + driftY);
  ctx.scale(scale, scale);
  ctx.translate(-WIDTH / 2, -HEIGHT / 2);
  ctx.drawImage(layer, 0, 0);
  ctx.restore();

  if (!reducedMotion) {
    const glow = ctx.createRadialGradient(960 + Math.sin(time * 0.24) * 70, 430, 40, 960, 500, 780);
    glow.addColorStop(0, `rgba(255,219,138,${0.025 + 0.02 * Math.sin(time * 0.42)})`);
    glow.addColorStop(1, 'rgba(255,219,138,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    const rng = createRng(1909);
    for (let i = 0; i < 12; i += 1) {
      const x = 140 + rng.next() * (WIDTH - 280) + Math.cos(time * 0.28 + i) * 18;
      const y = 160 + rng.next() * (HEIGHT - 320) + Math.sin(time * 0.38 + i) * 14;
      dot(ctx, x, y, 2.5 + (i % 3) * 1.8, i % 2 ? scene.palette[2] : scene.palette[3], intro * (0.24 + 0.18 * Math.sin(time * 0.7 + i)));
    }
  }
}

export { WIDTH, HEIGHT };
