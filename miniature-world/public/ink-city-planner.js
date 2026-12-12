import { createRng, hashString } from '../shared/deterministic.js';

export const INK_ZONES = [
  { id: 'federal-district', label: 'Federal District', x: 620, y: 145, width: 680, height: 270, tone: 'stone' },
  { id: 'financial-core', label: 'Financial Core', x: 430, y: 415, width: 470, height: 270, tone: 'dense' },
  { id: 'main-street', label: 'Main Street', x: 970, y: 420, width: 500, height: 245, tone: 'brick' },
  { id: 'innovation-campus', label: 'Innovation Campus', x: 260, y: 675, width: 540, height: 220, tone: 'open' },
  { id: 'harbor-industry', label: 'Harbor & Industry', x: 1230, y: 650, width: 480, height: 250, tone: 'heavy' },
  { id: 'suburban-edge', label: 'Suburban Edge', x: 1120, y: 60, width: 510, height: 210, tone: 'light' },
  { id: 'river-park', label: 'River Park', x: 760, y: 690, width: 420, height: 190, tone: 'wash' }
];

const zoneById = (id) => INK_ZONES.find((zone) => zone.id === id);

function building({ id, role, type, zoneId, x, y, width, height, rotation = 0, ink, tone, label }) {
  return { id, role, type, zoneId, x, y, width, height, rotation, ink, tone, label, layer: role === 'hero' ? 'hero' : 'building' };
}

function pointInBias(bias, center, rng, spread = 80) {
  if (bias === 'diagonal-flow') return { x: center.x + rng.int(-spread, spread), y: center.y + rng.int(-spread, spread) };
  if (bias === 'central-axis') return { x: center.x + rng.int(-spread / 2, spread / 2), y: center.y + rng.int(-spread, spread) };
  return { x: center.x + rng.int(-spread, spread), y: center.y + rng.int(-spread, spread) };
}

function createRoads(rng, bias) {
  const shift = bias === 'diagonal-flow' ? rng.int(40, 100) : rng.int(-25, 25);
  return [
    { id: 'civic-artery', label: 'Civic Avenue', tone: 'heavy', width: 12, points: [{ x: 90, y: 540 + shift }, { x: 480, y: 510 }, { x: 920, y: 530 }, { x: 1330, y: 500 - shift / 2 }, { x: 1840, y: 525 }] },
    { id: 'federal-axis', label: 'Federal Axis', tone: 'medium', width: 8, points: [{ x: 960, y: 40 }, { x: 950, y: 260 }, { x: 960, y: 530 }, { x: 970, y: 1040 }] },
    { id: 'market-cross', label: 'Market Cross', tone: 'medium', width: 7, points: [{ x: 410, y: 840 }, { x: 660, y: 700 }, { x: 970, y: 540 }, { x: 1300, y: 380 }, { x: 1710, y: 220 }] },
    { id: 'harbor-rail', label: 'Harbor Rail', tone: 'dry', width: 5, points: [{ x: 210, y: 940 }, { x: 630, y: 900 }, { x: 1120, y: 930 }, { x: 1820, y: 880 }] },
    { id: 'bridge-road', label: 'Bridge Road', tone: 'heavy', width: 9, points: [{ x: 760, y: 640 }, { x: 900, y: 610 }, { x: 1080, y: 610 }, { x: 1260, y: 650 }] },
    { id: 'campus-loop', label: 'Campus Loop', tone: 'light', width: 5, points: [{ x: 280, y: 720 }, { x: 500, y: 690 }, { x: 740, y: 740 }, { x: 650, y: 860 }, { x: 350, y: 850 }, { x: 280, y: 720 }] }
  ];
}

function createWaterways(rng) {
  return [
    { id: 'river-main', label: 'Meridian River', tone: 'wash', width: 78, points: [{ x: -40, y: 625 + rng.int(-15, 15) }, { x: 330, y: 650 }, { x: 680, y: 620 }, { x: 1030, y: 640 }, { x: 1380, y: 610 }, { x: 1960, y: 650 }] },
    { id: 'canal-east', label: 'Harbor Canal', tone: 'light', width: 34, points: [{ x: 1280, y: 360 }, { x: 1320, y: 520 }, { x: 1390, y: 700 }, { x: 1510, y: 900 }] }
  ];
}

function createBlocks(rng) {
  const blocks = [];
  INK_ZONES.forEach((zone, zoneIndex) => {
    for (let index = 0; index < 2; index += 1) {
      const width = Math.round(zone.width * (0.28 + rng.next() * 0.16));
      const height = Math.round(zone.height * (0.26 + rng.next() * 0.18));
      blocks.push({
        id: `${zone.id}-block-${index}`,
        zoneId: zone.id,
        x: zone.x + rng.int(10, Math.max(12, zone.width - width - 10)),
        y: zone.y + rng.int(10, Math.max(12, zone.height - height - 10)),
        width,
        height,
        tone: zone.tone,
        rotation: rng.int(-2, 2)
      });
    }
  });
  return blocks;
}

