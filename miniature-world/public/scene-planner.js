import { createRng, hashString } from '../shared/deterministic.js';

export const MERIDIAN_CITY = {
  id: 'meridian-composite-us',
  name: 'Meridian',
  zones: [
    { id: 'federal-district', label: 'Federal District', x: 0, z: -245, w: 620, d: 210, palette: 'stone' },
    { id: 'financial-core', label: 'Financial Core', x: -250, z: -40, w: 410, d: 230, palette: 'glass' },
    { id: 'main-street', label: 'Main Street', x: 335, z: -20, w: 380, d: 260, palette: 'brick' },
    { id: 'innovation-campus', label: 'Innovation Campus', x: -410, z: 260, w: 420, d: 220, palette: 'glass' },
    { id: 'harbor-industry', label: 'Harbor & Industry', x: 455, z: 270, w: 430, d: 230, palette: 'steel' },
    { id: 'suburban-edge', label: 'Suburban Edge', x: -680, z: 100, w: 180, d: 380, palette: 'residential' },
    { id: 'river-park', label: 'River Park', x: 0, z: 150, w: 290, d: 120, palette: 'park' }
  ]
};

const ROLE_LABELS = {
  official: 'Official', journalist: 'Journalist', lawyer: 'Lawyer', resident: 'Resident',
  analyst: 'Analyst', trader: 'Trader', commuter: 'Commuter', engineer: 'Engineer',
  lawmaker: 'Lawmaker', student: 'Student', worker: 'Worker', trucker: 'Trucker',
  teacher: 'Teacher', doctor: 'Doctor', diplomat: 'Diplomat', guard: 'Security Officer',
  rescuer: 'Rescue Worker', artist: 'Artist', visitor: 'Visitor'
};

const DAILY_ACTIVITIES = ['commuting', 'talking', 'shopping', 'park-walk', 'school-day'];

const heroZone = (theme) => {
  const match = MERIDIAN_CITY.zones.find((zone) => theme.district?.includes(zone.label.split(' ')[0]));
  if (match) return match;
  if (theme.category === 'finance') return MERIDIAN_CITY.zones[1];
  if (theme.category === 'technology') return MERIDIAN_CITY.zones[3];
  if (theme.category === 'industry') return MERIDIAN_CITY.zones[4];
  if (theme.category === 'society') return MERIDIAN_CITY.zones[2];
  if (theme.category === 'climate') return MERIDIAN_CITY.zones[6];
  if (theme.category === 'culture') return MERIDIAN_CITY.zones[2];
  return MERIDIAN_CITY.zones[0];
};

function building({ id, role, type, districtId, x, z, w, d, h, color, roof, label }) {
  return { id, role, type, districtId, x, z, y: 0, w, d, h, color, roof, label };
}

function createRoads(rng) {
  return [
    { id: 'civic-avenue', label: 'Civic Avenue', width: 50, points: [{ x: 0, z: -420 }, { x: 0, z: -220 }, { x: 0, z: 0 }, { x: 0, z: 220 }, { x: 0, z: 420 }], bridge: true },
    { id: 'market-street', label: 'Market Street', width: 38, points: [{ x: -700, z: -70 }, { x: -340, z: -65 }, { x: 0, z: -62 }, { x: 340, z: -64 }, { x: 700, z: -70 }], bridge: false },
    { id: 'harbor-expressway', label: 'Harbor Expressway', width: 42, points: [{ x: -700, z: 335 }, { x: -360, z: 320 }, { x: 0, z: 332 + rng.int(-7, 7) }, { x: 360, z: 320 }, { x: 700, z: 335 }], bridge: false },
    { id: 'campus-loop', label: 'Campus Loop', width: 19, points: [{ x: -630, z: 205 }, { x: -460, z: 195 }, { x: -235, z: 220 }, { x: -180, z: 345 }], bridge: false },
    { id: 'river-road', label: 'River Road', width: 20, points: [{ x: -690, z: 105 }, { x: -350, z: 100 }, { x: 0, z: 118 }, { x: 350, z: 95 }, { x: 690, z: 108 }], bridge: false },
    { id: 'light-rail', label: 'Meridian Light Rail', width: 13, points: [{ x: -690, z: 35 }, { x: -360, z: 42 }, { x: 0, z: 30 }, { x: 360, z: 44 }, { x: 690, z: 34 }], bridge: false, rail: true }
  ];
}

