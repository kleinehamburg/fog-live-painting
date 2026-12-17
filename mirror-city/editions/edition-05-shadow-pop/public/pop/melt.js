import { drawPopBackground, drawPopItem } from './renderer.js';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (v) => { const t = clamp(v); return t * t * (3 - 2 * t); };
const ease = (v) => 1 - Math.pow(1 - clamp(v), 2.1);
export function samplePopMelt(seed, progress, { reducedMotion = false } = {}) {
  const p = clamp(progress), merge = ease(p / 0.74), itemAlpha = 1 - smooth((p - 0.42) / 0.46), poolAlpha = smooth((p - 0.18) / 0.34) * (1 - smooth((p - 0.68) / 0.3));
  const phase = p < 0.14 ? 'loosen' : p < 0.48 ? 'melt' : p < 0.82 ? 'mix' : 'fade';
  return { phase, merge, itemAlpha: Math.max(0, itemAlpha), poolAlpha: Math.max(0, poolAlpha), blur: reducedMotion ? merge * 5 : merge * 13, drip: reducedMotion ? 0 : merge * 115, trail: reducedMotion ? 0 : merge * 95 };
}
export function drawPopMelt(ctx, collage, sample, frame = {}) {
  drawPopBackground(ctx, collage, frame);
  const centers = collage.poolCenters;
  ctx.save(); ctx.globalAlpha = sample.poolAlpha * 0.76;
  centers.forEach((center, index) => { const rx = 140 + sample.merge * 330 * (0.8 + index * 0.08), ry = 76 + sample.merge * 145; for (let band = 0; band < 4; band += 1) { const grad = ctx.createRadialGradient(center.x + (band - 1.5) * rx * 0.22, center.y, 0, center.x, center.y, rx); const color = collage.palette[(index + band + 1) % 5]; grad.addColorStop(0, color); grad.addColorStop(0.64, collage.palette[(index + band) % 5]); grad.addColorStop(1, 'rgba(255,255,255,0)'); ctx.save(); ctx.globalAlpha = sample.poolAlpha * (0.22 + band * 0.045); ctx.fillStyle = grad; ctx.filter = `blur(${4 + sample.merge * 18}px)`; ctx.beginPath(); ctx.ellipse(center.x + Math.sin(band * 2 + index) * 40, center.y + band * 12, rx * (0.9 - band * 0.1), ry * (0.9 - band * 0.08), 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); } });
  ctx.restore();
  ctx.save(); ctx.globalAlpha = sample.itemAlpha;
  collage.items.forEach((item, index) => { const center = centers[(item.velocitySeed + index) % centers.length], mix = sample.merge * 0.74, x = center.x + (item.x - center.x) * (1 - mix * 0.72), y = center.y + (item.y - center.y) * (1 - mix * 0.58) + sample.drip * (0.35 + ((item.velocitySeed % 100) / 100) * 0.65); ctx.save(); ctx.filter = `blur(${sample.blur.toFixed(1)}px)`; if (sample.trail > 0) { ctx.save(); ctx.globalAlpha = sample.itemAlpha * 0.24; const grad = ctx.createLinearGradient(item.x, item.y, x, y); grad.addColorStop(0, item.color); grad.addColorStop(1, 'rgba(255,255,255,0)'); ctx.strokeStyle = grad; ctx.lineWidth = Math.max(8, item.width * 0.12); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(item.x + Math.sin(index) * 12, item.y); ctx.quadraticCurveTo((item.x + x) / 2, (item.y + y) / 2 - 30, x, y); ctx.stroke(); ctx.restore(); } drawPopItem(ctx, { ...item, x, y, width: item.width * (1 + sample.merge * 0.28), height: item.height * (1 - sample.merge * 0.54), rotation: item.rotation + sample.merge * (((item.velocitySeed % 2) ? 1 : -1) * 68) }, frame.time || 0); ctx.restore(); });
  ctx.restore();
  // Liquid drips bridge the mixing elements into the pool and dissolve with it.
  ctx.save(); ctx.globalAlpha = sample.poolAlpha * 0.58; ctx.lineCap = 'round';
  centers.forEach((center, ci) => { for (let d = 0; d < 7; d += 1) { const x = center.x + (d - 3) * 72 + Math.sin(ci * 2 + d) * 34, length = 45 + sample.drip * (0.7 + (d % 3) * 0.25); ctx.strokeStyle = collage.palette[(d + ci) % 5]; ctx.lineWidth = 12 + (d % 3) * 7; ctx.beginPath(); ctx.moveTo(x, center.y + 30); ctx.quadraticCurveTo(x + 16, center.y + length * 0.55, x - 8, center.y + length); ctx.stroke(); ctx.fillStyle = ctx.strokeStyle; ctx.beginPath(); ctx.arc(x - 8, center.y + length, ctx.lineWidth * 0.66, 0, Math.PI * 2); ctx.fill(); } });
  ctx.restore();
}
