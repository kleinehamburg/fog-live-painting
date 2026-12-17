import { createRng, hashString } from '../../../../shared/deterministic.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const MOTIF_FORMS = {
  'twin-bird-window': ['fortress', 'tower', 'dome'],
  'derrick-paper-cut': ['derrick', 'dome', 'tower'],
  'caravan-lattice': ['train', 'bridge', 'tower'],
  'fortress-window': ['fortress', 'tower', 'dome'],
  'orbit-flower': ['orbit', 'dome', 'tower'],
  'festival-medallion': ['festival', 'dome', 'bridge']
};

function partitionPieces(cols, rows) {
  const xs = Array.from({ length: cols + 1 }, (_, index) => Math.round(index / cols * WIDTH));
  const ys = Array.from({ length: rows + 1 }, (_, index) => Math.round(index / rows * HEIGHT));
  const pieces = [];
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const id = pieces.length;
      const x0 = xs[col];
      const x1 = xs[col + 1];
      const y0 = ys[row];
      const y1 = ys[row + 1];
      pieces.push({
        id: `piece-${id}`,
        row,
        col,
        polygon: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]],
        seam: { x: x1, y: y0, length: y1 - y0 },
        detachOrder: row * cols + col,
        weight: 1 + (row + 1) * 0.08 + (id % 4) * 0.025
      });
    }
  }
  return pieces;
}

export function planPaperCutScene(snapshot) {
  const seed = Number(snapshot.seed) >>> 0;
  const rng = createRng(hashString(`paper-scene:${seed}`));
  const palette = snapshot.theme?.palette?.length >= 4 ? snapshot.theme.palette : ['#9f251d', '#c63a24', '#e0a24a', '#f3dfbd', '#512621'];
  const motif = snapshot.theme?.motif || 'festival-medallion';
  const symmetry = snapshot.theme?.symmetry === 'radial' ? 'radial' : 'vertical';
  const pieceCount = clamp(Number(snapshot.theme?.pieceCount) || 32, 24, 44);
  const cutDensity = clamp(Number(snapshot.theme?.cutDensity) || 0.66, 0.5, 0.92);
  const dominantScale = clamp(Number(snapshot.theme?.dominantScale) || 0.9, 0.74, 1.1);
  const formTypes = MOTIF_FORMS[motif] || MOTIF_FORMS['festival-medallion'];

  const primaryForms = formTypes.map((type, index) => ({
    id: `hero-${index}`,
    type,
    x: index === 0 ? WIDTH / 2 : WIDTH / 2 + (index === 1 ? -390 : 390) + rng.int(-35, 35),
    y: index === 0 ? 485 : 505 + rng.int(-30, 30),
    scale: (index === 0 ? 1.22 : 0.78) * dominantScale,
    rotation: rng.int(-4, 4),
    color: palette[index % 3],
    layer: index === 0 ? 2 : 1,
    paired: index > 0
  }));

  const secondaryForms = Array.from({ length: 8 }, (_, index) => ({
    id: `secondary-${index}`,
    type: ['tree', 'boat', 'bridge', 'bird', 'tower'][index % 5],
    x: 150 + index * 226 + rng.int(-40, 40),
    y: 705 + rng.int(-35, 70),
    scale: 0.38 + rng.next() * 0.28,
    mirror: index % 2 === 0
  }));

  const figures = Array.from({ length: 14 }, (_, index) => ({
    id: `figure-${index}`,
    x: 140 + index * 128 + rng.int(-24, 24),
    y: 930 + rng.int(-15, 20),
    scale: 0.72 + rng.next() * 0.42,
    role: index % 4 === 0 ? ' musician ' : index % 4 === 1 ? 'worker' : 'resident',
    mirror: index % 2 === 0
  }));

  const perforations = Array.from({ length: Math.round(18 + cutDensity * 28) }, (_, index) => ({
    id: `perf-${index}`,
    x: rng.int(90, WIDTH - 90),
    y: rng.int(90, HEIGHT - 90),
    type: ['crescent', 'sawtooth', 'flower', 'cloud', 'diamond'][index % 5],
    size: 12 + rng.next() * 30,
    rotation: rng.int(-70, 70)
  }));

  const latticeBands = [
    { x: 82, y: 82, width: 1756, height: 34, pattern: 'sawtooth' },
    { x: 82, y: 964, width: 1756, height: 34, pattern: 'wave' },
    { x: 82, y: 82, width: 34, height: 916, pattern: 'flower' },
    { x: 1804, y: 82, width: 34, height: 916, pattern: 'flower' }
  ];

  const cols = clamp(Math.round(pieceCount / 4), 6, 11);
  return {
    width: WIDTH, height: HEIGHT, seed, palette, motif, symmetry, cutDensity, dominantScale,
    primaryForms, secondaryForms, figures, perforations, latticeBands,
    frame: { margin: 42, cornerMotif: symmetry === 'radial' ? 'fan' : 'knot', borderPattern: 'window-flower' },
    pieces: partitionPieces(cols, 4)
  };
}
