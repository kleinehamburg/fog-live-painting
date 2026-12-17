import { createRng, hashString } from '../../../../shared/deterministic.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const TAU = Math.PI * 2;
const polkaCache = new WeakMap();
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const lerp = (a, b, t) => a + (b - a) * t;

function createSurface(width, height) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function solidDot(ctx, x, y, r, color, alpha = 1, outlineColor = null, outlineWidth = 4) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  if (outlineColor) {
    ctx.globalAlpha = alpha * 0.95;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = outlineWidth;
    ctx.stroke();
  }
  ctx.restore();
}

function dotFill(ctx, pathFn, scene, options = {}) {
  const base = options.base ?? scene.palette[4];
  const bounds = options.bounds || [-200, -200, 400, 400];
  const dotColors = options.dotColors || [scene.palette[3]];
  const spacing = Math.max(18, options.spacing || scene.dotSize * 0.76);
  if (base) {
    ctx.save();
    pathFn(ctx);
    ctx.fillStyle = base;
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  pathFn(ctx);
  ctx.clip();
  const rng = createRng(hashString(`${scene.seed}:${options.seed ?? 0}:${Math.round(bounds[0])}:${Math.round(bounds[1])}`));
  const [bx, by, bw, bh] = bounds;
  const dotScale = options.dotScale ?? 1;
  const dotAlpha = options.dotAlpha ?? 0.96;
  let row = 0;
  for (let y = by - spacing * 0.6; y <= by + bh + spacing * 0.6; y += spacing) {
    const offset = row % 2 ? spacing * 0.5 : 0;
    for (let x = bx - spacing + offset; x <= bx + bw + spacing; x += spacing) {
      const r = spacing * (0.22 + rng.next() * 0.16) * dotScale;
      const color = dotColors[Math.floor(rng.next() * dotColors.length)];
      solidDot(ctx, x, y, r, color, dotAlpha);
    }
    row += 1;
  }
  ctx.restore();

  if (options.outline !== false) {
    ctx.save();
    pathFn(ctx);
    ctx.strokeStyle = options.outlineColor || scene.palette[3];
    ctx.lineWidth = options.outlineWidth ?? 8;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  }
}

function dottedCurve(ctx, curveFn, scene, options = {}) {
  const steps = options.steps || 40;
  const spacing = options.spacing || 28;
  const color = options.color || scene.palette[3];
  const radius = options.radius || 5;
  const alpha = options.alpha ?? 0.9;
  let last = null;
  const points = [];
  for (let i = 0; i <= steps; i += 1) {
    const p = curveFn(i / steps);
    points.push(p);
  }
  let acc = 0;
  let nextAt = 0;
  for (let i = 0; i < points.length; i += 1) {
    if (last) acc += Math.hypot(points[i][0] - last[0], points[i][1] - last[1]);
    last = points[i];
    while (acc >= nextAt) {
      const factor = nextAt / Math.max(0.0001, acc);
      const px = i === 0 ? points[i][0] : lerp(points[i - 1][0], points[i][0], factor);
      const py = i === 0 ? points[i][1] : lerp(points[i - 1][1], points[i][1], factor);
      solidDot(ctx, px, py, radius * (0.82 + 0.35 * Math.sin(nextAt * 0.05 + i)), color, alpha);
      nextAt += spacing;
    }
  }
}

function drawField(ctx, field, scene, index) {
  const rng = createRng(hashString(`polka-field:${scene.seed}:${index}`));
  ctx.save();
  if (field.type === 'rings') {
    for (let ring = 1; ring * field.spacing <= field.radius; ring += 1) {
      const radius = ring * field.spacing;
      const count = Math.max(8, Math.round((TAU * radius) / (field.spacing * 1.55)));
      for (let i = 0; i < count; i += 1) {
        const angle = (i / count) * TAU + ring * 0.17;
        const r = field.dotSize * (0.58 + 0.42 * Math.abs(Math.sin(ring * 0.9 + i * 0.5)));
        solidDot(ctx, field.x + Math.cos(angle) * radius, field.y + Math.sin(angle) * radius * 0.82, r, i % 4 === 0 ? scene.palette[4] : field.color, field.alpha);
      }
    }
  } else if (field.type === 'wave') {
    for (let row = 0; row < field.rows; row += 1) {
      const y0 = field.y + row * 86;
      for (let x = -20; x <= WIDTH + 20; x += field.spacing) {
        const y = y0 + Math.sin((x / field.wavelength) * TAU + field.phase + row * 0.75) * field.amplitude;
        const taper = 0.48 + 0.52 * Math.abs(Math.sin(x * 0.007 + row * 1.1 + field.phase));
        const r = Math.max(3, field.dotSize * taper);
        solidDot(ctx, x, y, r, row % 2 ? scene.palette[4] : field.color, field.alpha);
      }
    }
  } else if (field.type === 'halftone') {
    const cos = Math.cos(field.angle), sin = Math.sin(field.angle);
    for (let y = field.y; y <= field.y + field.height; y += field.spacing) {
      for (let x = field.x; x <= field.x + field.width; x += field.spacing) {
        const localX = x - field.x, localY = y - field.y;
        const t = clamp((localX * cos + localY * sin + field.width * 0.28) / (field.width * 1.45), 0, 1);
        const r = lerp(field.minDot, field.maxDot, t);
        solidDot(ctx, x, y, r, field.color, field.alpha * (0.62 + 0.38 * t));
      }
    }
  } else if (field.type === 'net') {
    for (let ribbon = 0; ribbon < field.ribbons; ribbon += 1) {
      const offset = ribbon * 62;
      for (let x = -20; x <= WIDTH + 20; x += field.spacing) {
        const y = field.y + offset + Math.sin((x / field.wavelength) * TAU + field.phase + ribbon * 0.65) * field.amplitude + Math.cos(x * 0.008 + ribbon) * 34;
        const r = field.dotSize * (0.62 + 0.44 * Math.abs(Math.sin(x * 0.011 + ribbon * 1.4)));
        solidDot(ctx, x, y, r, ribbon % 2 ? scene.palette[4] : field.color, field.alpha);
      }
    }
  } else {
    for (let i = 0; i < field.count; i += 1) {
      const angle = rng.next() * TAU;
      const radius = Math.sqrt(rng.next()) * field.radius;
      const r = lerp(field.minDot, field.maxDot, rng.next());
      const color = i % 3 === 0 ? scene.palette[4] : (i % 3 === 1 ? field.color : scene.palette[3]);
      solidDot(ctx, field.x + Math.cos(angle) * radius * 1.3, field.y + Math.sin(angle) * radius * 0.8, r, color, field.alpha);
    }
  }
  ctx.restore();
}

function drawOrb(ctx, el, scene) {
  const baseColor = [scene.palette[0], scene.palette[1], scene.palette[2]][el.tone % 3];
  dotFill(ctx, (c) => { c.beginPath(); c.arc(0, 0, 126, 0, TAU); }, scene, {
    base: baseColor,
    dotColors: [scene.palette[3], scene.palette[4]],
    bounds: [-130, -130, 260, 260],
    spacing: 30,
    dotScale: 1.08,
    outlineWidth: 11,
    seed: el.tone + 3
  });
  for (let ring = 0; ring < 2; ring += 1) {
    const radius = 156 + ring * 34;
    const count = 22 + ring * 6;
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * TAU + ring * 0.16;
      const r = 8 + (i % 3) * 3;
      solidDot(ctx, Math.cos(angle) * radius, Math.sin(angle) * radius, r, [scene.palette[3], scene.palette[1], scene.palette[2], scene.palette[4]][i % 4], 0.92, scene.palette[3], 3.2);
    }
  }
}

