import { createRng, hashString } from '../../../../shared/deterministic.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const TAU = Math.PI * 2;
const SCENES = new Set(['dragon-sun', 'great-wall-dunes', 'pyramids-pagoda', 'sphinx-gate', 'nile-barge', 'temple-skyline']);
const DEFAULT_PALETTE = ['#1c6a7a', '#e2ad3e', '#c56b32', '#f3e5c3', '#355f54', '#7a3f2a'];
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function planEgyptScene(snapshot) {
  const seed = Number(snapshot.seed) >>> 0;
  const rng = createRng(hashString(`egypt:${seed}`));
  const theme = snapshot.theme || {};
  const palette = Array.isArray(theme.palette) && theme.palette.length >= 6 ? theme.palette.slice(0, 6) : DEFAULT_PALETTE;
  const scene = SCENES.has(theme.scene) ? theme.scene : 'dragon-sun';
  const columnCount = clamp(Number(theme.columnCount) || 5, 4, 7);
  const reliefCount = clamp(Number(theme.reliefCount) || 22, 18, 28);
  const sunSize = clamp(Number(theme.sunSize) || 0.82, 0.68, 0.96);
  const goldLevel = clamp(Number(theme.goldLevel) || 0.74, 0.58, 0.9);
  const elements = [];
  let sequence = 0;

  const add = (type, x, y, scale, layer, options = {}) => {
    elements.push({
      id: `egypt-element-${sequence++}`,
      type,
      x: Math.round(clamp(x + rng.int(-24, 24), 100, 1820)),
      y: Math.round(clamp(y + rng.int(-14, 14), 110, 1010)),
      scale: Math.round(scale * (0.95 + rng.next() * 0.1) * 1000) / 1000,
      rotation: Math.round((rng.next() - 0.5) * (options.rotationJitter ?? 3) * 10) / 10,
      flip: options.flip ?? rng.chance(0.5),
      tone: rng.int(0, 3),
      variant: options.variant ?? rng.int(0, 5),
      layer
    });
  };

  add('sun', 960, 205, sunSize, 0, { rotationJitter: 0 });
  add('columns', 150, 928, 1.02, 1, { rotationJitter: 0, flip: false });
  add('columns', 1770, 928, 1.02, 1, { rotationJitter: 0, flip: true });
  const innerColumns = [[332, 860], [1588, 860], [420, 842], [1500, 842], [960, 888]];
  for (let i = 0; i < columnCount - 2; i += 1) {
    const [x, y] = innerColumns[i];
    add('columns', x, y, 0.54 + (i % 2) * 0.04, 1, { rotationJitter: 0.4, flip: i % 2 === 1 });
  }

  if (scene === 'dragon-sun') {
    add('dragon', 960, 552, 1.06, 2, { rotationJitter: 1 });
    add('pagoda-temple', 320, 742, 0.7, 1, { rotationJitter: 0.8 });
    add('barge', 1470, 850, 0.58, 1, { rotationJitter: 1 });
    add('scarab', 960, 958, 0.6, 2, { rotationJitter: 0 });
    add('obelisks', 1530, 692, 0.64, 1, { rotationJitter: 0.4 });
    add('lotus', 720, 956, 0.56, 2);
  } else if (scene === 'great-wall-dunes') {
    add('great-wall', 960, 698, 1.1, 1, { rotationJitter: 0.8 });
    add('barge', 500, 862, 0.62, 1, { rotationJitter: 1 });
    add('obelisks', 1480, 690, 0.68, 1, { rotationJitter: 0.4 });
    add('lotus', 720, 958, 0.54, 2);
    add('scarab', 960, 962, 0.52, 2, { rotationJitter: 0 });
  } else if (scene === 'pyramids-pagoda') {
    add('pagoda-temple', 960, 692, 1.0, 2, { rotationJitter: 0.8 });
    add('pyramids', 390, 704, 0.86, 1, { rotationJitter: 0.6 });
    add('pyramids', 1530, 712, 0.8, 1, { rotationJitter: 0.6, flip: true });
    add('lotus', 730, 960, 0.54, 2);
    add('scarab', 960, 968, 0.46, 2, { rotationJitter: 0 });
  } else if (scene === 'sphinx-gate') {
    add('sphinx', 960, 756, 1.02, 2, { rotationJitter: 0.7 });
    add('pagoda-temple', 960, 560, 0.7, 1, { rotationJitter: 0.8 });
    add('obelisks', 430, 700, 0.68, 1, { rotationJitter: 0.4 });
    add('obelisks', 1500, 700, 0.68, 1, { rotationJitter: 0.4, flip: true });
    add('lotus', 740, 958, 0.5, 2);
  } else if (scene === 'nile-barge') {
    add('barge', 960, 734, 1.04, 2, { rotationJitter: 0.8 });
    add('pyramids', 360, 696, 0.88, 1, { rotationJitter: 0.6 });
    add('pyramids', 1550, 708, 0.82, 1, { rotationJitter: 0.6, flip: true });
    add('lotus', 710, 960, 0.55, 2);
    add('obelisks', 960, 562, 0.58, 1, { rotationJitter: 0.4 });
  } else {
    add('skyline', 960, 706, 1.04, 2, { rotationJitter: 0.6 });
    add('barge', 960, 916, 0.62, 1, { rotationJitter: 0.8 });
    add('obelisks', 440, 690, 0.66, 1, { rotationJitter: 0.4 });
    add('obelisks', 1480, 690, 0.66, 1, { rotationJitter: 0.4, flip: true });
    add('scarab', 960, 964, 0.48, 2, { rotationJitter: 0 });
  }

  // Abstract hieroglyph-like relief blocks frame the mural. They are decorative geometry, not readable text.
  for (let i = 0; i < reliefCount; i += 1) {
    const top = i % 2 === 0;
    const slot = Math.floor(i / 2);
    const x = 110 + ((slot * 150 + (i % 3) * 18) % 1700);
    const y = top ? 68 : 1012;
    add('relief', x, y, 0.56, top ? 0 : 2, { rotationJitter: 0, variant: i });
  }

  elements.sort((a, b) => a.layer - b.layer || a.y - b.y || a.x - b.x);

  return {
    width: WIDTH,
    height: HEIGHT,
    seed,
    palette,
    scene,
    columnCount,
    reliefCount,
    sunSize,
    goldLevel,
    elements
  };
}
