const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const easeOut = (value) => 1 - Math.pow(1 - clamp(value), 2);

function midpoint(points) {
  const sum = points.reduce((value, point) => [value[0] + point[0], value[1] + point[1]], [0, 0]);
  return [sum[0] / points.length, sum[1] / points.length];
}

function boundaryDistance(x, y, dirX, dirY, width, height) {
  const tx = dirX > 0 ? (width - x) / dirX : dirX < 0 ? -x / dirX : Infinity;
  const ty = dirY > 0 ? (height - y) / dirY : dirY < 0 ? -y / dirY : Infinity;
  return Math.min(tx, ty);
}

export function planEscapeDissolve(composition) {
  const width = composition.width || 1920;
  const height = composition.height || 1080;
  const seed = Number(composition.seed) >>> 0;
  const centers = [
    { x: width * 0.34, y: height * 0.43 },
    { x: width * 0.66, y: height * 0.48 },
    { x: width * 0.48, y: height * 0.68 },
    { x: width * 0.57, y: height * 0.3 }
  ];
  const raw = [
    ...(composition.points || []).map((shape) => ({ kind: 'point', shape, x: shape.x, y: shape.y, half: shape.radius + 12, mass: 0.72 })),
    ...(composition.lines || []).map((shape) => ({ kind: 'line', shape, x: (shape.points[0][0] + shape.points[1][0]) / 2, y: (shape.points[0][1] + shape.points[1][1]) / 2, half: Math.max(24, shape.width * 3), mass: 0.98 })),
    ...(composition.planes || []).map((shape) => ({ kind: 'plane', shape, x: shape.center?.[0] ?? shape.x, y: shape.center?.[1] ?? shape.y, half: shape.size, mass: 1.38 })),
    ...(composition.circles || []).map((shape) => ({ kind: 'circle', shape, x: shape.x, y: shape.y, half: shape.radius + shape.stroke, mass: 1.22 })),
    ...(composition.checkerFields || []).map((shape) => ({ kind: 'checker', shape, x: shape.x + shape.width / 2, y: shape.y + shape.height / 2, half: Math.hypot(shape.width, shape.height) / 2, mass: 1.58 }))
  ];

  const elements = raw.map((element, index) => {
    const center = centers[(element.shape.velocitySeed + index) % centers.length];
    let angle = Math.atan2(element.y - center.y, element.x - center.x);
    angle += (((element.shape.velocitySeed % 19) - 9) / 9) * (0.16 + (index % 5) * 0.025);
    if (index === 1) angle += 0.31;
    const dirX = Math.cos(angle);
    const dirY = Math.sin(angle);
    const boundary = boundaryDistance(element.x, element.y, dirX, dirY, width, height);
    const exitDistance = boundary + element.half * 0.72 + 28;
    return {
      id: element.shape.id,
      kind: element.kind,
      shape: element.shape,
      x: element.x,
      y: element.y,
      half: element.half,
      mass: element.mass,
      direction: [dirX, dirY],
      exitDistance,
      rotationSpeed: (((element.shape.velocitySeed * 37) % 100) / 100 - 0.5) * 420 / element.mass,
      delay: (index % 6) * 0.012
    };
  });
  return { seed, width, height, elements, duration: 4400 };
}

export function sampleEscapeDissolve(plan, progress, { reducedMotion = false } = {}) {
  const p = clamp(progress);
  const compressionEnd = 0.08;
  const compress = easeOut(clamp(p / compressionEnd));
  const t = clamp((p - compressionEnd) / (1 - compressionEnd));
  const motion = reducedMotion ? easeOut(t) : (t + 0.55 * t * t) / 1.55;
  const elements = plan.elements.map((element) => {
    const local = clamp((t - element.delay) / (1 - element.delay));
    const localMotion = reducedMotion ? easeOut(local) : (local + 0.55 * local * local) / 1.55;
    if (p < compressionEnd) {
      return { id: element.id, kind: element.kind, shape: element.shape, x: element.x, y: element.y, distance: 0, dx: -element.direction[0] * plan.width * 0.04 * compress, dy: -element.direction[1] * plan.height * 0.04 * compress, rotation: 0, scale: 1 - compress * 0.025, alpha: 1, trailLength: 0, outside: false };
    }
    const distance = element.exitDistance * localMotion;
    const outside = p >= 0.97 || distance >= element.exitDistance - element.half * 0.25;
    return {
      id: element.id,
      kind: element.kind,
      shape: element.shape,
      x: element.x,
      y: element.y,
      distance,
      dx: element.direction[0] * distance,
      dy: element.direction[1] * distance,
      rotation: reducedMotion ? 0 : element.rotationSpeed * local * local,
      scale: reducedMotion ? 1 - local * 0.06 : 1 + local * 0.06 / element.mass,
      alpha: reducedMotion ? Math.max(0, 1 - local * 1.06) : Math.max(0.12, 1 - local * 0.72),
      trailLength: reducedMotion ? 0 : Math.min(210, local * 260 / element.mass),
      outside
    };
  });
  const remaining = elements.filter((element) => !element.outside).length;
  return { phase: p < compressionEnd ? 'compress' : remaining ? 'scatter' : 'gone', elements, remaining, backgroundAlpha: 1 - clamp((p - 0.7) / 0.3) * 0.18 };
}

