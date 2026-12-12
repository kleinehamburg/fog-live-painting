import { hashString } from '../shared/deterministic.js';
import { buildDrawList, findHit, samplePath } from './render-model.js?v=6';
import { projectPoint } from './projection.js?v=6';

const WIDTH = 1920;
const HEIGHT = 1080;
const INK = '#343a3b';
const PAPER = '#eee7d8';
const STYLE = {
  paper: PAPER,
  ink: INK,
  stone: '#c9c1af',
  glass: '#71868a',
  brick: '#9a604d',
  green: '#74836b',
  ochre: '#bd7d3f',
  water: '#6f898e'
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function shadeColor(hex, amount) {
  const value = Number.parseInt(hex.replace('#', ''), 16);
  const r = clamp(((value >> 16) & 255) * amount, 0, 255);
  const g = clamp(((value >> 8) & 255) * amount, 0, 255);
  const b = clamp((value & 255) * amount, 0, 255);
  return `rgb(${r | 0}, ${g | 0}, ${b | 0})`;
}

function jittered(point, salt, amount = 0.85) {
  const hash = hashString(salt);
  return {
    x: point.x + (((hash & 255) / 255) - 0.5) * amount,
    y: point.y + ((((hash >>> 8) & 255) / 255) - 0.5) * amount
  };
}

function tracePolygon(ctx, points, salt, amount = 0.85) {
  if (!points.length) return;
  const first = jittered(points[0], `${salt}:0`, amount);
  ctx.beginPath();
  ctx.moveTo(first.x, first.y);
  for (let index = 1; index < points.length; index += 1) {
    const point = jittered(points[index], `${salt}:${index}`, amount);
    ctx.lineTo(point.x, point.y);
  }
  ctx.closePath();
}

function fillPolygon(ctx, points, fill, stroke = INK, lineWidth = 1.1, salt = 'polygon') {
  tracePolygon(ctx, points, salt);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function tracePath(ctx, points) {
  if (!points.length) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let index = 1; index < points.length; index += 1) {
    ctx.lineTo(points[index].x, points[index].y);
  }
}

function mix(a, b, amount) {
  return { x: a.x + (b.x - a.x) * amount, y: a.y + (b.y - a.y) * amount };
}

function drawPaper(ctx, scene) {
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, '#f4eee1');
  gradient.addColorStop(0.7, STYLE.paper);
  gradient.addColorStop(1, '#e6dece');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.save();
  ctx.globalAlpha = 0.055;
  ctx.strokeStyle = '#786f5e';
  ctx.lineWidth = 0.7;
  for (let index = 0; index < 520; index += 1) {
    const hash = hashString(`paper:${scene.seed}:${index}`);
    const x = hash % WIDTH;
    const y = (hash >>> 8) % HEIGHT;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 4 + ((hash >>> 18) % 17), y + ((hash >>> 4) % 3) - 1);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHaze(ctx, scene, time) {
  ctx.save();
  ctx.globalAlpha = 0.12;
  const skyline = [
    [-30, 400, 100, 160], [80, 370, 72, 190], [170, 405, 130, 150], [320, 350, 84, 210],
    [430, 390, 150, 170], [620, 335, 92, 225], [740, 380, 140, 180], [920, 355, 76, 205],
    [1040, 395, 150, 165], [1230, 345, 90, 215], [1350, 385, 160, 175], [1540, 360, 74, 200],
    [1650, 395, 130, 165], [1830, 360, 100, 200]
  ];
  const offset = Math.sin(time * 0.05) * 7;
  ctx.fillStyle = shadeColor(STYLE.glass, 1.22);
  for (const [x, y, w, h] of skyline) {
    ctx.fillRect(x + offset, y, w, h);
  }
  ctx.restore();
}

function terrainPolygon(scene) {
  const points = [];
  for (let index = 0; index < 36; index += 1) {
    const angle = (index / 36) * Math.PI * 2;
    const hash = hashString(`terrain:${scene.seed}:${index}`);
    const jitter = ((hash & 255) / 255 - 0.5) * scene.terrain.edgeJitter;
    points.push({
      x: Math.cos(angle) * (scene.terrain.width / 2 + jitter),
      z: Math.sin(angle) * (scene.terrain.depth / 2 + jitter * 0.62)
    });
  }
  return points;
}

function drawTerrain(ctx, scene, camera) {
  const ground = [
    { x: -940, z: -560 }, { x: 940, z: -560 }, { x: 940, z: 560 }, { x: -940, z: 560 }
  ].map((point) => projectPoint({ ...point, y: 0 }, camera));
  const wash = ctx.createLinearGradient(ground[0].x, ground[0].y, ground[2].x, ground[2].y);
  wash.addColorStop(0, 'rgba(206, 202, 187, 0.58)');
  wash.addColorStop(0.55, 'rgba(221, 213, 195, 0.84)');
  wash.addColorStop(1, 'rgba(194, 188, 171, 0.96)');
  fillPolygon(ctx, ground, wash, 'rgba(48, 52, 51, 0.34)', 1.1, 'ground-plane');

  ctx.save();
  ctx.globalAlpha = 0.10;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.8;
  for (let index = 1; index < 12; index += 1) {
    const amount = index / 12;
    const a = mix(ground[0], ground[1], amount);
    const b = mix(ground[3], ground[2], amount);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWater(ctx, item, scene, camera) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  tracePath(ctx, item.points);
  ctx.strokeStyle = 'rgba(52, 68, 69, 0.22)';
  ctx.lineWidth = item.width * camera.zoom * 1.1;
  ctx.stroke();
  tracePath(ctx, item.points);
  ctx.strokeStyle = scene.city.waterfront ? STYLE.water : '#61797d';
  ctx.lineWidth = item.width * camera.zoom;
  ctx.stroke();
  ctx.globalAlpha = 0.42;
  ctx.strokeStyle = '#d8e2dc';
  ctx.lineWidth = Math.max(2, item.width * 0.08 * camera.zoom);
  ctx.setLineDash([24 * camera.zoom, 16 * camera.zoom]);
  tracePath(ctx, item.points);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawZone(ctx, item, scene) {
  const palette = {
    stone: 'rgba(194, 188, 174, 0.28)',
    glass: 'rgba(113, 134, 138, 0.20)',
    brick: 'rgba(154, 96, 77, 0.17)',
    steel: 'rgba(105, 115, 112, 0.22)',
    residential: 'rgba(174, 160, 134, 0.19)',
    park: 'rgba(116, 131, 107, 0.30)'
  };
  fillPolygon(ctx, item.points, palette[item.zone.palette] || 'rgba(160,160,150,0.15)', 'rgba(55, 58, 54, 0.30)', 0.85, `zone:${item.id}`);
  ctx.save();
  ctx.globalAlpha = 0.26;
  ctx.strokeStyle = shadeColor(STYLE.glass, 0.85);
  ctx.lineWidth = 0.7;
  for (let step = 0.15; step < 1; step += 0.12) {
    const a = mix(item.points[0], item.points[1], step);
    const b = mix(item.points[3], item.points[2], step);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRoad(ctx, item, camera) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  tracePath(ctx, item.points);
  ctx.strokeStyle = item.rail ? 'rgba(49, 54, 54, 0.4)' : 'rgba(53, 56, 53, 0.22)';
  ctx.lineWidth = Math.max(3, item.width * camera.zoom * (item.rail ? 0.75 : 1.04));
  ctx.stroke();
  if (!item.rail) {
    tracePath(ctx, item.points);
    ctx.strokeStyle = '#d3c7b1';
    ctx.lineWidth = Math.max(3, item.width * camera.zoom * 0.82);
    ctx.stroke();
    ctx.setLineDash([12 * camera.zoom, 11 * camera.zoom]);
    ctx.strokeStyle = 'rgba(240, 234, 218, 0.72)';
    ctx.lineWidth = Math.max(0.7, camera.zoom);
    tracePath(ctx, item.points);
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    ctx.strokeStyle = 'rgba(52, 58, 57, 0.55)';
    ctx.lineWidth = Math.max(1, camera.zoom);
    tracePath(ctx, item.points);
    ctx.stroke();
  }
  ctx.restore();
}

function buildingFaces(ctx, item, scene, frame) {
  const { corners, building } = item;
  const [g0, g1, g2, g3] = corners.ground;
  const [t0, t1, t2, t3] = corners.top;
  const faces = [
    { points: [g0, g1, t1, t0], shade: 0.79, side: 'back' },
    { points: [g1, g2, t2, t1], shade: 0.89, side: 'right' },
    { points: [g2, g3, t3, t2], shade: 1.0, side: 'front' },
    { points: [g3, g0, t0, t3], shade: 0.82, side: 'left' }
  ].sort((a, b) => Math.min(...a.points.map((p) => p.depth)) - Math.min(...b.points.map((p) => p.depth)));

  ctx.save();
  ctx.globalAlpha = 0.14;
  fillPolygon(ctx, corners.ground.map((point) => ({ x: point.x + 8, y: point.y + 7 })), '#353a38', null, 0, `${item.id}:shadow`);
  ctx.globalAlpha = 1;
  faces.forEach((face) => fillPolygon(ctx, face.points, shadeColor(building.color, face.shade), 'rgba(48, 52, 51, 0.8)', 1.05, `${item.id}:${face.side}`));
  const front = faces.find((face) => face.side === 'front');
  if (front) drawFacade(ctx, item, front.points, frame.camera.zoom);
  drawRoof(ctx, item, frame.camera.zoom);
  ctx.restore();
}

function drawFacade(ctx, item, points, zoom) {
  const [tl, tr, br, bl] = points;
  const type = item.building.type;
  ctx.save();
  if (type.includes('glass') || type === 'data-center' || type === 'media-center') {
    ctx.strokeStyle = 'rgba(45, 55, 58, 0.46)';
    ctx.lineWidth = Math.max(0.6, zoom * 0.7);
    for (let row = 0.12; row < 1; row += 0.12) {
      const a = mix(tl, bl, row);
      const b = mix(tr, br, row);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    for (let col = 0.12; col < 1; col += 0.18) {
      const a = mix(tl, tr, col);
      const b = mix(bl, br, col);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  } else if (type.includes('brick') || type === 'community-center') {
    ctx.fillStyle = 'rgba(228, 213, 184, 0.55)';
    for (let row = 0.22; row < 0.8; row += 0.26) {
      for (let col = 0.18; col < 0.88; col += 0.25) {
        const left = mix(tl, bl, row);
        const right = mix(tr, br, row);
        const p = mix(left, right, col);
        const w = Math.max(3, Math.abs(right.x - left.x) * 0.08);
        const h = Math.max(3, Math.abs(bl.y - tl.y) * 0.09);
        ctx.fillRect(p.x - w / 2, p.y - h / 2, w, h);
      }
    }
  } else if (type.includes('capitol') || type.includes('courthouse') || type === 'hero') {
    ctx.strokeStyle = STYLE.ink;
    ctx.lineWidth = Math.max(0.8, zoom);
    for (let col = 0.1; col < 0.95; col += 0.12) {
      const top = mix(tl, tr, col);
      const bottom = mix(bl, br, col);
      ctx.beginPath();
      ctx.moveTo(top.x, top.y + 8 * zoom);
      ctx.lineTo(bottom.x, bottom.y - 3 * zoom);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawRoof(ctx, item, zoom) {
  const { building, corners } = item;
  const top = corners.top;
  fillPolygon(ctx, top, shadeColor(building.color, 1.14), 'rgba(48, 52, 51, 0.84)', 1.1, `${item.id}:roof`);
  const center = { x: top.reduce((sum, p) => sum + p.x / 4, 0), y: top.reduce((sum, p) => sum + p.y / 4, 0) };
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(0.9, zoom);
  if (building.roof === 'dome') {
    ctx.fillStyle = shadeColor(STYLE.stone, 0.92);
    ctx.beginPath();
    ctx.ellipse(center.x, center.y - 10 * zoom, 24 * zoom, 17 * zoom, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (building.roof === 'gable') {
    const peak = { x: center.x, y: center.y - 18 * zoom };
    ctx.fillStyle = shadeColor(STYLE.brick, 0.9);
    ctx.beginPath();
    ctx.moveTo(top[3].x, top[3].y);
    ctx.lineTo(peak.x, peak.y);
    ctx.lineTo(top[2].x, top[2].y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (building.roof === 'sawtooth') {
    for (let index = 0; index < 4; index += 1) {
      const a = mix(top[0], top[1], index / 4);
      const b = mix(top[0], top[1], (index + 1) / 4);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(mix(a, b, 0.5).x, a.y - 9 * zoom);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  } else if (building.roof === 'canopy') {
    ctx.beginPath();
    ctx.moveTo(top[0].x, top[0].y);
    ctx.quadraticCurveTo(center.x, center.y - 15 * zoom, top[2].x, top[2].y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawProp(ctx, item, scene, frame) {
  const { prop, base, size } = item;
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.fillStyle = STYLE.green;
  ctx.lineWidth = Math.max(0.9, frame.camera.zoom);
  if (prop.type === 'tree') {
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(base.x, base.y - size * 0.64);
    ctx.stroke();
    ctx.fillStyle = shadeColor(STYLE.green, 0.92 + (hashString(prop.id) % 12) / 100);
    ctx.beginPath();
    ctx.arc(base.x, base.y - size * 0.82, size * 0.28, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop.type === 'streetlight') {
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(base.x, base.y - size);
    ctx.lineTo(base.x + 8, base.y - size);
    ctx.stroke();
  } else if (prop.type === 'bus-stop') {
    ctx.fillRect(base.x - 9, base.y - 22, 18, 18);
    ctx.strokeRect(base.x - 9, base.y - 22, 18, 18);
  } else if (prop.type === 'billboard') {
    ctx.fillStyle = 'rgba(225, 219, 205, 0.8)';
    ctx.fillRect(base.x - 16, base.y - 34, 32, 16);
    ctx.strokeRect(base.x - 16, base.y - 34, 32, 16);
    ctx.beginPath();
    ctx.moveTo(base.x, base.y - 18);
    ctx.lineTo(base.x, base.y);
    ctx.stroke();
  } else if (prop.type === 'guard-rail') {
    ctx.beginPath();
    ctx.moveTo(base.x - 16, base.y - 8);
    ctx.lineTo(base.x + 16, base.y - 8);
    ctx.moveTo(base.x - 12, base.y - 8);
    ctx.lineTo(base.x - 12, base.y);
    ctx.moveTo(base.x + 12, base.y - 8);
    ctx.lineTo(base.x + 12, base.y);
    ctx.stroke();
  } else if (prop.type === 'signal') {
    ctx.fillStyle = STYLE.ink;
    ctx.fillRect(base.x - 2, base.y - 28, 4, 28);
    ctx.strokeRect(base.x - 5, base.y - 34, 10, 12);
  } else if (prop.type === 'camera') {
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(base.x, base.y - size);
    ctx.lineTo(base.x + 10, base.y - size + 4);
    ctx.stroke();
  } else if (prop.type === 'fire-escape') {
    ctx.beginPath();
    ctx.moveTo(base.x - 10, base.y - 22);
    ctx.lineTo(base.x + 10, base.y - 22);
    ctx.lineTo(base.x + 10, base.y - 8);
    ctx.stroke();
  } else {
    ctx.fillRect(base.x - 3, base.y - 5, 6, 5);
  }
  ctx.restore();
}

function drawActor(ctx, item, scene, frame) {
  const { actor, base } = item;
  const scale = actor.scale * frame.camera.zoom;
  const y = base.y;
  ctx.save();
  ctx.globalAlpha = Math.min(1, frame.introProgress * 1.25);
  ctx.strokeStyle = INK;
  ctx.fillStyle = actor.color;
  ctx.lineWidth = Math.max(0.8, 1.05 * scale);

  if (actor.kind === 'person') {
    ctx.beginPath();
    ctx.moveTo(base.x - 2.5 * scale, y);
    ctx.lineTo(base.x - 1.5 * scale, y - 12 * scale);
    ctx.lineTo(base.x + 1.5 * scale, y - 12 * scale);
    ctx.lineTo(base.x + 2.5 * scale, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(base.x, y - 15 * scale, 2.8 * scale, 0, Math.PI * 2);
    ctx.fillStyle = '#d3b18f';
    ctx.fill();
    ctx.stroke();
  } else if (actor.kind === 'bicycle') {
    ctx.beginPath();
    ctx.arc(base.x - 7 * scale, y - 4 * scale, 4 * scale, 0, Math.PI * 2);
    ctx.arc(base.x + 7 * scale, y - 4 * scale, 4 * scale, 0, Math.PI * 2);
    ctx.stroke();
  } else if (actor.kind === 'train') {
    ctx.fillStyle = scene.palette[0];
    ctx.fillRect(base.x - 30 * scale, y - 18 * scale, 60 * scale, 14 * scale);
    ctx.strokeRect(base.x - 30 * scale, y - 18 * scale, 60 * scale, 14 * scale);
    ctx.fillStyle = 'rgba(224, 228, 216, 0.8)';
    for (let index = -22; index <= 22; index += 11) ctx.fillRect(base.x + index * scale, y - 15 * scale, 6 * scale, 4 * scale);
  } else {
    const long = ['bus', 'news-van', 'delivery-van', 'freight-truck', 'utility-truck'].includes(actor.kind);
    const width = (long ? 28 : 19) * scale;
    const height = (long ? 13 : 10) * scale;
    ctx.fillStyle = actor.kind === 'taxi' ? '#c39c3e' : actor.color;
    ctx.fillRect(base.x - width / 2, y - height, width, height);
    ctx.strokeRect(base.x - width / 2, y - height, width, height);
    ctx.fillStyle = 'rgba(224, 231, 222, 0.78)';
    ctx.fillRect(base.x - width * 0.3, y - height * 0.72, width * 0.22, height * 0.3);
    ctx.fillRect(base.x + width * 0.05, y - height * 0.72, width * 0.22, height * 0.3);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(base.x - width * 0.28, y, 2.5 * scale, 0, Math.PI * 2);
    ctx.arc(base.x + width * 0.28, y, 2.5 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  if (frame.hoveredId === item.id) {
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = STYLE.ochre;
    ctx.beginPath();
    ctx.ellipse(base.x, base.y, 15 * scale, 5 * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWatercolorBloom(ctx, scene, time) {
  ctx.save();
  ctx.globalAlpha = 0.045;
  for (let index = 0; index < 10; index += 1) {
    const hash = hashString(`wash:${scene.seed}:${index}`);
    const x = hash % WIDTH;
    const y = (hash >>> 8) % HEIGHT;
    ctx.fillStyle = [STYLE.glass, STYLE.brick, STYLE.green, STYLE.ochre][index % 4];
    ctx.beginPath();
    ctx.arc(x + Math.sin(time * 0.03 + index) * 4, y, 70 + (hash >>> 18) % 120, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFinalGrain(ctx) {
  ctx.save();
  ctx.globalAlpha = 0.035;
  ctx.fillStyle = INK;
  for (let index = 0; index < 160; index += 1) {
    const hash = hashString(`final-grain:${index}`);
    ctx.fillRect(hash % WIDTH, (hash >>> 9) % HEIGHT, 1, 1);
  }
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  let lastList = [];
  function resize() {
    if (canvas.width !== WIDTH) canvas.width = WIDTH;
    if (canvas.height !== HEIGHT) canvas.height = HEIGHT;
  }
  function draw(scene, frame) {
    resize();
    lastList = buildDrawList(scene, frame.time, frame.camera, clamp(frame.introProgress, 0, 1));
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    drawPaper(ctx, scene);
    drawHaze(ctx, scene, frame.time);
    drawTerrain(ctx, scene, frame.camera);
    for (const item of lastList) {
      if (item.kind === 'water') drawWater(ctx, item, scene, frame.camera);
      else if (item.kind === 'city-zone') drawZone(ctx, item, scene);
      else if (item.kind === 'road') drawRoad(ctx, item, frame.camera);
      else if (item.kind === 'building') buildingFaces(ctx, item, scene, frame);
      else if (item.kind === 'prop') drawProp(ctx, item, scene, frame);
      else if (item.kind === 'actor') drawActor(ctx, item, scene, frame);
    }
    drawWatercolorBloom(ctx, scene, frame.time);
    drawFinalGrain(ctx);
  }
  return {
    resize,
    draw,
    hitTest(x, y) { return findHit(lastList, x, y); },
    getSize() { return { width: WIDTH, height: HEIGHT }; }
  };
}

export { samplePath, projectPoint };
