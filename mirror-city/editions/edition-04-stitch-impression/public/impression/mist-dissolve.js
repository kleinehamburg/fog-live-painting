const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (value) => { const t = clamp(value); return t * t * (3 - 2 * t); };
const ease = (value) => 1 - Math.pow(1 - clamp(value), 2.2);

export function sampleMistDissolve(seed, progress, { reducedMotion = false } = {}) {
  const p = clamp(progress);
  const blur = 0.4 + ease(p) * (reducedMotion ? 17 : 31);
  const imageAlpha = 1 - smooth((p - 0.24) / 0.73);
  const mistAlpha = ease((p - 0.12) / 0.76) * (0.82 + (seed % 11) / 80);
  const colorBleed = ease((p - 0.08) / 0.72);
  const drift = reducedMotion ? 0 : Math.sin(p * Math.PI) * 28 + p * 12;
  const mistBands = Array.from({ length: 6 }, (_, index) => ({ y: 100 + index * 175 + ((seed + index * 47) % 70), height: 110 + ((seed + index * 31) % 90), alpha: (0.1 + (index % 3) * 0.045) * mistAlpha, drift: (index % 2 ? -1 : 1) * drift * (0.35 + index * 0.11), colorIndex: (seed + index) % 6 }));
  return { phase: p < 0.18 ? 'clear' : p < 0.42 ? 'soften' : p < 0.72 ? 'bleed' : p < 0.95 ? 'mist' : 'empty', blur, imageAlpha: Math.max(0, imageAlpha), coverAlpha: Math.max(0, 0.06 * (1 - p)), mistAlpha, colorBleed, drift, horizonGlow: ease((p - 0.22) / 0.65), mistBands };
}

export function drawMistDissolve(ctx, sourceCanvas, sample, colors = ['#f3d7a3', '#e8a56a', '#7395a8', '#67836e', '#bd6a7b', '#f4ebd7']) {
  const palette = colors.length >= 6 ? colors : ['#f3d7a3', '#e8a56a', '#7395a8', '#67836e', '#bd6a7b', '#f4ebd7'];
  ctx.save(); ctx.filter = 'none'; ctx.globalAlpha = 1;
  const air = ctx.createLinearGradient(0, 0, 1920, 1080);
  air.addColorStop(0, palette[5]); air.addColorStop(0.42, palette[0]); air.addColorStop(0.78, palette[2]); air.addColorStop(1, palette[3]);
  ctx.fillStyle = air; ctx.fillRect(0, 0, 1920, 1080);
  if (sourceCanvas && sample.imageAlpha > 0) { ctx.save(); ctx.globalAlpha = sample.imageAlpha; ctx.filter = `blur(${sample.blur.toFixed(2)}px)`; ctx.drawImage(sourceCanvas, -sample.blur * 1.5, -sample.blur * 1.5, 1920 + sample.blur * 3, 1080 + sample.blur * 3); ctx.restore(); }
  // Wet colour blooms: atmosphere from the same palette, never an opaque white curtain.
  const blooms = 7;
  for (let index = 0; index < blooms; index += 1) {
    const x = 140 + index * 280 + Math.sin(index * 1.7) * 80 + sample.drift * ((index % 2 ? -1 : 1) * 0.7);
    const y = 180 + ((index * 211) % 620);
    const radius = 230 + (index % 3) * 120 + sample.colorBleed * 180;
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, palette[(index + 1) % 6]); gradient.addColorStop(0.48, palette[(index + 2) % 6]); gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save(); ctx.globalAlpha = sample.colorBleed * 0.17; ctx.fillStyle = gradient; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2); ctx.restore();
  }
  sample.mistBands.forEach((band) => {
    const gradient = ctx.createLinearGradient(0, band.y, 0, band.y + band.height);
    gradient.addColorStop(0, 'rgba(255,255,255,0)'); gradient.addColorStop(0.45, palette[5]); gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save(); ctx.globalAlpha = band.alpha; ctx.fillStyle = gradient; ctx.filter = `blur(${16 + sample.blur * 0.4}px)`; ctx.beginPath(); ctx.ellipse(960 + band.drift, band.y + band.height / 2, 1160, band.height * 0.58, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  });
  ctx.save(); ctx.globalAlpha = sample.horizonGlow * 0.25; const glow = ctx.createRadialGradient(960, 570, 0, 960, 570, 680); glow.addColorStop(0, palette[1]); glow.addColorStop(0.6, palette[0]); glow.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = glow; ctx.beginPath(); ctx.ellipse(960, 570, 720, 290, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  if (sample.coverAlpha > 0) { ctx.save(); ctx.globalAlpha = sample.coverAlpha; ctx.fillStyle = palette[5]; ctx.fillRect(0, 0, 1920, 1080); ctx.restore(); }
  ctx.restore();
}
