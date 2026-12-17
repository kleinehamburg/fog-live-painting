import { drawEmbroideryScene } from './planner.js';

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const ease = (value) => 1 - Math.pow(1 - clamp(value), 1.65);

export function planThreadPull(scene) {
  const stitchesByOrder = [...scene.stitches].sort((a, b) => a.order - b.order);
  const points = scene.threadPath?.points?.length >= 2
    ? scene.threadPath.points
    : stitchesByOrder.map((stitch) => ({ x: (stitch.x1 + stitch.x2) / 2, y: (stitch.y1 + stitch.y2) / 2, stitchId: stitch.id }));
  const path = points.map((point) => ({ x: point.x, y: point.y, stitchId: point.stitchId }));
  const exitPoint = { x: (scene.width || 1920) + 170, y: -95 };
  let totalDistance = 0;
  for (let index = 1; index < path.length; index += 1) totalDistance += Math.hypot(path[index].x - path[index - 1].x, path[index].y - path[index - 1].y);
  totalDistance += Math.hypot(exitPoint.x - path[path.length - 1].x, exitPoint.y - path[path.length - 1].y);
  return { seed: scene.seed, width: scene.width || 1920, height: scene.height || 1080, scene, stitchesByOrder, path, totalDistance, exitPoint, duration: 4600 };
}

export function sampleThreadPull(plan, progress, { reducedMotion = false } = {}) {
  const p = clamp(progress);
  const count = plan.stitchesByOrder.length;
  const cutoff = p >= 0.98 ? count : Math.min(count, Math.floor(ease(p) * count));
  const removedStitchIds = plan.stitchesByOrder.slice(0, cutoff).map((stitch) => stitch.id);
  const pathIndex = Math.min(plan.path.length - 1, p * (plan.path.length - 1));
  const low = Math.floor(pathIndex), high = Math.min(plan.path.length - 1, low + 1), mix = pathIndex - low;
  const from = plan.path[low], to = plan.path[high];
  const head = { x: from.x + (to.x - from.x) * mix, y: from.y + (to.y - from.y) * mix };
  const finished = p >= 0.98;
  const curl = reducedMotion ? 0 : Math.sin(p * Math.PI) * (36 + p * 64);
  const points = [];
  const segments = 14;
  for (let index = 0; index <= segments; index += 1) {
    const t = index / segments;
    const x = finished ? plan.exitPoint.x : plan.exitPoint.x + (head.x - plan.exitPoint.x) * t;
    const y = finished ? plan.exitPoint.y : plan.exitPoint.y + (head.y - plan.exitPoint.y) * t;
    const perpendicular = Math.sin(t * Math.PI * 2.4 + p * 8) * curl * (1 - t) * 0.75;
    const dx = finished ? 0 : head.x - plan.exitPoint.x, dy = finished ? -1 : head.y - plan.exitPoint.y;
    const length = Math.hypot(dx, dy) || 1;
    points.push({ x: x - dy / length * perpendicular, y: y + dx / length * perpendicular });
  }
  return { phase: finished ? 'empty' : p < 0.04 ? 'loose' : p < 0.78 ? 'pulling' : 'exiting', pullDistance: plan.totalDistance * ease(p), progress: p, removedStitchIds, remainingOpacity: finished ? 0 : 1, looseThread: { points, head, curl, finished } };
}

export function drawThreadPull(ctx, plan, sample) {
  drawEmbroideryScene(ctx, plan.scene, { intro: Math.max(0.18, 1 - sample.progress * 0.72) }, new Set(sample.removedStitchIds));
  if (sample.phase !== 'empty' && sample.looseThread.points.length > 1) {
    const points = sample.looseThread.points;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const stroke = (color, width, offset = 0) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); points.forEach((point, index) => { if (index === 0) ctx.moveTo(point.x + offset, point.y + offset); else ctx.lineTo(point.x + offset, point.y + offset); }); ctx.stroke(); };
    stroke('rgba(82,49,37,0.42)', 4.5, 2);
    stroke('#e8b36f', 2.6);
    stroke('rgba(255,247,220,0.86)', 1.1, -0.7);
    const head = sample.looseThread.head;
    ctx.fillStyle = '#fff4d6'; ctx.beginPath(); ctx.arc(head.x, head.y, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c88b55'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(head.x, head.y, 8, 0, Math.PI * 1.45); ctx.stroke();
    ctx.restore();
  }
}