function createBuildings(snapshot, rng) {
  const zone = heroZone(snapshot.theme);
  const palette = snapshot.theme.palette;
  const jitter = (amount) => rng.int(-amount, amount);
  return [
    building({ id: 'hero-landmark', role: 'hero', type: snapshot.theme.hero, districtId: zone.id, x: zone.x + jitter(18), z: zone.z + jitter(14), w: 190, d: 112, h: 128 + rng.int(0, 28), color: palette[1], roof: 'hero', label: snapshot.theme.label }),
    building({ id: 'federal-capitol', role: 'civic', type: 'capitol-dome', districtId: 'federal-district', x: -300, z: -270, w: 92, d: 72, h: 92, color: '#c9c1af', roof: 'dome', label: 'Meridian Capitol' }),
    building({ id: 'federal-court', role: 'civic', type: 'federal-courthouse', districtId: 'federal-district', x: 300, z: -270, w: 88, d: 68, h: 74, color: '#b9b4a7', roof: 'flat', label: 'Federal Courthouse' }),
    building({ id: 'media-center', role: 'civic', type: 'media-center', districtId: 'federal-district', x: 95, z: -235, w: 70, d: 54, h: 66, color: '#8f9a9b', roof: 'glass', label: 'Press Center' }),
    building({ id: 'kestrel-tower-a', role: 'background', type: 'glass-tower', districtId: 'financial-core', x: -320, z: -60, w: 72, d: 70, h: 176, color: '#71868a', roof: 'glass', label: 'Kestrel Tower' }),
    building({ id: 'exchange-block', role: 'background', type: 'exchange-floor', districtId: 'financial-core', x: -205, z: 0, w: 95, d: 65, h: 74, color: '#9a8d77', roof: 'flat', label: 'Exchange Block' }),
    building({ id: 'main-row-a', role: 'background', type: 'brick-rowhouse', districtId: 'main-street', x: 260, z: -60, w: 62, d: 48, h: 55, color: '#9a604d', roof: 'gable', label: 'Brick Row' }),
    building({ id: 'main-row-b', role: 'background', type: 'brick-rowhouse', districtId: 'main-street', x: 330, z: -48, w: 58, d: 45, h: 48, color: '#a36d58', roof: 'gable', label: 'Corner Shops' }),
    building({ id: 'community-center', role: 'background', type: 'community-center', districtId: 'main-street', x: 405, z: 25, w: 86, d: 62, h: 52, color: '#b5a98f', roof: 'flat', label: 'Community Center' }),
    building({ id: 'innovation-lab', role: 'background', type: 'glass-lab', districtId: 'innovation-campus', x: -455, z: 240, w: 105, d: 64, h: 55, color: '#7d9090', roof: 'glass', label: 'Innovation Lab' }),
    building({ id: 'data-center', role: 'background', type: 'data-center', districtId: 'innovation-campus', x: -335, z: 290, w: 115, d: 68, h: 44, color: '#6f7d7e', roof: 'flat', label: 'Data Center' }),
    building({ id: 'port-warehouse', role: 'background', type: 'port-warehouse', districtId: 'harbor-industry', x: 455, z: 265, w: 132, d: 78, h: 48, color: '#7f8581', roof: 'sawtooth', label: 'Harbor Warehouse' }),
    building({ id: 'rail-shed', role: 'background', type: 'rail-shed', districtId: 'harbor-industry', x: 585, z: 310, w: 85, d: 54, h: 38, color: '#8d8779', roof: 'sawtooth', label: 'Rail Freight Shed' }),
    building({ id: 'suburban-home-a', role: 'background', type: 'suburban-home', districtId: 'suburban-edge', x: -690, z: 15, w: 48, d: 42, h: 34, color: '#b9a88f', roof: 'gable', label: 'Northbank House' }),
    building({ id: 'suburban-home-b', role: 'background', type: 'suburban-home', districtId: 'suburban-edge', x: -670, z: 125, w: 46, d: 40, h: 32, color: '#ad9d86', roof: 'gable', label: 'Maple House' }),
    building({ id: 'park-pavilion', role: 'background', type: 'park-pavilion', districtId: 'river-park', x: 0, z: 155, w: 76, d: 42, h: 28, color: '#a9aa95', roof: 'canopy', label: 'River Pavilion' })
    ,building({ id: 'foreground-west-a', role: 'foreground', type: 'mixed-use-block', districtId: 'financial-core', x: -155, z: 65, w: 92, d: 62, h: 128, color: '#8c7663', roof: 'flat', label: 'Civic Avenue Offices' })
    ,building({ id: 'foreground-east-a', role: 'foreground', type: 'brick-rowhouse', districtId: 'main-street', x: 155, z: 55, w: 88, d: 60, h: 116, color: '#9a604d', roof: 'gable', label: 'Market Corner' })
    ,building({ id: 'foreground-west-b', role: 'foreground', type: 'glass-tower', districtId: 'financial-core', x: -205, z: 190, w: 82, d: 68, h: 154, color: '#6f8589', roof: 'glass', label: 'Kestrel Annex' })
    ,building({ id: 'foreground-east-b', role: 'foreground', type: 'mixed-use-block', districtId: 'main-street', x: 198, z: 185, w: 86, d: 66, h: 108, color: '#9e866d', roof: 'flat', label: 'Transit Lofts' })
  ];
}

