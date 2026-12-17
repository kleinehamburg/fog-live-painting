import { createRng, hashString } from '../../../../shared/deterministic.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const TAU = Math.PI * 2;
const SCENES = new Set(['great-wall-aria', 'panda-duet', 'dragon-finale', 'lantern-skyline', 'train-crescendo', 'tea-intermezzo']);
const DEFAULT_PALETTE = ['#6b101c', '#a02031', '#e3ac4e', '#f7ebd4', '#1d2b48', '#42695f'];
const LAYERS = {
  mountain: 0, moon: 0, skyline: 0, pagoda: 0, 'great-wall': 0, bridge: 0,
  cloud: 1, dragon: 1, train: 1, 'tea-house': 1, 'tea-bowl': 1, panda: 1, bamboo: 1, pine: 1, lantern: 2
};
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function planOperaScene(snapshot) {
  const seed = Number(snapshot.seed) >>> 0;
  const rng = createRng(hashString(`opera:${seed}`));
  const theme = snapshot.theme || {};
  const palette = Array.isArray(theme.palette) && theme.palette.length >= 6 ? theme.palette.slice(0, 6) : DEFAULT_PALETTE;
  const scene = SCENES.has(theme.scene) ? theme.scene : 'great-wall-aria';
  const ariaSeed = Number.isInteger(theme.ariaSeed) ? theme.ariaSeed : (seed % 900000);
  const tempo = clamp(Number(theme.tempo) || 92, 72, 120);
  const staveCount = clamp(Number(theme.staveCount) || 2, 2, 3);
  const petalCount = clamp(Number(theme.petalCount) || 14, 8, 22);
  const elements = [];
  let sequence = 0;

  const add = (type, x, y, scale, options = {}) => {
    elements.push({
      id: `opera-element-${sequence++}`,
      type,
      x: Math.round(clamp(x + rng.int(-18, 18), 150, 1770)),
      y: Math.round(clamp(y + rng.int(-12, 12), 180, 760)),
      scale: Math.round(scale * (0.95 + rng.next() * 0.1) * 1000) / 1000,
      flip: options.flip ?? rng.chance(0.5),
      variant: rng.int(0, 3),
      layer: LAYERS[type] ?? 1
    });
  };

  const moonLeft = seed % 2 === 0;
  add('moon', moonLeft ? 420 : 1500, 248, 0.92, { flip: false });
  add('cloud', moonLeft ? 1300 : 400, 290, 0.95);
  add('cloud', moonLeft ? 1560 : 940, 360, 0.68);
  add('mountain', 420, 660, 1.22);
  add('mountain', 1500, 670, 1.15);

  if (scene === 'great-wall-aria') {
    add('great-wall', 960, 720, 1.46);
    add('pagoda', 330, 710, 0.78);
    add('pine', 1630, 710, 0.84);
    add('lantern', 620, 350, 0.72);
    add('lantern', 1310, 332, 0.72);
  } else if (scene === 'panda-duet') {
    add('panda', 650, 745, 1.05);
    add('bamboo', 320, 760, 1.0);
    add('bamboo', 1580, 762, 0.95);
    add('pagoda', 1600, 700, 0.66);
    add('lantern', 470, 356, 0.76);
    add('lantern', 1400, 346, 0.74);
  } else if (scene === 'dragon-finale') {
    add('dragon', 960, 590, 1.32);
    add('pagoda', 350, 720, 0.74);
    add('lantern', 1500, 344, 0.78);
    add('cloud', 720, 430, 0.9);
    add('cloud', 1240, 460, 0.86);
  } else if (scene === 'lantern-skyline') {
    add('skyline', 1400, 742, 1.02);
    add('pagoda', 460, 728, 0.84);
    add('lantern', 390, 360, 0.82);
    add('lantern', 650, 342, 0.76);
    add('lantern', 900, 372, 0.82);
    add('lantern', 1160, 350, 0.76);
    add('lantern', 1400, 386, 0.82);
  } else if (scene === 'train-crescendo') {
    add('bridge', 900, 780, 1.34);
    add('train', 880, 742, 1.18);
    add('skyline', 1480, 720, 0.88);
    add('mountain', 720, 650, 0.9);
    add('lantern', 520, 344, 0.72);
  } else {
    add('tea-house', 760, 720, 1.12);
    add('tea-bowl', 520, 862, 0.86);
    add('bamboo', 250, 782, 0.94);
    add('lantern', 1210, 366, 0.78);
    add('lantern', 1470, 380, 0.7);
  }

  elements.sort((a, b) => a.layer - b.layer || a.y - b.y || a.x - b.x);

  const staves = Array.from({ length: staveCount }, (_, index) => ({
    id: `stave-${index}`,
    y: 300 + index * 168 + rng.int(-24, 24),
    amplitude: 60 + rng.next() * 80,
    phase: rng.next() * TAU,
    width: 5 + rng.next() * 2.5
  }));

  const petals = Array.from({ length: petalCount }, (_, index) => ({
    id: `petal-${index}`,
    x: 180 + rng.next() * 1560,
    y: 240 + rng.next() * 600,
    r: 5 + rng.next() * 8,
    speed: 0.35 + rng.next() * 0.55,
    phase: rng.next() * TAU,
    color: index % 3 === 0 ? palette[2] : (index % 3 === 1 ? palette[1] : palette[3])
  }));

  return {
    width: WIDTH,
    height: HEIGHT,
    seed,
    palette,
    scene,
    ariaSeed,
    tempo,
    staveCount,
    petalCount,
    elements,
    staves,
    petals
  };
}
