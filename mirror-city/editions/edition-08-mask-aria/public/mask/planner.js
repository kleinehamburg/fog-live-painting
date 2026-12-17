import { createRng, hashString } from '../../../../shared/deterministic.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const TAU = Math.PI * 2;
const MOTIFS = new Set(['colosseum-mask', 'venice-mask', 'pisa-mask', 'duomo-mask', 'auto-mask', 'opera-mask']);
const DEFAULT_PALETTE = ['#b51f2b', '#171214', '#e0a83a', '#f4ead5', '#1d6a6e', '#2a4e9b'];
const TRICOLOR = ['#1e7a4c', '#f5efe0', '#c42832'];
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function planMaskScene(snapshot) {
  const seed = Number(snapshot.seed) >>> 0;
  const rng = createRng(hashString(`mask:${seed}`));
  const theme = snapshot.theme || {};
  const palette = Array.isArray(theme.palette) && theme.palette.length >= 6 ? theme.palette.slice(0, 6) : DEFAULT_PALETTE;
  const scene = MOTIFS.has(theme.motif) ? theme.motif : 'colosseum-mask';
  const maskCount = clamp(Number(theme.maskCount) || 6, 4, 8);
  const ornamentCount = clamp(Number(theme.ornamentCount) || 24, 16, 32);
  const flameIntensity = clamp(Number(theme.flameIntensity) || 0.7, 0.45, 0.95);
  const ribbonCount = clamp(Number(theme.ribbonCount) || 4, 3, 6);
  const elements = [];
  let sequence = 0;

  const add = (type, x, y, scale, layer, options = {}) => {
    elements.push({
      id: `mask-element-${sequence++}`,
      type,
      x: Math.round(clamp(x + rng.int(-18, 18), 90, 1830)),
      y: Math.round(clamp(y + rng.int(-10, 10), 110, 1000)),
      scale: Math.round(scale * (0.94 + rng.next() * 0.12) * 1000) / 1000,
      rotation: Math.round((rng.next() - 0.5) * (options.rotationJitter ?? 5) * 10) / 10,
      flip: options.flip ?? rng.chance(0.5),
      tone: rng.int(0, 3),
      variant: rng.int(0, 5),
      layer
    });
  };

  // Stage ornaments common to every face-changing scene.
  add('lantern', 230, 300, 1.0, 6, { rotationJitter: 1 });
  add('lantern', 1690, 300, 1.0, 6, { rotationJitter: 1 });
  add('flame', 180, 900, 1.15, 6, { rotationJitter: 8 });
  add('flame', 1740, 900, 1.15, 6, { rotationJitter: 8 });
  add('cloud', 470, 250, 0.9, 6, { rotationJitter: 2 });
  add('cloud', 1450, 250, 0.9, 6, { rotationJitter: 2 });
  add('olive', 320, 900, 0.95, 1, { rotationJitter: 6 });
  add('olive', 1600, 900, 0.95, 1, { rotationJitter: 6, flip: true });
  add('columns', 260, 760, 0.78, 0, { rotationJitter: 3 });
  add('columns', 1660, 760, 0.78, 0, { rotationJitter: 3, flip: true });

  if (scene === 'colosseum-mask') {
    add('colosseum', 960, 700, 1.42, 0, { rotationJitter: 1 });
    add('tricolor', 960, 220, 1.15, 2, { rotationJitter: 0 });
    add('fan', 360, 860, 0.86, 1);
    add('moka', 1570, 870, 0.8, 1);
  } else if (scene === 'venice-mask') {
    add('bridge', 960, 720, 1.24, 0, { rotationJitter: 1 });
    add('gondola', 960, 900, 1.05, 1, { rotationJitter: 1 });
    add('tricolor', 960, 230, 1.1, 2, { rotationJitter: 0 });
    add('fan', 340, 880, 0.8, 1);
    add('lantern', 700, 360, 0.66, 6);
  } else if (scene === 'pisa-mask') {
    add('pisa', 1510, 770, 1.05, 0, { rotationJitter: 1 });
    add('duomo', 430, 760, 0.96, 0, { rotationJitter: 1 });
    add('tricolor', 960, 230, 1.12, 2, { rotationJitter: 0 });
    add('olive', 1460, 920, 0.85, 1);
    add('moka', 760, 890, 0.72, 1);
  } else if (scene === 'duomo-mask') {
    add('duomo', 960, 760, 1.44, 0, { rotationJitter: 1 });
    add('tricolor', 960, 224, 1.18, 2, { rotationJitter: 0 });
    add('fan', 360, 880, 0.88, 1);
    add('olive', 820, 920, 0.75, 1);
    add('olive', 1120, 928, 0.72, 1, { flip: true });
  } else if (scene === 'auto-mask') {
    add('colosseum', 960, 680, 1.04, 0, { rotationJitter: 1 });
    add('car', 960, 900, 1.06, 1, { rotationJitter: 1 });
    add('moka', 1570, 900, 0.84, 1);
    add('tricolor', 960, 220, 1.14, 2, { rotationJitter: 0 });
    add('fan', 350, 870, 0.8, 1);
  } else {
    add('music', 960, 310, 1.15, 0, { rotationJitter: 2 });
    add('tricolor', 960, 230, 1.2, 2, { rotationJitter: 0 });
    add('fan', 360, 880, 0.9, 1);
    add('moka', 1580, 880, 0.8, 1);
    add('gondola', 960, 950, 0.62, 1, { rotationJitter: 1 });
  }

  let ornamentSerial = 0;
  while (elements.length < ornamentCount && ornamentSerial < 18) {
    const side = ornamentSerial % 2 ? 1 : -1;
    const ox = side > 0 ? 1650 - (ornamentSerial % 3) * 90 : 270 + (ornamentSerial % 3) * 90;
    const oy = 480 + (ornamentSerial % 5) * 96;
    add(ornamentSerial % 3 === 0 ? 'cloud' : (ornamentSerial % 3 === 1 ? 'flame' : 'fan'), ox, oy, 0.42 + (ornamentSerial % 3) * 0.09, 2, { rotationJitter: 8 });
    ornamentSerial += 1;
  }
  elements.sort((a, b) => a.layer - b.layer || a.y - b.y || a.x - b.x);

  const ribbons = Array.from({ length: ribbonCount }, (_, index) => ({
    id: `ribbon-${index}`,
    y: 190 + index * (640 / Math.max(1, ribbonCount - 1)) + rng.int(-30, 30),
    amplitude: 55 + rng.next() * 95,
    width: 26 + rng.next() * 28,
    color: index < 3 ? TRICOLOR[index] : [palette[4], palette[2], palette[5]][index % 3],
    phase: rng.next() * Math.PI * 2,
    alpha: 0.4 + rng.next() * 0.25
  }));

  const supportSpots = [[-560, -160, 0.68], [560, -160, 0.68], [-640, 180, 0.56], [640, 180, 0.56], [-330, -310, 0.46], [330, -310, 0.46], [-400, 330, 0.5], [400, 330, 0.5]];
  const masks = [{
    id: 'mask-hero', x: 960, y: 555, scale: 1.34, rotation: rng.int(-2, 2), flip: false,
    paletteIndex: seed % 6, variant: seed % 6, isHero: true
  }];
  for (let i = 0; i < maskCount - 1; i += 1) {
    const [dx, dy, baseScale] = supportSpots[i % supportSpots.length];
    masks.push({
      id: `mask-support-${i}`,
      x: Math.round(clamp(960 + dx + rng.int(-28, 28), 160, 1760)),
      y: Math.round(clamp(555 + dy + rng.int(-20, 20), 210, 900)),
      scale: Math.round((baseScale * (0.94 + rng.next() * 0.12)) * 1000) / 1000,
      rotation: rng.int(-9, 9),
      flip: i % 2 === 1,
      paletteIndex: (seed + 1 + i * 2) % 6,
      variant: (seed + 2 + i * 3) % 6,
      isHero: false
    });
  }

  return {
    width: WIDTH,
    height: HEIGHT,
    seed,
    palette,
    tricolor: TRICOLOR,
    scene,
    maskCount,
    ornamentCount,
    flameIntensity,
    ribbonCount,
    masks,
    ribbons,
    elements
  };
}
