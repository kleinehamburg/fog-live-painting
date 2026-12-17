const WIDTH = 1920;
const HEIGHT = 1080;
const backgroundCache = new WeakMap();
const itemCache = new WeakMap();

function createSurface(width, height) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height);
  const surface = document.createElement('canvas');
  surface.width = width;
  surface.height = height;
  return surface;
}

function drawBurst(ctx, burst, time) {
  ctx.save();
  ctx.translate(burst.x, burst.y);
  ctx.rotate((burst.rotation + Math.sin(time * 0.3 + burst.x) * 1.2) * Math.PI / 180);
  ctx.fillStyle = burst.color;
  ctx.strokeStyle = '#171717';
  ctx.lineWidth = 7;
  ctx.beginPath();
  for (let i = 0; i < 24; i += 1) {
    const r = i % 2 ? burst.radius * 0.72 : burst.radius;
    const a = i * Math.PI / 12;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#171717';
  ctx.font = `900 ${Math.round(burst.radius * 0.34)}px Arial Black, Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(burst.text, 0, 0);
  ctx.restore();
}

function drawHalftone(ctx, field) {
  ctx.save();
  ctx.translate(field.x, field.y);
  ctx.rotate(field.angle);
  ctx.fillStyle = field.color;
  ctx.globalAlpha = 0.65;
  for (let y = -field.radius; y <= field.radius; y += field.spacing) {
    for (let x = -field.radius; x <= field.radius; x += field.spacing) {
      const d = Math.hypot(x, y);
      if (d <= field.radius) {
        const r = Math.max(1, 4.5 * (1 - d / field.radius) + 1);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function paintPopBackground(ctx, collage) {
  ctx.fillStyle = '#f5ecd8';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.save();
  ctx.globalAlpha = 0.32;
  if (collage.wallpaper === 'checker' || collage.wallpaper === 'checks') {
    const size = 92;
    for (let y = 0; y < collage.floor; y += size) {
      for (let x = 0; x < WIDTH; x += size) {
        if (((x / size) + (y / size)) % 2 === 0) {
          ctx.fillStyle = collage.palette[3];
          ctx.fillRect(x, y, size, size);
        }
      }
    }
  } else {
    for (let x = 0; x < WIDTH; x += 86) {
      ctx.fillStyle = collage.palette[(x / 86) % 2 ? 0 : 4];
      ctx.fillRect(x, 0, 43, collage.floor);
    }
  }
  ctx.restore();

  ctx.fillStyle = collage.palette[3];
  ctx.beginPath();
  ctx.moveTo(0, collage.floor);
  ctx.lineTo(WIDTH, collage.floor);
  ctx.lineTo(WIDTH, HEIGHT);
  ctx.lineTo(0, HEIGHT);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#171717';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(0, collage.floor);
  ctx.lineTo(WIDTH, collage.floor);
  ctx.stroke();
  for (let i = -5; i <= 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(960 + i * 105, collage.floor);
    ctx.lineTo(960 + i * 230, HEIGHT);
    ctx.stroke();
  }

  collage.halftones.forEach((field) => drawHalftone(ctx, field));
}

function getBackgroundLayer(collage) {
  let layer = backgroundCache.get(collage);
  if (!layer) {
    layer = createSurface(WIDTH, HEIGHT);
    paintPopBackground(layer.getContext('2d'), collage);
    backgroundCache.set(collage, layer);
  }
  return layer;
}

export function drawPopBackground(ctx, collage, frame = {}) {
  const time = frame.time || 0;
  ctx.drawImage(getBackgroundLayer(collage), 0, 0);
  collage.bursts.forEach((burst) => drawBurst(ctx, burst, time));
}

function paperCard(ctx, w, h, paper = '#fff6dd') { ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.28)'; ctx.shadowBlur = 0; ctx.shadowOffsetX = 11; ctx.shadowOffsetY = 13; ctx.fillStyle = paper; ctx.strokeStyle = '#171717'; ctx.lineWidth = 7; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 9); ctx.fill(); ctx.restore(); ctx.save(); ctx.fillStyle = paper; ctx.strokeStyle = '#171717'; ctx.lineWidth = 7; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 9); ctx.fill(); ctx.stroke(); }
export function drawPopItem(ctx, item, time = 0) {
  const w = item.width, h = item.height, ink = item.ink, accent = item.accent, color = item.color;
  ctx.save(); ctx.translate(item.x, item.y); ctx.rotate((item.rotation + Math.sin(time * 0.35 + item.velocitySeed * 0.01) * 0.8) * Math.PI / 180);
  if (item.type === 'headline' || item.type === 'slogan') { paperCard(ctx, w, h, item.paper); ctx.fillStyle = ink; ctx.font = `900 ${Math.round(h * 0.56)}px Arial Black, Arial`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(item.label, 0, 2); ctx.restore(); return; }
  paperCard(ctx, w, h, item.type === 'tv' ? item.paper : '#f7f0df');
  if (item.type === 'tv') { ctx.fillStyle = ink; ctx.fillRect(-w * 0.36, -h * 0.31, w * 0.72, h * 0.62); ctx.fillStyle = color; ctx.fillRect(-w * 0.31, -h * 0.25, w * 0.62, h * 0.49); ctx.strokeStyle = accent; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-w * 0.08, -h * 0.31); ctx.lineTo(-w * 0.22, -h * 0.48); ctx.moveTo(w * 0.08, -h * 0.31); ctx.lineTo(w * 0.23, -h * 0.48); ctx.stroke(); ctx.fillStyle = accent; for (let i = 0; i < 18; i += 1) { ctx.beginPath(); ctx.arc(-w * 0.24 + (i % 6) * w * 0.09, -h * 0.16 + Math.floor(i / 6) * h * 0.15, 5, 0, Math.PI * 2); ctx.fill(); } }
  else if (item.type === 'car') { ctx.fillStyle = color; ctx.strokeStyle = ink; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(-w * 0.4, -h * 0.08, w * 0.8, h * 0.38, 22); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-w * 0.22, -h * 0.08); ctx.lineTo(-w * 0.12, -h * 0.34); ctx.lineTo(w * 0.16, -h * 0.34); ctx.lineTo(w * 0.28, -h * 0.08); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = accent; ctx.fillRect(-w * 0.16, -h * 0.27, w * 0.28, h * 0.14); for (const x of [-w * 0.25, w * 0.26]) { ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(x, h * 0.31, h * 0.16, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = item.paper; ctx.beginPath(); ctx.arc(x, h * 0.31, h * 0.065, 0, Math.PI * 2); ctx.fill(); } }
  else if (item.type === 'radio') { ctx.fillStyle = color; ctx.strokeStyle = ink; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(-w * 0.38, -h * 0.28, w * 0.76, h * 0.56, 18); ctx.fill(); ctx.stroke(); ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(-w * 0.15, 0, h * 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = ink; ctx.fillRect(w * 0.08, -h * 0.12, w * 0.2, h * 0.08); ctx.fillRect(w * 0.08, h * 0.04, w * 0.2, h * 0.08); }
  else if (item.type === 'fridge') { ctx.fillStyle = color; ctx.strokeStyle = ink; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(-w * 0.34, -h * 0.42, w * 0.68, h * 0.84, 16); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-w * 0.34, -h * 0.08); ctx.lineTo(w * 0.34, -h * 0.08); ctx.stroke(); ctx.fillStyle = ink; ctx.fillRect(-w * 0.23, -h * 0.32, w * 0.05, h * 0.17); ctx.fillRect(-w * 0.23, 0, w * 0.05, h * 0.2); }
  else if (item.type === 'can' || item.type === 'product' || item.type === 'kettle') { ctx.fillStyle = color; ctx.strokeStyle = ink; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(-w * 0.28, -h * 0.38, w * 0.56, h * 0.76, item.type === 'kettle' ? 28 : 12); ctx.fill(); ctx.stroke(); ctx.fillStyle = accent; ctx.fillRect(-w * 0.25, -h * 0.1, w * 0.5, h * 0.25); if (item.type === 'kettle') { ctx.beginPath(); ctx.arc(w * 0.36, 0, h * 0.2, -1.2, 1.2); ctx.lineWidth = 14; ctx.strokeStyle = ink; ctx.stroke(); } }
  else if (item.type === 'phone') { ctx.fillStyle = ink; ctx.beginPath(); ctx.roundRect(-w * 0.24, -h * 0.42, w * 0.48, h * 0.84, 18); ctx.fill(); ctx.fillStyle = color; ctx.fillRect(-w * 0.19, -h * 0.35, w * 0.38, h * 0.63); ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(0, h * 0.34, 5, 0, Math.PI * 2); ctx.fill(); }
  else if (item.type === 'person') { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, -h * 0.26, h * 0.15, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 5; ctx.stroke(); ctx.fillStyle = accent; ctx.beginPath(); ctx.moveTo(-w * 0.24, -h * 0.06); ctx.lineTo(w * 0.24, -h * 0.06); ctx.lineTo(w * 0.31, h * 0.38); ctx.lineTo(-w * 0.31, h * 0.38); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else if (item.type === 'house') { ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(-w * 0.34, 0); ctx.lineTo(0, -h * 0.4); ctx.lineTo(w * 0.34, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillRect(-w * 0.28, 0, w * 0.56, h * 0.38); ctx.strokeRect(-w * 0.28, 0, w * 0.56, h * 0.38); ctx.fillStyle = accent; ctx.fillRect(-w * 0.08, h * 0.1, w * 0.16, h * 0.28); }
  else { ctx.fillStyle = color; ctx.strokeStyle = ink; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(-w * 0.34, -h * 0.25, w * 0.68, h * 0.5, 22); ctx.fill(); ctx.stroke(); ctx.fillStyle = accent; ctx.beginPath(); if (item.type === 'lamp') { ctx.arc(0, -h * 0.05, h * 0.2, Math.PI, 0); ctx.fill(); } else for (let i = 0; i < 6; i += 1) { ctx.arc(-w * 0.24 + i * w * 0.095, 0, 8, 0, Math.PI * 2); ctx.fill(); } }
  ctx.restore();
}

function paintPopItems(ctx, collage) {
  collage.items.forEach((item) => drawPopItem(ctx, item, 0));
}

function getItemLayer(collage) {
  let layer = itemCache.get(collage);
  if (!layer) {
    layer = createSurface(WIDTH, HEIGHT);
    paintPopItems(layer.getContext('2d'), collage);
    itemCache.set(collage, layer);
  }
  return layer;
}

export function drawPopCollage(ctx, collage, frame = {}, { skipItems = false } = {}) {
  drawPopBackground(ctx, collage, frame);
  if (skipItems) return;

  const time = frame.time || 0;
  const intro = frame.intro ?? 1;
  const motion = frame.reducedMotion ? 0 : 1;
  const driftX = Math.sin(time * 0.26) * 1.4 * motion;
  const driftY = Math.sin(time * 0.39 + 0.8) * 1.8 * motion;
  const tilt = Math.sin(time * 0.21) * 0.0022 * motion;

  ctx.save();
  ctx.globalAlpha = intro;
  ctx.translate(WIDTH / 2 + driftX, HEIGHT / 2 + driftY);
  ctx.rotate(tilt);
  ctx.translate(-WIDTH / 2, -HEIGHT / 2);
  ctx.drawImage(getItemLayer(collage), 0, 0);
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.62;
  ctx.fillStyle = '#171717';
  ctx.font = '900 12px Arial';
  ctx.fillText(`${collage.sceneKey.replaceAll('-', ' ').toUpperCase()} · ${collage.items.length} CUT-OUTS`, 62, 1038);
  ctx.textAlign = 'right';
  ctx.fillText('POP COLLAGE · REPORTED CHINA', 1858, 1038);
  ctx.restore();
}
