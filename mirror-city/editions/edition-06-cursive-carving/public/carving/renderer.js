const WIDTH = 1920;
const HEIGHT = 1080;
const TAU = Math.PI * 2;
const woodCache = new WeakMap();

function createSurface(width, height) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const pickWood = (scene, tone, offset = 0) => scene.palette[2 + ((tone + offset) % 3)];
const woodAccent = (scene, index = 0) => scene.palette[[3, 4, 2, 5][Math.abs(index) % 4]];

function carvePath(ctx, pathFn, fill, scene, bounds = [-100, -100, 200, 200], options = {}) {
  const depth = scene.carvingDepth ?? 0.78;
  const sx = options.shadow === false ? 0 : 6 + depth * 10;
  const sy = options.shadow === false ? 0 : 8 + depth * 12;
  if (options.shadow !== false) {
    ctx.save();
    ctx.translate(sx, sy);
    pathFn(ctx);
    ctx.fillStyle = 'rgba(10,5,2,0.5)';
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  pathFn(ctx);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = '#1a0c07';
  ctx.lineWidth = options.lineWidth ?? 6;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();

  if (options.grain !== false) {
    const [bx, by, bw, bh] = bounds;
    const count = options.grainCount ?? clamp(Math.round(bw / 46) + 2, 3, 12);
    ctx.save();
    pathFn(ctx);
    ctx.clip();
    for (let i = 0; i < count; i += 1) {
      const y = by + (((i * 31 + scene.seed) % Math.max(1, Math.round(bh))) + 0.5);
      ctx.strokeStyle = i % 2 ? 'rgba(28,14,7,0.25)' : 'rgba(255,222,165,0.16)';
      ctx.lineWidth = 1.4 + (i % 3) * 0.7;
      ctx.beginPath();
      ctx.moveTo(bx - 8, y);
      ctx.bezierCurveTo(bx + bw * 0.32, y - 7, bx + bw * 0.68, y + 8, bx + bw + 8, y - 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (options.highlight !== false) {
    ctx.save();
    ctx.translate(-3, -4);
    pathFn(ctx);
    ctx.strokeStyle = 'rgba(252,211,143,0.5)';
    ctx.lineWidth = options.highlightWidth ?? 2.4;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  }
}

function carveStroke(ctx, drawLine, fill, scene, width, options = {}) {
  const depth = scene.carvingDepth ?? 0.78;
  const sx = options.shadow === false ? 0 : 5 + depth * 8;
  const sy = options.shadow === false ? 0 : 7 + depth * 9;
  const join = options.join || 'round';
  if (options.shadow !== false) {
    ctx.save();
    ctx.translate(sx, sy);
    drawLine(ctx);
    ctx.strokeStyle = 'rgba(10,5,2,0.46)';
    ctx.lineWidth = width + 8;
    ctx.lineCap = 'round';
    ctx.lineJoin = join;
    ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  drawLine(ctx);
  ctx.strokeStyle = '#190c07';
  ctx.lineWidth = width + 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = join;
  ctx.stroke();
  ctx.strokeStyle = fill;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.restore();
  if (options.highlight !== false) {
    ctx.save();
    ctx.translate(-2, -3);
    drawLine(ctx);
    ctx.strokeStyle = 'rgba(252,211,143,0.48)';
    ctx.lineWidth = Math.max(2, width * 0.24);
    ctx.lineCap = 'round';
    ctx.lineJoin = join;
    ctx.stroke();
    ctx.restore();
  }
}

function drawBoard(ctx, scene) {
  ctx.fillStyle = scene.palette[0];
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const planks = 8;
  const plankWidth = WIDTH / planks;
  for (let i = 0; i < planks; i += 1) {
    ctx.fillStyle = i % 2 ? 'rgba(255,214,150,0.025)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(i * plankWidth, 0, plankWidth, HEIGHT);
    ctx.strokeStyle = 'rgba(10,5,2,0.46)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(i * plankWidth, 0);
    ctx.lineTo(i * plankWidth, HEIGHT);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(235,177,105,0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(i * plankWidth + 5, 0);
    ctx.lineTo(i * plankWidth + 5, HEIGHT);
    ctx.stroke();
  }

  for (let i = 0; i < 150; i += 1) {
    const y = (i * 73 + scene.seed) % HEIGHT;
    const offset = ((i * 37 + scene.seed) % 90) - 45;
    ctx.beginPath();
    ctx.moveTo(-20, y);
    ctx.bezierCurveTo(WIDTH * 0.28, y + offset, WIDTH * 0.68, y - offset * 0.8, WIDTH + 20, y + offset * 0.25);
    ctx.strokeStyle = i % 4 === 0 ? 'rgba(245,194,122,0.10)' : 'rgba(12,6,3,0.24)';
    ctx.lineWidth = i % 5 === 0 ? 3 : 1.4;
    ctx.stroke();
  }

  for (let k = 0; k < 4; k += 1) {
    const kx = 240 + ((scene.seed + k * 397) % 1440);
    const ky = 170 + ((scene.seed + k * 211) % 740);
    for (let ring = 0; ring < 4; ring += 1) {
      ctx.strokeStyle = ring % 2 ? 'rgba(240,189,119,0.16)' : 'rgba(10,5,2,0.32)';
      ctx.lineWidth = 3 - ring * 0.4;
      ctx.beginPath();
      ctx.ellipse(kx, ky, 52 - ring * 9, 28 - ring * 5, 0.2, 0, TAU);
      ctx.stroke();
    }
  }

  const vignette = ctx.createRadialGradient(960, 520, 240, 960, 540, 1160);
  vignette.addColorStop(0, 'rgba(255,212,144,0.06)');
  vignette.addColorStop(0.68, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(5,3,1,0.45)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

function drawRiverBands(ctx, scene) {
  const bands = 5;
  for (let i = 0; i < bands; i += 1) {
    const y = 878 + i * 38;
    const color = [scene.palette[1], scene.palette[2], scene.palette[1], scene.palette[3], scene.palette[1]][i];
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(74, y + 50);
    for (let x = 74; x <= 1846; x += 44) {
      const wave = Math.sin(x * 0.012 + i * 1.4 + scene.seed) * 14 + Math.sin(x * 0.033 + i) * 5;
      ctx.lineTo(x, y + wave);
    }
    ctx.lineTo(1846, HEIGHT - 74);
    ctx.lineTo(74, HEIGHT - 74);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,10,5,0.6)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,213,145,0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 90; x <= 1830; x += 52) {
      const yy = y + Math.sin(x * 0.012 + i * 1.4 + scene.seed) * 14 + Math.sin(x * 0.033 + i) * 5 - 8;
      if (x === 90) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
    ctx.restore();
  }

  for (let i = 0; i < 22; i += 1) {
    const x = 100 + (i * 83 + scene.seed) % 1720;
    const y = 902 + (i % 4) * 34;
    ctx.strokeStyle = i % 2 ? 'rgba(255,209,139,0.3)' : 'rgba(18,9,5,0.42)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 24, y - 16, x + 54, y);
    ctx.stroke();
  }
}

function drawMountain(ctx, el, scene) {
  carvePath(ctx, (c) => {
    c.beginPath();
    c.moveTo(-300, 40); c.lineTo(-190, -150); c.lineTo(-85, -42); c.lineTo(10, -228);
    c.lineTo(112, -58); c.lineTo(205, -146); c.lineTo(315, 40); c.closePath();
  }, pickWood(scene, el.tone, 0), scene, [-300, -228, 615, 268]);
  carvePath(ctx, (c) => {
    c.beginPath();
    c.moveTo(-226, 54); c.lineTo(-95, -92); c.lineTo(-5, 12); c.lineTo(80, -112);
    c.lineTo(190, 32); c.lineTo(242, 54); c.closePath();
  }, pickWood(scene, el.tone, 1), scene, [-226, -112, 468, 166]);
  carveStroke(ctx, (c) => {
    c.beginPath(); c.moveTo(-160, -90); c.lineTo(-110, -30); c.lineTo(-76, -56);
    c.moveTo(20, -154); c.lineTo(54, -96); c.lineTo(88, -120);
  }, scene.palette[1], scene, 6, { shadow: false, highlight: false });
}

function drawSun(ctx, el, scene) {
  const points = [];
  for (let i = 0; i < 24; i += 1) {
    const angle = (i / 24) * TAU;
    const radius = i % 2 ? 96 : 124;
    points.push([Math.cos(angle) * radius, Math.sin(angle) * radius]);
  }
  carvePath(ctx, (c) => {
    c.beginPath();
    points.forEach(([x, y], index) => (index === 0 ? c.moveTo(x, y) : c.lineTo(x, y)));
    c.closePath();
  }, pickWood(scene, el.tone, 1), scene, [-130, -130, 260, 260]);
  carvePath(ctx, (c) => { c.beginPath(); c.arc(0, 0, 68, 0, TAU); }, scene.palette[4], scene, [-70, -70, 140, 140]);
  carveStroke(ctx, (c) => { c.beginPath(); c.arc(0, 0, 38, 0.4, 4.9); }, scene.palette[2], scene, 7, { shadow: false, highlight: false });
}

function drawCloud(ctx, el, scene) {
  const tone = pickWood(scene, el.tone, 1);
  carvePath(ctx, (c) => { c.beginPath(); c.roundRect(-108, -8, 216, 68, 32); }, tone, scene, [-108, -8, 216, 68]);
  carvePath(ctx, (c) => { c.beginPath(); c.arc(-64, -14, 44, 0, TAU); }, tone, scene, [-108, -58, 88, 88]);
  carvePath(ctx, (c) => { c.beginPath(); c.arc(-4, -34, 56, 0, TAU); }, tone, scene, [-60, -90, 112, 112]);
  carvePath(ctx, (c) => { c.beginPath(); c.arc(62, -12, 45, 0, TAU); }, tone, scene, [17, -57, 90, 90]);
  carveStroke(ctx, (c) => { c.beginPath(); c.arc(-28, -8, 28, 0.2, 4.8); }, scene.palette[2], scene, 8, { shadow: false });
  carveStroke(ctx, (c) => { c.beginPath(); c.arc(34, 0, 22, 0.5, 5.3); }, scene.palette[2], scene, 7, { shadow: false });
}

function drawSkyscraper(ctx, el, scene) {
  const body = pickWood(scene, el.tone, 0);
  carvePath(ctx, (c) => {
    c.beginPath();
    c.roundRect(-48, -190, 96, 390, 6);
    c.rect(-30, -232, 60, 44);
    c.rect(-7, -266, 14, 38);
  }, body, scene, [-50, -266, 104, 456]);
  for (let row = 0; row < 9; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      const x = -35 + col * 19;
      const y = -172 + row * 36;
      ctx.fillStyle = scene.palette[0];
      ctx.fillRect(x, y, 11, 19);
      ctx.fillStyle = 'rgba(255,213,145,0.26)';
      ctx.fillRect(x + 1, y + 1, 9, 3);
    }
  }
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(0, -266); c.lineTo(0, -304); }, scene.palette[4], scene, 5, { shadow: false });
}

function drawPagoda(ctx, el, scene) {
  for (let tier = 0; tier < 4; tier += 1) {
    const baseY = -tier * 62;
    const bodyW = 150 - tier * 25;
    const bodyH = 58;
    const bodyColor = pickWood(scene, el.tone, tier % 2);
    carvePath(ctx, (c) => { c.beginPath(); c.rect(-bodyW / 2, baseY - bodyH, bodyW, bodyH); }, bodyColor, scene, [-bodyW / 2, baseY - bodyH, bodyW, bodyH]);
    ctx.fillStyle = scene.palette[0];
    ctx.fillRect(-bodyW * 0.22, baseY - bodyH + 14, bodyW * 0.44, bodyH - 24);
    ctx.fillStyle = 'rgba(255,215,150,0.3)';
    for (let col = 0; col < 3; col += 1) {
      ctx.fillRect(-bodyW * 0.42 + col * bodyW * 0.34, baseY - bodyH + 6, 5, bodyH - 14);
    }
    const roofY = baseY - bodyH;
    const half = bodyW / 2;
    carvePath(ctx, (c) => {
      c.beginPath();
      c.moveTo(-half - 52, roofY);
      c.quadraticCurveTo(-half - 18, roofY - 12, -half, roofY - 20);
      c.lineTo(-half + 26, roofY - 48);
      c.lineTo(half - 26, roofY - 48);
      c.lineTo(half, roofY - 20);
      c.quadraticCurveTo(half + 18, roofY - 12, half + 52, roofY);
      c.quadraticCurveTo(0, roofY + 12, -half - 52, roofY);
      c.closePath();
    }, scene.palette[tier % 2 ? 3 : 4], scene, [-half - 52, roofY - 48, bodyW + 104, 60]);
    for (let k = -2; k <= 2; k += 1) {
      ctx.strokeStyle = 'rgba(27,13,7,0.42)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(k * bodyW * 0.16, roofY - 42);
      ctx.lineTo(k * bodyW * 0.22, roofY - 4);
      ctx.stroke();
    }
  }
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(0, -298); c.lineTo(0, -344); }, scene.palette[4], scene, 7, { shadow: false });
  carvePath(ctx, (c) => { c.beginPath(); c.arc(0, -350, 10, 0, TAU); }, scene.palette[4], scene, [-14, -364, 28, 28], { grain: false });
}

function drawPalace(ctx, el, scene) {
  carvePath(ctx, (c) => { c.beginPath(); c.rect(-292, -42, 584, 42); }, scene.palette[2], scene, [-292, -42, 584, 42]);
  for (let i = 0; i < 13; i += 1) {
    ctx.fillStyle = scene.palette[0];
    ctx.fillRect(-278 + i * 46, -38, 7, 34);
  }
  carvePath(ctx, (c) => { c.beginPath(); c.rect(-206, -166, 412, 124); }, pickWood(scene, el.tone, 0), scene, [-206, -166, 412, 124]);
  for (let i = 0; i < 8; i += 1) {
    const x = -180 + i * 52;
    ctx.fillStyle = scene.palette[0];
    ctx.fillRect(x - 6, -154, 12, 108);
    ctx.fillStyle = 'rgba(255,214,147,0.26)';
    ctx.fillRect(x - 3, -150, 3, 100);
  }
  ctx.fillStyle = scene.palette[0];
  ctx.fillRect(-48, -130, 96, 88);
  ctx.fillStyle = 'rgba(255,214,147,0.32)';
  ctx.fillRect(-8, -112, 16, 70);

  carvePath(ctx, (c) => {
    c.beginPath();
    c.moveTo(-304, -166);
    c.quadraticCurveTo(-270, -176, -226, -194);
    c.lineTo(-156, -244);
    c.lineTo(156, -244);
    c.lineTo(226, -194);
    c.quadraticCurveTo(270, -176, 304, -166);
    c.quadraticCurveTo(0, -142, -304, -166);
    c.closePath();
  }, pickWood(scene, el.tone, 1), scene, [-304, -244, 608, 102]);
  carvePath(ctx, (c) => {
    c.beginPath();
    c.moveTo(-206, -244);
    c.quadraticCurveTo(-170, -252, -136, -270);
    c.lineTo(-88, -304);
    c.lineTo(88, -304);
    c.lineTo(136, -270);
    c.quadraticCurveTo(170, -252, 206, -244);
    c.quadraticCurveTo(0, -224, -206, -244);
    c.closePath();
  }, scene.palette[4], scene, [-206, -304, 412, 84]);
  carvePath(ctx, (c) => { c.beginPath(); c.arc(-190, -314, 15, 0, TAU); }, scene.palette[4], scene, [-208, -332, 36, 36], { grain: false });
  carvePath(ctx, (c) => { c.beginPath(); c.arc(190, -314, 15, 0, TAU); }, scene.palette[4], scene, [172, -332, 36, 36], { grain: false });
  for (let i = -4; i <= 4; i += 1) {
    ctx.strokeStyle = 'rgba(26,13,7,0.38)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(i * 38, -292);
    ctx.lineTo(i * 53, -240);
    ctx.stroke();
  }
}

function drawGreatWall(ctx, el, scene) {
  const topPoint = (x) => -70 - Math.abs(Math.sin(x * 0.0075 + 0.6)) * 42;
  const wallPath = (c) => {
    c.beginPath();
    for (let x = -345; x <= 345; x += 23) {
      const y = topPoint(x);
      if (x === -345) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.lineTo(345, 56);
    c.lineTo(-345, 56);
    c.closePath();
  };
  carvePath(ctx, wallPath, pickWood(scene, el.tone, 0), scene, [-345, -120, 690, 180]);
  for (let x = -330; x <= 330; x += 34) {
    const y = topPoint(x);
    carvePath(ctx, (c) => { c.beginPath(); c.rect(x, y - 22, 18, 24); }, scene.palette[4], scene, [x, y - 22, 18, 24], { grain: false, lineWidth: 4, highlightWidth: 1.6 });
  }
  ctx.save();
  wallPath(ctx);
  ctx.clip();
  for (let row = 0; row < 3; row += 1) {
    ctx.strokeStyle = 'rgba(27,13,7,0.42)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = -345; x <= 345; x += 22) {
      const y = topPoint(x) + 28 + row * 28;
      if (x === -345) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  [-188, 174].forEach((tx, index) => {
    const ty = topPoint(tx) + 12;
    const towerW = 96;
    carvePath(ctx, (c) => { c.beginPath(); c.rect(tx - towerW / 2, ty - 144, towerW, 168); }, pickWood(scene, el.tone, 1 + index), scene, [tx - towerW / 2, ty - 144, towerW, 168]);
    ctx.fillStyle = scene.palette[0];
    ctx.fillRect(tx - 22, ty - 80, 44, 54);
    ctx.fillRect(tx - 15, ty - 128, 30, 32);
    carvePath(ctx, (c) => {
      c.beginPath();
      c.moveTo(tx - 74, ty - 144);
      c.quadraticCurveTo(tx - 38, ty - 154, tx, ty - 174);
      c.quadraticCurveTo(tx + 38, ty - 154, tx + 74, ty - 144);
      c.lineTo(tx + 52, ty - 200);
      c.lineTo(tx - 52, ty - 200);
      c.closePath();
    }, scene.palette[4], scene, [tx - 74, ty - 200, 148, 56]);
  });
}

function drawTrain(ctx, el, scene) {
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(-310, 22); c.lineTo(310, 22); }, scene.palette[4], scene, 7);
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(-310, 34); c.lineTo(310, 34); }, scene.palette[2], scene, 5);
  for (let x = -280; x <= 280; x += 42) {
    ctx.strokeStyle = scene.palette[2];
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, 14);
    ctx.lineTo(x + 12, 40);
    ctx.stroke();
  }
  carvePath(ctx, (c) => {
    c.beginPath();
    c.moveTo(-286, -8);
    c.lineTo(-286, -130);
    c.quadraticCurveTo(-260, -156, -196, -156);
    c.lineTo(166, -156);
    c.quadraticCurveTo(256, -150, 302, -78);
    c.quadraticCurveTo(326, -28, 286, -4);
    c.closePath();
  }, pickWood(scene, el.tone, 1), scene, [-286, -156, 612, 152]);
  ctx.fillStyle = scene.palette[2];
  ctx.beginPath();
  ctx.moveTo(-282, -34); ctx.lineTo(292, -34); ctx.lineTo(286, -4); ctx.lineTo(-286, -8); ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 7; i += 1) {
    const x = -244 + i * 62;
    ctx.fillStyle = scene.palette[0];
    ctx.beginPath();
    ctx.roundRect(x, -124, 42, 46, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,214,146,0.28)';
    ctx.fillRect(x + 4, -120, 34, 5);
  }
  ctx.fillStyle = scene.palette[0];
  ctx.beginPath(); ctx.moveTo(206, -122); ctx.lineTo(266, -82); ctx.lineTo(218, -64); ctx.closePath(); ctx.fill();
  for (const wx of [-210, -98, 70, 196]) {
    carvePath(ctx, (c) => { c.beginPath(); c.arc(wx, 10, 26, 0, TAU); }, scene.palette[1], scene, [wx - 28, -18, 56, 56], { grain: false });
    carvePath(ctx, (c) => { c.beginPath(); c.arc(wx, 10, 9, 0, TAU); }, scene.palette[4], scene, [wx - 11, -1, 22, 22], { grain: false, lineWidth: 3, shadow: false, highlight: false });
  }
  carvePath(ctx, (c) => { c.beginPath(); c.arc(280, -58, 12, 0, TAU); }, scene.palette[4], scene, [266, -72, 28, 28], { grain: false, lineWidth: 4, shadow: false });
}

