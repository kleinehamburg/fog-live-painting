import { createRng, hashString } from '../../../../shared/deterministic.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const DEG = Math.PI / 180;

function polygon(type, size, rotation) {
  const count = type === 'triangle' ? 3 : type === 'quadrilateral' ? 4 : type === 'trapezoid' ? 4 : 5;
  const r = rotation * DEG;
  return Array.from({ length: count }, (_, index) => {
    const angle = r + index * Math.PI * 2 / count + (type === 'shard' && index % 2 ? 0.28 : 0);
    const radius = size * (index % 2 && type === 'shard' ? 0.62 : 1);
    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
  });
}

export function buildComposition(snapshot) {
  const seed = Number(snapshot.seed) >>> 0;
  const rng = createRng(hashString(`composition:${seed}`));
  const theme = snapshot.theme || {};
  const palette = theme.palette?.length >= 4 ? theme.palette : ['#173b8f', '#6e3f9a', '#f2c84b', '#e24a35', '#f4ead4', '#171b27'];
  const pointCount = clamp(Number(theme.pointCount) || 22, 12, 42);
  const lineCount = clamp(Number(theme.lineCount) || 10, 6, 24);
  const planeCount = clamp(Number(theme.planeCount) || 7, 4, 14);
  const density = clamp(Number(theme.density) || 0.65, 0.35, 0.95);
  const tension = clamp(Number(theme.tension) || 0.68, 0.3, 0.98);
  const diagonal = theme.diagonal === 'falling' ? -1 : 1;

  const background = Array.from({ length: 4 }, (_, index) => ({
    type: ['wash', 'band', 'wedge', 'veil'][index],
    points: [[rng.int(-100, 220), rng.int(-80, 220)], [rng.int(1600, 2050), rng.int(-40, 260)], [rng.int(1600, 2100), rng.int(850, 1160)], [rng.int(-120, 260), rng.int(820, 1180)]],
    color: palette[(index + 4) % palette.length],
    alpha: 0.05 + rng.next() * 0.08
  }));

  const planeTypes = ['triangle', 'quadrilateral', 'trapezoid', 'shard'];
  const planes = Array.from({ length: planeCount }, (_, index) => {
    const type = index === 0 ? 'triangle' : planeTypes[index % planeTypes.length];
    const size = (index === 0 ? 260 : 110 + rng.next() * 220) * (0.78 + tension * 0.28);
    const x = rng.int(160, 1760);
    const y = rng.int(140, 920);
    const rotation = diagonal * rng.int(-38, 38) + (index === 0 ? -18 * diagonal : 0);
    const local = polygon(type, size, rotation);
    return {
      id: `plane-${index}`,
      type,
      x,
      y,
      size,
      rotation,
      color: palette[index % 4],
      alpha: 0.56 + rng.next() * 0.34,
      stroke: palette[5],
      strokeWidth: 3 + rng.next() * 5,
      points: local.map(([px, py]) => [x + px, y + py]),
      center: [x, y],
      velocitySeed: rng.int(1, 100000)
    };
  });

  const lines = Array.from({ length: lineCount }, (_, index) => {
    const x1 = rng.int(80, 1840);
    const y1 = rng.int(100, 980);
    const length = 160 + rng.next() * 520;
    const angle = diagonal * (rng.int(-65, 65) + (index % 3 === 0 ? -35 : 0)) * DEG;
    const x2 = clamp(x1 + Math.cos(angle) * length, 30, 1890);
    const y2 = clamp(y1 + Math.sin(angle) * length, 30, 1050);
    return {
      id: `line-${index}`,
      points: [[x1, y1], [x2, y2]],
      width: 2 + rng.next() * 13,
      color: palette[index % 5],
      curve: rng.int(-90, 90) * tension,
      cap: index % 3 ? 'round' : 'square',
      velocitySeed: rng.int(1, 100000)
    };
  });

  const points = Array.from({ length: pointCount }, (_, index) => ({
    id: `point-${index}`,
    x: rng.int(100, 1820),
    y: rng.int(100, 980),
    radius: 4 + rng.next() * (index % 7 === 0 ? 32 : 18),
    color: palette[(index + 1) % palette.length],
    ring: index % 5 === 0 ? palette[5] : null,
    velocitySeed: rng.int(1, 100000)
  }));

  const circles = Array.from({ length: Math.round(4 + density * 5) }, (_, index) => ({
    id: `circle-${index}`,
    x: rng.int(180, 1740),
    y: rng.int(160, 920),
    radius: 44 + rng.next() * 170,
    stroke: 3 + rng.next() * 13,
    color: palette[(index + 2) % palette.length],
    fill: index % 3 === 0 ? palette[index % palette.length] : null,
    alpha: index % 3 === 0 ? 0.34 : 0.82,
    velocitySeed: rng.int(1, 100000)
  }));

  const checkerFields = Array.from({ length: 3 }, (_, index) => ({
    id: `checker-${index}`,
    x: rng.int(170, 1600),
    y: rng.int(150, 820),
    width: 130 + rng.int(0, 130),
    height: 90 + rng.int(0, 95),
    columns: 3 + rng.int(0, 4),
    rows: 3 + rng.int(0, 3),
    colors: [palette[(index + 1) % 5], palette[4]],
    rotation: rng.int(-18, 18),
    velocitySeed: rng.int(1, 100000)
  }));

  return {
    width: WIDTH,
    height: HEIGHT,
    seed,
    palette,
    geometryKey: theme.geometryKey || 'orbital-collision',
    background,
    planes,
    lines,
    points,
    circles,
    checkerFields,
    tensionAxis: { x1: 90, y1: diagonal > 0 ? 960 : 120, x2: 1830, y2: diagonal > 0 ? 120 : 960, weight: 4 + tension * 8 }
  };
}
