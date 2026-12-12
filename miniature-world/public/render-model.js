import { averageDepth, projectPoint } from './projection.js?v=6';

function interpolatePoint(start, end, progress) {
  const point = {
    x: start.x + (end.x - start.x) * progress,
    z: start.z + (end.z - start.z) * progress,
    y: (start.y || 0) + ((end.y || 0) - (start.y || 0)) * progress
  };
  if (start.y === undefined && end.y === undefined) delete point.y;
  return point;
}

export function samplePath(path, timeProgress) {
  if (!path?.length) return { x: 0, z: 0, y: 0 };
  if (path.length === 1) return { ...path[0] };
  const wrapped = ((timeProgress % 2) + 2) % 2;
  const progress = wrapped <= 1 ? wrapped : 2 - wrapped;
  const scaled = progress * (path.length - 1);
  const index = Math.min(path.length - 2, Math.floor(scaled));
  return interpolatePoint(path[index], path[index + 1], scaled - index);
}

function boundsFromPoints(points, padding = 0) {
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  return {
    x: Math.min(...xs) - padding,
    y: Math.min(...ys) - padding,
    width: Math.max(...xs) - Math.min(...xs) + padding * 2,
    height: Math.max(...ys) - Math.min(...ys) + padding * 2
  };
}

function projectGroundPath(points, y, camera, width) {
  const projected = points.map((point) => projectPoint({ ...point, y }, camera));
  return { points: projected, bounds: boundsFromPoints(projected, width * camera.zoom), depth: averageDepth(projected) };
}

function buildingCorners(building, introProgress, camera) {
  const halfW = building.w / 2;
  const halfD = building.d / 2;
  const height = Math.max(1, building.h * introProgress);
  const ground = [
    { x: building.x - halfW, y: 0, z: building.z - halfD },
    { x: building.x + halfW, y: 0, z: building.z - halfD },
    { x: building.x + halfW, y: 0, z: building.z + halfD },
    { x: building.x - halfW, y: 0, z: building.z + halfD }
  ];
  return {
    ground: ground.map((point) => projectPoint(point, camera)),
    top: ground.map((point) => projectPoint({ ...point, y: height }, camera)),
    height
  };
}

function actorBounds(actor, time, camera) {
  const world = samplePath(actor.path, time * actor.speed + actor.offset);
  const size = actor.scale * (actor.kind === 'person' ? 28 : actor.kind === 'bird' ? 16 : 40);
  const base = projectPoint(world, camera);
  const top = projectPoint({ ...world, y: (world.y || 0) + size }, camera);
  const wide = ['bus', 'taxi', 'rideshare', 'news-van', 'delivery-van', 'freight-truck', 'utility-truck', 'train'].includes(actor.kind);
  const width = size * (wide ? 1.5 : 0.9);
  return {
    world,
    base,
    bounds: {
      x: Math.min(base.x, top.x) - width,
      y: Math.min(base.y, top.y) - size * 0.55,
      width: width * 2,
      height: Math.abs(base.y - top.y) + size * 0.85
    }
  };
}

export function buildDrawList(scene, time, camera, introProgress) {
  const list = [];
  list.push({ id: 'terrain', kind: 'terrain', role: 'ground', depth: -11000, bounds: { x: 90, y: 100, width: 1740, height: 900 }, interactive: false, source: scene.terrain });

  const water = projectGroundPath(scene.city.waterfront.path, 2, camera, scene.city.waterfront.width);
  list.push({ id: 'waterfront', kind: 'water', role: 'ground', depth: -10000 + water.depth, bounds: water.bounds, interactive: false, points: water.points, width: scene.city.waterfront.width, source: scene.city.waterfront });

  scene.city.zones.forEach((zone, index) => {
    const corners = [
      { x: zone.x - zone.w / 2, y: 3, z: zone.z - zone.d / 2 },
      { x: zone.x + zone.w / 2, y: 3, z: zone.z - zone.d / 2 },
      { x: zone.x + zone.w / 2, y: 3, z: zone.z + zone.d / 2 },
      { x: zone.x - zone.w / 2, y: 3, z: zone.z + zone.d / 2 }
    ].map((point) => projectPoint(point, camera));
    list.push({ id: zone.id, kind: 'city-zone', role: 'ground', depth: -9600 + index, bounds: boundsFromPoints(corners, 4), interactive: false, points: corners, zone, label: zone.label });
  });

  const roads = scene.roads || scene.city.roads;
  roads.forEach((road) => {
    const projected = projectGroundPath(road.points, 4, camera, road.width);
    list.push({ id: road.id, kind: 'road', role: 'ground', depth: -9000 + projected.depth, bounds: projected.bounds, interactive: false, points: projected.points, width: road.width, bridge: road.bridge, rail: road.rail, source: road, label: road.label });
  });

  scene.buildings.forEach((building) => {
    const corners = buildingCorners(building, introProgress, camera);
    const all = [...corners.ground, ...corners.top];
    list.push({ id: building.id, kind: 'building', role: building.role, depth: averageDepth(corners.ground), bounds: boundsFromPoints(all, 5), interactive: true, building, corners, label: building.label });
  });

  scene.props.forEach((prop) => {
    const base = projectPoint({ x: prop.x, y: prop.y || 0, z: prop.z }, camera);
    const size = (prop.type === 'tree' ? 46 : prop.type === 'billboard' ? 38 : 22) * prop.scale;
    list.push({ id: prop.id, kind: 'prop', role: prop.type, depth: base.depth, bounds: { x: base.x - size, y: base.y - size * 1.7, width: size * 2, height: size * 2 }, interactive: false, prop, base, size, label: prop.label });
  });

  scene.actors.forEach((actor) => {
    const positioned = actorBounds(actor, time, camera);
    list.push({ id: actor.id, kind: 'actor', role: actor.role, depth: positioned.base.depth, bounds: positioned.bounds, interactive: true, actor, world: positioned.world, base: positioned.base, label: actor.label });
  });

  return list.sort((a, b) => a.depth - b.depth || a.id.localeCompare(b.id));
}

export function findHit(drawList, x, y) {
  for (let index = drawList.length - 1; index >= 0; index -= 1) {
    const item = drawList[index];
    if (!item.interactive) continue;
    const { bounds } = item;
    if (x >= bounds.x && x <= bounds.x + bounds.width && y >= bounds.y && y <= bounds.y + bounds.height) return item;
  }
  return null;
}