function drawBridge(ctx, el, scene) {
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(-350, -20); c.lineTo(350, -20); }, scene.palette[3], scene, 28);
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(-350, -46); c.lineTo(350, -46); }, scene.palette[4], scene, 7, { shadow: false });
  for (const px of [-230, 0, 230]) {
    carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(px, -20); c.lineTo(px, 156); }, scene.palette[2], scene, 26);
  }
  for (const px of [-130, 130]) {
    carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(px, -34); c.lineTo(px, -232); }, scene.palette[3], scene, 16);
    carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(px, -232); c.quadraticCurveTo(px > 0 ? 260 : -260, -100, px > 0 ? 350 : -350, -34); }, scene.palette[4], scene, 6, { shadow: false });
    carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(px, -232); c.quadraticCurveTo(px > 0 ? 55 : -55, -105, 0, -34); }, scene.palette[4], scene, 6, { shadow: false });
  }
}

function drawCrane(ctx, el, scene) {
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(-98, 0); c.lineTo(0, -262); }, scene.palette[2], scene, 20);
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(84, 0); c.lineTo(0, -262); }, scene.palette[2], scene, 20);
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(-76, -70); c.lineTo(68, -142); c.moveTo(-84, -150); c.lineTo(82, -72); }, scene.palette[3], scene, 9);
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(-160, -292); c.lineTo(0, -272); c.lineTo(262, -330); }, scene.palette[3], scene, 22);
  carvePath(ctx, (c) => { c.beginPath(); c.roundRect(-58, -250, 98, 76, 8); }, scene.palette[4], scene, [-58, -250, 98, 76]);
  ctx.fillStyle = scene.palette[0];
  ctx.fillRect(-40, -234, 60, 30);
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(250, -326); c.lineTo(250, -154); }, scene.palette[4], scene, 5, { shadow: false });
  carvePath(ctx, (c) => { c.beginPath(); c.rect(228, -158, 44, 34); }, scene.palette[2], scene, [228, -158, 44, 34]);
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(250, -124); c.quadraticCurveTo(272, -94, 242, -74); }, scene.palette[4], scene, 8, { shadow: false });
}

