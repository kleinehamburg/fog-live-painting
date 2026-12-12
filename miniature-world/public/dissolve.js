import { createRng, hashString } from '../shared/deterministic.js';

export function deriveReinterpretSeed(baseSeed, reinterpretationIndex, themeId) {
  return hashString(`${baseSeed}:${themeId}:${reinterpretationIndex}`) >>> 0;
}

export function createDissolveState(scene) {
  const rng = createRng(hashString(`${scene.seed}:dissolve`));
  const palette = ['#bd7d3f', '#9a604d', '#71868a', '#74836b', '#d6c9ae'];
  const paperShards = Array.from({ length: 240 }, (_, index) => ({
    id: `shard-${index}`,
    x: rng.int(260, 1660),
    y: rng.int(260, 760),
    size: 2 + rng.next() * 9,
    dx: rng.int(-170, 170),
    dy: rng.int(-260, -70),
    rotation: rng.next() * Math.PI,
    delay: rng.next() * 0.22,
    color: palette[index % palette.length]
  }));

  const burstPalette = [
    ['#c69a45', '#a94a3d', '#f0d5a0'],
    ['#587d78', '#91aa9d', '#cbdcce'],
    ['#61778c', '#b7834c', '#d9c39a']
  ];
  const bursts = Array.from({ length: 9 }, (_, burstIndex) => {
    const type = ['chrysanthemum', 'willow', 'ring'][burstIndex % 3];
    const colors = burstPalette[burstIndex % burstPalette.length];
    return {
      id: `burst-${burstIndex}`,
      x: rng.int(450, 1470),
      y: rng.int(180, 560),
      delay: burstIndex * 0.055,
      type,
      particles: Array.from({ length: 28 }, (_, particleIndex) => ({
        angle: (particleIndex / 28) * Math.PI * 2 + rng.next() * 0.08,
        speed: 36 + rng.next() * 76,
        size: 0.8 + rng.next() * 2.1,
        color: colors[particleIndex % colors.length],
        gravity: type === 'willow' ? 26 + rng.next() * 18 : 8 + rng.next() * 14
      }))
    };
  });

  const smoke = Array.from({ length: 84 }, (_, index) => ({
    id: `smoke-${index}`,
    x: rng.int(330, 1590),
    y: rng.int(300, 720),
    radius: 12 + rng.next() * 45,
    driftX: rng.int(-22, 22),
    driftY: rng.int(-52, -10),
    color: index % 4 === 0 ? '#9aa79f' : '#b9b2a2'
  }));


  const inkBleeds = Array.from({ length: 18 }, (_, index) => ({
    id: `bleed-${index}`,
    x: rng.int(240, 1680),
    y: rng.int(180, 820),
    radius: 18 + rng.next() * 72,
    delay: rng.next() * 0.18,
    tone: index % 3 === 0 ? '#222320' : index % 3 === 1 ? '#444740' : '#6d7068'
  }));
  const inkDrops = Array.from({ length: 140 }, (_, index) => ({
    id: `ink-drop-${index}`,
    x: rng.int(220, 1700),
    y: rng.int(160, 850),
    dx: rng.int(-160, 160),
    dy: rng.int(-240, -50),
    size: 0.7 + rng.next() * 4.2,
    opacity: 0.16 + rng.next() * 0.58,
    delay: rng.next() * 0.25
  }));
  const fiberStrands = Array.from({ length: 42 }, (_, index) => ({
    id: `fiber-strand-${index}`,
    x: rng.int(250, 1670),
    y: rng.int(180, 820),
    length: 8 + rng.next() * 44,
    angle: rng.next() * Math.PI,
    delay: rng.next() * 0.22
  }));
  return { seed: scene.seed, paperShards, bursts, smoke, inkBleeds, inkDrops, fiberStrands };

}

export function sampleDissolve(state, rawProgress, { reducedMotion = false } = {}) {
  const progress = Math.min(1, Math.max(0, rawProgress));
  if (reducedMotion) {
    return {
      phase: 'fade',
      cityOpacity: progress < 0.5 ? 1 - progress * 2 : (progress - 0.5) * 2,
      inkOpacity: 0,
      paperShards: [], bursts: [], smoke: [], inkBleeds: [], inkDrops: [], fiberStrands: []
    };
  }
  if (progress < 0.22) {
    return {
      phase: 'wet-edge',
      cityOpacity: Math.max(0, 1 - progress * 2.2),
      inkOpacity: Math.max(0, 1 - progress * 3.1),
      paperShards: [], bursts: [], smoke: [], inkBleeds: state.inkBleeds, inkDrops: [], fiberStrands: []
    };
  }
  if (progress < 0.62) {
    return {
      phase: 'ink-bloom',
      cityOpacity: Math.max(0, 1 - progress * 1.7),
      inkOpacity: 0.42,
      paperShards: [], bursts: state.bursts, smoke: state.smoke,
      inkBleeds: state.inkBleeds, inkDrops: state.inkDrops, fiberStrands: state.fiberStrands
    };
  }
  if (progress < 0.82) {
    return {
      phase: 'paper-dissolve',
      cityOpacity: 0,
      inkOpacity: 0.22,
      paperShards: state.paperShards, bursts: state.bursts, smoke: state.smoke,
      inkBleeds: state.inkBleeds, inkDrops: state.inkDrops, fiberStrands: state.fiberStrands
    };
  }
  return {
    phase: 'reform',
    cityOpacity: 0,
    inkOpacity: (progress - 0.82) / 0.18,
    paperShards: state.paperShards, bursts: [], smoke: state.smoke,
    inkBleeds: [], inkDrops: [], fiberStrands: []
  };
}