function drawCloud(ctx, el, scene) {
  const cloudPath = (c) => {
    c.beginPath();
    c.moveTo(-154, 44);
    c.bezierCurveTo(-196, 42, -200, -14, -152, -20);
    c.bezierCurveTo(-148, -80, -66, -90, -28, -44);
    c.bezierCurveTo(2, -104, 96, -94, 104, -26);
    c.bezierCurveTo(168, -34, 186, 28, 138, 46);
    c.closePath();
  };
  dotFill(ctx, cloudPath, scene, {
    base: [scene.palette[4], scene.palette[0], scene.palette[1]][el.tone % 3],
    dotColors: [scene.palette[3], scene.palette[2]],
    bounds: [-200, -104, 390, 156],
    spacing: 28,
    outlineWidth: 9,
    seed: el.tone + 7
  });
  const trail = [[-196, 75], [-240, 92], [-282, 84]];
  trail.forEach(([x, y], i) => solidDot(ctx, x, y, 10 - i * 2, scene.palette[2], 0.85, scene.palette[3], 3));
}

function drawMountain(ctx, el, scene) {
  dotFill(ctx, (c) => {
    c.beginPath();
    c.moveTo(-300, 44); c.lineTo(-176, -172); c.lineTo(-74, -42); c.lineTo(28, -238); c.lineTo(140, -62); c.lineTo(214, -154); c.lineTo(316, 44); c.closePath();
  }, scene, {
    base: [scene.palette[0], scene.palette[2], scene.palette[4]][el.tone % 3],
    dotColors: [scene.palette[3], scene.palette[1], scene.palette[4]],
    bounds: [-302, -240, 620, 286],
    spacing: 30,
    outlineWidth: 10,
    seed: el.tone + 11
  });
  dotFill(ctx, (c) => { c.beginPath(); c.moveTo(-228, 56); c.lineTo(-96, -92); c.lineTo(-2, 10); c.lineTo(88, -116); c.lineTo(190, 32); c.lineTo(242, 56); c.closePath(); }, scene, {
    base: [scene.palette[1], scene.palette[0], scene.palette[4]][el.tone % 3],
    dotColors: [scene.palette[4], scene.palette[0]],
    bounds: [-230, -118, 474, 176],
    spacing: 26,
    outlineWidth: 8,
    seed: el.tone + 19
  });
  dotFill(ctx, (c) => { c.beginPath(); c.moveTo(28, -238); c.lineTo(-8, -174); c.lineTo(18, -188); c.lineTo(38, -158); c.lineTo(62, -184); c.lineTo(86, -150); c.lineTo(74, -204); c.closePath(); }, scene, {
    base: scene.palette[4], dotColors: [scene.palette[3]], bounds: [-10, -240, 100, 94], spacing: 22, outlineWidth: 6, seed: el.tone + 23
  });
}