function drawContainer(ctx, el, scene) {
  carvePath(ctx, (c) => { c.beginPath(); c.roundRect(-150, -98, 300, 188, 10); }, pickWood(scene, el.tone, 0), scene, [-150, -98, 300, 188]);
  for (let i = -6; i <= 6; i += 1) {
    const x = i * 21;
    ctx.fillStyle = 'rgba(22,11,6,0.42)';
    ctx.fillRect(x - 4, -82, 8, 156);
    ctx.fillStyle = 'rgba(255,216,148,0.24)';
    ctx.fillRect(x + 4, -82, 3, 156);
  }
  ctx.fillStyle = scene.palette[0];
  for (const x of [-138, 128]) for (const y of [-90, 70]) ctx.fillRect(x, y, 18, 18);
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(-142, -12); c.lineTo(142, -12); }, woodAccent(scene, el.tone), scene, 9, { shadow: false });
}

function drawShip(ctx, el, scene) {
  carvePath(ctx, (c) => {
    c.beginPath();
    c.moveTo(-276, 0); c.lineTo(-224, 108); c.lineTo(220, 108); c.lineTo(288, 0); c.closePath();
  }, scene.palette[1], scene, [-276, 0, 564, 108]);
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(-224, 78); c.lineTo(232, 78); }, scene.palette[4], scene, 10, { shadow: false });
  carvePath(ctx, (c) => { c.beginPath(); c.roundRect(-148, -110, 158, 110, 8); }, pickWood(scene, el.tone, 2), scene, [-148, -110, 158, 110]);
  for (let r = 0; r < 2; r += 1) for (let ccol = 0; ccol < 3; ccol += 1) {
    ctx.fillStyle = scene.palette[0];
    ctx.fillRect(-126 + ccol * 44, -88 + r * 34, 26, 20);
  }
  for (let r = 0; r < 2; r += 1) for (let ccol = 0; ccol < 3; ccol += 1) {
    carvePath(ctx, (c) => { c.beginPath(); c.roundRect(32 + ccol * 58, -64 - r * 54, 48, 46, 4); }, [scene.palette[3], scene.palette[4], scene.palette[5]][(r + ccol) % 3], scene, [32 + ccol * 58, -64 - r * 54, 48, 46], { grainCount: 3, lineWidth: 4 });
  }
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(-184, -20); c.lineTo(-184, -170); }, scene.palette[3], scene, 10);
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(-178, -166); c.lineTo(-110, -140); c.lineTo(-178, -126); c.closePath(); }, scene.palette[5], scene, 5, { shadow: false });
}