function drawElement(ctx, sample) {
  const shape = sample.shape;
  ctx.save();
  ctx.translate(sample.x + sample.dx, sample.y + sample.dy);
  ctx.rotate(sample.rotation * Math.PI / 180);
  ctx.scale(sample.scale, sample.scale);
  ctx.globalAlpha = sample.alpha;
  if (sample.kind === 'point') {
    ctx.fillStyle = shape.color;
    ctx.beginPath(); ctx.arc(0, 0, shape.radius, 0, Math.PI * 2); ctx.fill();
    if (shape.ring) { ctx.strokeStyle = shape.ring; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, shape.radius + 9, 0, Math.PI * 2); ctx.stroke(); }
  } else if (sample.kind === 'circle') {
    if (shape.fill) { ctx.fillStyle = shape.fill; ctx.beginPath(); ctx.arc(0, 0, shape.radius, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = shape.color; ctx.lineWidth = shape.stroke; ctx.beginPath(); ctx.arc(0, 0, shape.radius, 0, Math.PI * 2); ctx.stroke();
  } else if (sample.kind === 'plane') {
    ctx.fillStyle = shape.color; ctx.globalAlpha = sample.alpha * shape.alpha; ctx.strokeStyle = shape.stroke; ctx.lineWidth = shape.strokeWidth;
    ctx.beginPath(); shape.points.forEach(([x, y], index) => { const px = x - sample.x; const py = y - sample.y; if (index === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (sample.kind === 'line') {
    const [[x1, y1], [x2, y2]] = shape.points;
    const rel = [[x1 - sample.x, y1 - sample.y], [x2 - sample.x, y2 - sample.y]];
    ctx.strokeStyle = shape.color; ctx.lineWidth = shape.width; ctx.lineCap = shape.cap;
    const mx = (rel[0][0] + rel[1][0]) / 2; const my = (rel[0][1] + rel[1][1]) / 2;
    ctx.beginPath(); ctx.moveTo(rel[0][0], rel[0][1]); ctx.quadraticCurveTo(mx, my + shape.curve, rel[1][0], rel[1][1]); ctx.stroke();
  } else if (sample.kind === 'checker') {
    const cw = shape.width / shape.columns; const ch = shape.height / shape.rows;
    for (let row = 0; row < shape.rows; row += 1) for (let col = 0; col < shape.columns; col += 1) { ctx.fillStyle = shape.colors[(row + col) % 2]; ctx.globalAlpha = sample.alpha * 0.78; ctx.fillRect(-shape.width / 2 + col * cw, -shape.height / 2 + row * ch, cw, ch); }
    ctx.globalAlpha = sample.alpha * 0.62; ctx.strokeStyle = '#17191b'; ctx.lineWidth = 2; ctx.strokeRect(-shape.width / 2, -shape.height / 2, shape.width, shape.height);
  }
  ctx.restore();
}

export function drawEscapeDissolve(ctx, plan, sample) {
  ctx.clearRect(0, 0, plan.width, plan.height);
  ctx.fillStyle = '#f1e7d3';
  ctx.globalAlpha = 1;
  ctx.fillRect(0, 0, plan.width, plan.height);
  ctx.save();
  ctx.globalAlpha = 0.1;
  ctx.strokeStyle = '#8d806b';
  ctx.lineWidth = 1;
  for (let y = 60; y < plan.height; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(plan.width, y); ctx.stroke(); }
  for (let x = 60; x < plan.width; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, plan.height); ctx.stroke(); }
  ctx.restore();
  sample.elements.forEach((element) => {
    const planned = plan.elements.find((item) => item.id === element.id);
    if (element.trailLength > 0 && planned) {
      ctx.save(); ctx.globalAlpha = 0.2 * element.alpha; ctx.strokeStyle = element.kind === 'point' ? element.shape.color : planned.shape.color || '#17191b'; ctx.lineWidth = Math.max(2, Math.min(10, planned.half * 0.15));
      ctx.beginPath(); ctx.moveTo(element.x, element.y); ctx.lineTo(element.x + element.dx - planned.direction[0] * element.trailLength, element.y + element.dy - planned.direction[1] * element.trailLength); ctx.stroke(); ctx.restore();
    }
    drawElement(ctx, element);
  });
  if (sample.remaining === 0) { ctx.globalAlpha = 1; ctx.fillStyle = '#f1e7d3'; ctx.fillRect(0, 0, plan.width, plan.height); }
}