function drawGreatWall(ctx, el, scene) {
  const topPoint = (x) => -68 - Math.abs(Math.sin(x * 0.0075 + 0.6)) * 60;
  const wallPath = (c) => {
    c.beginPath();
    for (let x = -360; x <= 360; x += 24) {
      const y = topPoint(x);
      if (x === -360) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.lineTo(360, 64); c.lineTo(-360, 64); c.closePath();
  };
  dotFill(ctx, wallPath, scene, {
    base: [scene.palette[4], scene.palette[0], scene.palette[1]][el.tone % 3],
    dotColors: [scene.palette[3], scene.palette[1]],
    bounds: [-362, -136, 724, 204],
    spacing: 26,
    outlineWidth: 10,
    seed: el.tone + 29
  });
  for (let x = -345; x <= 345; x += 36) {
    const y = topPoint(x);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y - 24, 11, 0, TAU);
    ctx.fillStyle = scene.palette[0];
    ctx.fill();
    ctx.strokeStyle = scene.palette[3];
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.restore();
  }
  [-190, 174].forEach((tx, index) => {
    const ty = topPoint(tx) + 12;
    dotFill(ctx, (c) => { c.beginPath(); c.roundRect(tx - 52, ty - 154, 104, 178, 10); }, scene, {
      base: index % 2 ? scene.palette[0] : scene.palette[4],
      dotColors: index % 2 ? [scene.palette[4], scene.palette[0]] : [scene.palette[3], scene.palette[2]],
      bounds: [tx - 54, ty - 156, 108, 182],
      spacing: 24, outlineWidth: 9, seed: el.tone + 31 + index
    });
    dotFill(ctx, (c) => { c.beginPath(); c.moveTo(tx - 82, ty - 154); c.lineTo(tx - 48, ty - 202); c.lineTo(tx + 48, ty - 202); c.lineTo(tx + 82, ty - 154); c.closePath(); }, scene, {
      base: scene.palette[1], dotColors: [scene.palette[0], scene.palette[4]], bounds: [tx - 84, ty - 204, 168, 54], spacing: 22, outlineWidth: 8, seed: el.tone + 37 + index
    });
    solidDot(ctx, tx, ty - 90, 24, scene.palette[3], 1, scene.palette[4], 5);
    solidDot(ctx, tx, ty - 90, 8, scene.palette[4], 1);
  });
}

function drawPagoda(ctx, el, scene) {
  for (let tier = 0; tier < 4; tier += 1) {
    const baseY = -tier * 68;
    const bodyW = 156 - tier * 26;
    const bodyH = 62;
    const base = [scene.palette[0], scene.palette[1], scene.palette[4], scene.palette[2]][(tier + el.tone) % 4];
    const dots = base === scene.palette[4] ? [scene.palette[3], scene.palette[1]] : [scene.palette[4], scene.palette[0]];
    dotFill(ctx, (c) => { c.beginPath(); c.rect(-bodyW / 2, baseY - bodyH, bodyW, bodyH); }, scene, {
      base, dotColors: dots, bounds: [-bodyW / 2, baseY - bodyH, bodyW, bodyH], spacing: 23, outlineWidth: 8, seed: el.tone + 41 + tier
    });
    solidDot(ctx, 0, baseY - bodyH * 0.45, 15, scene.palette[3], 1, scene.palette[4], 4);
    const roofY = baseY - bodyH;
    const half = bodyW / 2;
    dotFill(ctx, (c) => {
      c.beginPath();
      c.moveTo(-half - 64, roofY + 4);
      c.quadraticCurveTo(-half - 22, roofY - 12, -half, roofY - 24);
      c.lineTo(-half + 30, roofY - 58);
      c.lineTo(half - 30, roofY - 58);
      c.lineTo(half, roofY - 24);
      c.quadraticCurveTo(half + 22, roofY - 12, half + 64, roofY + 4);
      c.quadraticCurveTo(0, roofY + 18, -half - 64, roofY + 4);
      c.closePath();
    }, scene, {
      base: [scene.palette[1], scene.palette[0], scene.palette[2]][tier % 3],
      dotColors: [scene.palette[4], scene.palette[0]],
      bounds: [-half - 64, roofY - 58, bodyW + 128, 78],
      spacing: 22, outlineWidth: 8, seed: el.tone + 47 + tier
    });
  }
  for (let i = 0; i < 3; i += 1) solidDot(ctx, 0, -356 - i * 24, 16 - i * 3, i % 2 ? scene.palette[1] : scene.palette[0], 1, scene.palette[3], 4);
}