function createBuildings(snapshot, rng) {
  const heroZone = snapshot.theme.category === 'technology' ? zoneById('innovation-campus')
    : snapshot.theme.category === 'finance' ? zoneById('financial-core')
      : snapshot.theme.category === 'industry' ? zoneById('harbor-industry')
        : snapshot.theme.category === 'climate' ? zoneById('river-park')
          : zoneById('federal-district');
  const heroPoint = pointInBias(snapshot.theme.compositionBias, { x: heroZone.x + heroZone.width / 2, y: heroZone.y + heroZone.height / 2 }, rng, 55);
  const buildings = [building({ id: 'hero-landmark', role: 'hero', type: snapshot.theme.hero, zoneId: heroZone.id, x: heroPoint.x - 72, y: heroPoint.y - 48, width: 144, height: 96, ink: 'heavy', tone: snapshot.theme.inkMood, label: snapshot.theme.label })];
  const types = ['civic-hall', 'courthouse', 'glass-block', 'brick-row', 'data-shed', 'warehouse', 'school', 'clinic', 'transit-hall', 'gallery'];
  let index = 0;
  for (const zone of INK_ZONES) {
    const count = zone.id === heroZone.id ? 4 : 3;
    for (let local = 0; local < count; local += 1) {
      const width = 58 + rng.int(0, 72);
      const height = 42 + rng.int(0, 56);
      const x = zone.x + 24 + rng.int(0, Math.max(20, zone.width - width - 48));
      const y = zone.y + 22 + rng.int(0, Math.max(20, zone.height - height - 44));
      buildings.push(building({
        id: `building-${index++}`,
        role: 'secondary',
        type: types[index % types.length],
        zoneId: zone.id,
        x, y, width, height,
        rotation: rng.int(-5, 5),
        ink: index % 4 === 0 ? 'heavy' : index % 3 === 0 ? 'medium' : 'light',
        tone: zone.tone,
        label: `${zone.label} ${index + 1}`
      }));
    }
  }
  return buildings;
}

function createBrushMarks(rng) {
  const marks = [];
  for (let index = 0; index < 104; index += 1) {
    marks.push({
      id: `mark-${index}`,
      kind: ['tree-dot', 'short-crack', 'crowd-tick', 'water-ripple', 'roof-stroke', 'splatter'][index % 6],
      x: rng.int(120, 1800),
      y: rng.int(80, 980),
      length: rng.int(6, 34),
      angle: rng.next() * Math.PI,
      width: 1 + rng.next() * 2.8,
      tone: index % 3 === 0 ? 'heavy' : index % 3 === 1 ? 'medium' : 'light'
    });
  }
  return marks;
}

function createActors(snapshot, rng) {
  const actors = [];
  const roles = ['commuter', 'resident', 'journalist', 'official', 'worker', 'student'];
  for (let index = 0; index < 28; index += 1) {
    const x = 180 + (index * 61) % 1560;
    const y = 150 + (index * 83) % 760;
    actors.push({ id: `person-${index}`, kind: 'person', role: roles[index % roles.length], x, y, width: 4 + rng.int(0, 3), height: 10 + rng.int(0, 4), path: [{ x, y }, { x: x + rng.int(-35, 35), y: y + rng.int(-22, 22) }], offset: rng.next(), speed: 0.006 + rng.next() * 0.008, tone: index % 2 ? 'medium' : 'heavy' });
  }
  const vehicles = ['bus', 'taxi', 'rideshare', 'news-van', 'delivery-van', 'sedan', 'bicycle', 'train'];
  vehicles.forEach((kind, index) => actors.push({ id: `vehicle-${index}`, kind, role: kind, x: 120 + index * 205, y: 535 + (index % 2) * 10, width: kind === 'train' ? 82 : 28, height: kind === 'train' ? 14 : 10, path: [{ x: 80, y: 520 + index * 5 }, { x: 900, y: 535 }, { x: 1840, y: 515 }], offset: index * 0.1, speed: 0.008 + index * 0.001, tone: index % 2 ? 'heavy' : 'medium' }));
  return actors;
}

export function planInkCity(snapshot) {
  const rng = createRng(snapshot.seed || hashString(snapshot.article.title));
  const annotations = INK_ZONES.slice(0, 6).map((zone, index) => ({ id: `annotation-${index}`, text: zone.label, x: zone.x + 12, y: zone.y + zone.height - 13, tone: 'annotation' }));
  annotations.push({ id: 'annotation-hero', text: snapshot.theme.label, x: 930, y: 125, tone: 'seal' });
  return {
    canvas: { width: 1920, height: 1080 },
    seed: snapshot.seed,
    profile: { lens: snapshot.lens, subject: snapshot.subject, cityProfile: snapshot.cityProfile, visualStyle: snapshot.visualStyle, renderMode: snapshot.renderMode, dissolveStyle: snapshot.dissolveStyle },
    theme: snapshot.theme,
    article: snapshot.article,
    palette: snapshot.theme.palette,
    paper: { base: '#eee7d8', grainSeed: rng.int(0, 0xffffffff), washOpacity: 0.12 + rng.next() * 0.06 },
    zones: INK_ZONES,
    waterways: createWaterways(rng),
    roads: createRoads(rng, snapshot.theme.compositionBias),
    blocks: createBlocks(rng),
    buildings: createBuildings(snapshot, rng),
    brushMarks: createBrushMarks(rng),
    annotations,
    actors: createActors(snapshot, rng),
    activities: snapshot.theme.activities
  };
}
