import { createRng, hashString } from '../../../../shared/deterministic.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const TAU = Math.PI * 2;
const MOTIFS = new Set(['savanna-acacia', 'railway-bridge', 'port-market', 'baobab-river', 'campus-drum', 'solar-savanna']);
const DEFAULT_PALETTE = ['#1d1a17', '#4d463d', '#9d3b2c', '#b88a4f', '#f2e7d0'];
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function wavePoints(x0, x1, y, amplitude, segments, phase = 0) {
  const points = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    points.push([x0 + (x1 - x0) * t, y + Math.sin(t * TAU * 1.35 + phase) * amplitude + Math.sin(t * 9.2 + phase * 0.7) * amplitude * 0.22]);
  }
  return points;
}

function arcPoints(cx, cy, rx, ry, start, end, segments = 12) {
  const points = [];
  for (let i = 0; i <= segments; i += 1) {
    const angle = start + (end - start) * (i / segments);
    points.push([cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry]);
  }
  return points;
}

export function planCursiveScene(snapshot) {
  const seed = Number(snapshot.seed) >>> 0;
  const theme = snapshot.theme || {};
  // News keywords shift the brushwork through a deterministic salt, but are never drawn as readable characters.
  const keywordSalt = Array.isArray(theme.glyphs) ? theme.glyphs.join('|') : '';
  const rng = createRng(hashString(`cursive:${seed}:${keywordSalt}`));
  const palette = Array.isArray(theme.palette) && theme.palette.length >= 5 ? theme.palette.slice(0, 5) : DEFAULT_PALETTE;
  const motif = MOTIFS.has(theme.motif) ? theme.motif : 'savanna-acacia';
  const dryBrush = clamp(Number(theme.dryBrush) || 0.68, 0.35, 0.95);
  const targetStrokes = clamp(Number(theme.strokeCount) || 42, 30, 72);
  const side = seed % 2 ? 1 : -1;
  const shift = side > 0 ? -110 : 110;
  const strokes = [];
  const dots = [];
  const washes = [];

  const add = (points, width, options = {}) => {
    strokes.push({
      id: `stroke-${strokes.length}`,
      points: points.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]),
      width,
      color: options.color || palette[0],
      alpha: options.alpha ?? 0.9,
      dry: options.dry ?? dryBrush,
      cap: options.cap ?? 0.62,
      seed: rng.int(1, 999999)
    });
  };
  const addDot = (x, y, radius, options = {}) => {
    dots.push({
      id: `dot-${dots.length}`,
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
      radius,
      color: options.color || palette[0],
      alpha: options.alpha ?? 0.82,
      squash: options.squash ?? (0.7 + rng.next() * 0.55),
      rotation: options.rotation ?? ((rng.next() - 0.5) * 1.2)
    });
  };

  const sun = {
    x: (side > 0 ? 1390 : 500) + rng.int(-35, 35),
    y: 278 + rng.int(-28, 28),
    r: 92 + rng.int(-16, 22)
  };
  washes.push({ x: sun.x, y: sun.y, rx: sun.r * 1.9, ry: sun.r * 1.55, color: palette[3], alpha: 0.075 });

  add(wavePoints(90, 1830, 618 + shift * 0.12, 28, 8, 0.4), 13, { color: palette[1], alpha: 0.38, dry: 0.82 });
  add(wavePoints(150, 1770, 668, 17, 7, 1.7), 8, { color: palette[0], alpha: 0.27, dry: 0.8 });
  const ridge = [];
  for (let i = 0; i <= 8; i += 1) {
    const x = 120 + (i / 8) * 1680;
    const y = 486 + Math.sin(i * 1.35 + (seed % 17)) * 55 + (i % 2 ? -26 : 18);
    ridge.push([x, y]);
  }
  add(ridge, 18, { color: palette[0], alpha: 0.3, dry: 0.84, cap: 0.5 });

  for (let i = 0; i < 3; i += 1) {
    add(arcPoints(sun.x, sun.y, sun.r - i * 8, sun.r - i * 7, 0.16 + i * 0.28, 5.75 + i * 0.12, 12), 25 - i * 6, {
      color: palette[3],
      alpha: 0.62 - i * 0.13,
      dry: dryBrush * 0.88
    });
  }
  add([[sun.x - 34, sun.y + 20], [sun.x - 8, sun.y - 8], [sun.x + 30, sun.y + 18]], 12, { color: palette[0], alpha: 0.44, dry: 0.7 });

  if (motif === 'savanna-acacia') {
    const x = 610 + shift * 1.5 + rng.int(-36, 36);
    const ground = 860;
    add([[x, ground], [x - 26, 720], [x + 20, 600], [x - 10, 505]], 40, { alpha: 0.9, dry: 0.62 });
    add([[x - 6, 592], [x - 120, 526], [x - 245, 496]], 24, { alpha: 0.86, dry: 0.72 });
    add([[x + 6, 588], [x + 132, 520], [x + 278, 486]], 24, { alpha: 0.86, dry: 0.72 });
    for (let i = 0; i < 4; i += 1) {
      const y = 456 + i * 25 + rng.int(-10, 10);
      add(wavePoints(x - 305 + rng.int(-28, 28), x + 335 + rng.int(-28, 28), y, 18, 9, i * 1.1), 27 - i * 3, {
        alpha: 0.86,
        dry: 0.88
      });
    }
    const x2 = (side > 0 ? 1460 : 460) + rng.int(-35, 35);
    add([[x2, 710], [x2 - 12, 616], [x2 + 12, 542]], 20, { alpha: 0.64, dry: 0.76 });
    add([[x2, 604], [x2 - 88, 554], [x2 - 146, 546]], 13, { alpha: 0.62 });
    add([[x2 + 4, 598], [x2 + 96, 542], [x2 + 154, 532]], 13, { alpha: 0.62 });
    for (let i = 0; i < 3; i += 1) add(wavePoints(x2 - 162, x2 + 170, 515 + i * 17, 10, 6, i), 14, { alpha: 0.58, dry: 0.84 });
    for (let i = 0; i < 10; i += 1) {
      const gx = 180 + i * 168 + rng.int(-40, 40);
      const gy = 890 + rng.int(-45, 45);
      add([[gx, gy], [gx + rng.int(-16, 16), gy - 60 - rng.int(0, 44)]], 8, { alpha: 0.43, dry: 0.84 });
    }
    for (let i = 0; i < 6; i += 1) addDot(760 + i * 48 + rng.int(-10, 10), 706 + rng.int(-6, 6), 9 + rng.int(0, 4), { alpha: 0.54 });
  } else if (motif === 'railway-bridge') {
    const deck = [[86, 764], [420, 694], [820, 654], [1240, 662], [1600, 706], [1842, 672]];
    add(deck, 28, { alpha: 0.88, dry: 0.68 });
    add(deck.map(([x, y]) => [x, y - 18]), 10, { alpha: 0.72, dry: 0.55 });
    const piers = [[350, 716], [710, 672], [1070, 656], [1430, 682], [1730, 690]];
    piers.forEach(([x, y]) => {
      add([[x, y], [x - 14, 930], [x + 28, 952]], 27, { alpha: 0.8, dry: 0.64 });
    });
    const trainX = 690 + shift * 1.15;
    add([[trainX, 560], [trainX + 220, 546], [trainX + 440, 554], [trainX + 560, 574]], 48, { alpha: 0.93, dry: 0.58 });
    add([[trainX + 520, 560], [trainX + 622, 586], [trainX + 620, 626]], 30, { alpha: 0.87, dry: 0.62 });
    for (let i = 0; i < 4; i += 1) add([[trainX + 72 + i * 102, 530], [trainX + 124 + i * 102, 527]], 12, { color: palette[4], alpha: 0.82, dry: 0.28 });
    add([[trainX - 190, 602], [trainX + 30, 586]], 12, { color: palette[1], alpha: 0.52, dry: 0.82 });
    add([[trainX - 125, 624], [trainX + 90, 610]], 8, { color: palette[1], alpha: 0.42, dry: 0.82 });
    for (let i = 0; i < 6; i += 1) {
      const bx = 250 + i * 264 + rng.int(-50, 50);
      const bh = 72 + rng.int(0, 92);
      add([[bx, 560], [bx - 3, 560 - bh], [bx + 22, 560 - bh - 18], [bx + 25, 560]], 16 + (i % 2) * 5, { alpha: 0.38, dry: 0.58 });
    }
    for (let i = 0; i < 3; i += 1) add(wavePoints(880 + i * 245, 1040 + i * 245, 310 + i * 42, 18, 5, i), 12, { color: palette[1], alpha: 0.3, dry: 0.82 });
  } else if (motif === 'port-market') {
    for (let i = 0; i < 4; i += 1) add(wavePoints(120, 1800, 850 + i * 44, 22, 9, i * 1.3), 17 - i * 2, { color: palette[1], alpha: 0.44 + i * 0.05, dry: 0.82 });
    const craneXs = [440 + shift * 0.55, 960 + shift * 0.55, 1460 + shift * 0.55];
    craneXs.forEach((x, index) => {
      const baseY = 806;
      const topY = 360 + (index % 2) * 38;
      add([[x, baseY], [x, topY]], 22, { alpha: 0.86, dry: 0.62 });
      add([[x - 92, topY + 42], [x, topY], [x + 252, topY - 28]], 24, { alpha: 0.88, dry: 0.6 });
      add([[x + 246, topY - 22], [x + 246, 540]], 8, { alpha: 0.68, dry: 0.62 });
      add([[x - 18, topY + 10], [x - 120, topY + 112]], 10, { alpha: 0.6, dry: 0.7 });
      addDot(x + 246, 556, 12, { alpha: 0.8 });
    });
    const stackX = 270 + (side > 0 ? 36 : -36);
    for (let row = 0; row < 3; row += 1) {
      for (let col = 0; col < 3; col += 1) {
        const bx = stackX + col * 170 + row * 18;
        const by = 650 + row * 55;
        add([[bx, by], [bx + 132, by - 4 + (row % 2 ? 6 : -4)]], 40, {
          color: [palette[0], palette[1], palette[3], palette[2]][(row + col) % 4],
          alpha: 0.76,
          dry: 0.8
        });
        add([[bx + 8, by + 22], [bx + 126, by + 20]], 8, { color: palette[4], alpha: 0.24, dry: 0.4 });
      }
    }
    const mx = side > 0 ? 1430 : 430;
    add(arcPoints(mx, 840, 95, 42, Math.PI, TAU, 8), 16, { alpha: 0.8 });
    add([[mx, 840], [mx, 930]], 10, { alpha: 0.72 });
    add(arcPoints(mx + 180, 875, 75, 34, Math.PI, TAU, 8), 14, { alpha: 0.68 });
    add([[mx + 180, 875], [mx + 180, 950]], 9, { alpha: 0.6 });
    for (let i = 0; i < 4; i += 1) {
      const px = mx - 72 + i * 78;
      addDot(px, 904 + rng.int(-10, 10), 13, { alpha: 0.8 });
      add([[px, 922], [px - rng.int(0, 12), 976]], 12, { alpha: 0.72, dry: 0.62 });
    }
  } else if (motif === 'baobab-river') {
    const x = 430 + shift * 1.5;
    const ground = 900;
    add([[x, ground], [x - 18, 690], [x + 12, 540], [x - 4, 470]], 58, { alpha: 0.9, dry: 0.62 });
    add([[x - 4, 560], [x - 142, 486], [x - 258, 432]], 24, { alpha: 0.84, dry: 0.72 });
    add([[x + 8, 550], [x + 136, 472], [x + 258, 456]], 24, { alpha: 0.84, dry: 0.72 });
    add([[x - 2, 520], [x - 90, 410], [x - 162, 360]], 20, { alpha: 0.75 });
    add([[x + 10, 520], [x + 96, 416], [x + 176, 368]], 20, { alpha: 0.75 });
    for (let i = 0; i < 5; i += 1) {
      const tx = x - 214 + i * 106;
      add([[tx, 412 - (i % 2) * 38], [tx + rng.int(-25, 25), 356 - (i % 2) * 26], [tx + rng.int(-42, 42), 302]], 14, { alpha: 0.66, dry: 0.84 });
    }
    const x2 = side > 0 ? 1480 : 520;
    add([[x2, 750], [x2 - 10, 650], [x2 + 8, 570]], 28, { alpha: 0.66, dry: 0.72 });
    add([[x2 + 2, 640], [x2 - 88, 585], [x2 - 142, 576]], 13, { alpha: 0.6 });
    add([[x2 + 4, 632], [x2 + 90, 580], [x2 + 146, 568]], 13, { alpha: 0.6 });
    for (let i = 0; i < 4; i += 1) add(wavePoints(140 + i * 20, 1800 - i * 30, 700 + i * 70, 36, 10, i * 1.4), 18 + i * 2, { color: palette[1], alpha: 0.45, dry: 0.82 });
    const bx = 980 + shift;
    const by = 808;
    add(arcPoints(bx, by, 85, 20, 0.1, Math.PI - 0.1, 8), 16, { alpha: 0.82 });
    add([[bx, by - 10], [bx, by - 116]], 10, { alpha: 0.78 });
    add([[bx, by - 105], [bx + 68, by - 30], [bx + 4, by - 30]], 12, { alpha: 0.62, dry: 0.72 });
    addDot(bx - 24, by - 30, 9, { alpha: 0.8 });
    addDot(bx + 20, by - 30, 9, { alpha: 0.8 });
    for (let i = 0; i < 8; i += 1) {
      const gx = 180 + i * 210 + rng.int(-50, 50);
      const gy = 930 + rng.int(-30, 20);
      add([[gx, gy], [gx + rng.int(-20, 20), gy - 68 - rng.int(0, 50)]], 8, { alpha: 0.42, dry: 0.84 });
    }
  } else if (motif === 'campus-drum') {
    const cx = 960 + shift * 0.8;
    const cy = 762;
    washes.push({ x: cx, y: cy + 18, rx: 320, ry: 186, color: palette[3], alpha: 0.06 });
    for (let i = 0; i < 3; i += 1) add(arcPoints(cx, cy, 152 - i * 10, 88 - i * 6, 0.1 + i * 0.2, TAU - 0.4 + i * 0.1, 16), 26 - i * 5, { alpha: 0.86 - i * 0.08, dry: 0.55 });
    add([[cx - 80, cy + 60], [cx - 142, cy + 190], [cx - 42, cy + 188]], 20, { alpha: 0.72 });
    add([[cx + 80, cy + 60], [cx + 142, cy + 190], [cx + 42, cy + 188]], 20, { alpha: 0.72 });
    for (let i = -2; i <= 2; i += 1) add([[cx + i * 48, cy - 55], [cx + i * 40, cy + 55]], 8, { alpha: 0.36, dry: 0.7 });
    const people = [[cx - 320, 690], [cx - 248, 836], [cx + 292, 682], [cx + 258, 854], [cx, 944]];
    people.forEach(([px, py], index) => {
      addDot(px, py - 90, 16, { alpha: 0.88 });
      add([[px, py - 64], [px - 32, py + 16], [px + 32, py + 30]], 18, { alpha: 0.82, dry: 0.65 });
      add([[px - 10, py - 30], [px + (index % 2 ? 92 : -92), py + 10]], 11, { alpha: 0.72 });
    });
    for (let i = 0; i < 4; i += 1) add(arcPoints(cx, cy, 228 + i * 44, 130 + i * 26, Math.PI * 0.04, Math.PI * 0.93, 8), 10, { color: palette[1], alpha: 0.4, dry: 0.82 });
    const pavilionX = side > 0 ? 300 : 1230;
    add([[pavilionX, 720], [pavilionX, 530], [pavilionX + 130, 488], [pavilionX + 260, 530], [pavilionX + 260, 720]], 20, { alpha: 0.36, dry: 0.72 });
    for (let i = 0; i < 3; i += 1) add([[pavilionX + 40 + i * 90, 710], [pavilionX + 40 + i * 90, 558]], 10, { alpha: 0.3 });
  } else {
    const baseX = 330 + shift * 1.1;
    const baseY = 742;
    const turbineBase = side > 0 ? 980 : 720;
    for (let i = 0; i < 2; i += 1) {
      const tx = turbineBase + i * 212;
      const hubY = 416;
      add([[tx, 740], [tx, hubY]], 14, { alpha: 0.58, dry: 0.58 });
      add([[tx, hubY], [tx, hubY - 96]], 9, { alpha: 0.6 });
      add([[tx, hubY], [tx + 80, hubY + 46]], 9, { alpha: 0.55 });
      add([[tx, hubY], [tx - 78, hubY + 52]], 9, { alpha: 0.55 });
      addDot(tx, hubY, 11, { alpha: 0.75 });
    }
    for (let row = 0; row < 2; row += 1) {
      for (let col = 0; col < 3; col += 1) {
        const px = baseX + col * 276 + row * 58;
        const py = baseY + row * 132;
        add([[px - 95, py + 40], [px + 70, py - 30]], 28, { alpha: 0.74, dry: 0.62, color: palette[0] });
        add([[px - 95, py + 40], [px + 70, py - 30]], 8, { alpha: 0.4, dry: 0.45, color: palette[4] });
        add([[px - 22, py + 10], [px - 8, py + 45]], 8, { alpha: 0.56 });
      }
    }
    for (let i = 0; i < 5; i += 1) add(wavePoints(130 + i * 10, 1810 - i * 10, 902 + i * 22, 14, 8, i), 10, { alpha: 0.31, dry: 0.84 });
  }

  // Broad wild-cursive gestures that bind the scene together.
  const lookX = side > 0 ? 340 : 1560;
  add(arcPoints(lookX, 840, 190, 132, 0.5, 5.4, 12), 34, { alpha: 0.68, dry: 0.86 });
  add([[860, 188], [1060, 150], [1290, 230], [1510, 158]], 28, { alpha: 0.52, dry: 0.88 });
  add([[side > 0 ? 760 : 1160, 930], [side > 0 ? 1040 : 880, 880], [side > 0 ? 1320 : 620, 922]], 20, { alpha: 0.5, dry: 0.85 });

  // Abstract wild-cursive gesture clusters: open loops and ribbons, never readable characters.
  const gestureColumnX = side > 0 ? 1580 : 340;
  for (let cluster = 0; cluster < 3; cluster += 1) {
    const cx = gestureColumnX + rng.int(-48, 48);
    const cy = 208 + cluster * 232 + rng.int(-24, 24);
    const rx = 94 - cluster * 8 + rng.int(-16, 16);
    const ry = 72 + rng.int(-12, 12);
    const turn = 0.4 + rng.next() * 0.8;
    add(arcPoints(cx, cy, rx, ry, turn, turn + 4.7 + rng.next() * 0.5, 16), 24 - cluster * 3, {
      alpha: 0.78 - cluster * 0.05,
      dry: 0.86,
      cap: 0.58
    });
    add([
      [cx - rx * 0.85, cy + ry * 0.62],
      [cx - rx * 0.12, cy + ry * 1.04],
      [cx + rx * 0.86, cy - ry * 0.28]
    ], 14 + rng.int(0, 5), { color: palette[1], alpha: 0.56, dry: 0.82 });
    add([
      [cx + rx * 0.48, cy - ry * 0.82],
      [cx + rx * 0.24, cy + ry * 0.1],
      [cx + rx * 0.48, cy + ry * 0.84]
    ], 8 + rng.int(0, 4), { color: palette[0], alpha: 0.46, dry: 0.78 });
    addDot(cx - rx * 0.78, cy - ry * 0.36, 6 + rng.int(0, 4), { alpha: 0.56 + rng.next() * 0.2 });
    addDot(cx + rx * 0.72, cy + ry * 0.46, 4 + rng.int(0, 4), { alpha: 0.46 + rng.next() * 0.2 });
  }
  const lowerGestureX = side > 0 ? 286 : 1644;
  add(arcPoints(lowerGestureX, 868, 82, 58, 0.8, 5.4, 12), 18, { color: palette[1], alpha: 0.58, dry: 0.84 });
  add([
    [lowerGestureX - 68, 902],
    [lowerGestureX + 12, 812],
    [lowerGestureX + 76, 886]
  ], 12, { alpha: 0.52, dry: 0.82 });
  addDot(lowerGestureX + 68, 842, 6, { alpha: 0.6 });

  let filler = 0;
  while (strokes.length < targetStrokes && filler < 96) {
    filler += 1;
    const fx = 140 + rng.next() * 1640;
    const fy = 170 + rng.next() * 760;
    const length = 72 + rng.next() * 180;
    const tilt = (rng.next() - 0.5) * 1.0;
    add([
      [fx, fy],
      [fx + Math.cos(tilt) * length * 0.5, fy + Math.sin(tilt) * length * 0.5 + rng.int(-14, 22)],
      [fx + Math.cos(tilt) * length, fy + Math.sin(tilt) * length]
    ], 7 + rng.next() * 12, { alpha: 0.34 + rng.next() * 0.3, dry: 0.7 + rng.next() * 0.2 });
  }

  for (let i = 0; i < 18; i += 1) {
    addDot(140 + rng.next() * 1640, 140 + rng.next() * 800, 2 + rng.next() * 7, { alpha: 0.34 + rng.next() * 0.45 });
  }

  const seals = [
    { x: side > 0 ? 230 : 1690, y: 886, size: 96, rotation: -3 + rng.int(-3, 3), alpha: 0.88, pattern: (seed + 1) % 5 },
    { x: side > 0 ? 1684 : 236, y: 792, size: 68, rotation: 3 + rng.int(-3, 3), alpha: 0.68, pattern: (seed + 3) % 5 }
  ];

  if (motif === 'baobab-river' || motif === 'port-market') {
    washes.push({ x: 960, y: 862, rx: 760, ry: 146, color: palette[1], alpha: 0.05 });
  }

  return {
    width: WIDTH,
    height: HEIGHT,
    seed,
    palette,
    paper: palette[4],
    ink: palette[0],
    inkSoft: palette[1],
    seal: palette[2],
    ochre: palette[3],
    motif,
    dryBrush,
    strokes: strokes.slice(0, 98),
    dots,
    washes,
    seals,
    sun
  };
}
