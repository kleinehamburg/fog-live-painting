import { createRng, hashString } from '../../../../shared/deterministic.js';

const WIDTH = 1920;
const HEIGHT = 1080;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function riverPath(seed) {
  const rng = createRng(hashString(`river:${seed}`));
  return Array.from({ length: 7 }, (_, index) => ({
    x: -100 + index * 360,
    y: 730 + rng.int(-55, 55) + Math.sin(index * 0.9) * 26
  }));
}

function fishPath(seed, index, lane, direction) {
  const rng = createRng(hashString(`fish-path:${seed}:${index}`));
  const y = 620 + lane * 54;
  return Array.from({ length: 5 }, (_, point) => ({
    x: point * 520 - 220 + rng.int(-45, 45),
    y: y + Math.sin(point * 1.2 + index) * 28 + rng.int(-18, 18),
    direction
  }));
}

export function planFishLanternScene(snapshot) {
  const seed = Number(snapshot.seed) >>> 0;
  const rng = createRng(seed);
  const palette = snapshot.theme?.palette?.length >= 4
    ? snapshot.theme.palette
    : ['#9f2f24', '#d79a34', '#176a5b', '#203f58', '#f1d9a5'];
  const fishCount = clamp(Number(snapshot.theme?.fishCount) || 7, 5, 9);
  const direction = snapshot.theme?.processionDirection === 'upstream' ? -1 : 1;
  const scale = clamp(Number(snapshot.theme?.lanternScale) || 0.9, 0.72, 1.12);

  const fish = Array.from({ length: fishCount }, (_, index) => {
    const isHero = index === 0;
    const size = (isHero ? 138 : rng.int(62, 108)) * scale;
    return {
      id: `fish-${index}`,
      path: fishPath(seed, index, index % 5, direction),
      offset: index / fishCount + rng.next() * 0.12,
      speed: 0.028 + rng.next() * 0.018,
      size,
      angle: rng.int(-9, 9),
      scales: rng.int(5, 9),
      fins: rng.int(3, 5),
      color: palette[index % Math.min(4, palette.length)],
      accent: palette[(index + 1) % palette.length],
      glow: isHero ? 36 : rng.int(14, 26),
      lane: index % 5,
      tassel: rng.chance(0.7),
      hero: isHero
    };
  });

  const procession = {
    path: Array.from({ length: 8 }, (_, index) => ({
      x: 60 + index * 265,
      y: 908 + Math.sin(index * 0.8) * 58
    })),
    direction,
    crowdDensity: 0.62 + rng.next() * 0.32
  };

  const bridges = Array.from({ length: 3 }, (_, index) => ({
    x: 310 + index * 590 + rng.int(-60, 60),
    y: 735 + rng.int(-24, 24),
    width: 220 + rng.int(0, 80),
    height: 54 + rng.int(0, 24),
    arch: rng.int(2, 3)
  }));

  const pavilions = Array.from({ length: 6 }, (_, index) => ({
    x: 80 + index * 330 + rng.int(-50, 50),
    y: 410 + rng.int(-80, 65),
    width: 190 + rng.int(0, 120),
    height: 170 + rng.int(-20, 80),
    roof: index % 2 ? 'curved' : 'tiered',
    color: palette[index % palette.length]
  }));

  const boats = Array.from({ length: 5 }, (_, index) => ({
    x: 140 + index * 390 + rng.int(-70, 70),
    y: 835 + rng.int(-38, 48),
    width: 88 + rng.int(0, 56),
    direction: index % 2 ? 1 : -1
  }));

  const lanternPosts = Array.from({ length: 13 }, (_, index) => ({
    x: 50 + index * 155,
    y: 820 + rng.int(-28, 42),
    height: 86 + rng.int(-16, 40)
  }));

  const decorativeMarks = Array.from({ length: 28 }, (_, index) => ({
    x: rng.int(70, WIDTH - 70),
    y: rng.int(105, HEIGHT - 90),
    type: ['cloud', 'wave', 'flower', 'knot'][index % 4],
    rotation: rng.int(-18, 18)
  }));

  return {
    width: WIDTH,
    height: HEIGHT,
    seed,
    palette,
    motif: snapshot.theme?.motif || 'procession-fish',
    fish,
    procession,
    river: riverPath(seed),
    bridges,
    pavilions,
    boats,
    lanternPosts,
    decorativeMarks,
    crowdDensity: procession.crowdDensity
  };
}

export function samplePath(path, progress) {
  if (!path.length) return { x: 0, y: 0, angle: 0 };
  const wrapped = ((progress % 1) + 1) % 1;
  const scaled = wrapped * (path.length - 1);
  const index = Math.min(path.length - 2, Math.floor(scaled));
  const t = scaled - index;
  const start = path[index];
  const end = path[index + 1];
  const angle = Math.atan2(end.y - start.y, end.x - start.x);
  return {
    x: start.x + (end.x - start.x) * t,
    y: start.y + (end.y - start.y) * t,
    angle
  };
}
