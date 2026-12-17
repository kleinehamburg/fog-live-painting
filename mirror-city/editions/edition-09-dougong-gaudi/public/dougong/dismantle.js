import { createRng, hashString } from '../../../../shared/deterministic.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const TAU = Math.PI * 2;
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (value) => { const t = clamp(value); return t * t * (3 - 2 * t); };
const easeInOut = (value) => { const t = clamp(value); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

export function buildDismantleRig(scene = {}) {
  const seed = Number(scene.seed) >>> 0;
  const rng = createRng(hashString(`dougong-dismantle:${seed}`));
  const pieces = [];
  let order = 0;

  const pushRow = (type, row, y, h, count, widths) => {
    let x = 0;
    for (let i = 0; i < count; i += 1) {
      const w = widths[i];
      const cx = x + w / 2;
      const cy = y + h / 2;
      const side = (cx / WIDTH - 0.5) * 2;
      const rowLift = row * 58;
      pieces.push({
        id: `piece-${order}`,
        index: order,
        order,
        type,
        row,
        x, y, w, h, cx, cy,
        start: 0.018 + order * 0.035,
        duration: 0.25,
        dx: Math.round(side * (540 + rng.next() * 170) + rng.int(-60, 60)),
        dy: Math.round(-1040 - rowLift + rng.int(-70, 45)),
        lift: 90 + row * 32 + rng.int(-12, 28),
        spin: (side === 0 ? (rng.chance(0.5) ? 1 : -1) : Math.sign(side)) * (0.2 + rng.next() * 0.24),
        variant: rng.int(0, 5)
      });
      x += w;
      order += 1;
    }
  };

  // Exact tiling: every pixel belongs to one structural piece.
  pushRow('roof', 0, 0, 250, 4, [480, 480, 480, 480]);
  pushRow('bracket', 1, 250, 270, 6, [320, 320, 320, 320, 320, 320]);
  pushRow('bay', 2, 520, 290, 6, [320, 320, 320, 320, 320, 320]);
  pushRow('beam', 3, 810, 270, 3, [640, 640, 640]);

  return {
    seed,
    width: WIDTH,
    height: HEIGHT,
    pieces,
    duration: 1
  };
}

export function sampleDismantle(seed, progress, { reducedMotion = false } = {}) {
  const p = clamp(progress);
  const rig = buildDismantleRig(typeof seed === 'object' ? seed : { seed });
  const pieces = rig.pieces.map((piece) => {
    const speed = reducedMotion ? 0.82 : 1;
    const start = reducedMotion ? piece.start * 0.72 : piece.start;
    const duration = reducedMotion ? 0.23 : piece.duration;
    const t = clamp((p - start) / duration);
    const move = easeInOut(t);
    const arc = Math.sin(t * Math.PI);
    const local = clamp((t - 0.7) / 0.3);
    const alpha = 1 - smooth(local);
    const phase = t <= 0.001 ? 'intact' : t < 0.98 ? 'moving' : 'gone';
    return {
      ...piece,
      t,
      move,
      phase,
      px: piece.cx + piece.dx * move + Math.sin(piece.variant * 1.7 + t * 4.2) * 16 * arc,
      py: piece.cy + piece.dy * move - piece.lift * arc,
      rotation: piece.spin * smooth(t),
      scale: 1 - 0.045 * smooth(t),
      alpha
    };
  });
  const movingCount = pieces.filter((piece) => piece.t > 0.001).length;
  const removedCount = pieces.filter((piece) => piece.phase === 'gone').length;
  const clearAmount = smooth(clamp((p - 0.88) / 0.12));
  const phase = p < 0.02 ? 'intact' : p < 0.88 ? 'dismantle' : 'clear';
  return {
    progress: p,
    phase,
    pieces,
    movingCount,
    removedCount,
    clearAmount,
    reducedMotion
  };
}

function rectPath(ctx, piece) {
  ctx.beginPath();
  ctx.rect(piece.x, piece.y, piece.w, piece.h);
}

function piecePath(ctx, piece) {
  const { x, y, w, h, type } = piece;
  ctx.beginPath();
  if (type === 'roof') {
    ctx.moveTo(x + 18, y);
    ctx.lineTo(x + w - 18, y);
    ctx.lineTo(x + w - 4, y + h - 22);
    ctx.lineTo(x + w - 40, y + h);
    ctx.lineTo(x + 40, y + h);
    ctx.lineTo(x + 4, y + h - 22);
    ctx.closePath();
  } else if (type === 'bracket') {
    ctx.moveTo(x + 18, y);
    ctx.lineTo(x + w - 18, y);
    ctx.lineTo(x + w - 18, y + 24);
    ctx.lineTo(x + w, y + 24);
    ctx.lineTo(x + w, y + h - 24);
    ctx.lineTo(x + w - 18, y + h - 24);
    ctx.lineTo(x + w - 18, y + h);
    ctx.lineTo(x + 18, y + h);
    ctx.lineTo(x + 18, y + h - 24);
    ctx.lineTo(x, y + h - 24);
    ctx.lineTo(x, y + 24);
    ctx.lineTo(x + 18, y + 24);
    ctx.closePath();
  } else if (type === 'bay') {
    ctx.moveTo(x + 24, y);
    ctx.lineTo(x + w - 24, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + 24);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x, y + 24);
    ctx.quadraticCurveTo(x, y, x + 24, y);
    ctx.closePath();
  } else {
    ctx.moveTo(x + 22, y);
    ctx.lineTo(x + w - 22, y);
    ctx.lineTo(x + w, y + 18);
    ctx.lineTo(x + w, y + h - 18);
    ctx.lineTo(x + w - 22, y + h);
    ctx.lineTo(x + 22, y + h);
    ctx.lineTo(x, y + h - 18);
    ctx.lineTo(x, y + 18);
    ctx.closePath();
  }
}

