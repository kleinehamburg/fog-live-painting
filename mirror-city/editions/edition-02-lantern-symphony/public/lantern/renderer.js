import { samplePath } from './planner.js';

const ink = '#291b19';

function drawLanternPost(ctx, post, color) {
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(post.x, post.y);
  ctx.lineTo(post.x, post.y - post.height);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(post.x - 18, post.y - post.height + 8);
  ctx.lineTo(post.x + 18, post.y - post.height + 8);
  ctx.lineTo(post.x + 13, post.y - post.height + 42);
  ctx.lineTo(post.x - 13, post.y - post.height + 42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawPavilion(ctx, building, palette) {
  const { x, y, width, height, color, roof } = building;
  const wallColor = palette[4] || '#efd7a5';
  ctx.save();
  ctx.fillStyle = wallColor;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 5;
  ctx.fillRect(x, y + height * 0.38, width, height * 0.62);
  ctx.strokeRect(x, y + height * 0.38, width, height * 0.62);
  ctx.fillStyle = color;
  for (let index = 0; index < 4; index += 1) {
    ctx.fillRect(x + 14 + index * ((width - 28) / 4), y + height * 0.45, 7, height * 0.55);
  }
  ctx.fillStyle = '#162e31';
  ctx.beginPath();
  ctx.moveTo(x - 22, y + height * 0.38);
  ctx.quadraticCurveTo(x + width * 0.18, y + height * (roof === 'tiered' ? 0.04 : 0.12), x + width / 2, y + height * 0.24);
  ctx.quadraticCurveTo(x + width * 0.82, y + height * 0.04, x + width + 24, y + height * 0.38);
  ctx.quadraticCurveTo(x + width * 0.78, y + height * 0.3, x + width / 2, y + height * 0.34);
  ctx.quadraticCurveTo(x + width * 0.2, y + height * 0.3, x - 22, y + height * 0.38);
  ctx.fill();
  ctx.stroke();
  if (roof === 'tiered') {
    ctx.fillStyle = '#b73928';
    ctx.fillRect(x + width * 0.34, y - 4, width * 0.32, height * 0.22);
    ctx.strokeRect(x + width * 0.34, y - 4, width * 0.32, height * 0.22);
  }
  ctx.restore();
}

function drawBridge(ctx, bridge, palette) {
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.fillStyle = palette[4] || '#e7c98d';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(bridge.x - bridge.width / 2, bridge.y + bridge.height);
  ctx.quadraticCurveTo(bridge.x, bridge.y - bridge.height, bridge.x + bridge.width / 2, bridge.y + bridge.height);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = palette[0];
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(bridge.x - bridge.width * 0.43, bridge.y + bridge.height - 4);
  ctx.quadraticCurveTo(bridge.x, bridge.y - bridge.height + 16, bridge.x + bridge.width * 0.43, bridge.y + bridge.height - 4);
  ctx.stroke();
  ctx.restore();
}

function drawCrowd(ctx, scene, time) {
  const count = Math.floor(34 + scene.crowdDensity * 44);
  ctx.save();
  for (let index = 0; index < count; index += 1) {
    const point = samplePath(scene.procession.path, index / count + Math.sin(time * 0.04 + index) * 0.004);
    const size = 8 + (index % 5);
    ctx.globalAlpha = 0.78;
    ctx.fillStyle = scene.palette[index % 4];
    ctx.beginPath();
    ctx.arc(point.x, point.y - 20, size * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(point.x, point.y - 15);
    ctx.lineTo(point.x, point.y + 10);
    ctx.stroke();
    ctx.fillStyle = index % 3 === 0 ? scene.palette[1] : '#d9b775';
    ctx.fillRect(point.x + 8, point.y - 44, 11, 20);
    ctx.strokeRect(point.x + 8, point.y - 44, 11, 20);
  }
  ctx.restore();
}

function drawFish(ctx, fish, time, intro) {
  const point = samplePath(fish.path, fish.offset + time * fish.speed);
  const directionAngle = fish.path[1].direction < 0 ? Math.PI : 0;
  const bob = Math.sin(time * 0.9 + fish.lane) * 7;
  const tail = Math.sin(time * 2.1 + fish.lane) * 0.22;
  ctx.save();
  ctx.translate(point.x, point.y + bob);
  ctx.rotate(directionAngle + point.angle * 0.28 + fish.angle * Math.PI / 180);
  ctx.globalAlpha = 0.18 + intro * 0.82;

  ctx.shadowColor = fish.accent;
  ctx.shadowBlur = fish.glow;
  ctx.fillStyle = `${fish.color}dd`;
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(3, fish.size * 0.035);
  ctx.beginPath();
  ctx.moveTo(-fish.size * 0.6, 0);
  ctx.bezierCurveTo(-fish.size * 0.28, -fish.size * 0.52, fish.size * 0.32, -fish.size * 0.44, fish.size * 0.72, 0);
  ctx.bezierCurveTo(fish.size * 0.32, fish.size * 0.44, -fish.size * 0.28, fish.size * 0.52, -fish.size * 0.6, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.stroke();

  ctx.fillStyle = fish.accent;
  ctx.beginPath();
  ctx.moveTo(-fish.size * 0.54, 0);
  ctx.lineTo(-fish.size * 0.96, -fish.size * 0.32 + tail * fish.size);
  ctx.lineTo(-fish.size * 0.9, 0);
  ctx.lineTo(-fish.size * 0.96, fish.size * 0.32 + tail * fish.size);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  for (let fin = 0; fin < fish.fins; fin += 1) {
    const x = -fish.size * 0.15 + fin * fish.size * 0.14;
    ctx.beginPath();
    ctx.moveTo(x, -fish.size * 0.25);
    ctx.quadraticCurveTo(x + fish.size * 0.12, -fish.size * (0.52 + fin * 0.03), x + fish.size * 0.24, -fish.size * 0.22);
    ctx.stroke();
  }

  ctx.strokeStyle = '#6d321f';
  ctx.lineWidth = 2;
  for (let rib = 1; rib <= 5; rib += 1) {
    const x = -fish.size * 0.38 + rib * fish.size * 0.18;
    ctx.beginPath();
    ctx.moveTo(x, -fish.size * 0.39);
    ctx.quadraticCurveTo(x + fish.size * 0.06, 0, x, fish.size * 0.39);
    ctx.stroke();
  }

  ctx.fillStyle = '#f6d58b';
  for (let row = 0; row < fish.scales; row += 1) {
    for (let column = 0; column < 5; column += 1) {
      const x = -fish.size * 0.24 + column * fish.size * 0.16;
      const y = -fish.size * 0.22 + row * fish.size * 0.1;
      ctx.beginPath();
      ctx.arc(x, y, fish.size * 0.045, Math.PI, 0);
      ctx.stroke();
    }
  }

  ctx.fillStyle = '#fff6d8';
  ctx.beginPath();
  ctx.arc(fish.size * 0.4, -fish.size * 0.1, fish.size * 0.085, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.arc(fish.size * 0.42, -fish.size * 0.1, fish.size * 0.035, 0, Math.PI * 2);
  ctx.fill();

  if (fish.tassel) {
    ctx.strokeStyle = fish.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-fish.size * 0.58, fish.size * 0.22);
    ctx.quadraticCurveTo(-fish.size * 0.64, fish.size * 0.72, -fish.size * 0.58, fish.size * 0.92);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBorder(ctx) {
  ctx.save();
  ctx.strokeStyle = '#8d2e23';
  ctx.lineWidth = 5;
  ctx.strokeRect(25, 25, 1870, 1030);
  ctx.lineWidth = 2;
  ctx.strokeRect(39, 39, 1842, 1002);
  for (let index = 0; index < 18; index += 1) {
    const x = 58 + index * 104;
    ctx.fillStyle = index % 2 ? '#c78c33' : '#2f6f61';
    ctx.beginPath();
    ctx.arc(x, 32, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, 1048, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawFishLanternScene(ctx, scene, frame = {}) {
  const time = frame.time || 0;
  const intro = frame.intro ?? 1;
  ctx.clearRect(0, 0, 1920, 1080);
  const sky = ctx.createLinearGradient(0, 0, 0, 1080);
  sky.addColorStop(0, '#f2dca9');
  sky.addColorStop(0.56, '#e7bd77');
  sky.addColorStop(1, '#b85b3f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1920, 1080);

  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#9d3628';
  for (const mark of scene.decorativeMarks) {
    ctx.save();
    ctx.translate(mark.x, mark.y);
    ctx.rotate(mark.rotation * Math.PI / 180);
    ctx.beginPath();
    if (mark.type === 'wave') ctx.arc(0, 0, 32, Math.PI * 0.1, Math.PI * 0.9);
    else if (mark.type === 'flower') ctx.arc(0, 0, 14, 0, Math.PI * 2);
    else ctx.rect(-20, -8, 40, 16);
    ctx.strokeStyle = '#7e2a21';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  scene.pavilions.forEach((building) => drawPavilion(ctx, building, scene.palette));

  ctx.save();
  ctx.fillStyle = '#1d5e62';
  ctx.beginPath();
  ctx.moveTo(-50, 740);
  for (const point of scene.river) ctx.lineTo(point.x, point.y);
  ctx.lineTo(1970, 1120);
  ctx.lineTo(-50, 1120);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 0.28;
  ctx.strokeStyle = '#f0cc82';
  ctx.lineWidth = 5;
  for (let line = 0; line < 7; line += 1) {
    ctx.beginPath();
    for (let x = -60; x <= 1980; x += 35) {
      const y = 785 + line * 42 + Math.sin(x * 0.012 + time * 0.8 + line) * 8;
      if (x === -60) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  scene.bridges.forEach((bridge) => drawBridge(ctx, bridge, scene.palette));
  scene.lanternPosts.forEach((post, index) => drawLanternPost(ctx, post, scene.palette[index % 3]));

  scene.boats.forEach((boat, index) => {
    ctx.save();
    ctx.translate(boat.x, boat.y + Math.sin(time * 0.5 + index) * 5);
    ctx.scale(boat.direction, 1);
    ctx.fillStyle = '#4c2e24';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-boat.width / 2, 0);
    ctx.quadraticCurveTo(0, 28, boat.width / 2, 0);
    ctx.lineTo(boat.width * 0.34, 22);
    ctx.lineTo(-boat.width * 0.34, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });

  drawCrowd(ctx, scene, time);
  scene.fish.forEach((fish) => drawFish(ctx, fish, time, intro));
  drawBorder(ctx);
}
