import { hashString } from '../../../../shared/deterministic.js';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export function sampleShadowBlackout(seed, progress) {
  const p = clamp(progress);
  if (p < 0.48) { const step = Math.floor(p * 32), value = (hashString(`${seed}:${step}`) % 1000) / 1000, dark = value < 0.46 ? 0.9 : value * 0.42, brightness = clamp(1 - dark, 0.08, 1), flicker = step % 2 ? 1 : -1; return { phase: 'flicker', brightness, blackout: 1 - brightness, flicker, pulse: (hashString(`${seed}:glow:${step}`) % 1000) / 1000, scanline: 0.14 }; }
  if (p < 0.58) return { phase: 'power-cut', brightness: 0, blackout: 1, flicker: 0, pulse: 0, scanline: 0 };
  if (p < 0.92) return { phase: 'blackout', brightness: 0, blackout: 1, flicker: 0, pulse: 0, scanline: 0 };
  return { phase: 'hold', brightness: 0, blackout: 1, flicker: 0, pulse: 0, scanline: 0 };
}
export function drawShadowBlackout(ctx, sample, screenColor = '#f1d5a0') {
  if (sample.phase === 'flicker') { ctx.save(); ctx.globalAlpha = sample.scanline * sample.brightness; ctx.fillStyle = '#fff2c9'; for (let y = 0; y < 1080; y += 9) ctx.fillRect(0, y, 1920, 2); ctx.restore(); }
  ctx.save(); ctx.globalAlpha = clamp(sample.blackout); ctx.fillStyle = '#030303'; ctx.fillRect(0, 0, 1920, 1080); ctx.restore();
  if (sample.blackout > 0.3 && sample.blackout < 0.95) { ctx.save(); ctx.globalAlpha = (1 - sample.blackout) * 0.18; ctx.fillStyle = screenColor; ctx.fillRect(54, 42, 1812, 996); ctx.restore(); }
}