function drawSkyscraper(ctx, el, scene) {
  const base = [scene.palette[2], scene.palette[0], scene.palette[4]][el.tone % 3];
  const dots = base === scene.palette[4] ? [scene.palette[3], scene.palette[1]] : [scene.palette[4], scene.palette[0]];
  dotFill(ctx, (c) => {
    c.beginPath();
    c.roundRect(-62, -254, 124, 256, 10);
    c.roundRect(-38, -306, 76, 54, 8);
    c.rect(-8, -356, 16, 52);
  }, scene, {
    base, dotColors: dots, bounds: [-64, -356, 128, 360], spacing: 24, outlineWidth: 10, seed: el.tone + 53
  });
  for (let row = 0; row < 7; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      solidDot(ctx, -32 + col * 32, -230 + row * 32, 9, base === scene.palette[4] ? scene.palette[3] : scene.palette[4], 0.95);
    }
  }
  solidDot(ctx, 0, -388, 13, scene.palette[1], 1, scene.palette[3], 4);
  dotFill(ctx, (c) => { c.beginPath(); c.roundRect(-132, -158, 58, 160, 8); }, scene, {
    base: scene.palette[1], dotColors: [scene.palette[4], scene.palette[0]], bounds: [-134, -160, 62, 164], spacing: 22, outlineWidth: 8, seed: el.tone + 59
  });
}

function drawTrain(ctx, el, scene) {
  const railColor = scene.palette[3];
  dottedCurve(ctx, (t) => [-470 + t * 940, 30], scene, { color: scene.palette[1], radius: 7, spacing: 34, steps: 42 });
  for (let i = 0; i < 10; i += 1) solidDot(ctx, -430 + i * 96, 16, 8, railColor, 0.9);
  const bodyPath = (c) => {
    c.beginPath();
    c.moveTo(-420, 0);
    c.lineTo(-420, -136);
    c.quadraticCurveTo(-404, -184, -330, -186);
    c.lineTo(252, -186);
    c.quadraticCurveTo(388, -178, 474, -80);
    c.quadraticCurveTo(510, -26, 452, 0);
    c.closePath();
  };
  dotFill(ctx, bodyPath, scene, {
    base: [scene.palette[4], scene.palette[2], scene.palette[0]][el.tone % 3],
    dotColors: [scene.palette[3], scene.palette[1], scene.palette[4]],
    bounds: [-422, -188, 936, 190],
    spacing: 27,
    dotScale: 1.0,
    outlineWidth: 11,
    seed: el.tone + 61
  });
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-412, -40); ctx.lineTo(438, -40); ctx.lineTo(456, -14); ctx.lineTo(-412, -8); ctx.closePath();
  ctx.fillStyle = scene.palette[1];
  ctx.fill();
  ctx.strokeStyle = scene.palette[3];
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.restore();
  for (let i = 0; i < 8; i += 1) {
    const x = -370 + i * 78;
    solidDot(ctx, x, -128, 20, scene.palette[3], 1, scene.palette[4], 4);
    solidDot(ctx, x - 4, -132, 5, scene.palette[4], 0.9);
  }
  solidDot(ctx, 360, -104, 24, scene.palette[1], 1, scene.palette[3], 5);
  solidDot(ctx, 454, -44, 11, scene.palette[4], 1, scene.palette[3], 4);
  for (const wx of [-300, -150, 0, 150, 300]) {
    solidDot(ctx, wx, 0, 34, scene.palette[3], 1, scene.palette[4], 4);
    solidDot(ctx, wx, 0, 12, scene.palette[4], 1);
  }
  for (let i = 0; i < 4; i += 1) dottedCurve(ctx, (t) => [-520 - i * 32 - t * 190, -62 - i * 30 - Math.sin(t * Math.PI) * 18], scene, { color: i % 2 ? scene.palette[1] : scene.palette[2], radius: 9 - i, spacing: 30, steps: 18 });
  dottedCurve(ctx, (t) => [-244 + t * 180, -214], scene, { color: scene.palette[3], radius: 6, spacing: 24, steps: 20 });
}

