import { createRng, hashString } from '../../../../shared/deterministic.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const SCENES = new Set(['dotted-dragon', 'dotted-great-wall', 'dotted-skyline', 'dotted-train', 'dotted-panda', 'dotted-river']);
const DEFAULT_PALETTE = ['#f6d43a', '#e7332f', '#2259ad', '#121212', '#fff7e8', '#40b7a3'];
const LAYERS = {
  mountain: 1, orb: 1, cloud: 2, tree: 3, bamboo: 3, pagoda: 3, skyscraper: 3, bridge: 3, 'great-wall': 3,
  panda: 4, train: 4, dragon: 4, boat: 4, lantern: 5
};
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function buildPolkaScene(snapshot) {
  const seed = Number(snapshot.seed) >>> 0;
  const rng = createRng(hashString(`polka:${seed}`));
  const theme = snapshot.theme || {};
  const palette = Array.isArray(theme.palette) && theme.palette.length >= 6 ? theme.palette.slice(0, 6) : DEFAULT_PALETTE;
  const scene = SCENES.has(theme.scene) ? theme.scene : 'dotted-panda';
  const dotDensity = clamp(Number(theme.dotDensity) || 0.74, 0.55, 0.94);
  const fieldCount = clamp(Number(theme.fieldCount) || 11, 8, 16);
  const dotSize = clamp(Number(theme.dotSize) || 34, 26, 46);
  const waveStrength = clamp(Number(theme.waveStrength) || 0.68, 0.4, 0.95);
  const borderDots = clamp(Number(theme.borderDots) || 24, 14, 32);
  const background = seed % 3 === 0 ? palette[0] : palette[4];
  const fieldTypes = ['rings', 'wave', 'halftone', 'net', 'scatter'];
  const fields = [];

  for (let i = 0; i < fieldCount; i += 1) {
    const type = fieldTypes[i % fieldTypes.length];
    const color = palette[[1, 0, 2, 5, 3][i % 5]];
    if (type === 'rings') {
      fields.push({
        type, color, x: 180 + rng.next() * 1560, y: 150 + rng.next() * 780,
        spacing: 36 + rng.next() * 24, radius: 240 + rng.next() * 280,
        dotSize: 10 + rng.next() * 12, alpha: 0.36 + rng.next() * 0.3
      });
    } else if (type === 'wave') {
      fields.push({
        type, color, y: 170 + rng.next() * 780, amplitude: (34 + rng.next() * 90) * waveStrength,
        wavelength: 190 + rng.next() * 210, spacing: 34 + rng.next() * 20,
        dotSize: 11 + rng.next() * 12, rows: 1 + (i % 3), alpha: 0.42 + rng.next() * 0.28, phase: rng.next() * Math.PI * 2
      });
    } else if (type === 'halftone') {
      const corner = i % 4;
      fields.push({
        type, color, x: corner < 2 ? 0 : WIDTH * 0.42, y: corner % 2 === 0 ? 0 : HEIGHT * 0.38,
        width: WIDTH * 0.62, height: HEIGHT * 0.66, spacing: 42 + rng.next() * 14,
        minDot: 2.5 + rng.next() * 2, maxDot: 22 + rng.next() * 10, angle: rng.next() * Math.PI * 2,
        alpha: 0.3 + rng.next() * 0.24
      });
    } else if (type === 'net') {
      fields.push({
        type, color, y: 170 + rng.next() * 720, amplitude: 80 + rng.next() * 150,
        wavelength: 280 + rng.next() * 240, spacing: 26 + rng.next() * 12,
        dotSize: 9 + rng.next() * 9, ribbons: 2 + (i % 3), alpha: 0.46 + rng.next() * 0.24, phase: rng.next() * Math.PI * 2
      });
    } else {
      fields.push({
        type, color, x: 120 + rng.next() * 1200, y: 120 + rng.next() * 650,
        radius: 220 + rng.next() * 300, count: 40 + rng.int(0, 32),
        minDot: 3, maxDot: 20, alpha: 0.36 + rng.next() * 0.3
      });
    }
  }

  const elements = [];
  let sequence = 0;
  const add = (type, x, y, scale, options = {}) => {
    const jitterX = options.noJitter ? 0 : rng.int(-22, 22);
    const jitterY = options.noJitter ? 0 : rng.int(-14, 14);
    elements.push({
      id: `polka-element-${sequence++}`,
      type,
      x: Math.round(clamp(x + jitterX, 110, 1810)),
      y: Math.round(clamp(y + jitterY, 160, 1010)),
      scale: Math.round(scale * (options.noJitter ? 1 : 0.94 + rng.next() * 0.12) * 1000) / 1000,
      flip: options.flip ?? rng.chance(0.5),
      tone: rng.int(0, 5),
      variant: rng.int(0, 3),
      layer: LAYERS[type] ?? 4
    });
  };

  if (scene === 'dotted-dragon') {
    add('orb', 1460, 286, 1.18, { noJitter: true, flip: false });
    add('mountain', 300, 700, 1.0);
    add('mountain', 1620, 720, 0.92);
    add('dragon', 900, 650, 1.48);
    add('cloud', 430, 390, 1.0);
    add('cloud', 1210, 470, 0.88);
    add('cloud', 660, 270, 0.76);
    add('pagoda', 360, 820, 0.78);
    add('lantern', 760, 330, 0.78);
    add('lantern', 1140, 312, 0.7);
    add('bridge', 980, 890, 0.98);
  } else if (scene === 'dotted-great-wall') {
    add('orb', 420, 270, 1.1, { noJitter: true, flip: false });
    add('mountain', 520, 690, 1.2);
    add('mountain', 1400, 700, 1.16);
    add('great-wall', 960, 790, 1.48);
    add('pagoda', 1600, 740, 0.82);
    add('pagoda', 300, 750, 0.68);
    add('cloud', 1000, 310, 0.96);
    add('cloud', 1540, 370, 0.74);
    add('tree', 235, 870, 0.86);
    add('tree', 1740, 885, 0.82);
  } else if (scene === 'dotted-skyline') {
    add('orb', 1460, 278, 1.2, { noJitter: true, flip: false });
    add('skyscraper', 520, 800, 0.98);
    add('skyscraper', 775, 820, 1.12);
    add('skyscraper', 1035, 810, 1.02);
    add('skyscraper', 1305, 830, 0.92);
    add('pagoda', 245, 800, 0.84);
    add('train', 940, 918, 0.82);
    add('cloud', 810, 338, 0.86);
    add('cloud', 1170, 308, 0.72);
    add('bridge', 1460, 920, 0.92);
    add('lantern', 1700, 440, 0.76);
  } else if (scene === 'dotted-train') {
    add('orb', 430, 270, 0.98, { noJitter: true, flip: false });
    add('mountain', 420, 690, 1.12);
    add('mountain', 1480, 700, 1.16);
    add('train', 900, 790, 1.46);
    add('bridge', 900, 880, 1.46);
    add('skyscraper', 1580, 780, 0.82);
    add('skyscraper', 250, 780, 0.68);
    add('cloud', 1040, 330, 0.86);
    add('cloud', 640, 290, 0.68);
    add('lantern', 1700, 430, 0.72);
  } else if (scene === 'dotted-panda') {
    add('orb', 1450, 278, 1.04, { noJitter: true, flip: false });
    add('mountain', 1040, 720, 1.06);
    add('bamboo', 280, 870, 1.02);
    add('bamboo', 1565, 860, 1.0);
    add('bamboo', 1700, 920, 0.82);
    add('panda', 900, 850, 1.5);
    add('panda', 530, 920, 0.82, { flip: true });
    add('cloud', 540, 340, 0.86);
    add('cloud', 1210, 360, 0.76);
    add('lantern', 720, 332, 0.68);
    add('lantern', 1320, 322, 0.68);
  } else {
    add('orb', 1460, 278, 1.02, { noJitter: true, flip: false });
    add('mountain', 440, 670, 1.16);
    add('mountain', 1470, 680, 1.1);
    add('bridge', 900, 780, 1.32);
    add('pagoda', 360, 760, 0.8);
    add('pagoda', 1620, 770, 0.76);
    add('boat', 1080, 890, 0.92);
    add('boat', 620, 920, 0.7);
    add('tree', 250, 890, 0.8);
    add('tree', 1740, 890, 0.76);
    add('cloud', 760, 310, 0.84);
    add('cloud', 1180, 340, 0.7);
    add('lantern', 1330, 420, 0.68);
  }

  if (elements.length < 12) add('cloud', 980, 300, 0.7);
  elements.sort((a, b) => a.layer - b.layer || a.y - b.y || a.x - b.x);

  const accentDots = Array.from({ length: 68 + (seed % 28) }, () => ({
    x: Math.round((70 + rng.next() * (WIDTH - 140)) * 10) / 10,
    y: Math.round((70 + rng.next() * (HEIGHT - 140)) * 10) / 10,
    r: Math.round((4 + rng.next() * 16) * 10) / 10,
    color: palette[rng.int(0, 5)],
    alpha: 0.58 + rng.next() * 0.34,
    ring: rng.chance(0.28)
  }));

  const floatingDots = Array.from({ length: 18 }, (_, index) => ({
    x: 120 + rng.next() * (WIDTH - 240),
    y: 110 + rng.next() * (HEIGHT - 220),
    r: 8 + rng.next() * 16,
    color: palette[index % 6],
    phase: rng.next() * Math.PI * 2,
    speed: 0.35 + rng.next() * 0.45,
    orbitX: 8 + rng.next() * 18,
    orbitY: 6 + rng.next() * 16,
    ring: rng.chance(0.4)
  }));

  return {
    width: WIDTH,
    height: HEIGHT,
    seed,
    palette,
    scene,
    background,
    dotDensity,
    fieldCount,
    dotSize,
    waveStrength,
    borderDots,
    fields,
    elements,
    accentDots,
    floatingDots
  };
}