function drawPanda(ctx, el, scene) {
  const light = scene.palette[4], dark = scene.palette[1];
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(60, -140); c.lineTo(152, -318); }, scene.palette[3], scene, 10);
  carvePath(ctx, (c) => { c.beginPath(); c.ellipse(122, -270, 22, 9, -0.7, 0, TAU); c.ellipse(164, -244, 22, 9, -0.2, 0, TAU); c.ellipse(112, -220, 18, 8, -1.1, 0, TAU); }, scene.palette[4], scene, [88, -300, 100, 100], { grainCount: 3, lineWidth: 4 });
  carvePath(ctx, (c) => { c.beginPath(); c.ellipse(0, -96, 102, 92, 0, 0, TAU); }, light, scene, [-104, -190, 208, 190]);
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(-62, -148); c.lineTo(-128, -72); }, dark, scene, 38);
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(62, -146); c.lineTo(124, -92); }, dark, scene, 38);
  carvePath(ctx, (c) => { c.beginPath(); c.ellipse(-64, -22, 46, 30, 0, 0, TAU); }, dark, scene, [-110, -52, 92, 60]);
  carvePath(ctx, (c) => { c.beginPath(); c.ellipse(66, -22, 46, 30, 0, 0, TAU); }, dark, scene, [20, -52, 92, 60]);
  carvePath(ctx, (c) => { c.beginPath(); c.arc(-50, -276, 25, 0, TAU); }, dark, scene, [-76, -302, 52, 52], { grain: false });
  carvePath(ctx, (c) => { c.beginPath(); c.arc(50, -276, 25, 0, TAU); }, dark, scene, [24, -302, 52, 52], { grain: false });
  carvePath(ctx, (c) => { c.beginPath(); c.arc(0, -216, 78, 0, TAU); }, light, scene, [-78, -294, 156, 156]);
  carvePath(ctx, (c) => { c.beginPath(); c.ellipse(-30, -222, 20, 28, -0.55, 0, TAU); }, dark, scene, [-52, -252, 44, 60], { grain: false, lineWidth: 4 });
  carvePath(ctx, (c) => { c.beginPath(); c.ellipse(30, -222, 20, 28, 0.55, 0, TAU); }, dark, scene, [8, -252, 44, 60], { grain: false, lineWidth: 4 });
  ctx.fillStyle = scene.palette[4];
  ctx.beginPath(); ctx.arc(-26, -224, 6, 0, TAU); ctx.arc(26, -224, 6, 0, TAU); ctx.fill();
  ctx.fillStyle = scene.palette[0];
  ctx.beginPath(); ctx.ellipse(0, -196, 12, 8, 0, 0, TAU); ctx.fill();
}

