const INK = '#241815';
const SCREEN_EDGE = '#4a2019';

function drawTower(ctx, s, color, accent, cut) {
  ctx.fillStyle = color; ctx.strokeStyle = INK; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.roundRect(-58, -220, 116, 420, 4); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-78, -220); ctx.lineTo(0, -310); ctx.lineTo(78, -220); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = cut; ctx.beginPath(); ctx.arc(0, -120, 38, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = color; ctx.lineWidth = 7; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -120); ctx.lineTo(0, -146); ctx.lineTo(20, -132); ctx.stroke();
  ctx.fillStyle = cut; for (let i = 0; i < 4; i += 1) ctx.fillRect(-28, 20 + i * 65, 24, 42);
  ctx.fillStyle = accent; for (let i = 0; i < 6; i += 1) ctx.fillRect(-64, -204 + i * 36, 10, 24);
}
function drawBus(ctx, s, color, accent, cut) {
  ctx.fillStyle = color; ctx.strokeStyle = INK; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.roundRect(-160, -125, 320, 220, 38); ctx.fill(); ctx.stroke();
  ctx.fillStyle = cut; for (let row = 0; row < 2; row += 1) for (let col = 0; col < 5; col += 1) ctx.fillRect(-130 + col * 54, -92 + row * 72, 39, 49);
  ctx.fillStyle = accent; ctx.fillRect(-155, 52, 310, 18);
  for (const wx of [-102, 104]) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(wx, 106, 34, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = cut; ctx.beginPath(); ctx.arc(wx, 106, 13, 0, Math.PI * 2); ctx.fill(); }
}
function drawBridge(ctx, s, color, accent, cut) {
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 15;
  for (const x of [-150, 150]) { ctx.fillRect(x - 22, -170, 44, 300); ctx.beginPath(); ctx.moveTo(x - 46, -170); ctx.lineTo(x, -228); ctx.lineTo(x + 46, -170); ctx.fill(); }
  ctx.beginPath(); ctx.moveTo(-330, 45); ctx.lineTo(330, 45); ctx.stroke();
  ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-150, -145); ctx.quadraticCurveTo(0, 60, 150, -145); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-150, -145); ctx.quadraticCurveTo(0, 15, 150, -145); ctx.stroke();
  ctx.strokeStyle = accent; ctx.lineWidth = 5; for (let x = -280; x <= 280; x += 70) { ctx.beginPath(); ctx.moveTo(x, 45); ctx.lineTo(x, -32); ctx.stroke(); }
  ctx.fillStyle = cut; for (const x of [-150, 150]) { ctx.beginPath(); ctx.arc(x, -130, 12, 0, Math.PI * 2); ctx.fill(); }
}
function drawWheel(ctx, s, color, accent, cut, time) {
  ctx.save(); ctx.rotate(time * 0.05); ctx.strokeStyle = color; ctx.lineWidth = 16; ctx.beginPath(); ctx.arc(0, -40, 190, 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 6; for (let i = 0; i < 12; i += 1) { const a = i * Math.PI / 6; ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(Math.cos(a) * 190, -40 + Math.sin(a) * 190); ctx.stroke(); ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(Math.cos(a) * 205, -40 + Math.sin(a) * 205, 13, 0, Math.PI * 2); ctx.fill(); } ctx.fillStyle = cut; ctx.beginPath(); ctx.arc(0, -40, 28, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(-100, 230); ctx.lineTo(0, 140); ctx.lineTo(100, 230); ctx.closePath(); ctx.fill();
}
function drawTrain(ctx, s, color, accent, cut) {
  ctx.fillStyle = color; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(-220, -60, 230, 145, 10); ctx.fill(); ctx.stroke(); ctx.fillRect(10, -105, 120, 190); ctx.strokeRect(10, -105, 120, 190); ctx.beginPath(); ctx.arc(130, 10, 86, Math.PI, 0); ctx.lineTo(216, 85); ctx.stroke();
  ctx.fillStyle = cut; for (const x of [-180, -118, -56, 34]) ctx.fillRect(x, -28, 38, 42); for (const x of [-130, 0, 100]) { ctx.beginPath(); ctx.arc(x, 95, 29, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = accent; ctx.fillRect(-215, 12, 220, 14);
}
function drawShip(ctx, s, color, accent, cut) {
  ctx.fillStyle = color; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-180, 30); ctx.lineTo(180, 30); ctx.lineTo(125, 125); ctx.lineTo(-125, 125); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillRect(-8, -170, 16, 200); ctx.beginPath(); ctx.moveTo(8, -155); ctx.lineTo(120, -25); ctx.lineTo(8, -25); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(-8, -135); ctx.lineTo(-100, -25); ctx.lineTo(-8, -25); ctx.closePath(); ctx.fill();
  ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(0, -176, 15, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = cut; for (let i = 0; i < 4; i += 1) { ctx.beginPath(); ctx.arc(-90 + i * 60, 70, 10, 0, Math.PI * 2); ctx.fill(); }
}
function drawGuard(ctx, s, color, accent, cut) {
  ctx.fillStyle = color; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(-55, -170, 110, 200, 18); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.roundRect(-68, -255, 136, 100, 28); ctx.fill(); ctx.stroke(); ctx.fillRect(-46, 25, 36, 120); ctx.fillRect(10, 25, 36, 120); ctx.fillStyle = accent; ctx.fillRect(-52, -115, 104, 20); ctx.fillStyle = cut; ctx.beginPath(); ctx.arc(0, -202, 8, 0, Math.PI * 2); ctx.fill();
}
function drawCrowd(ctx, s, color, accent, cut) {
  for (let i = -2; i <= 2; i += 1) { ctx.save(); ctx.translate(i * 78, (i % 2) * 25); ctx.fillStyle = i === 0 ? accent : color; ctx.beginPath(); ctx.arc(0, -155, 27, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.moveTo(-35, -125); ctx.lineTo(35, -125); ctx.lineTo(46, 8); ctx.lineTo(-46, 8); ctx.closePath(); ctx.fill(); ctx.fillStyle = cut; ctx.beginPath(); ctx.arc(0, -158, 7, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
}
function drawTea(ctx, s, color, accent, cut) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(-90, -45, 180, 145, 36); ctx.fill(); ctx.beginPath(); ctx.arc(96, 15, 45, -1.1, 1.1); ctx.lineWidth = 20; ctx.strokeStyle = color; ctx.stroke(); ctx.fillStyle = accent; ctx.beginPath(); ctx.ellipse(0, -46, 88, 26, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = cut; ctx.beginPath(); ctx.arc(0, 14, 27, 0, Math.PI * 2); ctx.fill();
}
function drawProp(ctx, prop, scene) { ctx.save(); ctx.translate(prop.x, prop.y); ctx.scale(prop.scale, prop.scale); ctx.fillStyle = '#2b1b17'; ctx.strokeStyle = '#2b1b17'; ctx.lineWidth = 5; ctx.globalAlpha = 0.55; if (prop.type === 'cloud') { ctx.beginPath(); ctx.arc(-40, 0, 34, Math.PI, 0); ctx.arc(0, -12, 43, Math.PI, 0); ctx.arc(48, 0, 32, Math.PI, 0); ctx.lineTo(80, 22); ctx.lineTo(-72, 22); ctx.closePath(); ctx.fill(); } else if (prop.type === 'wave') { for (let i = 0; i < 4; i += 1) { ctx.beginPath(); ctx.arc(-90 + i * 55, 0, 26, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke(); } } else if (prop.type === 'bird') { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(35, -32, 72, 0); ctx.quadraticCurveTo(36, -14, 0, 14); ctx.quadraticCurveTo(-36, -14, -72, 0); ctx.quadraticCurveTo(-35, -32, 0, 0); ctx.fill(); } else { ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill(); } ctx.restore(); }

function drawPuppet(ctx, puppet, scene, time) {
  const sway = Math.sin(time * 0.55 + puppet.phase) * 1.8;
  ctx.save(); ctx.translate(puppet.x, puppet.y); ctx.rotate((sway + puppet.joints[0].x * 0.0001) * Math.PI / 180); ctx.scale(puppet.flip ? -puppet.scale : puppet.scale, puppet.scale);
  ctx.save(); ctx.translate(32, 38); ctx.globalAlpha = 0.18; ctx.fillStyle = '#000'; const draw = { 'clock-tower': drawTower, bus: drawBus, bridge: drawBridge, wheel: drawWheel, train: drawTrain, ship: drawShip, guard: drawGuard, crowd: drawCrowd, tea: drawTea, signal: drawTower, river: drawCrowd }[puppet.type] || drawCrowd; draw(ctx, scene, '#000', '#000', '#000', time); ctx.restore();
  const fn = { 'clock-tower': drawTower, bus: drawBus, bridge: drawBridge, wheel: drawWheel, train: drawTrain, ship: drawShip, guard: drawGuard, crowd: drawCrowd, tea: drawTea, signal: drawTower, river: drawCrowd }[puppet.type] || drawCrowd;
  fn(ctx, scene, puppet.color, puppet.accent, scene.screen.color, time);
  ctx.fillStyle = scene.palette[2]; for (const joint of puppet.joints.slice(0, 5)) { ctx.beginPath(); ctx.arc((joint.x - puppet.x) / puppet.scale, (joint.y - puppet.y) / puppet.scale, 4, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

const staticLayers = new WeakMap();

function createSurface(width, height) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height);
  const surface = document.createElement('canvas');
  surface.width = width;
  surface.height = height;
  return surface;
}

function getStaticLayers(scene) {
  let layers = staticLayers.get(scene);
  if (layers) return layers;

  const background = createSurface(1920, 1080);
  const bg = background.getContext('2d');
  const glow = bg.createRadialGradient(960, 470, 80, 960, 520, 1150);
  glow.addColorStop(0, '#fff4cf');
  glow.addColorStop(0.48, scene.screen.color);
  glow.addColorStop(1, '#c88d53');
  bg.fillStyle = glow;
  bg.fillRect(0, 0, 1920, 1080);
  bg.save();
  bg.globalAlpha = scene.screen.weave;
  bg.strokeStyle = '#8c6138';
  bg.lineWidth = 1;
  for (let y = 0; y < 1080; y += 4) {
    bg.beginPath();
    bg.moveTo(0, y);
    bg.lineTo(1920, y);
    bg.stroke();
  }
  for (let x = 0; x < 1920; x += 5) {
    bg.beginPath();
    bg.moveTo(x, 0);
    bg.lineTo(x, 1080);
    bg.stroke();
  }
  bg.restore();

  const scenery = createSurface(1920, 1080);
  const sg = scenery.getContext('2d');
  scene.props.forEach((prop) => drawProp(sg, prop, scene));
  scene.rods.forEach((rod) => {
    sg.save();
    sg.strokeStyle = 'rgba(51,28,19,0.7)';
    sg.lineWidth = 7;
    sg.lineCap = 'round';
    sg.beginPath();
    sg.moveTo(rod.x1, rod.y1);
    sg.lineTo(rod.x2, rod.y2);
    sg.stroke();
    sg.strokeStyle = 'rgba(209,151,76,0.45)';
    sg.lineWidth = 2;
    sg.stroke();
    sg.restore();
  });

  layers = { background, scenery };
  staticLayers.set(scene, layers);
  return layers;
}

function drawScreenEdge(ctx) {
  ctx.save();
  ctx.strokeStyle = SCREEN_EDGE;
  ctx.lineWidth = 34;
  ctx.strokeRect(17, 17, 1886, 1046);
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#8e462d';
  ctx.strokeRect(39, 39, 1842, 1002);
  ctx.fillStyle = 'rgba(255,231,166,0.18)';
  ctx.fillRect(48, 24, 1824, 12);
  ctx.restore();
}

export function drawShadowScene(ctx, scene, frame = {}) {
  const time = frame.time || 0;
  const intro = frame.intro ?? 1;
  const layers = getStaticLayers(scene);

  ctx.drawImage(layers.background, 0, 0);
  ctx.save();
  ctx.globalAlpha = intro;
  ctx.drawImage(layers.scenery, 0, 0);
  scene.puppets.forEach((puppet) => drawPuppet(ctx, puppet, scene, time));
  ctx.restore();
  drawScreenEdge(ctx);
}
