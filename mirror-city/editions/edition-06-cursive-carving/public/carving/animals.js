const TAU = Math.PI * 2;

function animalPath(ctx, pathFn, fill, scene, options = {}) {
  const lw = options.lineWidth ?? 6;
  if (options.shadow !== false) {
    ctx.save();
    ctx.translate(9, 11);
    pathFn(ctx);
    ctx.fillStyle = 'rgba(9,4,2,0.46)';
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  pathFn(ctx);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = '#190c07';
  ctx.lineWidth = lw;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
  if (options.highlight) {
    ctx.save();
    ctx.translate(-2, -3);
    pathFn(ctx);
    ctx.strokeStyle = 'rgba(255,224,162,0.48)';
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  }
}

function animalStroke(ctx, lineFn, fill, scene, width, options = {}) {
  if (options.shadow !== false) {
    ctx.save();
    ctx.translate(8, 10);
    lineFn(ctx);
    ctx.strokeStyle = 'rgba(9,4,2,0.44)';
    ctx.lineWidth = width + 7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  lineFn(ctx);
  ctx.strokeStyle = '#190c07';
  ctx.lineWidth = width + 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.strokeStyle = fill;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.restore();
  if (options.highlight) {
    ctx.save();
    ctx.translate(-2, -3);
    lineFn(ctx);
    ctx.strokeStyle = 'rgba(255,224,162,0.44)';
    ctx.lineWidth = Math.max(2, width * 0.24);
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }
}

function leg(ctx, scene, fill, x0, y0, x1, y1, width = 30, swing = 0) {
  const dx = x1 - x0 + swing;
  animalStroke(ctx, (c) => {
    c.beginPath();
    c.moveTo(x0, y0);
    c.quadraticCurveTo(x0 + dx * 0.35, (y0 + y1) / 2, x0 + dx, y1);
  }, fill, scene, width);
}

function eye(ctx, x, y, scene, r = 5) {
  ctx.fillStyle = '#140a05';
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,236,198,0.8)';
  ctx.beginPath(); ctx.arc(x + r * 0.25, y - r * 0.25, Math.max(1, r * 0.32), 0, TAU); ctx.fill();
}

function drawElephant(ctx, scene, fill, dark, accent, phase, reduced) {
  const stride = reduced ? 0 : Math.sin(phase) * 16;
  const legFill = scene.palette[2];
  leg(ctx, scene, legFill, -88, -102, -98, 0, 34, stride);
  leg(ctx, scene, legFill, -42, -102, -34, 0, 34, -stride);
  leg(ctx, scene, legFill, 52, -102, 60, 0, 34, -stride * 0.8);
  leg(ctx, scene, legFill, 94, -102, 106, 0, 34, stride * 0.8);
  animalStroke(ctx, (c) => { c.beginPath(); c.moveTo(-132, -142); c.quadraticCurveTo(-170, -120, -162, -74); }, dark, scene, 10);
  animalPath(ctx, (c) => { c.beginPath(); c.ellipse(-166, -68, 12, 20, 0.4, 0, TAU); }, dark, scene);
  animalPath(ctx, (c) => { c.beginPath(); c.ellipse(-10, -136, 130, 86, -0.04, 0, TAU); }, fill, scene, { highlight: true, lineWidth: 7 });
  animalPath(ctx, (c) => { c.beginPath(); c.ellipse(106, -150, 68, 68, 0.1, 0, TAU); }, fill, scene, { highlight: true, lineWidth: 7 });
  animalPath(ctx, (c) => { c.beginPath(); c.ellipse(82, -146, 48, 62, -0.18, 0, TAU); }, scene.palette[2], scene, { lineWidth: 6 });
  animalStroke(ctx, (c) => { c.beginPath(); c.moveTo(78, -184); c.quadraticCurveTo(44, -142, 78, -100); }, dark, scene, 7, { shadow: false });
  animalStroke(ctx, (c) => { c.beginPath(); c.moveTo(148, -128); c.quadraticCurveTo(212, -82, 174, -8); }, fill, scene, 26, { highlight: true });
  animalStroke(ctx, (c) => { c.beginPath(); c.moveTo(144, -112); c.quadraticCurveTo(186, -100, 196, -86); }, scene.palette[4], scene, 12);
  eye(ctx, 126, -164, scene, 5.5);
}

function drawGiraffe(ctx, scene, fill, dark, accent, phase, reduced) {
  const stride = reduced ? 0 : Math.sin(phase) * 13;
  const legFill = scene.palette[2];
  leg(ctx, scene, legFill, -66, -160, -78, 0, 15, stride);
  leg(ctx, scene, legFill, -32, -160, -22, 0, 15, -stride);
  leg(ctx, scene, legFill, 34, -160, 42, 0, 15, -stride * 0.8);
  leg(ctx, scene, legFill, 72, -160, 86, 0, 15, stride * 0.8);
  animalStroke(ctx, (c) => { c.beginPath(); c.moveTo(-82, -166); c.quadraticCurveTo(-120, -138, -116, -102); }, dark, scene, 9);
  animalPath(ctx, (c) => { c.beginPath(); c.ellipse(-120, -94, 9, 16, 0.3, 0, TAU); }, dark, scene);
  animalPath(ctx, (c) => { c.beginPath(); c.ellipse(-10, -166, 88, 58, 0, 0, TAU); }, fill, scene, { highlight: true, lineWidth: 6 });
  animalStroke(ctx, (c) => { c.beginPath(); c.moveTo(32, -188); c.quadraticCurveTo(42, -268, 92, -356); }, fill, scene, 35, { highlight: true });
  animalPath(ctx, (c) => { c.beginPath(); c.ellipse(104, -371, 34, 20, 0.22, 0, TAU); }, fill, scene, { lineWidth: 6 });
  animalPath(ctx, (c) => { c.beginPath(); c.ellipse(74, -379, 12, 7, -0.5, 0, TAU); }, scene.palette[2], scene, { lineWidth: 4 });
  animalStroke(ctx, (c) => { c.beginPath(); c.moveTo(92, -388); c.lineTo(88, -414); c.moveTo(112, -388); c.lineTo(118, -414); }, scene.palette[3], scene, 6);
  animalPath(ctx, (c) => { c.beginPath(); c.arc(88, -418, 6, 0, TAU); c.arc(119, -418, 6, 0, TAU); }, dark, scene, { lineWidth: 3 });
  const patches = [[-46, -162, 19, 24], [2, -176, 18, 22], [38, -148, 17, 20], [-10, -132, 15, 19], [46, -226, 13, 18], [56, -264, 12, 17], [66, -300, 11, 16], [78, -332, 10, 14]];
  patches.forEach(([x, y, rx, ry]) => animalPath(ctx, (c) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0.1, 0, TAU); }, scene.palette[2], scene, { shadow: false, lineWidth: 4 }));
  eye(ctx, 118, -370, scene, 4.5);
}