function createProps(rng) {
  const props = [];
  for (let index = 0; index < 34; index += 1) {
    const x = -650 + (index * 137) % 1300 + rng.int(-12, 12);
    const z = -360 + (index * 83) % 740 + rng.int(-8, 8);
    const types = ['streetlight', 'tree', 'signal', 'fire-escape', 'bus-stop', 'guard-rail', 'billboard', 'camera', 'trash-can'];
    props.push({ id: `prop-${index}`, type: types[index % types.length], x, z, y: 0, scale: 0.8 + rng.next() * 0.35, label: types[index % types.length] });
  }
  for (let index = 0; index < 8; index += 1) {
    const z = -60 + index * 50;
    props.push({ id: `avenue-lamp-west-${index}`, type: 'streetlight', x: -78, z, y: 0, scale: 1.05, label: 'Streetlight' });
    props.push({ id: `avenue-lamp-east-${index}`, type: 'streetlight', x: 78, z: z + 16, y: 0, scale: 1.0, label: 'Streetlight' });
  }
  return props;
}

function createActors(snapshot, rng) {
  const actors = [];
  const people = ['commuter', 'resident', 'journalist', 'worker', 'student', 'official', 'teacher', 'visitor'];
  for (let index = 0; index < 24; index += 1) {
    const x = -520 + (index * 181) % 1040;
    const z = -250 + (index * 73) % 560;
    actors.push({
      id: `person-${index}`,
      kind: 'person',
      role: people[index % people.length],
      label: ROLE_LABELS[people[index % people.length]],
      path: [{ x: x - 22, z: z - 12 }, { x: x + 22, z: z - 8 }, { x: x + 16, z: z + 18 }, { x: x - 18, z: z + 14 }],
      offset: rng.next(),
      speed: 0.008 + rng.next() * 0.01,
      scale: 0.8 + rng.next() * 0.25,
      color: snapshot.theme.palette[index % 4]
    });
  }
  const vehicles = [
    ['bus', 'Meridian Bus'], ['taxi', 'Yellow Cab'], ['rideshare', 'Rideshare'],
    ['news-van', 'News Van'], ['delivery-van', 'Delivery Van'], ['sedan', 'Private Car'],
    ['bicycle', 'Cyclist'], ['train', 'Light Rail']
  ];
  vehicles.forEach(([kind, label], index) => {
    actors.push({
      id: `vehicle-${index}`,
      kind,
      role: kind,
      label,
      path: index === 7
        ? [{ x: -680, z: 35 }, { x: -200, z: 40 }, { x: 250, z: 34 }, { x: 680, z: 38 }]
        : [{ x: -680, z: 300 + index * 6 }, { x: -220, z: 320 }, { x: 20, z: 330 }, { x: 680, z: 310 }],
      offset: 0.08 + index * 0.1,
      speed: 0.01 + index * 0.0015,
      scale: kind === 'train' ? 1.35 : 0.95 + index * 0.04,
      color: snapshot.theme.palette[index % 4]
    });
  });
  return actors;
}

export function planWorld(snapshot) {
  const rng = createRng(snapshot.seed || hashString(snapshot.article.title));
  const activities = [...snapshot.theme.activities.slice(0, 3), ...DAILY_ACTIVITIES.filter((activity) => !snapshot.theme.activities.includes(activity)).slice(0, 2)];
  return {
    seed: snapshot.seed,
    profile: {
      lens: snapshot.lens,
      subject: snapshot.subject,
      cityProfile: snapshot.cityProfile,
      visualStyle: snapshot.visualStyle,
      dissolveStyle: snapshot.dissolveStyle
    },
    theme: snapshot.theme,
    article: snapshot.article,
    palette: snapshot.theme.palette,
    terrain: { width: 1440, depth: 820, height: 48, edgeJitter: rng.int(5, 10) },
    city: {
      ...MERIDIAN_CITY,
      waterfront: { path: [{ x: -720, z: 115 }, { x: -280, z: 100 }, { x: 0, z: 120 }, { x: 300, z: 104 }, { x: 720, z: 112 }], width: 92 },
      roads: createRoads(rng)
    },
    roads: createRoads(rng),
    buildings: createBuildings(snapshot, rng),
    props: createProps(rng),
    actors: createActors(snapshot, rng),
    activities
  };
}