function drawBamboo(ctx, el, scene) {
  const stalks = [[-58, -356, 0.06], [4, -392, 0], [62, -338, -0.06]];
  stalks.forEach(([x, top, lean], index) => {
    carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + lean * 160, top * 0.5, x + lean * 320, top); }, pickWood(scene, el.tone, index % 3), scene, 17);
    for (let y = -68; y > top + 24; y -= 68) {
      const sx = x + lean * (Math.abs(y) * 0.82);
      ctx.strokeStyle = scene.palette[0];
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(sx - 10, y); ctx.lineTo(sx + 10, y); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,218,152,0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(sx - 8, y - 5); ctx.lineTo(sx + 8, y - 5); ctx.stroke();
    }
  });
  const leaves = [[-24, -310, -0.6], [38, -344, 0.5], [-16, -230, -0.8], [72, -272, 0.75], [98, -220, -0.25], [-74, -190, 0.7]];
  leaves.forEach(([x, y, rot], index) => {
    carvePath(ctx, (c) => { c.beginPath(); c.ellipse(x, y, 40, 12, rot, 0, TAU); }, index % 2 ? scene.palette[4] : scene.palette[3], scene, [x - 44, y - 24, 88, 48], { grainCount: 3, lineWidth: 4 });
  });
}

function drawDragon(ctx, el, scene) {
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(-286, 72); c.bezierCurveTo(-220, -78, -112, 86, -24, -22); c.bezierCurveTo(54, -126, 170, 34, 246, -56); }, scene.palette[3], scene, 44);
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(-286, 72); c.bezierCurveTo(-220, -78, -112, 86, -24, -22); c.bezierCurveTo(54, -126, 170, 34, 246, -56); }, scene.palette[4], scene, 12, { shadow: false, highlight: false });
  const scales = [[-232, 12], [-184, -28], [-132, -6], [-78, 24], [-24, -22], [28, -66], [82, -36], [136, 6], [188, -18], [230, -52]];
  scales.forEach(([x, y]) => {
    ctx.strokeStyle = 'rgba(28,14,7,0.64)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x, y, 14, 0.2, Math.PI * 1.4);
    ctx.stroke();
  });
  carvePath(ctx, (c) => {
    c.beginPath();
    c.moveTo(244, -58); c.lineTo(302, -96); c.lineTo(344, -74); c.lineTo(322, -38); c.lineTo(276, -22); c.closePath();
  }, scene.palette[4], scene, [244, -96, 100, 74]);
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(282, -90); c.lineTo(294, -138); c.moveTo(308, -88); c.lineTo(340, -126); }, scene.palette[3], scene, 8);
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(326, -64); c.quadraticCurveTo(362, -78, 382, -104); c.moveTo(322, -46); c.quadraticCurveTo(362, -36, 382, -10); }, scene.palette[4], scene, 6, { shadow: false });
  ctx.fillStyle = scene.palette[0];
  ctx.beginPath(); ctx.arc(300, -76, 6, 0, TAU); ctx.fill();
  ctx.fillStyle = scene.palette[4];
  ctx.beginPath(); ctx.arc(301, -77, 2, 0, TAU); ctx.fill();
  const claws = [[-184, 40, -1], [-28, 42, 1], [86, 32, -1], [204, 28, 1]];
  claws.forEach(([x, y, dir]) => {
    carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + dir * 32, y + 42); }, scene.palette[3], scene, 11);
    for (let k = -1; k <= 1; k += 1) carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(x + dir * 32, y + 42); c.lineTo(x + dir * 46 + k * 13, y + 62 + Math.abs(k) * 4); }, scene.palette[4], scene, 5, { shadow: false });
  });
  carvePath(ctx, (c) => { c.beginPath(); c.arc(365, -132, 26, 0, TAU); }, scene.palette[4], scene, [339, -158, 52, 52], { grain: false });
}

