import { createRng, hashString } from '../../../../shared/deterministic.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const TAU = Math.PI * 2;
const SCENES = new Set(['pyramids-mist', 'nile-gorges', 'suez-current', 'oasis-strings', 'cairo-waters', 'temple-stream', 'solar-dunes']);
const DEFAULT_PALETTE = ['#235059', '#7f9e90', '#d8c59b', '#f4ecd9', '#b46942', '#25383f'];
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function planGuzhengScene(snapshot) {
  const seed = Number(snapshot.seed) >>> 0;
  const rng = createRng(hashString(`guzheng:${seed}`));
  const theme = snapshot.theme || {};
  const palette = Array.isArray(theme.palette) && theme.palette.length >= 6 ? theme.palette.slice(0, 6) : DEFAULT_PALETTE;
  const scene = SCENES.has(theme.scene) ? theme.scene : 'pyramids-mist';
  const mountainCount = clamp(Number(theme.mountainCount) || 6, 5, 8);
  const waterfallCount = clamp(Number(theme.waterfallCount) || 3, 2, 4);
  const rippleCount = clamp(Number(theme.rippleCount) || 24, 18, 30);
  const elements = [];
  let sequence = 0;

  const add = (type, x, y, scale, layer, options = {}) => {
    elements.push({
      id: `guzheng-element-${sequence++}`,
      type,
      x: Math.round(clamp(x + rng.int(-20, 20), 100, 1820)),
      y: Math.round(clamp(y + rng.int(-12, 12), 110, 1010)),
      scale: Math.round(scale * (0.95 + rng.next() * 0.1) * 1000) / 1000,
      rotation: Math.round((rng.next() - 0.5) * (options.rotationJitter ?? 3) * 10) / 10,
      flip: options.flip ?? rng.chance(0.5),
      tone: rng.int(0, 3),
      variant: options.variant ?? rng.int(0, 5),
      layer
    });
  };

  add('sun', seed % 2 ? 370 : 1540, 226, scene === 'solar-dunes' ? 1.02 : 0.78, 0, { rotationJitter: 0 });
  add('river', 960, 788, 1.16, 0, { rotationJitter: 0 });
  add('birds', 1220, 308, 0.74, 0, { rotationJitter: 2 });
  add('birds', 560, 372, 0.52, 0, { rotationJitter: 2, flip: true });

  // Layered ink mountains: echo the high-mountain passage of the guzheng repertoire.
  for (let i = 0; i < mountainCount; i += 1) {
    const t = mountainCount === 1 ? 0.5 : i / (mountainCount - 1);
    const x = 120 + t * 1680;
    const mid = i % 3 === 1;
    add('mountain', x, mid ? 610 : 570, mid ? 0.86 + (i % 2) * 0.12 : 0.68 + (i % 3) * 0.09, mid ? 1 : 0, {
      rotationJitter: 1,
      variant: i,
      flip: i % 2 === 1
    });
  }

  // Waterfalls cut the mountain folds and feed the river.
  const fallSlots = [[430, 610], [960, 600], [1410, 620], [690, 610], [1240, 610]];
  for (let i = 0; i < waterfallCount; i += 1) {
    const [x, y] = fallSlots[i];
    add('waterfall', x, y, 0.8 + (i % 2) * 0.13, 1, { rotationJitter: 1, variant: i });
  }

  // Egyptian motifs rendered through shanshui ink.
  if (scene === 'pyramids-mist') {
    add('pyramid', 1280, 610, 0.96, 1, { rotationJitter: 0.5, variant: 0 });
    add('pyramid', 1510, 634, 0.68, 1, { rotationJitter: 0.5, variant: 1 });
    add('palm', 340, 760, 0.82, 1, { rotationJitter: 1 });
    add('sailboat', 470, 864, 0.68, 1, { rotationJitter: 1 });
    add('lotus', 760, 936, 0.52, 2);
  } else if (scene === 'nile-gorges') {
    add('palm', 310, 760, 0.84, 1, { rotationJitter: 1 });
    add('palm', 1600, 758, 0.78, 1, { rotationJitter: 1, flip: true });
    add('sailboat', 1370, 834, 0.78, 1, { rotationJitter: 1 });
    add('pyramid', 1560, 620, 0.62, 1, { rotationJitter: 0.5 });
    add('lotus', 630, 932, 0.52, 2);
    add('lotus', 1220, 958, 0.48, 2);
  } else if (scene === 'suez-current') {
    add('sailboat', 440, 838, 0.9, 1, { rotationJitter: 1 });
    add('palm', 1520, 758, 0.78, 1, { rotationJitter: 1, flip: true });
    add('pyramid', 340, 614, 0.62, 1, { rotationJitter: 0.5 });
    add('temple', 1470, 650, 0.62, 1, { rotationJitter: 0.6 });
    add('lotus', 1180, 946, 0.5, 2);
  } else if (scene === 'oasis-strings') {
    add('palm', 320, 760, 0.86, 1, { rotationJitter: 1 });
    add('palm', 520, 754, 0.72, 1, { rotationJitter: 1, flip: true });
    add('palm', 1570, 756, 0.8, 1, { rotationJitter: 1, flip: true });
    add('pyramid', 1400, 618, 0.58, 1, { rotationJitter: 0.5 });
    add('sailboat', 1220, 850, 0.66, 1, { rotationJitter: 1 });
    add('lotus', 730, 936, 0.5, 2);
    add('lotus', 1080, 958, 0.44, 2);
  } else if (scene === 'cairo-waters') {
    add('minaret', 1430, 620, 0.86, 1, { rotationJitter: 0.4 });
    add('minaret', 1580, 642, 0.68, 1, { rotationJitter: 0.4, flip: true });
    add('temple', 430, 648, 0.64, 1, { rotationJitter: 0.6 });
    add('palm', 310, 760, 0.78, 1, { rotationJitter: 1 });
    add('sailboat', 1220, 842, 0.72, 1, { rotationJitter: 1 });
    add('lotus', 690, 950, 0.48, 2);
  } else if (scene === 'temple-stream') {
    add('temple', 1440, 642, 0.88, 1, { rotationJitter: 0.5 });
    add('pyramid', 350, 616, 0.68, 1, { rotationJitter: 0.5 });
    add('palm', 300, 762, 0.8, 1, { rotationJitter: 1 });
    add('sailboat', 520, 854, 0.68, 1, { rotationJitter: 1 });
    add('lotus', 1130, 954, 0.48, 2);
  } else {
    add('pyramid', 1320, 616, 0.98, 1, { rotationJitter: 0.5, variant: 0 });
    add('pyramid', 1550, 642, 0.68, 1, { rotationJitter: 0.5, variant: 1 });
    add('palm', 340, 762, 0.8, 1, { rotationJitter: 1 });
    add('sailboat', 510, 852, 0.64, 1, { rotationJitter: 1 });
    add('lotus', 760, 940, 0.48, 2);
  }

  // The guzheng is the foreground instrument through which the scene is heard.
  add('guzheng', 960, 864, 1.03 + (seed % 3) * 0.025, 2, { rotationJitter: 5, variant: seed % 4 });

  elements.sort((a, b) => a.layer - b.layer || a.y - b.y || a.x - b.x);

  const mistBands = Array.from({ length: 4 }, (_, index) => ({
    id: `mist-band-${index}`,
    y: 430 + index * 92 + rng.int(-18, 18),
    amplitude: 24 + rng.next() * 34,
    thickness: 46 + rng.next() * 46,
    phase: rng.next() * TAU,
    speed: 0.12 + rng.next() * 0.16,
    alpha: 0.26 + rng.next() * 0.18
  }));

  const ripples = Array.from({ length: rippleCount }, (_, index) => ({
    id: `ripple-${index}`,
    x: 210 + rng.next() * 1500,
    y: 744 + rng.next() * 258,
    r: 18 + rng.next() * 74,
    phase: rng.next() * TAU,
    speed: 0.35 + rng.next() * 0.5,
    alpha: 0.1 + rng.next() * 0.16
  }));

  return {
    width: WIDTH,
    height: HEIGHT,
    seed,
    palette,
    scene,
    mountainCount,
    waterfallCount,
    rippleCount,
    guzhengSeed: Number.isInteger(theme.guzhengSeed) ? theme.guzhengSeed : seed % 900000,
    guzhengTempo: clamp(Number(theme.guzhengTempo) || 84, 68, 104),
    elements,
    mistBands,
    ripples
  };
}