function drawZebra(ctx, scene, fill, dark, accent, phase, reduced) {
  const stride = reduced ? 0 : Math.sin(phase) * 17;
  const legFill = scene.palette[2];
  leg(ctx, scene, legFill, -62, -100, -76, 0, 15, stride);
  leg(ctx, scene, legFill, -24, -100, -12, 0, 15, -stride);
  leg(ctx, scene, legFill, 30, -100, 40, 0, 15, -stride * 0.75);
  leg(ctx, scene, legFill, 68, -100, 84, 0, 15, stride * 0.75);
  animalStroke(ctx, (c) => { c.beginPath(); c.moveTo(-88, -112); c.quadraticCurveTo(-126, -128, -132, -164); }, dark, scene, 9);
  animalPath(ctx, (c) => { c.beginPath(); c.ellipse(-134, -172, 10, 19, 0.3, 0, TAU); }, dark, scene);
  animalPath(ctx, (c) => { c.beginPath(); c.ellipse(0, -106, 104, 56, 0, 0, TAU); }, fill, scene, { highlight: true, lineWidth: 6 });
  ctx.save();
  ctx.beginPath(); ctx.ellipse(0, -106, 102, 54, 0, 0, TAU); ctx.clip();
  for (let i = 0; i < 7; i += 1) {
    const x = -80 + i * 27;
    ctx.strokeStyle = scene.palette[0];
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(x, -166);
    ctx.quadraticCurveTo(x + 18, -106, x - 2, -46);
    ctx.stroke();
  }
  ctx.restore();
  animalStroke(ctx, (c) => { c.beginPath(); c.moveTo(54, -128); c.quadraticCurveTo(76, -176, 102, -210); }, fill, scene, 46, { highlight: true });
  animalStroke(ctx, (c) => { c.beginPath(); c.moveTo(54, -156); c.quadraticCurveTo(78, -195, 94, -222); }, dark, scene, 15);
  animalPath(ctx, (c) => { c.beginPath(); c.ellipse(118, -218, 39, 22, 0.28, 0, TAU); }, fill, scene, { lineWidth: 6 });
  animalPath(ctx, (c) => { c.beginPath(); c.moveTo(138, -255); c.lineTo(154, -274); c.lineTo(150, -242); c.closePath(); }, fill, scene, { lineWidth: 4 });
  animalStroke(ctx, (c) => { c.beginPath(); c.moveTo(58, -164); c.lineTo(84, -222); }, dark, scene, 13);
  for (let i = 0; i < 4; i += 1) {
    ctx.strokeStyle = scene.palette[0];
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(68 + i * 9, -166 - i * 17);
    ctx.lineTo(82 + i * 9, -158 - i * 17);
    ctx.stroke();
  }
  eye(ctx, 132, -223, scene, 4.5);
}

