import { createRng, hashString } from '../../../../shared/deterministic.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const TAU = Math.PI * 2;
const COLS = 32;
const ROWS = 12;
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (value) => { const t = clamp(value); return t * t * (3 - 2 * t); };
const fieldCache = new WeakMap();

export function buildWobbleField(scene = {}) {
  const seed = Number(scene.seed) >>> 0;
  const rng = createRng(hashString(`gaudi-wobble:${seed}`));
  const palette = Array.isArray(scene.palette) && scene.palette.length >= 6
    ? scene.palette
    : ['#176b87', '#e2a437', '#c9572d', '#f3e6c9', '#3f8b72', '#7c4b9a'];
  const colors = [...palette, '#d94f5c', '#1f334a'];
  const cellW = WIDTH / COLS;
  const cellH = HEIGHT / ROWS;
  const cells = [];
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const index = row * COLS + col;
      cells.push({
        index,
        col,
        row,
        x: col * cellW,
        y: row * cellH,
        w: cellW,
        h: cellH,
        phase: rng.next() * TAU,
        delay: rng.next() * 0.36,
        spin: (rng.chance(0.5) ? 1 : -1) * (0.45 + rng.next() * 0.95),
        driftX: (rng.next() - 0.5) * 460,
        driftY: 170 + rng.next() * 340
      });
    }
  }
  const shardCount = Number.isInteger(scene.shardCount) ? clamp(scene.shardCount * 2, 36, 64) : 52;
  const shards = Array.from({ length: shardCount }, (_, index) => ({
    id: `wobble-shard-${index}`,
    x: 80 + rng.next() * (WIDTH - 160),
    y: 100 + rng.next() * (HEIGHT - 200),
    size: 12 + rng.next() * 24,
    rotation: rng.next() * TAU,
    speed: 0.45 + rng.next() * 0.9,
    spin: (rng.chance(0.5) ? 1 : -1) * (1.2 + rng.next() * 2.2),
    delay: rng.next() * 0.34,
    phase: rng.next() * TAU,
    color: colors[(index + seed) % colors.length]
  }));
  return { seed, width: WIDTH, height: HEIGHT, cols: COLS, rows: ROWS, cells, shards };
}

function getField(scene) {
  let field = fieldCache.get(scene);
  if (!field) {
    field = buildWobbleField(scene);
    fieldCache.set(scene, field);
  }
  return field;
}

export function sampleGaudiWobble(seed, progress, { reducedMotion = false } = {}) {
  const p = clamp(progress);
  const bend = reducedMotion ? 0 : smooth(clamp(p / 0.58));
  const twist = reducedMotion ? 0 : smooth(clamp((p - 0.12) / 0.56));
  const unravel = smooth(clamp((p - 0.6) / 0.3));
  const fadeStart = reducedMotion ? 0.62 : 0.8;
  const fade = smooth(clamp((p - fadeStart) / (1 - fadeStart)));
  const clearAmount = smooth(clamp((p - (reducedMotion ? 0.78 : 0.89)) / 0.11));
  const phase = p < 0.28 ? 'sway' : p < 0.66 ? 'twist' : p < 0.9 ? 'unravel' : 'clear';
  return { progress: p, phase, bend, twist, unravel, fade, clearAmount, reducedMotion };
}

