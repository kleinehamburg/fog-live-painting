import { createRng, hashString } from '../../../../shared/deterministic.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const TAU = Math.PI * 2;
const SCENES = new Set(['great-wall', 'port-cranes', 'high-speed-rail', 'panda-bamboo', 'palace-skyline', 'dragon-clouds', 'tea-market', 'solar-fields']);
const BORDERS = ['diamonds', 'zigzags', 'circles', 'triangles'];
const DEFAULT_PALETTE = ['#25130b', '#4b2815', '#824b24', '#c18745', '#e8c68d', '#8c3023'];
const HERD_TYPES = ['elephant', 'zebra', 'giraffe', 'wildebeest', 'rhino', 'lion', 'antelope', 'buffalo', 'ostrich', 'zebra', 'elephant', 'giraffe', 'antelope', 'buffalo', 'wildebeest', 'zebra', 'lion', 'elephant'];
const LANES = [
  { y: 932, scale: 1.06 },
  { y: 846, scale: 0.96 },
  { y: 738, scale: 0.84 },
  { y: 628, scale: 0.7 }
];
const LAYERS = {
  mountain: 0, sun: 1, river: 2, cloud: 2, bird: 2, turbine: 2,
  skyscraper: 3, pagoda: 3, palace: 3, 'great-wall': 3, tree: 3,
  bridge: 4, train: 4, crane: 4, ship: 4, dragon: 4, solar: 4, 'tea-terrace': 4, bamboo: 4,
  container: 5, lantern: 5, boat: 5, panda: 5, figure: 6, drum: 6
};
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function buildCarvingScene(snapshot) {
  const seed = Number(snapshot.seed) >>> 0;
  const rng = createRng(hashString(`carving:${seed}`));
  const theme = snapshot.theme || {};
  const palette = Array.isArray(theme.palette) && theme.palette.length >= 6 ? theme.palette.slice(0, 6) : DEFAULT_PALETTE;
  const scene = SCENES.has(theme.scene) ? theme.scene : 'great-wall';
  const borderPattern = BORDERS.includes(theme.borderPattern) ? theme.borderPattern : BORDERS[seed % BORDERS.length];
  const carvingDepth = clamp(Number(theme.carvingDepth) || 0.78, 0.55, 0.96);
  const reliefCount = clamp(Number(theme.reliefCount) || 20, 14, 28);
  const herdSize = clamp(Number(theme.herdSize) || 14, 10, 18);
  const lightAngle = clamp(Number(theme.lightAngle) || -0.7, -1.25, 0.25);
  const elements = [];
  let sequence = 0;

  const add = (type, x, y, scale, options = {}) => {
    const jitterX = options.noJitter ? 0 : rng.int(-24, 24);
    const jitterY = options.noJitter ? 0 : rng.int(-14, 14);
    elements.push({
      id: `element-${sequence++}`,
      type,
      x: Math.round(clamp(x + jitterX, 140, 1780)),
      y: Math.round(clamp(y + jitterY, 180, 1010)),
      scale: Math.round(scale * (options.noJitter ? 1 : 0.95 + rng.next() * 0.1) * 1000) / 1000,
      rotation: Math.round((rng.next() - 0.5) * (options.rotationJitter ?? 5) * 10) / 10,
      flip: options.flip ?? rng.chance(0.5),
      tone: rng.int(0, 5),
      variant: rng.int(0, 3),
      layer: LAYERS[type] ?? 4
    });
  };

  const sunLeft = seed % 2 === 0;
  add('sun', sunLeft ? 420 : 1500, 255, 0.9, { noJitter: true, flip: false, rotationJitter: 0 });
  add('cloud', sunLeft ? 1280 : 400, 285, 1.0, { rotationJitter: 2 });
  add('cloud', sunLeft ? 1580 : 980, 365, 0.76, { rotationJitter: 2 });
  add('bird', 820, 300, 0.78, { rotationJitter: 1 });
  add('bird', 1060, 258, 0.64, { rotationJitter: 1 });
  add('bird', 1320, 345, 0.58, { rotationJitter: 1 });
  add('mountain', 485, 650, 1.42);
  add('mountain', 1445, 660, 1.34);

  if (scene === 'great-wall') {
    add('great-wall', 960, 790, 1.55);
    add('pagoda', 300, 735, 0.86);
    add('pagoda', 1640, 750, 0.82);
    add('tree', 1770, 915, 0.92);
    add('bamboo', 180, 930, 0.82);
    add('figure', 330, 985, 0.88);
    add('figure', 545, 990, 0.8);
    add('figure', 1480, 985, 0.86);
    add('drum', 1250, 985, 0.8);
    add('lantern', 700, 350, 0.74);
  } else if (scene === 'port-cranes') {
    add('skyscraper', 1680, 765, 0.74);
    add('skyscraper', 1510, 785, 0.6);
    add('skyscraper', 260, 785, 0.62);
    add('ship', 520, 885, 1.12);
    add('crane', 390, 795, 1.0);
    add('crane', 980, 795, 1.05);
    add('crane', 1560, 805, 0.94);
    add('container', 320, 855, 0.72);
    add('container', 1140, 855, 0.74);
    add('container', 1380, 842, 0.78);
    add('figure', 760, 990, 0.86);
    add('figure', 930, 995, 0.8);
    add('lantern', 1715, 420, 0.78);
    add('boat', 1180, 940, 0.78);
  } else if (scene === 'high-speed-rail') {
    add('skyscraper', 290, 735, 0.84);
    add('skyscraper', 470, 760, 0.62);
    add('skyscraper', 1650, 725, 0.88);
    add('pagoda', 1450, 745, 0.68);
    add('bridge', 960, 760, 1.4);
    add('train', 910, 724, 1.28);
    add('solar', 300, 955, 0.8);
    add('solar', 1640, 955, 0.8);
    add('figure', 650, 992, 0.84);
    add('figure', 1280, 994, 0.84);
    add('bamboo', 180, 925, 0.8);
    add('lantern', 760, 350, 0.7);
  } else if (scene === 'panda-bamboo') {
    add('bamboo', 280, 890, 1.0);
    add('bamboo', 1640, 880, 1.04);
    add('bamboo', 1515, 930, 0.84);
    add('panda', 760, 885, 1.16);
    add('panda', 1120, 925, 0.94);
    add('panda', 510, 952, 0.74);
    add('lantern', 560, 335, 0.84);
    add('lantern', 1360, 350, 0.8);
    add('pagoda', 980, 745, 0.68);
    add('figure', 1420, 985, 0.82);
    add('tea-terrace', 420, 990, 0.78);
  } else if (scene === 'palace-skyline') {
    add('skyscraper', 320, 770, 0.78);
    add('skyscraper', 505, 760, 0.64);
    add('skyscraper', 1380, 760, 0.72);
    add('skyscraper', 1570, 755, 0.82);
    add('skyscraper', 1730, 775, 0.68);
    add('palace', 960, 810, 1.34);
    add('pagoda', 240, 765, 0.86);
    add('pagoda', 1690, 780, 0.82);
    add('figure', 380, 985, 0.86);
    add('figure', 560, 992, 0.82);
    add('figure', 1330, 990, 0.84);
    add('figure', 1520, 986, 0.88);
    add('drum', 1160, 985, 0.85);
    add('tree', 1785, 922, 0.84);
    add('lantern', 700, 360, 0.74);
    add('lantern', 1240, 360, 0.74);
  } else if (scene === 'dragon-clouds') {
    add('dragon', 920, 700, 1.34);
    add('cloud', 400, 420, 1.1);
    add('cloud', 760, 315, 0.92);
    add('cloud', 1260, 335, 0.96);
    add('cloud', 1580, 445, 1.06);
    add('cloud', 1055, 520, 0.8);
    add('cloud', 285, 575, 0.86);
    add('pagoda', 260, 765, 0.76);
    add('pagoda', 1690, 785, 0.72);
    add('figure', 370, 988, 0.84);
    add('figure', 560, 990, 0.8);
    add('figure', 1420, 988, 0.84);
    add('figure', 1600, 990, 0.8);
    add('lantern', 640, 340, 0.78);
    add('lantern', 1320, 330, 0.78);
  } else if (scene === 'tea-market') {
    add('tea-terrace', 420, 805, 1.18);
    add('tea-terrace', 1500, 815, 1.12);
    add('pagoda', 980, 740, 0.76);
    add('lantern', 360, 380, 0.8);
    add('lantern', 760, 365, 0.78);
    add('lantern', 1180, 368, 0.78);
    add('lantern', 1560, 392, 0.8);
    add('figure', 460, 988, 0.88);
    add('figure', 700, 994, 0.86);
    add('figure', 1010, 990, 0.88);
    add('figure', 1320, 994, 0.86);
    add('figure', 1580, 988, 0.88);
    add('drum', 900, 990, 0.82);
    add('tree', 1760, 910, 0.82);
    add('tree', 165, 910, 0.78);
    add('panda', 1150, 930, 0.72);
    add('bamboo', 310, 925, 0.72);
  } else {
    add('skyscraper', 300, 750, 0.7);
    add('skyscraper', 1655, 750, 0.74);
    add('solar', 360, 830, 1.0);
    add('solar', 820, 842, 1.0);
    add('solar', 1280, 836, 1.0);
    add('turbine', 1450, 855, 0.94);
    add('turbine', 1715, 865, 0.86);
    add('tea-terrace', 620, 990, 0.74);
    add('tea-terrace', 1260, 994, 0.72);
    add('figure', 300, 992, 0.82);
    add('figure', 960, 996, 0.8);
    add('figure', 1560, 992, 0.84);
    add('bamboo', 190, 925, 0.8);
    add('tree', 1785, 925, 0.8);
    add('lantern', 1080, 360, 0.72);
  }

  if (elements.length < reliefCount) add('bird', 700, 255, 0.6, { rotationJitter: 1 });
  if (elements.length < reliefCount) add('bamboo', sunLeft ? 1730 : 190, 935, 0.78);
  if (elements.length < reliefCount) add('cloud', 1050, 250, 0.66, { rotationJitter: 2 });

  elements.sort((a, b) => a.layer - b.layer || a.y - b.y || a.x - b.x);

  const herd = Array.from({ length: herdSize }, (_, index) => {
    const type = HERD_TYPES[index % HERD_TYPES.length];
    const lane = LANES[index % LANES.length];
    const typeScale = type === 'giraffe' || type === 'ostrich' ? 0.76 : (type === 'elephant' || type === 'rhino' || type === 'buffalo') ? 0.98 : 0.9;
    return {
      id: `herd-${index}`,
      type,
      y: Math.round(lane.y + rng.int(-16, 16)),
      scale: Math.round(lane.scale * typeScale * (0.94 + rng.next() * 0.12) * 1000) / 1000,
      start: Math.round((index * 0.012 + rng.next() * 0.014) * 10000) / 10000,
      phase: Math.round(rng.next() * TAU * 1000) / 1000,
      order: index,
      tone: rng.int(0, 2),
      variant: rng.int(0, 2)
    };
  }).sort((a, b) => a.y - b.y);

  return {
    width: WIDTH,
    height: HEIGHT,
    seed,
    palette,
    scene,
    borderPattern,
    reliefCount,
    carvingDepth,
    herdSize,
    lightAngle,
    elements,
    herd
  };
}