function drawWildebeest(ctx, scene, fill, dark, accent, phase, reduced) {
  const stride = reduced ? 0 : Math.sin(phase) * 19;
  const legFill = scene.palette[2];
  leg(ctx, scene, legFill, -58, -88, -86, 0, 16, stride * 1.1);
  leg(ctx, scene, legFill, -24, -88, -8, 0, 16, -stride);
  leg(ctx, scene, legFill, 30, -88, 48, 0, 16, -stride * 0.8);
  leg(ctx, scene, legFill, 62, -88, 98, 0, 16, stride);
  animalStroke(ctx, (c) => { c.beginPath(); c.moveTo(-88, -102); c.quadraticCurveTo(-130, -104, -140, -146); }, dark, scene, 9);
  animalPath(ctx, (c) => { c.beginPath(); c.ellipse(-144, -154, 10, 18, 0.25, 0, TAU); }, dark, scene);
  animalPath(ctx, (c) => { c.beginPath(); c.ellipse(0, -96, 104, 54, 0, 0, TAU); }, fill, scene, { highlight: true, lineWidth: 6 });
  animalPath(ctx, (c) => { c.beginPath(); c.moveTo(-28, -132); c.quadraticCurveTo(10, -182, 74, -146); c.lineTo(88, -104); c.lineTo(34, -94); c.closePath(); }, fill, scene, { lineWidth: 6 });
  for (let i = 0; i < 6; i += 1) {
    animalStroke(ctx, (c) => { c.beginPath(); c.moveTo(-16 + i * 16, -138 - i * 2); c.lineTo(-4 + i * 16, -164 - i * 2); }, dark, scene, 10, { shadow: false });
  }
  animalStroke(ctx, (c) => { c.beginPath(); c.moveTo(72, -130); c.lineTo(112, -112); }, fill, scene, 38);
  animalPath(ctx, (c) => { c.beginPath(); c.ellipse(126, -112, 42, 24, 0.25, 0, TAU); }, fill, scene, { lineWidth: 6 });
  animalStroke(ctx, (c) => { c.beginPath(); c.moveTo(116, -134); c.quadraticCurveTo(160, -170, 180, -206); }, scene.palette[4], scene, 10);
  animalStroke(ctx, (c) => { c.beginPath(); c.moveTo(134, -136); c.quadraticCurveTo(182, -150, 208, -182); }, scene.palette[4], scene, 10);
  eye(ctx, 140, -118, scene, 4.5);
}