function drawVoid(ctx, scene) {
  const p = scene.palette || ['#ae2a25', '#1b343b', '#dbaa43', '#f6e9cf', '#3e7368', '#b35a35'];
  const bg = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  bg.addColorStop(0, '#f4ebda');
  bg.addColorStop(0.58, '#e9dcc3');
  bg.addColorStop(1, '#d5bd99');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const glow = ctx.createRadialGradient(960, 520, 40, 960, 560, 940);
  glow.addColorStop(0, 'rgba(255,247,220,0.64)');
  glow.addColorStop(1, 'rgba(110,77,49,0.08)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Faint blueprint grid left behind after the timber pieces are lifted away.
  ctx.save();
  ctx.strokeStyle = 'rgba(81,55,37,0.1)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= WIDTH; x += 80) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, HEIGHT); ctx.stroke();
  }
  for (let y = 0; y <= HEIGHT; y += 80) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WIDTH, y); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(174,42,37,0.08)';
  ctx.lineWidth = 4;
  ctx.strokeRect(54, 54, WIDTH - 108, HEIGHT - 108);
  ctx.restore();

  // A quiet Spanish sun remains where the architectural frame once stood.
  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.strokeStyle = p[0];
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(1500, 250, 112, 0, TAU); ctx.stroke();
  for (let i = 0; i < 16; i += 1) {
    const angle = (i / 16) * TAU;
    ctx.beginPath();
    ctx.moveTo(1500 + Math.cos(angle) * 136, 250 + Math.sin(angle) * 136);
    ctx.lineTo(1500 + Math.cos(angle) * 184, 250 + Math.sin(angle) * 184);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawDismantle(ctx, source, scene, sample, frame = {}) {
  drawVoid(ctx, scene);

  // Ghost joints reveal the dougong logic as components are removed.
  ctx.save();
  sample.pieces.forEach((piece) => {
    if (piece.t <= 0.001) return;
    ctx.save();
    ctx.globalAlpha = 0.26 * (1 - piece.t * 0.46);
    ctx.strokeStyle = scene.palette[2];
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 12]);
    piecePath(ctx, piece);
    ctx.stroke();
    ctx.restore();
  });
  ctx.restore();

  const ordered = sample.pieces.slice().sort((a, b) => (a.t > 0.001 ? 1 : 0) - (b.t > 0.001 ? 1 : 0) || a.index - b.index);
  for (const piece of ordered) {
    if (piece.alpha <= 0.002) continue;
    const lifting = piece.t > 0.001;

    // Soft lifted shadow.
    if (lifting) {
      ctx.save();
      ctx.translate(piece.px - piece.cx + 16, piece.py - piece.cy + 22);
      ctx.rotate(piece.rotation);
      ctx.translate(piece.cx, piece.cy);
      ctx.scale(piece.scale, piece.scale);
      ctx.translate(-piece.cx, -piece.cy);
      ctx.fillStyle = 'rgba(39,25,18,0.18)';
      piecePath(ctx, piece);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.globalAlpha = piece.alpha;
    ctx.translate(piece.px, piece.py);
    ctx.rotate(piece.rotation);
    ctx.scale(piece.scale, piece.scale);
    ctx.translate(-piece.cx, -piece.cy);
    if (lifting) piecePath(ctx, piece);
    else rectPath(ctx, piece);
    ctx.clip();
    ctx.drawImage(source, piece.x, piece.y, piece.w, piece.h, piece.x, piece.y, piece.w, piece.h);
    ctx.restore();

    if (lifting && piece.alpha > 0.06) {
      ctx.save();
      ctx.globalAlpha = piece.alpha;
      ctx.translate(piece.px, piece.py);
      ctx.rotate(piece.rotation);
      ctx.scale(piece.scale, piece.scale);
      ctx.translate(-piece.cx, -piece.cy);
      ctx.strokeStyle = 'rgba(218,169,67,0.86)';
      ctx.lineWidth = 5;
      piecePath(ctx, piece);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(41,26,19,0.8)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }
  }

  // Sawdust and gold flecks travel with the lifted timber.
  if (sample.phase !== 'intact') {
    const rng = createRng(hashString(`dougong-dust:${scene.seed}`));
    for (let i = 0; i < 58; i += 1) {
      const baseX = 90 + rng.next() * (WIDTH - 180);
      const baseY = 90 + rng.next() * (HEIGHT - 180);
      const delay = rng.next() * 0.3;
      const local = clamp((sample.progress - delay) / 0.7);
      const drift = Math.sin(local * Math.PI) * (36 + rng.next() * 74);
      const x = baseX + (baseX < 960 ? -1 : 1) * drift * local + Math.sin(local * 8 + i) * 18;
      const y = baseY - local * (180 + rng.next() * 190);
      dot(ctx, x, y, 2 + rng.next() * 4, i % 3 ? scene.palette[2] : scene.palette[0], (1 - local) * 0.55);
    }
  }

  if (sample.clearAmount > 0.001) {
    ctx.save();
    ctx.fillStyle = `rgba(244,235,218,${sample.clearAmount * 0.84})`;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.restore();
  }
}

function dot(ctx, x, y, r, color, alpha) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export { WIDTH, HEIGHT };
