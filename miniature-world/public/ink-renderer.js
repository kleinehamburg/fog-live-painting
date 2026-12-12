import { hashString } from '../shared/deterministic.js';
import { createInkStroke, createSplatter, createWash, toneToInk } from './ink-brush.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const PAPER = '#eee7d8';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function paperFiber(ctx, seed) {
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.strokeStyle = '#736c5d';
  ctx.lineWidth = 0.7;
  for (let index = 0; index < 520; index += 1) {
    const hash = hashString(`fiber:${seed}:${index}`);
    const x = hash % WIDTH;
    const y = (hash >>> 8) % HEIGHT;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 5 + ((hash >>> 18) % 18), y + ((hash >>> 4) % 3) - 1);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPaper(ctx, scene) {
  const gradient = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  gradient.addColorStop(0, '#f5efe2');
  gradient.addColorStop(0.58, PAPER);
  gradient.addColorStop(1, '#e4dccb');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  paperFiber(ctx, scene.paper.grainSeed);

  const seedRng = seededRng(scene.paper.grainSeed ^ 0x92d68ca2);
  for (let index = 0; index < 10; index += 1) {
    const wash = createWash(seedRng, { x: seedRng.int(80, 1680), y: seedRng.int(60, 900), width: seedRng.int(180, 420), height: seedRng.int(100, 260), tone: 'wash' });
    tracePolygon(ctx, wash.points, `paper-wash:${scene.seed}:${index}`);
    ctx.fillStyle = index % 3 === 0 ? 'rgba(124, 132, 126, 0.035)' : 'rgba(135, 119, 96, 0.028)';
    ctx.fill();
  }
}

function seededRng(seed) {
  let state = (Number(seed) >>> 0) || 0x6d2b79f5;
  const next = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
  return { next, int: (min, max) => Math.floor(next() * (max - min + 1)) + min };
}

function tracePolygon(ctx, points, id) {
  if (!points.length) return;
  const jitter = (point, index) => {
    const hash = hashString(`${id}:${index}`);
    return { x: point.x + (((hash & 31) / 31) - 0.5) * 2.4, y: point.y + ((((hash >>> 5) & 31) / 31) - 0.5) * 2.4 };
  };
  const first = jitter(points[0], 0);
  ctx.beginPath();
  ctx.moveTo(first.x, first.y);
  for (let index = 1; index < points.length; index += 1) {
    const point = jitter(points[index], index);
    ctx.lineTo(point.x, point.y);
  }
  ctx.closePath();
}

function drawLinePath(ctx, points, width, color, opacity, id) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalAlpha = opacity;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let index = 1; index < points.length; index += 1) {
    const prev = points[index - 1];
    const point = points[index];
    ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + point.x) / 2, (prev.y + point.y) / 2);
  }
  ctx.stroke();
  ctx.restore();
}