function drawPanda(ctx, el, scene) {
  const black = scene.palette[3];
  const cream = scene.palette[4];
  const yellow = scene.palette[0];
  const blue = scene.palette[2];
  dotFill(ctx, (c) => { c.beginPath(); c.ellipse(-84, -26, 72, 46, -0.1, 0, TAU); c.ellipse(84, -26, 72, 46, 0.1, 0, TAU); }, scene, {
    base: black, dotColors: [cream, yellow], bounds: [-154, -76, 310, 100], spacing: 22, outlineWidth: 9, seed: el.tone + 67
  });
  dotFill(ctx, (c) => { c.beginPath(); c.ellipse(0, -148, 156, 136, 0, 0, TAU); }, scene, {
    base: cream, dotColors: [black], bounds: [-158, -286, 316, 276], spacing: 28, outlineWidth: 10, seed: el.tone + 71
  });
  dotFill(ctx, (c) => { c.beginPath(); c.ellipse(-126, -132, 52, 84, -0.55, 0, TAU); }, scene, {
    base: black, dotColors: [cream, yellow], bounds: [-178, -216, 104, 168], spacing: 20, outlineWidth: 9, seed: el.tone + 73
  });
  dotFill(ctx, (c) => { c.beginPath(); c.ellipse(126, -132, 52, 84, 0.55, 0, TAU); }, scene, {
    base: black, dotColors: [cream, yellow], bounds: [74, -216, 104, 168], spacing: 20, outlineWidth: 9, seed: el.tone + 79
  });
  dotFill(ctx, (c) => { c.beginPath(); c.arc(-72, -326, 38, 0, TAU); c.arc(72, -326, 38, 0, TAU); }, scene, {
    base: black, dotColors: [cream, yellow], bounds: [-112, -366, 224, 80], spacing: 20, outlineWidth: 9, seed: el.tone + 83
  });
  dotFill(ctx, (c) => { c.beginPath(); c.ellipse(0, -272, 116, 98, 0, 0, TAU); }, scene, {
    base: cream, dotColors: [black], bounds: [-118, -372, 236, 200], spacing: 26, outlineWidth: 10, seed: el.tone + 89
  });
  dotFill(ctx, (c) => { c.beginPath(); c.ellipse(-42, -282, 28, 39, -0.55, 0, TAU); c.ellipse(42, -282, 28, 39, 0.55, 0, TAU); }, scene, {
    base: black, dotColors: [cream], bounds: [-76, -324, 152, 86], spacing: 18, outlineWidth: 7, seed: el.tone + 97
  });
  solidDot(ctx, -38, -286, 12, cream, 1, black, 4);
  solidDot(ctx, 38, -286, 12, cream, 1, black, 4);
  solidDot(ctx, -38, -286, 5, black, 1);
  solidDot(ctx, 38, -286, 5, black, 1);
  solidDot(ctx, 0, -242, 13, black, 1, cream, 4);
  ctx.save();
  ctx.strokeStyle = black;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, -238, 26, 0.25, 2.9);
  ctx.stroke();
  ctx.restore();
  dotFill(ctx, (c) => { c.beginPath(); c.ellipse(-62, -136, 54, 38, 0.15, 0, TAU); c.ellipse(62, -136, 54, 38, -0.15, 0, TAU); }, scene, {
    base: yellow, dotColors: [black], bounds: [-118, -176, 236, 80], spacing: 20, outlineWidth: 7, seed: el.tone + 101
  });
  dotFill(ctx, (c) => { c.beginPath(); c.moveTo(150, -100); c.quadraticCurveTo(196, -230, 236, -360); c.lineTo(268, -356); c.quadraticCurveTo(224, -218, 184, -88); c.closePath(); }, scene, {
    base: blue, dotColors: [cream, black], bounds: [148, -362, 124, 276], spacing: 22, outlineWidth: 8, seed: el.tone + 107
  });
  for (let i = 0; i < 3; i += 1) solidDot(ctx, 194 + i * 16, -154 - i * 72, 9, cream, 0.9, black, 3);
  dotFill(ctx, (c) => { c.beginPath(); c.ellipse(246, -322, 54, 19, -0.55, 0, TAU); c.ellipse(196, -286, 48, 17, 0.65, 0, TAU); }, scene, {
    base: blue, dotColors: [cream], bounds: [148, -350, 154, 90], spacing: 18, outlineWidth: 6, seed: el.tone + 109
  });
}

function drawBamboo(ctx, el, scene) {
  const stalks = [[-88, -390, 0.05], [-10, -432, 0], [70, -364, -0.05]];
  stalks.forEach(([x, top, lean], index) => {
    dotFill(ctx, (c) => { c.beginPath(); c.moveTo(x - 18, 0); c.quadraticCurveTo(x + lean * 120 - 14, top * 0.5, x + lean * 340 - 10, top); c.lineTo(x + lean * 340 + 10, top); c.quadraticCurveTo(x + lean * 120 + 14, top * 0.5, x + 18, 0); c.closePath(); }, scene, {
      base: [scene.palette[5], scene.palette[2], scene.palette[0]][index % 3],
      dotColors: [scene.palette[4], scene.palette[3]],
      bounds: [x - 70, top, 150, -top + 10],
      spacing: 22, outlineWidth: 8, seed: el.tone + 113 + index
    });
    for (let y = -68; y > top + 24; y -= 68) {
      const sx = x + lean * (Math.abs(y) * 0.8);
      solidDot(ctx, sx, y, 10, scene.palette[3], 1, scene.palette[4], 3);
    }
  });
  const leaves = [[-28, -330, -0.6], [38, -366, 0.5], [-18, -238, -0.8], [78, -282, 0.74], [100, -226, -0.24], [-82, -190, 0.68]];
  leaves.forEach(([x, y, rot], i) => {
    dotFill(ctx, (c) => { c.beginPath(); c.ellipse(x, y, 46, 15, rot, 0, TAU); }, scene, {
      base: [scene.palette[2], scene.palette[5]][i % 2], dotColors: [scene.palette[4], scene.palette[0]], bounds: [x - 50, y - 30, 100, 60], spacing: 19, outlineWidth: 6, seed: el.tone + 127 + i
    });
  });
}

function dottedEllipse(ctx, cx, cy, rx, ry, rotation, base, dotColors, scene, seed, outlineWidth = 9) {
  const path = (c) => { c.beginPath(); c.ellipse(cx, cy, rx, ry, rotation, 0, TAU); };
  dotFill(ctx, path, scene, { base, dotColors, bounds: [cx - rx * 1.2, cy - rx * 1.2 - ry, rx * 2.4, rx * 2.4 + ry * 2], spacing: Math.max(20, Math.min(rx, ry) * 0.35), outlineWidth, seed });
}

