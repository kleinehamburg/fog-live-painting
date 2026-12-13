const COLORS = { strings: '#8d3038', woodwinds: '#d39a38', brass: '#c5a34f', percussion: '#222525', tutti: '#8b6b2d' };

export function planOrchestralExit(score) {
  const families = ['strings', 'woodwinds', 'brass', 'percussion'];
  const cues = families.map((family, index) => ({
    family,
    start: index * 850,
    duration: 900,
    gain: score.families?.[family]?.gain || 0.5,
    color: COLORS[family]
  }));
  return {
    cues,
    tutti: { family: 'tutti', start: 3400, duration: 1000, gain: Math.min(0.95, cues.reduce((sum, cue) => sum + cue.gain, 0) / 3), color: COLORS.tutti },
    duration: 4800
  };
}

export function drawOrchestralExit(ctx, sourceCanvas, plan, progress, reducedMotion = false) {
  const p = Math.min(1, Math.max(0, progress));
  ctx.clearRect(0, 0, 1920, 1080);
  ctx.fillStyle = '#e9e1cf';
  ctx.fillRect(0, 0, 1920, 1080);
  if (sourceCanvas) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - p * 0.86);
    const collapse = reducedMotion ? 4 : p * 96;
    for (let slice = 0; slice < 24; slice += 1) {
      const y = slice * 45;
      const direction = slice % 2 ? 1 : -1;
      ctx.drawImage(sourceCanvas, 0, y, 1920, 46, direction * collapse * (1 - p), y + collapse * 0.12, 1920, 47);
    }
    ctx.restore();
  }

  ctx.save();
  ctx.globalAlpha = 0.62;
  ctx.strokeStyle = '#625d51';
  ctx.lineWidth = 1;
  for (let line = 0; line < 5; line += 1) {
    ctx.beginPath();
    ctx.moveTo(70, 330 + line * 34);
    ctx.lineTo(1850, 330 + line * 34);
    ctx.stroke();
  }
  ctx.restore();

  if (!reducedMotion) {
    plan.cues.forEach((cue, index) => {
      const elapsed = p * plan.duration - cue.start;
      const local = Math.max(0, Math.min(1, elapsed / cue.duration));
      if (local <= 0) return;
      const startX = 180 + index * 390;
      const startY = 780 - index * 55;
      const targetX = 960;
      const targetY = 420;
      ctx.strokeStyle = cue.color;
      ctx.globalAlpha = 0.25 + local * 0.65;
      ctx.lineWidth = 2 + cue.gain * 4;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.bezierCurveTo(startX + 150, startY - 230, targetX - 180, targetY + 260, targetX, targetY);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(startX, startY, (8 + local * 22) * (1 + cue.gain), 0, Math.PI * 2);
      ctx.stroke();
    });
  }

  const tuttiLocal = Math.max(0, Math.min(1, (p * plan.duration - plan.tutti.start) / plan.tutti.duration));
  if (tuttiLocal > 0) {
    const gradient = ctx.createRadialGradient(960, 470, 0, 960, 470, 120 + tuttiLocal * 520);
    gradient.addColorStop(0, `rgba(139, 107, 45, ${0.28 + tuttiLocal * 0.32})`);
    gradient.addColorStop(1, 'rgba(139, 107, 45, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1920, 1080);
  }

  ctx.fillStyle = `rgba(233, 225, 207, ${Math.max(0, (p - 0.78) / 0.22)})`;
  ctx.fillRect(0, 0, 1920, 1080);
}