function drawRhino(ctx, scene, fill, dark, accent, phase, reduced) {
  const stride = reduced ? 0 : Math.sin(phase) * 14;
  const legFill = scene.palette[2];
  leg(ctx, scene, legFill, -82, -92, -96, 0, 32, stride);
  leg(ctx, scene, legFill, -38, -92, -28, 0, 32, -stride);
  leg(ctx, scene, legFill, 58, -92, 68, 0, 32, -stride * 0.8);
  leg(ctx, scene, legFill, 100, -92, 114, 0, 32, stride * 0.8);
  animalStroke(ctx, (c) => { c.beginPath(); c.moveTo(-128, -110); c.quadraticCurveTo(-166, -100, -168, -58); }, dark, scene, 10);
  animalPath(ctx, (c) => { c.beginPath(); c.ellipse(-10, -96, 124, 72, 0, 0, TAU); }, fill, scene, { highlight: true, lineWidth: 7 });
  animalPath(ctx, (c) => {
    c.beginPath();
    c.moveTo(68, -128); c.quadraticCurveTo(130, -146, 176, -106);
    c.quadraticCurveTo(204, -78, 184, -42); c.lineTo(106, -38); c.closePath();
  }, fill, scene, { highlight: true, lineWidth: 7 });
  animalPath(ctx, (c) => { c.beginPath(); c.moveTo(136, -126); c.quadraticCurveTo(172, -180, 192, -142); c.lineTo(166, -100); c.closePath(); }, scene.palette[4], scene, { lineWidth: 6 });
  animalPath(ctx, (c) => { c.beginPath(); c.moveTo(104, -132); c.quadraticCurveTo(128, -172, 146, -146); c.lineTo(130, -116); c.closePath(); }, scene.palette[4], scene, { lineWidth: 5 });
  animalStroke(ctx, (c) => { c.beginPath(); c.moveTo(40, -154); c.quadraticCurveTo(20, -98, 48, -42); c.moveTo(-42, -160); c.quadraticCurveTo(-68, -104, -36, -42); }, dark, scene, 7, { shadow: false });
  animalPath(ctx, (c) => { c.beginPath(); c.ellipse(84, -136, 12, 18, -0.3, 0, TAU); }, scene.palette[2], scene, { lineWidth: 4 });
  eye(ctx, 136, -102, scene, 4.5);
}

function drawLion(ctx, scene, fill, dark, accent, phase, reduced) {
  const stride = reduced ? 0 : Math.sin(phase) * 18;
  const legFill = scene.palette[2];
  leg(ctx, scene, legFill, -58, -86, -88, 0, 19, stride * 1.1);
  leg(ctx, scene, legFill, -24, -86, -4, 0, 19, -stride);
  leg(ctx, scene, legFill, 28, -86, 48, 0, 19, -stride * 0.8);
  leg(ctx, scene, legFill, 62, -86, 100, 0, 19, stride);
  animalStroke(ctx, (c) => { c.beginPath(); c.moveTo(-96, -100); c.quadraticCurveTo(-150, -112, -146, -158); }, fill, scene, 10);
  animalPath(ctx, (c) => { c.beginPath(); c.ellipse(-148, -166, 12, 20, 0.4, 0, TAU); }, dark, scene);
  animalPath(ctx, (c) => { c.beginPath(); c.ellipse(-10, -94, 98, 50, 0, 0, TAU); }, fill, scene, { highlight: true, lineWidth: 6 });
  const mane = [];
  for (let i = 0; i < 20; i += 1) {
    const angle = (i / 20) * TAU;
    const radius = i % 2 ? 58 : 76;
    mane.push([94 + Math.cos(angle) * radius, -124 + Math.sin(angle) * radius * 0.9]);
  }
  animalPath(ctx, (c) => { c.beginPath(); mane.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); }, scene.palette[2], scene, { lineWidth: 7, highlight: true });
  animalPath(ctx, (c) => { c.beginPath(); c.arc(94, -124, 35, 0, TAU); }, scene.palette[4], scene, { lineWidth: 5 });
  animalPath(ctx, (c) => { c.beginPath(); c.ellipse(72, -162, 11, 16, -0.5, 0, TAU); c.ellipse(116, -162, 11, 16, 0.5, 0, TAU); }, fill, scene, { lineWidth: 4 });
  animalPath(ctx, (c) => { c.beginPath(); c.ellipse(102, -110, 19, 13, 0, 0, TAU); }, scene.palette[4], scene, { shadow: false, lineWidth: 4 });
  ctx.fillStyle = scene.palette[0]; ctx.beginPath(); ctx.ellipse(106, -114, 7, 5, 0, 0, TAU); ctx.fill();
  eye(ctx, 84, -132, scene, 4);
}

