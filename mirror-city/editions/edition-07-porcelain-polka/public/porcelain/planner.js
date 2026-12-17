import { createRng, hashString } from '../../../../shared/deterministic.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const MOTIFS = new Set(['fuji-waves', 'torii-lake', 'shinkansen-city', 'tea-garden', 'crane-blossom', 'lantern-market']);
const BORDERS = ['fret', 'wave', 'lotus', 'cloud'];
const DEFAULT_PALETTE = ['#12366e', '#275ca2', '#78a4d2', '#d5e4f0', '#f7faf5'];
const LAYERS = {
  mountain: 0, fuji: 1, sun: 1, cloud: 2, pine: 2, sakura: 2, bamboo: 2, crane: 2,
  pagoda: 3, bridge: 3, torii: 3, teahouse: 3, skyline: 4, train: 4, boat: 4, koi: 4,
  chrysanthemum: 4, fan: 4, 'tea-bowl': 5, teapot: 5, lantern: 5, figure: 5
};
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function planPorcelainScene(snapshot) {
  const seed = Number(snapshot.seed) >>> 0;
  const rng = createRng(hashString(`porcelain:${seed}`));
  const theme = snapshot.theme || {};
  const palette = Array.isArray(theme.palette) && theme.palette.length >= 5 ? theme.palette.slice(0, 5) : DEFAULT_PALETTE;
  const motif = MOTIFS.has(theme.motif) ? theme.motif : 'fuji-waves';
  const ornamentCount = clamp(Number(theme.ornamentCount) || 24, 16, 32);
  const glaze = clamp(Number(theme.glaze) || 0.8, 0.68, 0.96);
  const porcelainDensity = clamp(Number(theme.porcelainDensity) || 0.72, 0.5, 0.95);
  const borderType = BORDERS[seed % BORDERS.length];
  const waveBands = 3 + (seed % 2);
  const elements = [];
  let sequence = 0;

  const add = (type, x, y, scale, options = {}) => {
    const jitterX = options.noJitter ? 0 : rng.int(-20, 20);
    const jitterY = options.noJitter ? 0 : rng.int(-12, 12);
    elements.push({
      id: `porcelain-element-${sequence++}`,
      type,
      x: Math.round(clamp(x + jitterX, 120, 1800)),
      y: Math.round(clamp(y + jitterY, 160, 1010)),
      scale: Math.round(scale * (options.noJitter ? 1 : 0.94 + rng.next() * 0.12) * 1000) / 1000,
      flip: options.flip ?? rng.chance(0.5),
      tone: rng.int(0, 2),
      variant: rng.int(0, 3),
      layer: LAYERS[type] ?? 4
    });
  };

  const sunLeft = seed % 2 === 0;
  add('sun', sunLeft ? 430 : 1480, 252, 0.88, { noJitter: true, flip: false });
  add('cloud', sunLeft ? 1280 : 420, 292, 0.92);
  add('cloud', sunLeft ? 1580 : 980, 360, 0.68);
  add('mountain', 410, 640, 1.24);
  add('mountain', 1490, 650, 1.18);

  if (motif === 'fuji-waves') {
    add('fuji', 960, 760, 1.48);
    add('pine', 235, 725, 0.98, { flip: true });
    add('pine', 1700, 750, 0.86, { flip: false });
    add('crane', 1260, 425, 0.82);
    add('crane', 1450, 365, 0.62, { flip: true });
    add('pagoda', 420, 748, 0.54);
    add('sakura', 1660, 540, 0.84);
    add('cloud', 720, 268, 0.7);
  } else if (motif === 'torii-lake') {
    add('torii', 960, 805, 1.42);
    add('pagoda', 420, 724, 0.78);
    add('bridge', 720, 840, 0.98);
    add('boat', 1360, 872, 0.78);
    add('sakura', 280, 530, 0.98, { flip: true });
    add('sakura', 1620, 580, 0.88);
    add('pine', 1715, 790, 0.72);
    add('cloud', 1190, 286, 0.78);
    add('crane', 1240, 430, 0.58);
  } else if (motif === 'shinkansen-city') {
    add('fuji', 520, 680, 1.04);
    add('skyline', 1360, 760, 1.08);
    add('train', 770, 780, 1.28);
    add('bridge', 900, 860, 1.42);
    add('cloud', 1000, 292, 0.78);
    add('cloud', 360, 344, 0.66);
    add('sakura', 245, 624, 0.82);
    add('crane', 1160, 390, 0.56);
    add('pagoda', 1720, 710, 0.58);
  } else if (motif === 'tea-garden') {
    add('teahouse', 760, 716, 1.12);
    add('bridge', 1180, 820, 0.96);
    add('tea-bowl', 420, 920, 1.28);
    add('teapot', 1490, 930, 0.96);
    add('bamboo', 215, 810, 0.96);
    add('sakura', 1655, 548, 0.88);
    add('koi', 980, 930, 0.86);
    add('koi', 1130, 956, 0.62);
    add('lantern', 410, 435, 0.76);
    add('lantern', 1280, 468, 0.66);
    add('cloud', 1030, 272, 0.68);
  } else if (motif === 'crane-blossom') {
    add('fuji', 960, 650, 0.94);
    add('sakura', 285, 640, 1.06, { flip: true });
    add('sakura', 1645, 660, 0.98);
    add('crane', 815, 820, 1.36);
    add('crane', 1135, 900, 1.12, { flip: true });
    add('chrysanthemum', 1470, 338, 0.96);
    add('fan', 520, 372, 0.82);
    add('cloud', 1150, 306, 0.7);
    add('pagoda', 420, 730, 0.48);
  } else {
    add('pagoda', 1450, 718, 0.98);
    add('lantern', 345, 380, 0.86);
    add('lantern', 605, 346, 0.78);
    add('lantern', 865, 386, 0.82);
    add('lantern', 1120, 354, 0.76);
    add('lantern', 1380, 404, 0.84);
    add('figure', 420, 925, 0.86);
    add('figure', 690, 934, 0.82);
    add('figure', 980, 928, 0.88);
    add('figure', 1260, 934, 0.82);
    add('sakura', 230, 640, 0.92, { flip: true });
    add('sakura', 1705, 628, 0.84);
    add('koi', 940, 956, 0.8);
    add('koi', 1090, 972, 0.58);
    add('bridge', 1280, 840, 0.88);
    add('cloud', 800, 274, 0.64);
  }

  const extras = ['crane', 'sakura', 'pine', 'cloud', 'lantern'];
  let extraIndex = 0;
  while (elements.length < ornamentCount && extraIndex < 20) {
    const type = extras[extraIndex % extras.length];
    const ex = 220 + ((extraIndex * 277 + seed) % 1480);
    const ey = type === 'lantern' || type === 'crane' ? 340 + ((extraIndex * 83) % 180) : 560 + ((extraIndex * 113) % 260);
    add(type, ex, ey, type === 'crane' ? 0.56 : 0.66, { flip: extraIndex % 2 === 0 });
    extraIndex += 1;
  }

  elements.sort((a, b) => a.layer - b.layer || a.y - b.y || a.x - b.x);

  return {
    width: WIDTH,
    height: HEIGHT,
    seed,
    palette,
    scene: motif,
    ornamentCount,
    glaze,
    porcelainDensity,
    borderType,
    waveBands,
    elements
  };
}