function drawDragon(ctx, el, scene) {
  const segments = [[-410, -30, 78, 62], [-320, -110, 84, 68], [-215, -48, 90, 68], [-105, -118, 92, 70], [10, -22, 94, 72], [125, 56, 92, 68], [238, -12, 88, 66], [345, -86, 82, 62], [438, -28, 76, 58]];
  segments.forEach(([x, y, rx, ry], i) => {
    const base = [scene.palette[0], scene.palette[1], scene.palette[2], scene.palette[4]][i % 4];
    const dots = base === scene.palette[4] ? [scene.palette[3], scene.palette[1]] : [scene.palette[4], scene.palette[0]];
    dottedEllipse(ctx, x, y, rx, ry, 0, base, dots, scene, el.tone + 131 + i, 9);
  });
  for (let i = 0; i < segments.length - 1; i += 1) {
    const [x1, y1] = segments[i], [x2, y2] = segments[i + 1];
    const count = 4;
    for (let k = 1; k < count; k += 1) {
      const t = k / count;
      solidDot(ctx, lerp(x1, x2, t), lerp(y1, y2, t) - 58 - (i % 2) * 10, 10, scene.palette[3], 0.95, scene.palette[4], 3);
    }
  }
  [2, 4, 6].forEach((index, i) => {
    const [x, y] = segments[index];
    const dir = i % 2 ? 1 : -1;
    dotFill(ctx, (c) => { c.beginPath(); c.ellipse(x, y + 72, 38, 24, dir * 0.5, 0, TAU); }, scene, {
      base: scene.palette[1], dotColors: [scene.palette[4], scene.palette[0]], bounds: [x - 50, y + 38, 100, 72], spacing: 20, outlineWidth: 7, seed: el.tone + 151 + i
    });
    for (let k = 0; k < 3; k += 1) solidDot(ctx, x - 22 + k * 22, y + 96, 9, scene.palette[0], 1, scene.palette[3], 3);
  });
  dotFill(ctx, (c) => {
    c.beginPath();
    c.moveTo(392, -62); c.quadraticCurveTo(486, -110, 556, -58); c.quadraticCurveTo(594, -28, 548, 12); c.quadraticCurveTo(482, 44, 406, 8); c.closePath();
  }, scene, {
    base: scene.palette[0], dotColors: [scene.palette[3], scene.palette[4], scene.palette[1]], bounds: [388, -112, 214, 162], spacing: 22, outlineWidth: 10, seed: el.tone + 157
  });
  dotFill(ctx, (c) => { c.beginPath(); c.ellipse(540, -12, 46, 32, 0.16, 0, TAU); }, scene, {
    base: scene.palette[1], dotColors: [scene.palette[4], scene.palette[0]], bounds: [490, -48, 100, 74], spacing: 20, outlineWidth: 8, seed: el.tone + 163
  });
  for (let i = 0; i < 4; i += 1) {
    ctx.save();
    ctx.translate(508 + i * 12, 8);
    ctx.rotate((i - 1.5) * 0.12);
    ctx.beginPath();
    ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.lineTo(0, 24); ctx.closePath();
    ctx.fillStyle = scene.palette[4]; ctx.fill();
    ctx.strokeStyle = scene.palette[3]; ctx.lineWidth = 4; ctx.stroke();
    ctx.restore();
  }
  dottedCurve(ctx, (t) => [478 - t * 90, -70 - Math.sin(t * Math.PI) * 42 + t * 80], scene, { color: scene.palette[1], radius: 8, spacing: 22, steps: 24 });
  dottedCurve(ctx, (t) => [510 + t * 122, -52 - Math.sin(t * Math.PI) * 24 + t * 26], scene, { color: scene.palette[0], radius: 8, spacing: 24, steps: 22 });
  dottedCurve(ctx, (t) => [530 + t * 110, 0 + Math.sin(t * Math.PI) * 38 + t * 20], scene, { color: scene.palette[2], radius: 8, spacing: 24, steps: 22 });
  dotFill(ctx, (c) => { c.beginPath(); c.moveTo(460, -82); c.quadraticCurveTo(474, -164, 532, -186); c.lineTo(546, -156); c.quadraticCurveTo(502, -138, 496, -84); c.closePath(); }, scene, {
    base: scene.palette[0], dotColors: [scene.palette[4], scene.palette[0]], bounds: [458, -188, 92, 110], spacing: 20, outlineWidth: 8, seed: el.tone + 167
  });
  solidDot(ctx, 520, -74, 18, scene.palette[4], 1, scene.palette[3], 4);
  solidDot(ctx, 522, -76, 9, scene.palette[3], 1);
  solidDot(ctx, 558, -30, 7, scene.palette[3], 1);
  dotFill(ctx, (c) => { c.beginPath(); c.arc(646, -134, 54, 0, TAU); }, scene, {
    base: scene.palette[0], dotColors: [scene.palette[1], scene.palette[3], scene.palette[4]], bounds: [590, -190, 112, 112], spacing: 22, outlineWidth: 9, seed: el.tone + 173
  });
  solidDot(ctx, 646, -134, 13, scene.palette[4], 1, scene.palette[3], 3);
}