function drawAntelope(ctx, scene, fill, dark, accent, phase, reduced) {
  const stride = reduced ? 0 : Math.sin(phase) * 20;
  const legFill = scene.palette[2];
  leg(ctx, scene, legFill, 50, -125, 118, -62, 12, stride * 0.5);
  leg(ctx, scene, legFill, 66, -118, 142, -112, 12, -stride * 0.4);
  leg(ctx, scene, legFill, -52, -122, -118, -52, 12, -stride * 0.55);
  leg(ctx, scene, legFill, -64, -118, -132, -146, 12, stride * 0.45);
  animalStroke(ctx, (c) => { c.beginPath(); c.moveTo(-82, -138); c.quadraticCurveTo(-114, -152, -122, -182); }, dark, scene, 8);
  animalPath(ctx, (c) => { c.beginPath(); c.ellipse(-124, -190, 8, 15, 0.3, 0, TAU); }, dark, scene);
  animalPath(ctx, (c) => { c.beginPath(); c.ellipse(0, -138, 86, 42, -0.1, 0, TAU); }, fill, scene, { highlight: true, lineWidth: 5 });
  animalStroke(ctx, (c) => { c.beginPath(); c.moveTo(48, -156); c.quadraticCurveTo(76, -190, 98, -218); }, fill, scene, 26);
  animalPath(ctx, (c) => { c.beginPath(); c.ellipse(110, -226, 30, 17, 0.28, 0, TAU); }, fill, scene, { lineWidth: 5 });
  animalStroke(ctx, (c) => { c.beginPath(); c.moveTo(102, -238); c.quadraticCurveTo(84, -276, 92, -322); }, scene.palette[4], scene, 8);
  animalStroke(ctx, (c) => { c.beginPath(); c.moveTo(118, -238); c.quadraticCurveTo(132, -272, 126, -316); }, scene.palette[4], scene, 8);
  animalPath(ctx, (c) => { c.beginPath(); c.ellipse(88, -246, 10, 5, -0.5, 0, TAU); }, scene.palette[2], scene, { lineWidth: 3 });
  eye(ctx, 120, -230, scene, 4);
}

function drawBuffalo(ctx, scene, fill, dark, accent, phase, reduced) {
  const stride = reduced ? 0 : Math.sin(phase) * 15;
  const legFill = scene.palette[2];
  leg(ctx, scene, legFill, -82, -104, -96, 0, 27, stride);
  leg(ctx, scene, legFill, -38, -104, -26, 0, 27, -stride);
  leg(ctx, scene, legFill, 52, -104, 62, 0, 27, -stride * 0.8);
  leg(ctx, scene, legFill, 94, -104, 110, 0, 27, stride * 0.8);
  animalStroke(ctx, (c) => { c.beginPath(); c.moveTo(-126, -116); c.quadraticCurveTo(-164, -110, -166, -66); }, dark, scene, 10);
  animalPath(ctx, (c) => { c.beginPath(); c.ellipse(-10, -112, 124, 72, 0, 0, TAU); }, fill, scene, { highlight: true, lineWidth: 7 });
  animalPath(ctx, (c) => { c.beginPath(); c.moveTo(32, -162); c.quadraticCurveTo(72, -196, 108, -142); c.lineTo(82, -108); c.closePath(); }, fill, scene, { lineWidth: 6 });
  animalPath(ctx, (c) => { c.beginPath(); c.ellipse(120, -126, 50, 34, 0.18, 0, TAU); }, fill, scene, { highlight: true, lineWidth: 6 });
  animalStroke(ctx, (c) => { c.beginPath(); c.moveTo(104, -154); c.quadraticCurveTo(72, -210, 18, -196); }, scene.palette[4], scene, 13);
  animalStroke(ctx, (c) => { c.beginPath(); c.moveTo(136, -154); c.quadraticCurveTo(176, -208, 226, -190); }, scene.palette[4], scene, 13);
  eye(ctx, 142, -134, scene, 4.5);
  animalPath(ctx, (c) => { c.beginPath(); c.ellipse(164, -110, 20, 13, 0.15, 0, TAU); }, scene.palette[2], scene, { shadow: false, lineWidth: 4 });
}