function drawBackdrop(ctx, scene) {
  const p = scene.palette;
  const bg = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  bg.addColorStop(0, '#f8f0df');
  bg.addColorStop(0.55, '#e7e6d5');
  bg.addColorStop(1, '#9fc6bc');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const glow = ctx.createRadialGradient(960, 460, 40, 960, 520, 900);
  glow.addColorStop(0, 'rgba(255,244,210,0.7)');
  glow.addColorStop(0.55, `rgba(${parseInt(p[1].slice(1, 3), 16)},${parseInt(p[1].slice(3, 5), 16)},${parseInt(p[1].slice(5, 7), 16)},0.09)`);
  glow.addColorStop(1, 'rgba(18,50,58,0.1)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  // Faint organic contour lines.
  ctx.save();
  ctx.strokeStyle = 'rgba(40,75,78,0.09)';
  ctx.lineWidth = 2.4;
  for (let y = 120; y < HEIGHT; y += 110) {
    ctx.beginPath();
    for (let x = 0; x <= WIDTH; x += 80) {
      const yy = y + Math.sin(x * 0.007 + y * 0.011) * 24;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawShard(ctx, shard, x, y, rotation, size, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = shard.color;
  const s = size;
  ctx.beginPath();
  ctx.moveTo(-s, -s * 0.45);
  ctx.lineTo(s * 0.84, -s * 0.78);
  ctx.lineTo(s * 0.64, s * 0.76);
  ctx.lineTo(-s * 0.66, s * 0.58);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,248,229,0.7)';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.restore();
}

export function drawGaudiDissolve(ctx, source, scene, sample, frame = {}) {
  const time = frame.time || 0;
  const field = getField(scene);
  const p = scene.palette;
  drawBackdrop(ctx, scene);

  // Wrought-iron contour lines twist and loosen as the picture warps.
  if (sample.twist > 0.01) {
    ctx.save();
    ctx.globalAlpha = (1 - sample.fade) * 0.5;
    ctx.strokeStyle = p[0];
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    for (let band = 0; band < 4; band += 1) {
      const y = 230 + band * 190;
      ctx.beginPath();
      for (let x = 80; x <= WIDTH - 80; x += 70) {
        const yy = y + Math.sin(x * 0.008 + band * 1.2 + time * 0.7) * (24 + sample.twist * 72) * Math.sin(x * Math.PI / WIDTH);
        if (x === 80) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  if (sample.fade < 0.998) {
    for (const cell of field.cells) {
      const cx = cell.x + cell.w / 2;
      const cy = cell.y + cell.h / 2;
      if (sample.reducedMotion) {
        ctx.save();
        ctx.globalAlpha = 1 - sample.fade;
        ctx.drawImage(source, cell.x, cell.y, cell.w, cell.h, cell.x - 0.5, cell.y - 0.5, cell.w + 1, cell.h + 1);
        ctx.restore();
        continue;
      }
      const waveX = Math.sin(cy * 0.009 + cell.col * 0.27 + cell.phase + time * 1.2) * sample.bend * (24 + cell.row * 2.1);
      const waveY = Math.cos(cx * 0.007 + cell.row * 0.43 + cell.phase - time * 1.0) * sample.bend * 16;
      const twistAngle = Math.sin(cell.col * 0.44 + cell.row * 0.31 + cell.phase + time * 0.7) * sample.twist * 0.24;
      const localStart = 0.43 + cell.delay * 0.4;
      const local = smooth(clamp((sample.progress - localStart) / 0.21));
      const peelX = sample.unravel * local * cell.driftX;
      const peelY = -sample.unravel * local * cell.driftY - Math.sin(local * Math.PI) * 54;
      const scaleX = 1 + Math.sin(cell.phase + time * 0.6) * sample.bend * 0.045;
      const scaleY = 1 - sample.twist * 0.07 + Math.cos(cell.phase + time * 0.5) * sample.bend * 0.025;
      const alpha = (1 - sample.fade) * (1 - local);
      if (alpha <= 0.002) continue;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(cx + waveX + peelX, cy + waveY + peelY);
      ctx.rotate(twistAngle + cell.spin * local * 0.9);
      ctx.scale(scaleX, scaleY);
      ctx.drawImage(source, cell.x, cell.y, cell.w, cell.h, -cell.w / 2 - 0.5, -cell.h / 2 - 0.5, cell.w + 1, cell.h + 1);
      ctx.restore();
    }
  }

  // Trencadís fragments peel away and orbit into the air.
  if (sample.progress > 0.3) {
    for (const shard of field.shards) {
      const local = smooth(clamp((sample.progress - (0.34 + shard.delay)) / 0.56));
      if (local <= 0.002 || local >= 0.998) continue;
      const angle = shard.phase + time * 0.45 + local * shard.spin * 1.7;
      const radius = local * (54 + shard.speed * 240);
      const x = shard.x + Math.cos(angle) * radius;
      const y = shard.y + Math.sin(angle) * radius * 0.72 - local * 86;
      const alpha = Math.sin(local * Math.PI) * 0.86;
      drawShard(ctx, shard, x, y, shard.rotation + local * shard.spin * 1.5, shard.size * (1 + local * 0.16), alpha);
    }
  }

  if (sample.clearAmount > 0.001) {
    ctx.save();
    ctx.fillStyle = `rgba(246,238,220,${sample.clearAmount * 0.9})`;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.restore();
  }
}

export { WIDTH, HEIGHT, COLS, ROWS };