function wetWash(ctx, points, fill, opacity, id) {
  tracePolygon(ctx, points, id);
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

function dryBrush(ctx, points, width, color, opacity, id) {
  drawLinePath(ctx, points, width, color, opacity, id);
  drawLinePath(ctx, points, Math.max(0.5, width * 0.08), PAPER, opacity * 0.35, `${id}:gap`);
}

function flyingWhite(ctx, width, height, rng) {
  ctx.save();
  ctx.strokeStyle = PAPER;
  ctx.globalAlpha = 0.55;
  for (let stripe = 0; stripe < 5; stripe += 1) {
    const x = -width * 0.35 + stripe * width * 0.15;
    ctx.lineWidth = 0.7 + rng.next() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, -height * 0.32);
    ctx.lineTo(x + width * 0.06, height * 0.16);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWater(ctx, scene) {
  scene.waterways.forEach((waterway, index) => {
    drawLinePath(ctx, waterway.points, waterway.width, '#8f9b98', 0.18, `water:${index}`);
    drawLinePath(ctx, waterway.points, Math.max(1, waterway.width * 0.06), '#6f837f', 0.42, `water-edge:${index}`);
    const rng = seededRng(hashString(`${scene.seed}:ripple:${index}`));
    for (let ripple = 0; ripple < 12; ripple += 1) {
      const point = waterway.points[rng.int(0, waterway.points.length - 1)];
      ctx.save();
      ctx.globalAlpha = 0.16 + rng.next() * 0.2;
      ctx.strokeStyle = '#80928e';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(point.x + rng.int(-30, 30), point.y + rng.int(-14, 14), 8 + rng.next() * 24, 0.15, Math.PI - 0.15);
      ctx.stroke();
      ctx.restore();
    }
  });
}

function drawZonesAndBlocks(ctx, scene) {
  scene.zones.forEach((zone, index) => {
    const wash = createWash(seededRng(hashString(`${scene.seed}:zone:${index}`)), { x: zone.x, y: zone.y, width: zone.width, height: zone.height, tone: zone.tone === 'heavy' ? 'medium' : 'wash' });
    wetWash(ctx, wash.points, zone.tone === 'heavy' ? '#3c403c' : '#777c71', zone.tone === 'heavy' ? 0.055 : 0.045, `zone:${index}`);
  });
  scene.blocks.forEach((block, index) => {
    ctx.save();
    ctx.translate(block.x + block.width / 2, block.y + block.height / 2);
    ctx.rotate(block.rotation * Math.PI / 180);
    ctx.globalAlpha = block.tone === 'heavy' ? 0.18 : 0.11;
    ctx.fillStyle = toneToInk(block.tone);
    ctx.fillRect(-block.width / 2, -block.height / 2, block.width, block.height);
    ctx.globalAlpha = 0.3;
    ctx.strokeStyle = '#4c4d47';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(-block.width / 2, -block.height / 2, block.width, block.height);
    ctx.restore();
  });
}

function drawRoads(ctx, scene) {
  scene.roads.forEach((road, index) => {
    const ink = road.tone === 'heavy' ? '#232521' : road.tone === 'dry' ? '#5a5a50' : '#3e413c';
    dryBrush(ctx, road.points, road.width, ink, road.tone === 'light' ? 0.34 : 0.63, `road:${index}`);
    if (road.tone === 'heavy') drawLinePath(ctx, road.points, Math.max(1, road.width * 0.1), PAPER, 0.65, `road-gap:${index}`);
    if (road.id === 'harbor-rail') {
      drawLinePath(ctx, road.points, 1.2, '#343632', 0.6, `rail-a:${index}`);
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = '#3e403b';
      for (let pointIndex = 0; pointIndex < road.points.length - 1; pointIndex += 1) {
        const a = road.points[pointIndex];
        const b = road.points[pointIndex + 1];
        for (let step = 0; step < 8; step += 1) {
          const t = step / 8;
          const x = a.x + (b.x - a.x) * t;
          const y = a.y + (b.y - a.y) * t;
          ctx.beginPath();
          ctx.moveTo(x - 3, y - 5);
          ctx.lineTo(x + 3, y + 5);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  });
}

function drawBuilding(ctx, building, scene, selected) {
  const ink = toneToInk(building.role === 'hero' ? 'seal' : building.ink === 'heavy' ? 'heavy' : building.ink === 'medium' ? 'medium' : 'light');
  ctx.save();
  ctx.translate(building.x + building.width / 2, building.y + building.height / 2);
  ctx.rotate(building.rotation * Math.PI / 180);
  if (selected) {
    ctx.shadowColor = 'rgba(46, 47, 43, 0.22)';
    ctx.shadowBlur = 18;
  }
  ctx.globalAlpha = building.ink === 'heavy' ? 0.92 : building.ink === 'medium' ? 0.7 : 0.46;
  ctx.fillStyle = ink;
  ctx.fillRect(-building.width / 2, -building.height / 2, building.width, building.height);
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 0.88;
  ctx.strokeStyle = '#292a26';
  ctx.lineWidth = building.role === 'hero' ? 3 : 1.55;
  ctx.strokeRect(-building.width / 2, -building.height / 2, building.width, building.height);

  const rng = seededRng(hashString(`building:${scene.seed}:${building.id}`));
  ctx.globalAlpha = 0.34;
  for (let row = 0; row < 4; row += 1) {
    const y = -building.height / 2 + (row + 1) * building.height / 5;
    ctx.beginPath();
    ctx.moveTo(-building.width * 0.42, y);
    ctx.lineTo(building.width * (0.18 + rng.next() * 0.25), y);
    ctx.stroke();
  }
  flyingWhite(ctx, building.width, building.height, rng);
  if (building.role === 'hero') {
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = '#9b3e33';
    ctx.fillRect(building.width * 0.26, -building.height * 0.55, 15, 15);
    ctx.fillStyle = PAPER;
    ctx.font = '10px "Arial Narrow", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('M', building.width * 0.26 + 7.5, -building.height * 0.55 + 11);
  }
  ctx.restore();
}

function drawActors(ctx, scene, time, selectedId) {
  scene.actors.forEach((actor) => {
    const path = actor.path || [{ x: actor.x, y: actor.y }, { x: actor.x + 20, y: actor.y }];
    const wrapped = ((time * actor.speed + actor.offset) % 1 + 1) % 1;
    const start = path[0];
    const end = path[path.length - 1];
    const x = start.x + (end.x - start.x) * wrapped;
    const y = start.y + (end.y - start.y) * wrapped;
    ctx.save();
    ctx.globalAlpha = actor.kind === 'person' ? 0.64 : 0.78;
    ctx.fillStyle = actor.tone === 'heavy' ? '#242521' : '#555851';
    if (actor.kind === 'person') {
      ctx.beginPath();
      ctx.arc(x, y, Math.max(1.5, actor.width / 2), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x - 0.8, y, 1.6, actor.height);
    } else {
      ctx.fillRect(x - actor.width / 2, y - actor.height / 2, actor.width, actor.height);
      ctx.fillStyle = PAPER;
      ctx.globalAlpha = 0.5;
      ctx.fillRect(x - actor.width * 0.25, y - actor.height * 0.25, actor.width * 0.14, actor.height * 0.32);
    }
    if (selectedId === actor.id) {
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = '#9b3e33';
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });
}

function drawBrushMarks(ctx, scene) {
  scene.brushMarks.forEach((mark, index) => {
    ctx.save();
    ctx.translate(mark.x, mark.y);
    ctx.rotate(mark.angle);
    ctx.globalAlpha = mark.tone === 'heavy' ? 0.5 : mark.tone === 'medium' ? 0.33 : 0.2;
    ctx.strokeStyle = toneToInk(mark.tone);
    ctx.lineWidth = mark.width;
    ctx.beginPath();
    if (mark.kind === 'crowd-tick' || mark.kind === 'short-crack') {
      ctx.moveTo(0, 0);
      ctx.lineTo(mark.length, 0);
    } else if (mark.kind === 'water-ripple') {
      ctx.arc(0, 0, mark.length, 0.2, Math.PI - 0.2);
    } else if (mark.kind === 'splatter') {
      const dots = createSplatter(seededRng(hashString(`splatter:${scene.seed}:${index}`)), { x: 0, y: 0, radius: mark.length, count: 7 });
      dots.forEach((dot) => {
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, dot.radius, 0, Math.PI * 2);
        ctx.fillStyle = ctx.strokeStyle;
        ctx.fill();
      });
    } else if (mark.kind === 'roof-stroke') {
      ctx.moveTo(-mark.length / 2, 3);
      ctx.lineTo(0, -5);
      ctx.lineTo(mark.length / 2, 3);
    } else {
      ctx.arc(0, 0, Math.max(1.4, mark.width), 0, Math.PI * 2);
      ctx.fillStyle = ctx.strokeStyle;
      ctx.fill();
    }
    ctx.stroke();
    ctx.restore();
  });
}

function drawAnnotations(ctx, scene) {
  ctx.save();
  ctx.font = '13px "Arial Narrow", "Helvetica Neue", sans-serif';
  ctx.textBaseline = 'middle';
  scene.annotations.forEach((annotation) => {
    ctx.fillStyle = annotation.tone === 'seal' ? '#8f3b31' : 'rgba(52, 54, 49, 0.72)';
    ctx.globalAlpha = annotation.tone === 'seal' ? 0.9 : 0.68;
    ctx.fillText(annotation.text, annotation.x, annotation.y);
    if (annotation.tone !== 'seal') {
      ctx.globalAlpha = 0.22;
      ctx.strokeStyle = '#484b45';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(annotation.x, annotation.y + 9);
      ctx.lineTo(annotation.x + Math.min(110, annotation.text.length * 7), annotation.y + 9);
      ctx.stroke();
    }
  });
  ctx.restore();
}

export function createInkRenderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  let lastHitAreas = [];
  let hoveredId = null;

  function resize() {
    if (canvas.width !== WIDTH) canvas.width = WIDTH;
    if (canvas.height !== HEIGHT) canvas.height = HEIGHT;
  }

  function draw(scene, frame) {
    resize();
    const camera = frame.camera;
    const scale = camera.zoom;
    const ox = camera.x;
    const oy = camera.y;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    drawPaper(ctx, scene);
    ctx.translate(WIDTH / 2, HEIGHT / 2);
    ctx.scale(scale, scale);
    ctx.translate(-WIDTH / 2 + ox, -HEIGHT / 2 + oy);
    ctx.globalAlpha = Math.max(0.12, frame.introProgress);

    drawZonesAndBlocks(ctx, scene);
    drawWater(ctx, scene);
    drawRoads(ctx, scene);
    const sorted = [...scene.buildings].sort((a, b) => a.y - b.y || a.x - b.x);
    sorted.forEach((building) => drawBuilding(ctx, building, scene, frame.hoveredId === building.id));
    drawBrushMarks(ctx, scene);
    drawActors(ctx, scene, frame.time, frame.hoveredId);
    drawAnnotations(ctx, scene);

    lastHitAreas = [
      ...scene.buildings.map((building) => ({ id: building.id, label: building.label, type: 'building', x: building.x, y: building.y, width: building.width, height: building.height })),
      ...scene.actors.map((actor) => ({ id: actor.id, label: actor.role, type: 'actor', x: actor.x - 14, y: actor.y - 14, width: 28, height: 28 }))
    ];
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = 0.045;
    ctx.fillStyle = '#41433e';
    for (let index = 0; index < 100; index += 1) {
      const hash = hashString(`final:${scene.seed}:${index}`);
      ctx.fillRect(hash % WIDTH, (hash >>> 9) % HEIGHT, 1, 1);
    }
    ctx.restore();
    hoveredId = frame.hoveredId;
  }

  function hitTest(x, y, camera = { x: 0, y: 0, zoom: 0.9 }) {
    const logicalX = (x - WIDTH / 2) / camera.zoom + WIDTH / 2 - camera.x;
    const logicalY = (y - HEIGHT / 2) / camera.zoom + HEIGHT / 2 - camera.y;
    return lastHitAreas.find((area) => logicalX >= area.x && logicalX <= area.x + area.width && logicalY >= area.y && logicalY <= area.y + area.height) || null;
  }

  return { resize, draw, hitTest, getSize: () => ({ width: WIDTH, height: HEIGHT }) };
}