function drawTeaTerrace(ctx, el, scene) {
  for (let i = 0; i < 4; i += 1) {
    const baseY = -i * 58;
    const color = pickWood(scene, el.tone, i % 3);
    carvePath(ctx, (c) => {
      c.beginPath();
      c.moveTo(-292, baseY);
      for (let x = -292; x <= 292; x += 29) {
        c.lineTo(x, baseY - 34 - Math.sin(x * 0.015 + i) * 16);
      }
      c.lineTo(292, baseY + 30);
      c.lineTo(-292, baseY + 30);
      c.closePath();
    }, color, scene, [-292, baseY - 56, 584, 86]);
    for (let x = -250; x <= 250; x += 62) {
      const y = baseY - 10 - Math.sin(x * 0.015 + i) * 16;
      carvePath(ctx, (c) => { c.beginPath(); c.arc(x, y, 12, 0, TAU); }, scene.palette[4], scene, [x - 14, y - 14, 28, 28], { grain: false, lineWidth: 3, shadow: false, highlightWidth: 1.4 });
    }
  }
}

function drawFigure(ctx, el, scene) {
  const robe = pickWood(scene, el.tone, 0);
  const trim = woodAccent(scene, el.tone + el.variant);
  const variant = el.variant % 3;
  if (variant === 2) {
    carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(-20, -88); c.lineTo(-24, 0); c.moveTo(20, -88); c.lineTo(24, 0); }, scene.palette[2], scene, 20);
  }
  carvePath(ctx, (c) => {
    c.beginPath();
    c.moveTo(-36, -112); c.lineTo(36, -112); c.lineTo(48, -4); c.lineTo(-48, -4); c.closePath();
  }, robe, scene, [-48, -112, 96, 112]);
  carvePath(ctx, (c) => { c.beginPath(); c.roundRect(-30, -194, 60, 86, 16); }, pickWood(scene, el.tone, 1), scene, [-30, -194, 60, 86]);
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(-24, -176); c.lineTo(variant === 1 ? -82 : -72, variant === 1 ? -232 : -126); }, scene.palette[3], scene, 16);
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(24, -176); c.lineTo(variant === 0 ? 76 : 70, variant === 0 ? -120 : -166); }, scene.palette[3], scene, 16);
  carvePath(ctx, (c) => { c.beginPath(); c.arc(0, -226, 27, 0, TAU); }, scene.palette[4], scene, [-30, -254, 60, 60], { grain: false });
  ctx.fillStyle = scene.palette[0];
  ctx.beginPath(); ctx.arc(-9, -230, 3, 0, TAU); ctx.arc(9, -230, 3, 0, TAU); ctx.fill();
  if (variant === 0) {
    carvePath(ctx, (c) => { c.beginPath(); c.arc(0, -250, 31, Math.PI, TAU); c.closePath(); }, scene.palette[2], scene, [-31, -280, 62, 40], { grainCount: 3, lineWidth: 4 });
  } else if (variant === 1) {
    carvePath(ctx, (c) => { c.beginPath(); c.moveTo(-36, -248); c.lineTo(0, -284); c.lineTo(36, -248); c.closePath(); }, scene.palette[5], scene, [-36, -284, 72, 36], { grainCount: 3, lineWidth: 4 });
  } else {
    carvePath(ctx, (c) => { c.beginPath(); c.roundRect(-34, -256, 68, 22, 8); }, scene.palette[5], scene, [-34, -256, 68, 22], { grainCount: 3, lineWidth: 4 });
  }
  for (let i = 0; i < 3; i += 1) {
    ctx.strokeStyle = 'rgba(255,214,146,0.34)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-26, -72 + i * 18); ctx.lineTo(26, -72 + i * 18); ctx.stroke();
  }
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = trim;
    ctx.beginPath(); ctx.arc(-12 + i * 8, -190, 4, 0, TAU); ctx.fill();
  }
}

function drawDrum(ctx, el, scene) {
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(-54, -10); c.lineTo(-118, 0); c.moveTo(54, -10); c.lineTo(118, 0); }, scene.palette[2], scene, 20);
  carvePath(ctx, (c) => { c.beginPath(); c.ellipse(0, -108, 84, 98, 0, 0, TAU); }, pickWood(scene, el.tone, 0), scene, [-86, -208, 172, 202]);
  carvePath(ctx, (c) => { c.beginPath(); c.ellipse(0, -198, 78, 24, 0, 0, TAU); }, scene.palette[4], scene, [-80, -222, 160, 50]);
  carvePath(ctx, (c) => { c.beginPath(); c.ellipse(0, -18, 74, 20, 0, 0, TAU); }, scene.palette[2], scene, [-76, -38, 152, 42]);
  for (let i = -3; i <= 3; i += 1) {
    carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(i * 22, -190); c.lineTo(i * 26 + 14, -26); }, scene.palette[4], scene, 5, { shadow: false, highlight: false });
    carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(i * 22, -190); c.lineTo(i * 26 - 14, -26); }, scene.palette[3], scene, 5, { shadow: false, highlight: false });
  }
}

