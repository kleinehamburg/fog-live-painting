import { createRng, hashString } from '../../../../shared/deterministic.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const TAU = Math.PI * 2;
const SCENES = new Set(['windmill-dougong', 'fan-dougong', 'guitar-dougong', 'bull-dougong', 'alhambra-dougong', 'olive-dougong']);
const DEFAULT_PALETTE = ['#ae2a25', '#1b343b', '#dbaa43', '#f6e9cf', '#3e7368', '#b35a35'];
const SPAIN_RIBBON = ['#b3262e', '#f0c341', '#b3262e'];
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function planDougongScene(snapshot) {
  const seed = Number(snapshot.seed) >>> 0;
  const rng = createRng(hashString(`dougong:${seed}`));
  const theme = snapshot.theme || {};
  const palette = Array.isArray(theme.palette) && theme.palette.length >= 6 ? theme.palette.slice(0, 6) : DEFAULT_PALETTE;
  const scene = SCENES.has(theme.scene) ? theme.scene : 'fan-dougong';
  const bracketCount = clamp(Number(theme.bracketCount) || 7, 5, 8);
  const ornamentCount = clamp(Number(theme.ornamentCount) || 22, 16, 28);
  const span = clamp(Number(theme.span) || 0.72, 0.56, 0.86);
  const tierCount = clamp(Number(theme.tierCount) || 4, 3, 4);
  const ribbonCount = clamp(Number(theme.ribbonCount) || 4, 3, 5);
  const elements = [];
  let sequence = 0;

  const add = (type, x, y, scale, layer, options = {}) => {
    elements.push({
      id: `dougong-element-${sequence++}`,
      type,
      x: Math.round(clamp(x + rng.int(-22, 22), 110, 1810)),
      y: Math.round(clamp(y + rng.int(-14, 14), 130, 1010)),
      scale: Math.round(scale * (0.95 + rng.next() * 0.1) * 1000) / 1000,
      rotation: Math.round((rng.next() - 0.5) * (options.rotationJitter ?? 4) * 10) / 10,
      flip: options.flip ?? rng.chance(0.5),
      tone: rng.int(0, 3),
      variant: options.variant ?? rng.int(0, 5),
      layer,
      tiers: options.tiers,
      paletteIndex: options.paletteIndex
    });
  };

  // A Spanish sun behind the timber architectural frame.
  add('sun', seed % 2 ? 420 : 1500, 250, 0.72 + (seed % 3) * 0.04, 0, { rotationJitter: 0 });
  add('cloud', 310, 340, 0.72, 0, { rotationJitter: 1 });
  add('cloud', 1610, 330, 0.76, 0, { rotationJitter: 1, flip: true });

  // Roof, carved beams and lacquer columns form the dougong hall.
  add('roof', 960, 205, 1.14 + (span - 0.56) * 0.18, 2, { rotationJitter: 0 });
  add('beam', 960, 515, 1.28, 2, { rotationJitter: 0 });
  add('beam', 960, 936, 1.36, 1, { rotationJitter: 0 });
  add('columns', 235, 968, 1.03, 2, { rotationJitter: 0, flip: false });
  add('columns', 1685, 968, 1.03, 2, { rotationJitter: 0, flip: true });

  // Spanish motifs held inside the Chinese timber frame.
  if (scene === 'windmill-dougong') {
    add('windmill', 520, 724, 1.02, 1, { rotationJitter: 1 });
    add('alhambra', 1280, 736, 0.96, 1, { rotationJitter: 1 });
    add('olive', 1580, 856, 0.78, 1);
    add('fan', 330, 862, 0.76, 1);
  } else if (scene === 'fan-dougong') {
    add('fan', 510, 724, 1.19, 1, { rotationJitter: 2 });
    add('guitar', 1330, 724, 0.95, 1, { rotationJitter: 3 });
    add('bull', 1510, 842, 0.72, 1);
    add('olive', 860, 862, 0.72, 1);
  } else if (scene === 'guitar-dougong') {
    add('guitar', 960, 730, 1.04, 1, { rotationJitter: 3 });
    add('windmill', 430, 720, 0.92, 1, { rotationJitter: 1 });
    add('fan', 1490, 780, 0.86, 1);
    add('olive', 1570, 882, 0.68, 1);
  } else if (scene === 'bull-dougong') {
    add('bull', 960, 746, 1.05, 1, { rotationJitter: 1 });
    add('alhambra', 460, 752, 0.88, 1, { rotationJitter: 1 });
    add('fan', 1490, 758, 0.84, 1);
    add('olive', 770, 884, 0.66, 1);
  } else if (scene === 'alhambra-dougong') {
    add('alhambra', 960, 710, 1.16, 1, { rotationJitter: 1 });
    add('windmill', 410, 720, 0.9, 1, { rotationJitter: 1 });
    add('fan', 1510, 770, 0.84, 1);
    add('olive', 1530, 886, 0.68, 1);
  } else {
    add('olive', 600, 742, 1.12, 1, { rotationJitter: 2 });
    add('windmill', 1310, 710, 0.94, 1, { rotationJitter: 1 });
    add('guitar', 1510, 850, 0.76, 1, { rotationJitter: 3 });
    add('alhambra', 960, 818, 0.72, 1, { rotationJitter: 1 });
  }

  // Dougong bracket sets: one monumental hero and a rhythmic architectural row.
  const rowXs = [250, 610, 960, 1310, 1670];
  for (let i = 0; i < bracketCount; i += 1) {
    const hero = i === 2;
    const lower = !hero && i >= 5;
    const lowerXs = [270, 1650, 960];
    const x = lower ? lowerXs[i - 5] : rowXs[i];
    const y = lower ? 852 : 426 + (i % 2 ? rng.int(-12, 5) : rng.int(-5, 12));
    const scale = lower ? 0.48 + rng.next() * 0.05 : (hero ? 1.0 + (tierCount - 3) * 0.04 : 0.56 + rng.next() * 0.07);
    add('bracket', x, y, scale, lower ? 1 : 3, {
      rotationJitter: hero ? 0.4 : 2.2,
      tiers: hero ? tierCount + 1 : Math.max(3, tierCount - (i % 2)),
      variant: i + (seed % 3),
      paletteIndex: (seed + i * 2) % 6,
      flip: i % 2 === 1
    });
  }

  // Edge ornaments and auxiliary Spanish motifs.
  let ornamentSerial = 0;
  while (elements.length < ornamentCount && ornamentSerial < 20) {
    const side = ornamentSerial % 2 === 0 ? 1 : -1;
    const x = side > 0 ? 1715 - (ornamentSerial % 3) * 80 : 205 + (ornamentSerial % 3) * 80;
    const y = 380 + (ornamentSerial % 5) * 112;
    const type = ornamentSerial % 3 === 0 ? 'cloud' : (ornamentSerial % 3 === 1 ? 'fan' : 'olive');
    const scale = type === 'cloud' ? 0.38 : (type === 'fan' ? 0.38 : 0.34);
    add(type, x, y, scale, 2, { rotationJitter: 8 });
    ornamentSerial += 1;
  }
  elements.sort((a, b) => a.layer - b.layer || a.y - b.y || a.x - b.x);

  const ribbons = Array.from({ length: ribbonCount }, (_, index) => ({
    id: `dougong-ribbon-${index}`,
    y: 290 + index * (580 / Math.max(1, ribbonCount - 1)) + rng.int(-28, 28),
    amplitude: 44 + rng.next() * 74,
    width: 24 + rng.next() * 26,
    color: index < 3 ? SPAIN_RIBBON[index] : [palette[2], palette[4], palette[0]][index % 3],
    phase: rng.next() * TAU,
    alpha: 0.25 + rng.next() * 0.2
  }));

  return {
    width: WIDTH,
    height: HEIGHT,
    seed,
    palette,
    scene,
    bracketCount,
    ornamentCount,
    span,
    tierCount,
    ribbonCount,
    elements,
    ribbons,
    spainRibbon: SPAIN_RIBBON
  };
}
