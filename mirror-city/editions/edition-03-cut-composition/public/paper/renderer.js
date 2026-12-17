const PAPER = '#f3dfb8';
const DEEP_RED = '#6f1718';

function paperBackground(ctx) {
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, 1920, 1080);
  ctx.save();
  ctx.globalAlpha = 0.12;
  for (let index = 0; index < 140; index += 1) {
    const y = (index * 79) % 1080;
    ctx.strokeStyle = index % 3 ? '#b98d59' : '#fff4d7';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo((index * 131) % 1920, y);
    ctx.lineTo(((index * 131) % 1920) + 90 + (index % 5) * 20, y + (index % 3 - 1) * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDome(ctx, x, y, scale, color, paper) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.fillStyle = color; ctx.strokeStyle = DEEP_RED; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-135, 150); ctx.lineTo(-135, 25); ctx.bezierCurveTo(-130, -35, -50, -45, -22, -125); ctx.bezierCurveTo(-10, -165, 10, -165, 22, -125); ctx.bezierCurveTo(50, -45, 130, -35, 135, 25); ctx.lineTo(135, 150); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = paper;
  for (let row = 0; row < 3; row += 1) for (let col = 0; col < 4; col += 1) { ctx.beginPath(); ctx.arc(-75 + col * 50 + (row % 2) * 20, -15 + row * 43, 8, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = color; ctx.fillRect(-10, -224, 20, 72); ctx.beginPath(); ctx.arc(0, -228, 14, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawTower(ctx, x, y, scale, color, paper) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.fillStyle = color; ctx.strokeStyle = DEEP_RED; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-85, 190); ctx.lineTo(-85, -70); ctx.lineTo(-50, -70); ctx.lineTo(-50, -120); ctx.lineTo(-22, -120); ctx.lineTo(0, -190); ctx.lineTo(22, -120); ctx.lineTo(50, -120); ctx.lineTo(50, -70); ctx.lineTo(85, -70); ctx.lineTo(85, 190); ctx.closePath(); ctx.fill(); ctx.stroke();
  for (let index = 0; index < 5; index += 1) ctx.fillRect(-78 + index * 35, -82, 18, 28);
  ctx.fillStyle = paper; ctx.beginPath(); ctx.arc(0, 24, 31, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, 24, 8, 0, Math.PI * 2); ctx.fill(); ctx.moveTo(0, 24); ctx.lineTo(0, 3); ctx.lineTo(16, 14); ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.stroke();
  ctx.fillStyle = paper; ctx.beginPath(); ctx.roundRect(-22, 100, 44, 90, 22); ctx.fill();
  ctx.restore();
}

function drawDerrick(ctx, x, y, scale, color, paper) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 20; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-108, 205); ctx.lineTo(-36, -190); ctx.lineTo(36, -190); ctx.lineTo(108, 205); ctx.closePath(); ctx.stroke();
  ctx.lineWidth = 12; for (let row = 0; row < 6; row += 1) { const yy = -140 + row * 58; const ww = 28 + row * 15; ctx.beginPath(); ctx.moveTo(-ww, yy); ctx.lineTo(ww, yy + 32); ctx.moveTo(ww, yy); ctx.lineTo(-ww, yy + 32); ctx.stroke(); }
  ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(-45, -180); ctx.lineTo(0, -238); ctx.lineTo(45, -180); ctx.stroke();
  ctx.fillStyle = paper; for (let index = 0; index < 4; index += 1) { ctx.beginPath(); ctx.arc(-26 + (index % 2) * 52, 110 + Math.floor(index / 2) * 60, 9, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

function drawTrain(ctx, x, y, scale, color, paper) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.fillStyle = color; ctx.strokeStyle = DEEP_RED; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.roundRect(-190, -70, 265, 130, 18); ctx.fill(); ctx.stroke(); ctx.fillRect(-160, -125, 92, 65); ctx.strokeRect(-160, -125, 92, 65); ctx.beginPath(); ctx.roundRect(80, -100, 80, 160, 14); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 76, 92, Math.PI, 0); ctx.lineTo(92, 76); ctx.stroke();
  ctx.fillStyle = paper; for (const wx of [-120, 0, 104]) { ctx.beginPath(); ctx.arc(wx, 86, 27, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillRect(-145, -105, 58, 35); ctx.fillRect(97, -76, 45, 43);
  ctx.restore();
}

function drawBridge(ctx, x, y, scale, color, paper) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.fillStyle = color; ctx.strokeStyle = DEEP_RED; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-240, 115); ctx.quadraticCurveTo(0, -78, 240, 115); ctx.lineTo(240, 155); ctx.lineTo(-240, 155); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = paper; for (let index = 0; index < 4; index += 1) { ctx.beginPath(); ctx.arc(-132 + index * 88, 128, 23, Math.PI, 0); ctx.fill(); }
  ctx.restore();
}

function drawFortress(ctx, x, y, scale, color, paper) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.fillStyle = color; ctx.strokeStyle = DEEP_RED; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-220, 165); ctx.lineTo(-220, 20); for (let index = 0; index < 8; index += 1) { const xx = -220 + index * 55; ctx.lineTo(xx, 20); ctx.lineTo(xx, -15); ctx.lineTo(xx + 28, -15); ctx.lineTo(xx + 28, 20); } ctx.lineTo(220, 20); ctx.lineTo(220, 165); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(-48, 75, 96, 90, 48); ctx.fillStyle = paper; ctx.fill();
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(-260, 34); ctx.lineTo(-260, -44); ctx.lineTo(-210, -78); ctx.lineTo(-160, -44); ctx.lineTo(-160, 34); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(160, 34); ctx.lineTo(160, -44); ctx.lineTo(210, -78); ctx.lineTo(260, -44); ctx.lineTo(260, 34); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawOrbit(ctx, x, y, scale, color, paper) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 18;
  for (let ring = 0; ring < 3; ring += 1) { ctx.beginPath(); ctx.ellipse(0, 0, 180 - ring * 34, 112 - ring * 19, -0.25, 0, Math.PI * 2); ctx.stroke(); }
  ctx.beginPath(); ctx.arc(0, 0, 42, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = paper; ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = color; ctx.beginPath(); ctx.arc(144, -72, 26, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(-5, -62, 10, 52); ctx.fillRect(-26, -40, 52, 10); ctx.restore();
}

function drawFestival(ctx, x, y, scale, color, paper) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.fillStyle = color; ctx.strokeStyle = DEEP_RED; ctx.lineWidth = 6;
  for (let petal = 0; petal < 10; petal += 1) { ctx.save(); ctx.rotate(petal * Math.PI * 2 / 10); ctx.beginPath(); ctx.ellipse(0, -140, 44, 100, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = paper; ctx.beginPath(); ctx.ellipse(0, -148, 16, 48, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = color; ctx.restore(); }
  ctx.beginPath(); ctx.arc(0, 0, 83, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = paper; for (let p = 0; p < 8; p += 1) { const a = p * Math.PI / 4; ctx.beginPath(); ctx.arc(Math.cos(a) * 54, Math.sin(a) * 54, 13, 0, Math.PI * 2); ctx.fill(); } ctx.restore();
}

function drawForm(ctx, form, paper) {
  const fn = { dome: drawDome, tower: drawTower, derrick: drawDerrick, train: drawTrain, bridge: drawBridge, fortress: drawFortress, orbit: drawOrbit, festival: drawFestival }[form.type];
  if (!fn) return;
  ctx.save(); ctx.globalAlpha = 0.16; ctx.translate(10, 12); fn(ctx, form.x, form.y, form.scale, DEEP_RED, paper); ctx.restore();
  ctx.save(); ctx.translate(form.x, form.y); ctx.rotate(form.rotation * Math.PI / 180); ctx.translate(-form.x, -form.y); fn(ctx, form.x, form.y, form.scale, form.color, paper); ctx.restore();
}

function drawFigure(ctx, figure, palette) {
  ctx.save(); ctx.translate(figure.x, figure.y); ctx.scale(figure.scale, figure.scale); ctx.fillStyle = palette[figure.mirror ? 0 : 1];
  ctx.beginPath(); ctx.arc(0, -70, 18, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.moveTo(-25, -45); ctx.lineTo(25, -45); ctx.lineTo(34, 38); ctx.lineTo(-34, 38); ctx.closePath(); ctx.fill();
  ctx.fillRect(-29, 38, 20, 66); ctx.fillRect(9, 38, 20, 66); ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(-22, -25); ctx.lineTo(-62, -4); ctx.moveTo(22, -25); ctx.lineTo(60, -42); ctx.stroke(); ctx.restore();
}

function drawBirds(ctx, color, paper) {
  for (const side of [-1, 1]) { ctx.save(); ctx.translate(side < 0 ? 280 : 1640, 190); ctx.scale(side < 0 ? 1 : -1, 1); ctx.fillStyle = color; for (let index = 0; index < 3; index += 1) { ctx.save(); ctx.translate(index * 95, index * 35); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(34, -32, 72, 0); ctx.quadraticCurveTo(36, -12, 0, 16); ctx.quadraticCurveTo(-36, -12, -72, 0); ctx.quadraticCurveTo(-34, -32, 0, 0); ctx.fill(); ctx.restore(); } ctx.restore(); }
}

function drawPerforations(ctx, scene) {
  ctx.save(); ctx.fillStyle = '#f3dfb8';
  scene.perforations.forEach((mark, index) => {
    ctx.save(); ctx.translate(mark.x, mark.y); ctx.rotate(mark.rotation * Math.PI / 180);
    if (mark.type === 'crescent') { ctx.beginPath(); ctx.arc(0, 0, mark.size, 0.2, Math.PI * 1.45); ctx.arc(mark.size * 0.24, 0, mark.size * 0.72, Math.PI * 1.4, 0.35, true); ctx.closePath(); ctx.fill(); }
    else if (mark.type === 'flower') { for (let p = 0; p < 6; p += 1) { ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.ellipse(0, -mark.size * 0.55, mark.size * 0.18, mark.size * 0.42, 0, 0, Math.PI * 2); ctx.fill(); } }
    else if (mark.type === 'diamond') { ctx.beginPath(); ctx.moveTo(0, -mark.size); ctx.lineTo(mark.size * 0.65, 0); ctx.lineTo(0, mark.size); ctx.lineTo(-mark.size * 0.65, 0); ctx.closePath(); ctx.fill(); }
    else { ctx.beginPath(); ctx.arc(0, 0, mark.size * 0.48, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  });
  ctx.restore();
}

function drawFrame(ctx, scene) {
  const red = scene.palette[0];
  ctx.save(); ctx.strokeStyle = red; ctx.lineWidth = 26; ctx.strokeRect(48, 48, 1824, 984); ctx.lineWidth = 9; ctx.strokeRect(76, 76, 1768, 928);
  for (let index = 0; index < 18; index += 1) { const x = 108 + index * 100; ctx.fillStyle = red; ctx.beginPath(); ctx.arc(x, 61, 8, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(x, 1019, 8, 0, Math.PI * 2); ctx.fill(); }
  for (let index = 0; index < 9; index += 1) { const y = 138 + index * 100; ctx.fillStyle = red; ctx.beginPath(); ctx.arc(61, y, 8, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(1859, y, 8, 0, Math.PI * 2); ctx.fill(); }
  const corners = [[135, 135, 0], [1785, 135, Math.PI / 2], [1785, 945, Math.PI], [135, 945, -Math.PI / 2]];
  corners.forEach(([x, y, rotation]) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rotation); ctx.fillStyle = red; for (let petal = 0; petal < 6; petal += 1) { ctx.save(); ctx.rotate(petal * Math.PI / 3); ctx.beginPath(); ctx.ellipse(0, -48, 19, 47, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(0, -50, 8, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = red; ctx.restore(); } ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill(); ctx.restore(); });
  ctx.restore();
}

export function drawPaperCutScene(ctx, scene, frame = {}) {
  const time = frame.time || 0;
  const intro = frame.intro ?? 1;
  paperBackground(ctx);
  ctx.save(); ctx.globalAlpha = intro;

  const mirror = scene.symmetry === 'vertical';
  scene.latticeBands.forEach((band, index) => { ctx.save(); ctx.globalAlpha = 0.14; ctx.strokeStyle = scene.palette[index % 2]; ctx.lineWidth = 3; for (let p = 0; p < Math.max(band.width, band.height); p += 32) { if (band.width > band.height) { ctx.beginPath(); ctx.arc(band.x + p, band.y + band.height / 2, 12, 0, Math.PI); ctx.stroke(); } else { ctx.beginPath(); ctx.arc(band.x + band.width / 2, band.y + p, 12, 0, Math.PI); ctx.stroke(); } } ctx.restore(); });

  drawBirds(ctx, scene.palette[1], PAPER);
  ctx.save(); ctx.translate(960, 0); if (mirror) ctx.scale(1, 1); ctx.translate(-960, 0);
  scene.primaryForms.filter((form) => form.id !== 'hero-0').forEach((form) => drawForm(ctx, form, PAPER));
  ctx.restore();

  const hero = scene.primaryForms[0];
  if (hero) {
    const halo = 1 + Math.sin(time * 0.4) * 0.006;
    drawForm(ctx, { ...hero, scale: hero.scale * halo }, PAPER);
  }

  scene.secondaryForms.forEach((form) => { if (form.type === 'tree') { ctx.save(); ctx.translate(form.x, form.y); ctx.fillStyle = scene.palette[1]; ctx.beginPath(); ctx.arc(0, -48, 40, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(-12, -56, 7, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(16, -40, 6, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = DEEP_RED; ctx.fillRect(-6, -10, 12, 72); ctx.restore(); } else if (form.type === 'boat') { ctx.save(); ctx.translate(form.x, form.y); ctx.scale(form.scale, form.scale); ctx.fillStyle = scene.palette[0]; ctx.beginPath(); ctx.moveTo(-90, 0); ctx.quadraticCurveTo(0, 46, 90, 0); ctx.lineTo(60, 35); ctx.lineTo(-60, 35); ctx.closePath(); ctx.fill(); ctx.fillRect(-6, -100, 12, 100); ctx.beginPath(); ctx.moveTo(8, -94); ctx.lineTo(72, -22); ctx.lineTo(8, -22); ctx.closePath(); ctx.fill(); ctx.restore(); } });
  drawPerforations(ctx, scene);
  scene.figures.forEach((figure) => drawFigure(ctx, figure, scene.palette));
  drawFrame(ctx, scene);
  ctx.restore();
}