function drawLantern(ctx, el, scene) {
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(-64, -10); c.quadraticCurveTo(-26, -28, 22, -8); c.lineTo(22, 34); }, scene.palette[2], scene, 8);
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(22, 34); c.lineTo(22, 62); }, scene.palette[4], scene, 4, { shadow: false });
  carvePath(ctx, (c) => { c.beginPath(); c.ellipse(22, 98, 43, 40, 0, 0, TAU); }, scene.palette[5], scene, [-22, 56, 90, 86]);
  carvePath(ctx, (c) => { c.beginPath(); c.rect(2, 52, 40, 12); c.rect(2, 132, 40, 12); }, scene.palette[4], scene, [2, 52, 40, 92], { grainCount: 3, lineWidth: 4 });
  for (let i = -1; i <= 1; i += 1) {
    carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(22 + i * 17, 64); c.quadraticCurveTo(22 + i * 28, 98, 22 + i * 17, 132); }, scene.palette[4], scene, 4, { shadow: false, highlight: false });
  }
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(22, 144); c.lineTo(16, 178); c.moveTo(22, 144); c.lineTo(30, 180); }, scene.palette[3], scene, 5, { shadow: false });
}

function drawSolar(ctx, el, scene) {
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -156); }, scene.palette[2], scene, 14);
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(-38, -102); c.lineTo(-138, -170); c.moveTo(38, -102); c.lineTo(138, -170); }, scene.palette[2], scene, 9);
  carvePath(ctx, (c) => {
    c.beginPath();
    c.moveTo(-158, -218); c.lineTo(138, -158); c.lineTo(138, -72); c.lineTo(-158, -132); c.closePath();
  }, scene.palette[2], scene, [-158, -218, 296, 146]);
  for (let i = 0; i < 4; i += 1) {
    carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(-148 + i * 74, -210 + i * 14); c.lineTo(-148 + i * 74, -122 + i * 14); }, scene.palette[4], scene, 4, { shadow: false, highlight: false });
  }
  for (let j = 0; j < 3; j += 1) {
    carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(-150, -196 + j * 31); c.lineTo(132, -140 + j * 31); }, scene.palette[4], scene, 4, { shadow: false, highlight: false });
  }
}

function drawTurbine(ctx, el, scene) {
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -286); }, scene.palette[2], scene, 14);
  carvePath(ctx, (c) => { c.beginPath(); c.roundRect(-18, -306, 38, 28, 9); }, scene.palette[4], scene, [-18, -306, 38, 28], { grainCount: 3, lineWidth: 4 });
  for (let i = 0; i < 3; i += 1) {
    const angle = -Math.PI / 2 + i * (TAU / 3);
    carveStroke(ctx, (c) => {
      c.beginPath();
      c.moveTo(0, -294);
      c.lineTo(Math.cos(angle) * 118, -294 + Math.sin(angle) * 118);
    }, scene.palette[4], scene, 11);
  }
  carvePath(ctx, (c) => { c.beginPath(); c.arc(0, -294, 12, 0, TAU); }, scene.palette[3], scene, [-14, -308, 28, 28], { grain: false, lineWidth: 4 });
}

function drawTree(ctx, el, scene) {
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-16, -110, 4, -214); }, scene.palette[2], scene, 32);
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(0, -170); c.lineTo(-126, -246); c.moveTo(4, -166); c.lineTo(132, -238); }, scene.palette[2], scene, 18);
  const pads = [[-130, -268, 104, 42], [-24, -302, 114, 46], [100, -272, 110, 42]];
  pads.forEach(([x, y, rx, ry], index) => {
    carvePath(ctx, (c) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); }, pickWood(scene, el.tone, index % 3), scene, [x - rx, y - ry, rx * 2, ry * 2]);
  });
  carvePath(ctx, (c) => { c.beginPath(); c.ellipse(0, -286, 220, 28, 0, 0, TAU); }, scene.palette[3], scene, [-220, -314, 440, 56], { grainCount: 10 });
}

function drawBoat(ctx, el, scene) {
  carvePath(ctx, (c) => { c.beginPath(); c.moveTo(-118, 0); c.quadraticCurveTo(-72, 64, 0, 64); c.quadraticCurveTo(74, 64, 118, 0); c.closePath(); }, scene.palette[2], scene, [-118, 0, 236, 64]);
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(0, -6); c.lineTo(0, -168); }, scene.palette[3], scene, 10);
  carvePath(ctx, (c) => { c.beginPath(); c.moveTo(4, -164); c.lineTo(92, -34); c.lineTo(4, -34); c.closePath(); }, scene.palette[4], scene, [4, -164, 88, 130], { grainCount: 5 });
  carvePath(ctx, (c) => { c.beginPath(); c.moveTo(-5, -146); c.lineTo(-72, -36); c.lineTo(-5, -36); c.closePath(); }, scene.palette[3], scene, [-72, -146, 67, 110], { grainCount: 4 });
}

function drawBird(ctx, el, scene) {
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(-68, 6); c.quadraticCurveTo(-30, -36, 0, 0); c.quadraticCurveTo(30, -36, 68, 6); }, scene.palette[3], scene, 11);
  carveStroke(ctx, (c) => { c.beginPath(); c.moveTo(-68, 6); c.quadraticCurveTo(-30, -36, 0, 0); c.quadraticCurveTo(30, -36, 68, 6); }, scene.palette[4], scene, 3, { shadow: false, highlight: false });
}

function drawElement(ctx, el, scene) {
  const draw = {
    mountain: drawMountain, sun: drawSun, cloud: drawCloud, skyscraper: drawSkyscraper, pagoda: drawPagoda,
    palace: drawPalace, 'great-wall': drawGreatWall, train: drawTrain, bridge: drawBridge, crane: drawCrane,
    container: drawContainer, ship: drawShip, panda: drawPanda, bamboo: drawBamboo, dragon: drawDragon,
    'tea-terrace': drawTeaTerrace, figure: drawFigure, drum: drawDrum, lantern: drawLantern, solar: drawSolar,
    turbine: drawTurbine, tree: drawTree, boat: drawBoat, bird: drawBird
  }[el.type] || drawCloud;
  ctx.save();
  ctx.translate(el.x, el.y);
  ctx.rotate((el.rotation || 0) * Math.PI / 180);
  ctx.scale(el.flip ? -el.scale : el.scale, el.scale);
  draw(ctx, el, scene);
  ctx.restore();
}

