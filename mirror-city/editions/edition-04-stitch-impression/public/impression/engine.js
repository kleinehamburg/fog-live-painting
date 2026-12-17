import { createRng, hashString } from '../../../../shared/deterministic.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const SCENES = {
  'harbour-morning': { horizon: 590, water: 0.62, garden: 0.15, architecture: 0.35 },
  'railway-light': { horizon: 560, water: 0.12, garden: 0.2, architecture: 0.62 },
  'river-noon': { horizon: 540, water: 0.68, garden: 0.22, architecture: 0.28 },
  'garden-dusk': { horizon: 610, water: 0.35, garden: 0.7, architecture: 0.2 },
  'boulevard-rain': { horizon: 500, water: 0.28, garden: 0.2, architecture: 0.66 },
  'industrial-haze': { horizon: 570, water: 0.3, garden: 0.1, architecture: 0.58 }
};

export function buildImpression(snapshot) {
  const seed = Number(snapshot.seed) >>> 0;
  const rng = createRng(hashString(`impression:${seed}`));
  const theme = snapshot.theme || {};
  const palette = theme.palette?.length >= 5 ? theme.palette : ['#f3d7a3', '#e8a56a', '#7395a8', '#67836e', '#bd6a7b', '#f4ebd7', '#334a57'];
  const sceneKey = SCENES[theme.sceneKey] ? theme.sceneKey : 'garden-dusk';
  const scene = SCENES[sceneKey];
  const strokeCount = clamp(Number(theme.strokeCount) || 460, 320, 700);
  const strokeLength = clamp(Number(theme.strokeLength) || 24, 12, 52);
  const softness = clamp(Number(theme.blurSoftness) || 0.55, 0.3, 0.85);
  const reflection = clamp(Number(theme.reflection) || 0.56, 0.2, 0.9);
  const light = theme.light === 'morning' ? 'morning' : 'dusk';

  const atmosphere = Array.from({ length: 10 }, (_, index) => ({ x: rng.int(-100, WIDTH + 100), y: rng.int(-80, 720), radius: 180 + rng.next() * 360, color: palette[(index + 1) % 5], alpha: 0.08 + rng.next() * 0.1 }));
  const skyBands = Array.from({ length: 7 }, (_, index) => ({ y: index * 88 - 10, height: 120 + rng.int(0, 60), color: palette[(index + 2) % palette.length], alpha: 0.18 + rng.next() * 0.22 }));
  const waterBands = Array.from({ length: 8 }, (_, index) => ({ y: scene.horizon + index * 62, height: 72 + rng.int(0, 32), color: palette[(index + 1) % palette.length], alpha: 0.16 + rng.next() * 0.2 }));
  const horizons = [
    { x: -120, y: scene.horizon - 55, width: 1250, height: 145 + rng.int(0, 70), color: palette[3], softness },
    { x: 920, y: scene.horizon - 85, width: 1120, height: 155 + rng.int(0, 90), color: palette[2], softness }
  ];
  const reflections = Array.from({ length: 5 }, (_, index) => ({ x: 110 + index * 360 + rng.int(-60, 60), y: scene.horizon + 40 + rng.int(0, 210), width: 180 + rng.int(0, 170), height: 34 + rng.int(0, 56), colors: [palette[index % 4], palette[(index + 2) % palette.length], palette[5]], brokenness: 0.72 + rng.next() * 0.24 }));
  const formTypes = ['trees', 'bridge', 'boat', 'architecture', 'people', 'garden'];
  const forms = Array.from({ length: 6 }, (_, index) => ({ type: formTypes[index], x: 160 + index * 315 + rng.int(-80, 80), y: scene.horizon + (index % 2 ? -40 : 55) + rng.int(-45, 45), width: 170 + rng.int(0, 170), height: 85 + rng.int(0, 130), color: palette[(index + 2) % palette.length], softness }));

  const strokes = Array.from({ length: strokeCount }, (_, index) => {
    const threshold = index / strokeCount;
    let layer, y, angleBias = 0, kind = 'dab';
    if (threshold < 0.18) { layer = 'ground'; y = rng.int(0, HEIGHT); angleBias = -22; kind = 'wash'; }
    else if (threshold < 0.42) { layer = 'atmosphere'; y = rng.int(40, scene.horizon + 70); angleBias = rng.int(-22, 22); }
    else if (threshold < 0.66) { layer = 'reflection'; y = rng.int(scene.horizon, HEIGHT - 40); angleBias = rng.int(-7, 7); kind = 'dash'; }
    else if (threshold < 0.9) { layer = 'form'; const form = forms[index % forms.length]; y = clamp(form.y + rng.int(-form.height, form.height), 80, 1020); angleBias = form.type === 'trees' ? -58 : form.type === 'architecture' ? 8 : rng.int(-35, 35); }
    else { layer = 'light'; y = rng.int(80, scene.horizon + 130); angleBias = rng.int(-30, 30); kind = 'impasto'; }
    const x = rng.int(30, WIDTH - 30);
    const length = strokeLength * (0.55 + rng.next() * 1.12) * (kind === 'impasto' ? 0.72 : 1);
    return { id: `stroke-${index}`, x, y, length, width: (kind === 'wash' ? 9 : 4) + rng.next() * 10, angle: angleBias + rng.int(-18, 18), color: palette[(index + rng.int(0, 4)) % palette.length], alpha: layer === 'ground' ? 0.12 + rng.next() * 0.16 : 0.28 + rng.next() * 0.48, kind, layer };
  });

  return { width: WIDTH, height: HEIGHT, seed, palette, sceneKey, light, softness, reflection, horizon: scene.horizon, atmosphere, skyBands, waterBands, horizons, reflections, forms, strokes };
}
