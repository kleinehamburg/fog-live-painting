import { createRng, hashString } from '../../../../shared/deterministic.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const TAU = Math.PI * 2;
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (value) => { const t = clamp(value); return t * t * (3 - 2 * t); };

export function sampleSolarGold(seed, progress, { reducedMotion = false } = {}) {
  const p = clamp(progress);
  const rise = smooth(clamp(p / 0.5));
  const gold = smooth(clamp((p - 0.16) / 0.48));
  const sheen = smooth(clamp((p - 0.28) / 0.38));
  const fade = smooth(clamp((p - 0.76) / 0.22));
  const clearAmount = smooth(clamp((p - 0.88) / 0.12));
  const sunY = 760 - rise * 568;
  const sunScale = 0.55 + rise * 0.51;
  const rays = smooth(clamp((p - 0.14) / 0.46));
  const phase = p < 0.25 ? 'dawn' : p < 0.72 ? 'gild' : p < 0.92 ? 'radiant' : 'vanish';
  return {
    progress: p,
    phase,
    rise,
    sunY,
    sunScale,
    gold,
    sheen,
    rays,
    fade,
    clearAmount,
    reducedMotion
  };
}

function drawGoldRays(ctx, sunY, scale, strength, time, reducedMotion) {
  if (strength <= 0.001) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const cx = 960, cy = sunY;
  const motion = reducedMotion ? 0 : 1;
  for (let i = 0; i < 13; i += 1) {
    const angle = -Math.PI + (i / 12) * Math.PI;
    const sway = Math.sin(time * 0.34 + i * 1.3) * 0.025 * motion;
    const a = angle + sway;
    const far = 1750;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a - 0.018) * 84 * scale, cy + Math.sin(a - 0.018) * 84 * scale);
    ctx.lineTo(cx + Math.cos(a - 0.09) * far, cy + Math.sin(a - 0.09) * far);
    ctx.lineTo(cx + Math.cos(a + 0.09) * far, cy + Math.sin(a + 0.09) * far);
    ctx.lineTo(cx + Math.cos(a + 0.018) * 84 * scale, cy + Math.sin(a + 0.018) * 84 * scale);
    ctx.closePath();
    const ray = ctx.createLinearGradient(cx, cy, cx + Math.cos(a) * far, cy + Math.sin(a) * far);
    ray.addColorStop(0, `rgba(255,225,126,${0.12 * strength})`);
    ray.addColorStop(0.42, `rgba(238,182,58,${0.07 * strength})`);
    ray.addColorStop(1, 'rgba(238,182,58,0)');
    ctx.fillStyle = ray;
    ctx.fill();
  }
  ctx.restore();
}

export function drawSolarGold(ctx, source, scene, sample, frame = {}) {
  const time = frame.time || 0;
  ctx.fillStyle = '#f3deb0';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.drawImage(source, 0, 0);

  // Warm daylight gradually saturates the picture.
  if (sample.gold > 0.001) {
    const cx = 960, cy = clamp(sample.sunY, 120, 860);
    const tint = ctx.createRadialGradient(cx, cy, 60, 960, 540, 1260);
    tint.addColorStop(0, `rgba(255,236,158,${sample.gold * 0.88})`);
    tint.addColorStop(0.32, `rgba(244,195,79,${sample.gold * 0.8})`);
    tint.addColorStop(0.72, `rgba(205,138,39,${sample.gold * 0.74})`);
    tint.addColorStop(1, `rgba(132,75,22,${sample.gold * 0.68})`);
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Luminous highlights make the scene read as gilded metal.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const sheen = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
    sheen.addColorStop(0, `rgba(255,232,156,${sample.sheen * 0.22})`);
    sheen.addColorStop(0.42, `rgba(255,210,102,${sample.sheen * 0.09})`);
    sheen.addColorStop(1, `rgba(244,180,58,${sample.sheen * 0.2})`);
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.restore();
  }

  // Rising sun with horizon bloom.
  const sunX = 960;
  const sunY = sample.sunY;
  const r = 88 * sample.sunScale;
  const bloom = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, r * 7.4);
  bloom.addColorStop(0, `rgba(255,245,194,${0.72 * sample.rise + 0.12})`);
  bloom.addColorStop(0.25, `rgba(255,213,93,${0.34 * sample.rise})`);
  bloom.addColorStop(1, 'rgba(255,198,62,0)');
  ctx.fillStyle = bloom;
  ctx.beginPath(); ctx.arc(sunX, sunY, r * 7.4, 0, TAU); ctx.fill();

  // Golden horizon band.
  const horizon = ctx.createLinearGradient(0, 620, 0, HEIGHT);
  horizon.addColorStop(0, 'rgba(255,218,112,0)');
  horizon.addColorStop(0.42, `rgba(255,214,104,${0.2 * sample.gold})`);
  horizon.addColorStop(1, `rgba(214,143,42,${0.44 * sample.gold})`);
  ctx.fillStyle = horizon;
  ctx.fillRect(0, 620, WIDTH, 460);

  drawGoldRays(ctx, sunY, sample.sunScale, sample.rays, time, sample.reducedMotion);

  // Solar disc itself.
  const discGrad = ctx.createRadialGradient(sunX - r * 0.28, sunY - r * 0.3, r * 0.1, sunX, sunY, r);
  discGrad.addColorStop(0, '#fff7d2');
  discGrad.addColorStop(0.45, '#fbe08b');
  discGrad.addColorStop(0.82, '#e9b33f');
  discGrad.addColorStop(1, '#bd7625');
  ctx.save();
  ctx.fillStyle = discGrad;
  ctx.beginPath(); ctx.arc(sunX, sunY, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = `rgba(255,246,196,${0.6 * sample.rise})`;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.restore();

  // Radiant motes drift upward with the gold.
  const rng = createRng(hashString(`solar-dust:${scene.seed}`));
  const dustStrength = sample.gold * (1 - sample.fade);
  if (dustStrength > 0.01) {
    for (let i = 0; i < 56; i += 1) {
      const bx = 80 + rng.next() * (WIDTH - 160);
      const by = 140 + rng.next() * (HEIGHT - 240);
      const speed = 0.45 + rng.next() * 0.8;
      const local = clamp(sample.progress * speed + rng.next() * 0.2);
      const x = bx + Math.sin(local * 9 + i) * 18;
      const y = by - local * 240;
      const alpha = dustStrength * (0.25 + 0.38 * Math.sin(local * Math.PI));
      const size = 2.4 + rng.next() * 4.5;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = i % 3 ? '#ffe9a6' : '#f7bd4e';
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.beginPath(); ctx.arc(x, y, size, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }

  // Complete golden fade and final luminous veil.
  if (sample.fade > 0.001) {
    const veil = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    veil.addColorStop(0, `rgba(255,239,181,${sample.fade * 0.96})`);
    veil.addColorStop(0.48, `rgba(246,208,109,${sample.fade * 0.95})`);
    veil.addColorStop(1, `rgba(210,142,48,${sample.fade * 0.93})`);
    ctx.fillStyle = veil;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }
  if (sample.clearAmount > 0.001) {
    ctx.fillStyle = `rgba(250,235,193,${sample.clearAmount * 0.98})`;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }
}

export { WIDTH, HEIGHT };