function patternMark(ctx, pattern, x, y, size, rotation, scene, index) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  const dark = scene.palette[0];
  const mid = scene.palette[[2, 3, 4][index % 3]];
  const light = scene.palette[4];
  const drawPattern = (offsetX, offsetY, fill, line) => {
    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.fillStyle = fill;
    ctx.strokeStyle = line;
    ctx.lineWidth = 2.6;
    if (pattern === 'diamonds') {
      ctx.beginPath(); ctx.moveTo(0, -size); ctx.lineTo(size * 0.72, 0); ctx.lineTo(0, size); ctx.lineTo(-size * 0.72, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (pattern === 'circles') {
      ctx.beginPath(); ctx.arc(0, 0, size * 0.78, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = line; ctx.beginPath(); ctx.arc(0, 0, size * 0.3, 0, TAU); ctx.fill();
    } else if (pattern === 'triangles') {
      ctx.beginPath(); ctx.moveTo(0, -size); ctx.lineTo(size * 0.85, size * 0.7); ctx.lineTo(-size * 0.85, size * 0.7); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, size); ctx.lineTo(size * 0.7, -size * 0.45); ctx.lineTo(-size * 0.7, -size * 0.45); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(-size, -size * 0.5); ctx.lineTo(-size * 0.25, size * 0.5); ctx.lineTo(size * 0.25, -size * 0.5); ctx.lineTo(size, size * 0.5); ctx.stroke();
    }
    ctx.restore();
  };
  drawPattern(3, 4, 'rgba(10,5,2,0.52)', 'rgba(10,5,2,0.52)');
  drawPattern(0, 0, mid, dark);
  ctx.globalAlpha = 0.52;
  drawPattern(-2, -2, 'rgba(255,214,148,0.25)', light);
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawBorder(ctx, scene) {
  ctx.save();
  carveStroke(ctx, (c) => { c.beginPath(); c.rect(48, 48, WIDTH - 96, HEIGHT - 96); }, scene.palette[2], scene, 52, { join: 'miter' });
  carveStroke(ctx, (c) => { c.beginPath(); c.rect(86, 86, WIDTH - 172, HEIGHT - 172); }, scene.palette[1], scene, 10, { join: 'miter', shadow: false });
  carveStroke(ctx, (c) => { c.beginPath(); c.rect(19, 19, WIDTH - 38, HEIGHT - 38); }, scene.palette[4], scene, 6, { join: 'miter', shadow: false });

  const step = 84;
  let index = 0;
  for (let x = 144; x <= WIDTH - 144; x += step) {
    patternMark(ctx, scene.borderPattern, x, 48, 17, 0, scene, index++);
    patternMark(ctx, scene.borderPattern, x, HEIGHT - 48, 17, Math.PI, scene, index++);
  }
  for (let y = 144; y <= HEIGHT - 144; y += step) {
    patternMark(ctx, scene.borderPattern, 48, y, 17, Math.PI / 2, scene, index++);
    patternMark(ctx, scene.borderPattern, WIDTH - 48, y, 17, -Math.PI / 2, scene, index++);
  }
  const corners = [[82, 82], [WIDTH - 82, 82], [WIDTH - 82, HEIGHT - 82], [82, HEIGHT - 82]];
  corners.forEach(([x, y], i) => {
    carvePath(ctx, (c) => { c.beginPath(); c.arc(x, y, 28, 0, TAU); }, scene.palette[3], scene, [x - 30, y - 30, 60, 60], { grainCount: 3, lineWidth: 4 });
    carvePath(ctx, (c) => { c.beginPath(); c.arc(x, y, 11, 0, TAU); }, scene.palette[4], scene, [x - 13, y - 13, 26, 26], { grain: false, lineWidth: 3, shadow: false, highlight: false });
    ctx.strokeStyle = scene.palette[0];
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 20, y); ctx.lineTo(x + 20, y);
    ctx.moveTo(x, y - 20); ctx.lineTo(x, y + 20);
    ctx.stroke();
  });
  ctx.restore();
}

function paintCarvedScene(ctx, scene) {
  drawRiverBands(ctx, scene);
  scene.elements.forEach((element) => drawElement(ctx, element, scene));
  drawBorder(ctx, scene);
}

export function getWoodLayers(scene) {
  let layers = woodCache.get(scene);
  if (layers) return layers;
  const background = createSurface(WIDTH, HEIGHT);
  drawBoard(background.getContext('2d'), scene);
  const foreground = createSurface(WIDTH, HEIGHT);
  paintCarvedScene(foreground.getContext('2d'), scene);
  layers = { background, foreground };
  woodCache.set(scene, layers);
  return layers;
}

export function drawCarving(ctx, scene, frame = {}) {
  const time = frame.time || 0;
  const intro = frame.intro ?? 1;
  const reducedMotion = Boolean(frame.reducedMotion);
  const layers = getWoodLayers(scene);

  ctx.globalAlpha = 1;
  ctx.drawImage(layers.background, 0, 0);

  if (reducedMotion) {
    ctx.save();
    ctx.globalAlpha = intro;
    ctx.drawImage(layers.foreground, 0, 0);
    ctx.restore();
  } else if (intro < 0.999) {
    const edge = -30 + intro * (WIDTH + 60);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, Math.max(0, edge), HEIGHT);
    ctx.clip();
    ctx.drawImage(layers.foreground, 0, 0);
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = 0.25 + Math.sin(clamp(intro, 0, 1) * Math.PI) * 0.55;
    ctx.fillStyle = '#ffe0a8';
    ctx.fillRect(edge - 4, 24, 6, HEIGHT - 48);
    ctx.restore();
  } else {
    ctx.drawImage(layers.foreground, 0, 0);
  }

  if (!reducedMotion) {
    const sheen = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
    const alpha = 0.045 + 0.025 * Math.sin(time * 0.3);
    sheen.addColorStop(0, `rgba(255,224,168,${alpha})`);
    sheen.addColorStop(0.48, 'rgba(255,224,168,0)');
    sheen.addColorStop(1, `rgba(10,5,2,${alpha * 0.55})`);
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    for (let i = 0; i < 7; i += 1) {
      const x = ((scene.seed * 7 + i * 263 + time * (9 + i * 3)) % (WIDTH + 240)) - 120;
      const y = 190 + ((scene.seed + i * 151) % 700) + Math.sin(time * 0.4 + i) * 14;
      ctx.fillStyle = 'rgba(245,210,150,0.28)';
      ctx.beginPath();
      ctx.arc(x, y, 1.5 + (i % 3), 0, TAU);
      ctx.fill();
    }
  }
}

export { WIDTH, HEIGHT };