function drawBridge(ctx, el, scene) {
  dotFill(ctx, (c) => { c.beginPath(); c.moveTo(-390, 0); c.quadraticCurveTo(0, -176, 390, 0); c.lineTo(390, 46); c.quadraticCurveTo(0, -102, -390, 46); c.closePath(); }, scene, {
    base: [scene.palette[0], scene.palette[1], scene.palette[4]][el.tone % 3],
    dotColors: [scene.palette[3], scene.palette[4], scene.palette[2]],
    bounds: [-392, -150, 784, 200], spacing: 28, outlineWidth: 10, seed: el.tone + 179
  });
  for (let i = -5; i <= 5; i += 1) {
    const t = (i + 5) / 10;
    const x = -360 + t * 720;
    const y = -42 - Math.sin(t * Math.PI) * 150;
    solidDot(ctx, x, y, 12, scene.palette[3], 1, scene.palette[4], 3);
  }
  for (let i = 0; i < 3; i += 1) dottedCurve(ctx, (t) => [-330 + t * 660, 86 + i * 22 + Math.sin(t * Math.PI * 6) * 16], scene, { color: scene.palette[2], radius: 9 - i * 2, spacing: 30, steps: 36 });
}

function drawBoat(ctx, el, scene) {
  dotFill(ctx, (c) => { c.beginPath(); c.moveTo(-156, 0); c.quadraticCurveTo(-90, 68, 0, 68); c.quadraticCurveTo(98, 68, 162, 0); c.lineTo(118, -10); c.quadraticCurveTo(0, 18, -118, -10); c.closePath(); }, scene, {
    base: scene.palette[1], dotColors: [scene.palette[0], scene.palette[4]], bounds: [-160, -14, 326, 86], spacing: 24, outlineWidth: 9, seed: el.tone + 181
  });
  ctx.save(); ctx.strokeStyle = scene.palette[3]; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(0, -186); ctx.stroke(); ctx.restore();
  dotFill(ctx, (c) => { c.beginPath(); c.moveTo(8, -180); c.quadraticCurveTo(104, -132, 128, -34); c.lineTo(8, -36); c.closePath(); }, scene, {
    base: scene.palette[4], dotColors: [scene.palette[3], scene.palette[1]], bounds: [6, -182, 126, 150], spacing: 22, outlineWidth: 8, seed: el.tone + 191
  });
  dotFill(ctx, (c) => { c.beginPath(); c.moveTo(-8, -154); c.quadraticCurveTo(-76, -118, -96, -38); c.lineTo(-8, -38); c.closePath(); }, scene, {
    base: scene.palette[0], dotColors: [scene.palette[1], scene.palette[4]], bounds: [-98, -156, 92, 122], spacing: 21, outlineWidth: 8, seed: el.tone + 193
  });
  for (let i = 0; i < 3; i += 1) dottedCurve(ctx, (t) => [-210 + t * 430, 96 + i * 22 + Math.sin(t * Math.PI * 5) * 12], scene, { color: i % 2 ? scene.palette[1] : scene.palette[2], radius: 9 - i * 2, spacing: 30, steps: 32 });
}

function drawLantern(ctx, el, scene) {
  dottedCurve(ctx, (t) => [-64 + t * 100, -Math.sin(t * Math.PI) * 24], scene, { color: scene.palette[3], radius: 8, spacing: 22, steps: 20 });
  for (let i = 0; i < 3; i += 1) solidDot(ctx, 34, 10 + i * 18, 6, scene.palette[3], 1);
  dotFill(ctx, (c) => { c.beginPath(); c.ellipse(34, 106, 48, 58, 0, 0, TAU); }, scene, {
    base: [scene.palette[0], scene.palette[1], scene.palette[2]][el.tone % 3],
    dotColors: [scene.palette[4], scene.palette[3]],
    bounds: [-16, 46, 100, 122], spacing: 21, outlineWidth: 9, seed: el.tone + 197
  });
  for (let i = -1; i <= 1; i += 1) dottedCurve(ctx, (t) => [34 + i * 20 + Math.sin(t * Math.PI) * i * 14, 58 + t * 96], scene, { color: scene.palette[3], radius: 5, spacing: 24, steps: 14 });
  dotFill(ctx, (c) => { c.beginPath(); c.roundRect(14, 42, 40, 16, 5); c.roundRect(14, 154, 40, 16, 5); }, scene, {
    base: scene.palette[3], dotColors: [scene.palette[4]], bounds: [14, 42, 40, 128], spacing: 18, outlineWidth: 6, seed: el.tone + 199
  });
  for (let i = -1; i <= 1; i += 1) dottedCurve(ctx, (t) => [34 + i * 12, 170 + t * 48], scene, { color: i === 0 ? scene.palette[1] : scene.palette[3], radius: 5, spacing: 18, steps: 8 });
}

function drawTree(ctx, el, scene) {
  dotFill(ctx, (c) => { c.beginPath(); c.moveTo(-22, 0); c.quadraticCurveTo(-12, -120, -4, -230); c.lineTo(20, -230); c.quadraticCurveTo(18, -110, 30, 0); c.closePath(); }, scene, {
    base: scene.palette[2], dotColors: [scene.palette[4], scene.palette[3]], bounds: [-24, -232, 58, 234], spacing: 22, outlineWidth: 8, seed: el.tone + 211
  });
  const pads = [[-120, -262, 86, 70], [12, -306, 104, 82], [132, -256, 88, 70]];
  pads.forEach(([x, y, rx, ry], i) => {
    dotFill(ctx, (c) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); }, scene, {
      base: [scene.palette[5], scene.palette[2], scene.palette[4]][i % 3],
      dotColors: [scene.palette[3], scene.palette[0], scene.palette[4]],
      bounds: [x - rx - 4, y - ry - 4, rx * 2 + 8, ry * 2 + 8],
      spacing: 23, outlineWidth: 9, seed: el.tone + 223 + i
    });
  });
  for (let i = 0; i < 5; i += 1) solidDot(ctx, -180 + i * 86, -340 - (i % 2) * 28, 9, [scene.palette[1], scene.palette[0], scene.palette[3]][i % 3], 0.85, scene.palette[3], 3);
}

