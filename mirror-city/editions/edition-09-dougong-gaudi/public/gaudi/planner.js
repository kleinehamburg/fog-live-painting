import { createRng, hashString } from '../../../../shared/deterministic.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const TAU = Math.PI * 2;
const SCENES = new Set(['dragon-mosaic', 'great-wall-gaudi', 'pagoda-spires', 'panda-park', 'lantern-arcade', 'skyline-gaudi']);
const DEFAULT_PALETTE = ['#176b87', '#e2a437', '#c9572d', '#f3e6c9', '#3f8b72', '#7c4b9a'];
const TILE_COLORS = ['#176b87', '#e2a437', '#c9572d', '#f3e6c9', '#3f8b72', '#7c4b9a', '#d94f5c', '#1f334a'];
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function planGaudiScene(snapshot) {
  const seed = Number(snapshot.seed) >>> 0;
  const rng = createRng(hashString(`gaudi:${seed}`));
  const theme = snapshot.theme || {};
  const palette = Array.isArray(theme.palette) && theme.palette.length >= 6 ? theme.palette.slice(0, 6) : DEFAULT_PALETTE;
  const scene = SCENES.has(theme.scene) ? theme.scene : 'dragon-mosaic';
  const towerCount = clamp(Number(theme.towerCount) || 4, 3, 6);
  const mosaicDensity = clamp(Number(theme.mosaicDensity) || 0.72, 0.56, 0.86);
  const archCount = clamp(Number(theme.archCount) || 5, 4, 7);
  const shardCount = clamp(Number(theme.shardCount) || 24, 18, 32);
  const elements = [];
  let sequence = 0;

  const add = (type, x, y, scale, layer, options = {}) => {
    elements.push({
      id: `gaudi-element-${sequence++}`,
      type,
      x: Math.round(clamp(x + rng.int(-24, 24), 120, 1800)),
      y: Math.round(clamp(y + rng.int(-16, 16), 140, 1000)),
      scale: Math.round(scale * (0.95 + rng.next() * 0.1) * 1000) / 1000,
      rotation: Math.round((rng.next() - 0.5) * (options.rotationJitter ?? 7) * 10) / 10,
      flip: options.flip ?? rng.chance(0.5),
      tone: rng.int(0, 3),
      variant: options.variant ?? rng.int(0, 4),
      layer
    });
  };

  add('sun', seed % 2 ? 360 : 1560, 238, 0.83, 0, { rotationJitter: 2 });
  add('cloud', 590, 272, 0.82, 0, { rotationJitter: 2 });
  add('cloud', 1370, 248, 0.76, 0, { rotationJitter: 2, flip: true });
  add('tree', 280, 772, 0.82, 1, { rotationJitter: 2 });
  add('tree', 1660, 762, 0.78, 1, { rotationJitter: 2, flip: true });

  if (scene === 'dragon-mosaic') {
    add('dragon', 960, 520, 1.08, 2, { rotationJitter: 2 });
    add('pagoda', 310, 742, 0.7, 1, { rotationJitter: 1 });
    add('lantern', 1480, 510, 0.78, 1, { rotationJitter: 3 });
    add('bridge', 1220, 842, 0.72, 1, { rotationJitter: 1 });
    add('mushroom', 1560, 758, 0.57, 1, { rotationJitter: 1 });
  } else if (scene === 'great-wall-gaudi') {
    add('great-wall', 960, 704, 1.13, 1, { rotationJitter: 1 });
    add('pagoda', 1460, 700, 0.68, 1, { rotationJitter: 1 });
    add('lantern', 570, 470, 0.74, 2, { rotationJitter: 3 });
    add('mushroom', 380, 712, 0.58, 1, { rotationJitter: 1 });
    add('lantern', 1120, 420, 0.62, 2, { rotationJitter: 3 });
  } else if (scene === 'pagoda-spires') {
    add('pagoda', 960, 684, 1.0, 2, { rotationJitter: 1 });
    add('bridge', 960, 884, 0.84, 1, { rotationJitter: 1 });
    add('lantern', 470, 486, 0.72, 2, { rotationJitter: 3 });
    add('lantern', 1450, 500, 0.7, 2, { rotationJitter: 3 });
    add('mushroom', 1530, 752, 0.56, 1, { rotationJitter: 1 });
  } else if (scene === 'panda-park') {
    add('panda', 760, 748, 1.02, 2, { rotationJitter: 2 });
    add('bench', 1260, 786, 0.94, 1, { rotationJitter: 1 });
    add('mushroom', 1490, 672, 0.66, 1, { rotationJitter: 1 });
    add('lantern', 430, 476, 0.68, 2, { rotationJitter: 3 });
    add('arcade', 1050, 620, 0.62, 0, { rotationJitter: 1 });
  } else if (scene === 'lantern-arcade') {
    add('arcade', 960, 720, 1.06, 1, { rotationJitter: 1 });
    add('lantern', 530, 540, 0.88, 2, { rotationJitter: 3 });
    add('lantern', 1030, 500, 0.8, 2, { rotationJitter: 3 });
    add('lantern', 1430, 548, 0.84, 2, { rotationJitter: 3 });
    add('mushroom', 1520, 752, 0.56, 1, { rotationJitter: 1 });
  } else {
    add('skyline', 960, 704, 1.08, 2, { rotationJitter: 1 });
    add('bridge', 960, 892, 0.78, 1, { rotationJitter: 1 });
    add('lantern', 380, 480, 0.7, 2, { rotationJitter: 3 });
    add('lantern', 1520, 470, 0.68, 2, { rotationJitter: 3 });
    add('mushroom', 1490, 744, 0.6, 1, { rotationJitter: 1 });
  }

  elements.sort((a, b) => a.layer - b.layer || a.y - b.y || a.x - b.x);

  const shards = Array.from({ length: shardCount }, (_, index) => ({
    id: `gaudi-shard-${index}`,
    x: 100 + rng.next() * (WIDTH - 200),
    y: 150 + rng.next() * (HEIGHT - 280),
    size: 12 + rng.next() * 30,
    rotation: rng.next() * TAU,
    color: TILE_COLORS[(index + seed) % TILE_COLORS.length],
    phase: rng.next() * TAU,
    layer: index % 3 === 0 ? 2 : 0
  }));

  const bands = Array.from({ length: 3 }, (_, index) => ({
    id: `gaudi-band-${index}`,
    y: 760 + index * 92 + rng.int(-16, 16),
    amplitude: 34 + rng.next() * 42,
    thickness: 24 + rng.next() * 20,
    phase: rng.next() * TAU,
    colors: [palette[(index + 1) % 6], palette[(index + 3) % 6], palette[(index + 5) % 6]]
  }));

  return {
    width: WIDTH,
    height: HEIGHT,
    seed,
    palette,
    scene,
    towerCount,
    mosaicDensity,
    archCount,
    shardCount,
    elements,
    shards,
    bands,
    tileColors: TILE_COLORS
  };
}

export { TILE_COLORS };
