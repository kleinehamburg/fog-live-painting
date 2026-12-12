const TONE_OPACITY = { heavy: 0.88, medium: 0.62, light: 0.34, wash: 0.13, annotation: 0.72, seal: 0.82 };

export function createInkStroke(rng, { x1, y1, x2, y2, width = 8, tone = 'medium', dryness = 0.25 }) {
  const opacity = TONE_OPACITY[tone] ?? 0.5;
  const count = 14;
  const points = [];
  for (let index = 0; index <= count; index += 1) {
    const t = index / count;
    const wave = Math.sin(t * Math.PI * 2 + rng.next() * 0.4) * width * 0.08;
    points.push({
      x: x1 + (x2 - x1) * t + wave,
      y: y1 + (y2 - y1) * t + wave,
      width: width * (0.72 + rng.next() * 0.42) * (1 - dryness * Math.abs(t - 0.5)),
      opacity: opacity * (0.72 + rng.next() * 0.28)
    });
  }
  const bristles = Array.from({ length: 5 + Math.floor(dryness * 6) }, (_, index) => ({
    offset: (rng.next() - 0.5) * width,
    opacity: opacity * (0.18 + rng.next() * 0.42),
    width: Math.max(0.35, width * (0.025 + rng.next() * 0.05) * (index + 1) / 6)
  }));
  const dots = Array.from({ length: Math.floor(3 + dryness * 12) }, () => ({
    x: x1 + (x2 - x1) * rng.next() + (rng.next() - 0.5) * width,
    y: y1 + (y2 - y1) * rng.next() + (rng.next() - 0.5) * width,
    radius: 0.35 + rng.next() * 1.8,
    opacity: opacity * (0.25 + rng.next() * 0.5)
  }));
  return { points, bristles, dots, opacity, tone };
}

export function createWash(rng, { x, y, width, height, tone = 'wash' }) {
  const points = [];
  const count = 14;
  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * Math.PI * 2;
    const rx = width * 0.5 * (0.78 + rng.next() * 0.3);
    const ry = height * 0.5 * (0.72 + rng.next() * 0.35);
    points.push({ x: x + width / 2 + Math.cos(angle) * rx, y: y + height / 2 + Math.sin(angle) * ry });
  }
  return { points, opacity: (TONE_OPACITY[tone] ?? 0.12) * (0.8 + rng.next() * 0.4), tone };
}

export function createSplatter(rng, { x, y, radius = 30, count = 20 }) {
  return Array.from({ length: count }, () => {
    const angle = rng.next() * Math.PI * 2;
    const distance = Math.sqrt(rng.next()) * radius;
    return {
      x: x + Math.cos(angle) * distance,
      y: y + Math.sin(angle) * distance,
      radius: 0.4 + rng.next() * 2.4,
      opacity: 0.15 + rng.next() * 0.6
    };
  });
}

export function toneToInk(tone) {
  if (tone === 'heavy') return '#222320';
  if (tone === 'medium') return '#494b46';
  if (tone === 'light') return '#777b72';
  if (tone === 'brick') return '#8b544a';
  if (tone === 'stone') return '#8a887e';
  if (tone === 'seal') return '#9b3e33';
  return '#9a9c94';
}