function drawElement(ctx, el, scene) {
  const draw = {
    orb: drawOrb, cloud: drawCloud, mountain: drawMountain, 'great-wall': drawGreatWall, pagoda: drawPagoda,
    skyscraper: drawSkyscraper, train: drawTrain, panda: drawPanda, bamboo: drawBamboo, dragon: drawDragon,
    bridge: drawBridge, boat: drawBoat, lantern: drawLantern, tree: drawTree
  }[el.type] || drawCloud;
  ctx.save();
  ctx.translate(el.x, el.y);
  ctx.scale(el.flip ? -el.scale : el.scale, el.scale);
  draw(ctx, el, scene);
  ctx.restore();
}

function drawDotFrame(ctx, scene) {
  const palette = scene.palette;
  const count = scene.borderDots;
  const rows = [[20, 7, 0], [54, 11, 1]];
  rows.forEach(([inset, radius, rowIndex]) => {
    for (let i = 0; i < count; i += 1) {
      const x = 44 + (i + 0.5) * ((WIDTH - 88) / count);
      const r = radius + (i % 3) * 3;
      solidDot(ctx, x, inset + 8, r, palette[(i + rowIndex) % 6], 0.96, palette[3], 3.2);
      solidDot(ctx, x, HEIGHT - inset - 8, r, palette[(i + rowIndex + 2) % 6], 0.96, palette[3], 3.2);
    }
  });
  for (let i = 0; i < Math.round(count * 0.62); i += 1) {
    const y = 86 + (i + 0.5) * ((HEIGHT - 172) / Math.round(count * 0.62));
    const r = 9 + (i % 3) * 3;
    solidDot(ctx, 26, y, r, palette[(i + 1) % 6], 0.96, palette[3], 3.2);
    solidDot(ctx, WIDTH - 26, y, r, palette[(i + 4) % 6], 0.96, palette[3], 3.2);
  }
}

function paintPolkaScene(ctx, scene) {
  ctx.fillStyle = scene.background;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  scene.fields.forEach((field, index) => drawField(ctx, field, scene, index));
  scene.elements.forEach((element) => drawElement(ctx, element, scene));
  drawDotFrame(ctx, scene);

  scene.accentDots.forEach((dot) => {
    if (dot.ring) solidDot(ctx, dot.x, dot.y, dot.r, dot.color, dot.alpha, scene.palette[3], 3.4);
    else solidDot(ctx, dot.x, dot.y, dot.r, dot.color, dot.alpha);
  });

  const rng = createRng(hashString(`polka-specks:${scene.seed}`));
  for (let i = 0; i < 42; i += 1) {
    solidDot(ctx, 100 + rng.next() * (WIDTH - 200), 100 + rng.next() * (HEIGHT - 200), 2 + rng.next() * 6, scene.palette[rng.int(0, 5)], 0.58 + rng.next() * 0.34);
  }
}

export function getPolkaLayer(scene) {
  let layer = polkaCache.get(scene);
  if (!layer) {
    layer = createSurface(WIDTH, HEIGHT);
    paintPolkaScene(layer.getContext('2d'), scene);
    polkaCache.set(scene, layer);
  }
  return layer;
}

export function drawPolkaScene(ctx, scene, frame = {}) {
  const time = frame.time || 0;
  const intro = frame.intro ?? 1;
  const reducedMotion = Boolean(frame.reducedMotion);
  const layer = getPolkaLayer(scene);

  ctx.fillStyle = scene.background;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const motion = reducedMotion ? 0 : 1;
  const driftX = Math.sin(time * 0.35 + 0.4) * 4.2 * motion;
  const driftY = Math.cos(time * 0.29) * 3 * motion;
  const scale = 1.012 + Math.sin(time * 0.42) * 0.004 * motion + (1 - intro) * 0.024;

  ctx.save();
  ctx.globalAlpha = intro;
  ctx.translate(WIDTH / 2 + driftX, HEIGHT / 2 + driftY);
  ctx.scale(scale, scale);
  ctx.translate(-WIDTH / 2, -HEIGHT / 2);
  ctx.drawImage(layer, 0, 0);
  ctx.restore();

  scene.floatingDots.forEach((dot) => {
    const phase = time * dot.speed + dot.phase;
    const x = dot.x + Math.cos(phase) * dot.orbitX * motion;
    const y = dot.y + Math.sin(phase * 0.9) * dot.orbitY * motion;
    const r = dot.r * (1 + Math.sin(phase * 1.7) * 0.08 * motion);
    if (dot.ring) solidDot(ctx, x, y, r, dot.color, intro * 0.88, scene.palette[3], 4);
    else solidDot(ctx, x, y, r, dot.color, intro * 0.86);
  });
}

export { WIDTH, HEIGHT };
