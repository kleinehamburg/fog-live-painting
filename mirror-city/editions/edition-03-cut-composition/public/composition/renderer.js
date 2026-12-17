const PAPER = '#f1e7d3';
const INK = '#17191b';

function drawBackground(ctx, composition, time) {
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, 1920, 1080);
  composition.background.forEach((field, index) => {
    ctx.save();
    ctx.globalAlpha = field.alpha;
    ctx.fillStyle = field.color;
    ctx.beginPath();
    field.points.forEach(([x, y], pointIndex) => {
      const drift = Math.sin(time * 0.08 + index + pointIndex) * 5;
      if (pointIndex === 0) ctx.moveTo(x + drift, y);
      else ctx.lineTo(x + drift, y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });
  ctx.save();
  ctx.globalAlpha = 0.1;
  ctx.strokeStyle = '#8d806b';
  ctx.lineWidth = 1;
  for (let y = 60; y < 1080; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1920, y); ctx.stroke(); }
  for (let x = 60; x < 1920; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 1080); ctx.stroke(); }
  ctx.restore();
}

function animateOffset(seed, time, amplitude = 5) {
  return { x: Math.sin(time * 0.32 + seed * 0.001) * amplitude, y: Math.cos(time * 0.27 + seed * 0.0017) * amplitude };
}

function drawPlanes(ctx, composition, time) {
  composition.planes.forEach((plane) => {
    const offset = animateOffset(plane.velocitySeed, time, 3);
    ctx.save();
    ctx.translate(offset.x, offset.y);
    ctx.globalAlpha = plane.alpha;
    ctx.fillStyle = plane.color;
    ctx.strokeStyle = plane.stroke;
    ctx.lineWidth = plane.strokeWidth;
    ctx.beginPath();
    plane.points.forEach(([x, y], index) => { if (index === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });
}

function drawCheckerFields(ctx, composition, time) {
  composition.checkerFields.forEach((field) => {
    const offset = animateOffset(field.velocitySeed, time, 4);
    ctx.save();
    ctx.translate(field.x + offset.x, field.y + offset.y);
    ctx.rotate(field.rotation * Math.PI / 180);
    const cw = field.width / field.columns;
    const ch = field.height / field.rows;
    for (let row = 0; row < field.rows; row += 1) for (let col = 0; col < field.columns; col += 1) {
      ctx.fillStyle = field.colors[(row + col) % 2];
      ctx.globalAlpha = 0.78;
      ctx.fillRect(col * cw, row * ch, cw, ch);
    }
    ctx.strokeStyle = INK;
    ctx.globalAlpha = 0.56;
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, field.width, field.height);
    ctx.restore();
  });
}

function drawCircles(ctx, composition, time) {
  composition.circles.forEach((circle) => {
    const offset = animateOffset(circle.velocitySeed, time, 7);
    ctx.save();
    ctx.translate(circle.x + offset.x, circle.y + offset.y);
    ctx.globalAlpha = circle.alpha;
    if (circle.fill) { ctx.fillStyle = circle.fill; ctx.beginPath(); ctx.arc(0, 0, circle.radius, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = circle.color;
    ctx.lineWidth = circle.stroke;
    ctx.beginPath(); ctx.arc(0, 0, circle.radius, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  });
}

function drawLines(ctx, composition, time) {
  composition.lines.forEach((line) => {
    const offset = animateOffset(line.velocitySeed, time, 6);
    const [[x1, y1], [x2, y2]] = line.points;
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const length = Math.hypot(dx, dy) || 1;
    const nx = -dy / length;
    const ny = dx / length;
    ctx.save();
    ctx.translate(offset.x, offset.y);
    ctx.strokeStyle = line.color;
    ctx.lineWidth = line.width;
    ctx.lineCap = line.cap;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(mx + nx * line.curve, my + ny * line.curve, x2, y2);
    ctx.stroke();
    ctx.restore();
  });
}

function drawPoints(ctx, composition, time) {
  composition.points.forEach((point, index) => {
    const offset = animateOffset(point.velocitySeed, time, 8 + (index % 4) * 2);
    ctx.save();
    ctx.translate(point.x + offset.x, point.y + offset.y);
    ctx.fillStyle = point.color;
    ctx.beginPath(); ctx.arc(0, 0, point.radius, 0, Math.PI * 2); ctx.fill();
    if (point.ring) { ctx.strokeStyle = point.ring; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, point.radius + 9, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
  });
}

function drawTensionAxis(ctx, composition) {
  const axis = composition.tensionAxis;
  ctx.save();
  ctx.globalAlpha = 0.4;
  ctx.strokeStyle = INK;
  ctx.lineWidth = axis.weight;
  ctx.beginPath(); ctx.moveTo(axis.x1, axis.y1); ctx.lineTo(axis.x2, axis.y2); ctx.stroke();
  ctx.fillStyle = composition.palette[3];
  ctx.beginPath(); ctx.arc(axis.x2, axis.y2, 12, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawComposition(ctx, composition, frame = {}) {
  const time = frame.time || 0;
  const intro = frame.intro ?? 1;
  ctx.clearRect(0, 0, 1920, 1080);
  drawBackground(ctx, composition, time);
  ctx.save();
  ctx.globalAlpha = intro;
  drawPlanes(ctx, composition, time);
  drawCheckerFields(ctx, composition, time);
  drawCircles(ctx, composition, time);
  drawTensionAxis(ctx, composition);
  drawLines(ctx, composition, time);
  drawPoints(ctx, composition, time);
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = 0.58;
  ctx.fillStyle = '#393934';
  ctx.font = '12px Arial';
  ctx.fillText(`POINTS ${composition.points.length} · LINES ${composition.lines.length} · PLANES ${composition.planes.length}`, 62, 1038);
  ctx.textAlign = 'right';
  ctx.fillText(String(composition.geometryKey).toUpperCase(), 1858, 1038);
  ctx.restore();
}