function drawOstrich(ctx, scene, fill, dark, accent, phase, reduced) {
  const stride = reduced ? 0 : Math.sin(phase) * 16;
  const legFill = scene.palette[2];
  animalStroke(ctx, (c) => { c.beginPath(); c.moveTo(-22, -132); c.lineTo(-44 + stride, -8); }, scene.palette[3], scene, 11);
  animalStroke(ctx, (c) => { c.beginPath(); c.moveTo(26, -132); c.lineTo(52 - stride, -34); }, scene.palette[3], scene, 11);
  animalStroke(ctx, (c) => { c.beginPath(); c.moveTo(52 - stride, -34); c.lineTo(66 - stride, -4); c.moveTo(-44 + stride, -8); c.lineTo(-64 + stride, -2); c.moveTo(66 - stride, -4); c.lineTo(88 - stride, -2); }, scene.palette[2], scene, 6);
  for (let i = 0; i < 3; i += 1) animalStroke(ctx, (c) => { c.beginPath(); c.moveTo(-38, -170); c.quadraticCurveTo(-100 - i * 8, -150 - i * 16, -132 - i * 6, -118 - i * 14); }, scene.palette[2], scene, 12);
  animalPath(ctx, (c) => { c.beginPath(); c.ellipse(-10, -174, 74, 56, -0.05, 0, TAU); }, fill, scene, { highlight: true, lineWidth: 6 });
  for (let i = 0; i < 3; i += 1) animalPath(ctx, (c) => { c.beginPath(); c.ellipse(-28 + i * 18, -170 + i * 4, 38, 22, -0.35 + i * 0.25, 0, TAU); }, scene.palette[2], scene, { shadow: false, lineWidth: 4 });
  animalStroke(ctx, (c) => { c.beginPath(); c.moveTo(28, -204); c.quadraticCurveTo(54, -272, 82, -334); }, fill, scene, 18, { highlight: true });
  animalPath(ctx, (c) => { c.beginPath(); c.ellipse(88, -344, 22, 14, 0.25, 0, TAU); }, fill, scene, { lineWidth: 5 });
  animalPath(ctx, (c) => { c.beginPath(); c.moveTo(106, -346); c.lineTo(132, -338); c.lineTo(106, -330); c.closePath(); }, scene.palette[3], scene, { lineWidth: 4 });
  eye(ctx, 94, -348, scene, 3.5);
}

const ANIMALS = {
  elephant: drawElephant,
  giraffe: drawGiraffe,
  zebra: drawZebra,
  wildebeest: drawWildebeest,
  rhino: drawRhino,
  lion: drawLion,
  antelope: drawAntelope,
  buffalo: drawBuffalo,
  ostrich: drawOstrich
};

export function drawHerdAnimal(ctx, animal, scene, sample) {
  const phase = animal.phase + (sample.reducedMotion ? 0 : sample.progress * 46);
  const bob = sample.reducedMotion ? 0 : Math.abs(Math.sin(phase)) * 9;
  const leap = animal.type === 'antelope' && !sample.reducedMotion ? Math.max(0, Math.sin(phase)) * 36 : 0;
  const fills = [scene.palette[3], scene.palette[4], scene.palette[2]];
  const fill = fills[animal.tone % fills.length];
  const dark = scene.palette[1] === fill ? scene.palette[0] : scene.palette[1];
  const accent = scene.palette[5];
  const draw = ANIMALS[animal.type] || drawWildebeest;
  const shadowWidth = animal.type === 'giraffe' || animal.type === 'ostrich' ? 86 : animal.type === 'elephant' || animal.type === 'rhino' || animal.type === 'buffalo' ? 140 : 104;

  ctx.save();
  ctx.translate(animal.x, animal.y - bob - leap);
  ctx.scale(animal.scale, animal.scale);
  ctx.fillStyle = 'rgba(8,4,2,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 10, shadowWidth, 22, 0, 0, TAU);
  ctx.fill();
  draw(ctx, scene, fill, dark, accent, phase, sample.reducedMotion);
  ctx.restore();
}
