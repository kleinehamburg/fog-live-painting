import { createRng, hashString } from '../../../../shared/deterministic.js';

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const ease = (value) => 1 - Math.pow(1 - clamp(value), 3);

export function createRippleState(seed, width = 1920, height = 1080) {
  const rng = createRng(hashString(`ripple:${seed}`));
  const impacts = Array.from({ length: 5 }, (_, index) => ({
    id: `impact-${index}`,
    x: width * (0.13 + index * 0.19) + rng.int(-80, 80),
    y: height * (0.47 + (index % 3) * 0.15) + rng.int(-50, 50),
    delay: index * 0.075 + rng.next() * 0.08,
    speed: 0.68 + rng.next() * 0.35,
    strength: 0.65 + rng.next() * 0.35,
    wavelength: 52 + rng.int(0, 42)
  }));
  return { seed, width, height, impacts };
}

export function sampleRippleState(state, progress, { reducedMotion = false } = {}) {
  const p = clamp(progress);
  if (reducedMotion) {
    return {
      phase: p < 0.25 ? 'impact' : p < 0.82 ? 'wash' : 'cover',
      rings: state.impacts.map((impact) => ({ x: impact.x, y: impact.y, radius: 24 + ease(p) * 90, width: 3, alpha: (1 - p) * 0.35 })),
      wetSpots: [],
      displacement: 0,
      refraction: 0,
      wetFade: ease(p),
      coverOpacity: ease(clamp((p - 0.12) / 0.7))
    };
  }

  const rings = [];
  const wetSpots = [];
  for (const impact of state.impacts) {
    const local = clamp((p - impact.delay) / (1 - impact.delay));
    if (local <= 0) continue;
    const radius = 28 + ease(local) * 560 * impact.speed;
    rings.push({
      x: impact.x,
      y: impact.y,
      radius,
      width: Math.max(1, 13 * (1 - local) * impact.strength),
      alpha: Math.max(0, (1 - local) * 0.72 * impact.strength)
    });
    if (local > 0.25) {
      wetSpots.push({
        x: impact.x,
        y: impact.y,
        radius: radius * 0.58,
        alpha: Math.min(0.42, (local - 0.25) * 0.54)
      });
    }
  }

  return {
    phase: p < 0.22 ? 'impact' : p < 0.7 ? 'spread' : p < 0.9 ? 'wash' : 'cover',
    rings,
    wetSpots,
    displacement: Math.sin(p * Math.PI) * 38 + p * 18,
    refraction: Math.sin(p * Math.PI) * 0.88,
    wetFade: ease(clamp((p - 0.18) / 0.66)),
    coverOpacity: ease(clamp((p - 0.2) / 0.68))
  };
}

export function drawRippleDissolve(ctx, state, sample, sourceCanvas) {
  const { width, height } = state;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#e7c987';
  ctx.fillRect(0, 0, width, height);

  if (sourceCanvas) {
    const slices = 38;
    const sliceHeight = Math.ceil(height / slices);
    for (let index = 0; index < slices; index += 1) {
      const y = index * sliceHeight;
      const wave = Math.sin(index * 0.74 + sample.displacement * 0.05) * sample.displacement;
      const stretch = 1 + Math.sin(index * 0.41) * sample.refraction * 0.012;
      ctx.save();
      ctx.globalAlpha = 1 - sample.wetFade * 0.78;
      ctx.translate(width / 2 + wave, 0);
      ctx.scale(stretch, 1);
      ctx.drawImage(sourceCanvas, 0, y, width, sliceHeight, -width / 2, y + wave * 0.18, width, sliceHeight + 1);
      ctx.restore();
    }
  }

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  sample.rings.forEach((ring) => {
    ctx.strokeStyle = `rgba(248, 228, 176, ${ring.alpha})`;
    ctx.lineWidth = ring.width;
    ctx.beginPath();
    ctx.ellipse(ring.x, ring.y, ring.radius, ring.radius * 0.34, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(85, 73, 58, ${ring.alpha * 0.4})`;
    ctx.lineWidth = Math.max(1, ring.width * 0.4);
    ctx.beginPath();
    ctx.ellipse(ring.x, ring.y, ring.radius * 0.95, ring.radius * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.restore();

  sample.wetSpots.forEach((spot) => {
    const gradient = ctx.createRadialGradient(spot.x, spot.y, 0, spot.x, spot.y, spot.radius);
    gradient.addColorStop(0, `rgba(82, 112, 105, ${spot.alpha})`);
    gradient.addColorStop(0.58, `rgba(118, 143, 132, ${spot.alpha * 0.7})`);
    gradient.addColorStop(1, 'rgba(231, 201, 135, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.ellipse(spot.x, spot.y, spot.radius, spot.radius * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = `rgba(231, 201, 135, ${sample.coverOpacity * 0.72})`;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = `rgba(27, 91, 90, ${sample.wetFade * 0.16})`;
  ctx.fillRect(0, height * 0.48, width, height * 0.52);
}
