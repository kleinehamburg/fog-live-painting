import { createRng, hashString } from '../../../../shared/deterministic.js';

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

function centroid(polygon) {
  const sum = polygon.reduce((value, point) => [value[0] + point[0], value[1] + point[1]], [0, 0]);
  return [sum[0] / polygon.length, sum[1] / polygon.length];
}

export function planCutDissolve(scene) {
  const rng = createRng(hashString(`cut-dissolve:${scene.seed}`));
  const ordered = [...scene.pieces].sort((left, right) => left.detachOrder - right.detachOrder);
  const pieces = ordered.map((piece, index) => {
    const [cx, cy] = centroid(piece.polygon);
    const fraction = ordered.length <= 1 ? 0 : index / (ordered.length - 1);
    return {
      ...piece,
      cx,
      cy,
      delay: 0.035 + fraction * 0.26 + rng.next() * 0.018,
      gravity: 4700 / Math.max(0.82, piece.weight || 1),
      horizontal: rng.int(-95, 95),
      sway: 18 + rng.next() * 34,
      swayPhase: rng.next() * Math.PI * 2,
      angularVelocity: (rng.next() - 0.5) * 285
    };
  });
  return { seed: scene.seed, width: scene.width || 1920, height: scene.height || 1080, pieces, duration: 4400 };
}

export function sampleCutDissolve(plan, progress, { reducedMotion = false } = {}) {
  const p = clamp(progress);
  let detachedCount = 0;
  let activeSeam = null;
  let remainingOpacity = 1;

  const pieces = plan.pieces.map((piece, index) => {
    const detached = p >= piece.delay;
    if (detached) detachedCount += 1;
    if (!detached) {
      return { id: piece.id, polygon: piece.polygon, x: 0, y: 0, rotation: 0, sway: 0, alpha: 1, detached: false };
    }
    const local = clamp((p - piece.delay) / (1 - piece.delay));
    if (!activeSeam && index === Math.max(0, detachedCount - 1)) {
      activeSeam = { x1: piece.seam.x, y1: piece.seam.y, x2: piece.seam.x, y2: piece.seam.y + piece.seam.length * Math.min(1, local * 5), alpha: 1 - local * 0.65 };
    }
    if (reducedMotion) {
      return { id: piece.id, polygon: piece.polygon, x: 0, y: local * 1320, rotation: 0, sway: 0, alpha: Math.max(0, 1 - local * 1.08), detached: true };
    }
    const fall = 0.5 * piece.gravity * local * local;
    return {
      id: piece.id,
      polygon: piece.polygon,
      x: piece.horizontal * local * local,
      y: fall,
      rotation: piece.angularVelocity * local * local,
      sway: Math.sin(local * 5 + piece.swayPhase) * piece.sway * local,
      alpha: 1,
      detached: true
    };
  });

  const finishedWindow = clamp((p - 0.2) / 0.29);
  remainingOpacity = p < 0.2 ? 1 : Math.max(0, 1 - finishedWindow);
  if (p >= 0.58) remainingOpacity = 0;
  return {
    phase: p < 0.035 ? 'align' : p < 0.32 ? 'cutting' : p < 0.96 ? 'falling' : 'empty',
    cutProgress: clamp((p - 0.02) / 0.3),
    activeSeam,
    pieces,
    remainingOpacity,
    backingShade: 0.06 + Math.sin(p * Math.PI) * 0.08
  };
}

function tracePolygon(ctx, polygon) {
  ctx.beginPath();
  polygon.forEach(([x, y], index) => { if (index === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
  ctx.closePath();
}

export function drawCutDissolve(ctx, sourceCanvas, plan, sample) {
  const { width, height } = plan;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#f3dfb8';
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  ctx.globalAlpha = sample.backingShade;
  ctx.fillStyle = '#b58e5e';
  for (let y = 42; y < height; y += 54) ctx.fillRect(0, y, width, 1);
  ctx.restore();

  for (const piece of sample.pieces) {
    ctx.save();
    if (piece.detached) {
      const cx = piece.polygon.reduce((sum, point) => sum + point[0], 0) / piece.polygon.length;
      const cy = piece.polygon.reduce((sum, point) => sum + point[1], 0) / piece.polygon.length;
      ctx.translate(cx + piece.x + piece.sway, cy + piece.y);
      ctx.rotate(piece.rotation * Math.PI / 180);
      ctx.translate(-cx, -cy);
    }
    ctx.globalAlpha = piece.alpha;
    tracePolygon(ctx, piece.polygon);
    ctx.clip();
    ctx.drawImage(sourceCanvas, 0, 0);
    ctx.restore();
  }

  if (sample.activeSeam) {
    const seam = sample.activeSeam;
    ctx.save();
    ctx.globalAlpha = seam.alpha;
    ctx.strokeStyle = '#fff2d1';
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(seam.x1 - 3, seam.y1); ctx.lineTo(seam.x2 - 3, seam.y2); ctx.stroke();
    ctx.strokeStyle = '#6d1716';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(seam.x1 + 4, seam.y1); ctx.lineTo(seam.x2 + 4, seam.y2); ctx.stroke();
    ctx.restore();
  }

  if (sample.remainingOpacity > 0) {
    ctx.save();
    ctx.globalAlpha = 1 - sample.remainingOpacity;
    ctx.fillStyle = '#f3dfb8';
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}
