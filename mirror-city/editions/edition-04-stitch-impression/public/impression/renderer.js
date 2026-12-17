const PAPER = '#f3e7d0';

function softBlob(ctx, x, y, rx, ry, color, alpha) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry));
  gradient.addColorStop(0, color); gradient.addColorStop(0.58, color); gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = gradient; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}

function drawDab(ctx, stroke, time) {
  const drift = stroke.layer === 'light' ? Math.sin(time * 0.5 + stroke.x * 0.012) * 1.8 : Math.sin(time * 0.17 + stroke.y * 0.01) * 0.45;
  ctx.save(); ctx.translate(stroke.x + drift, stroke.y); ctx.rotate(stroke.angle * Math.PI / 180); ctx.globalAlpha = stroke.alpha; ctx.fillStyle = stroke.color;
  if (stroke.kind === 'wash') { ctx.filter = 'blur(5px)'; ctx.beginPath(); ctx.ellipse(0, 0, stroke.length * 0.62, stroke.width * 0.72, 0, 0, Math.PI * 2); ctx.fill(); }
  else if (stroke.kind === 'dash') { ctx.beginPath(); ctx.roundRect(-stroke.length / 2, -stroke.width / 2, stroke.length, stroke.width * 0.62, stroke.width * 0.32); ctx.fill(); }
  else if (stroke.kind === 'impasto') { ctx.beginPath(); ctx.ellipse(0, 0, stroke.length * 0.44, stroke.width * 0.58, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = stroke.alpha * 0.35; ctx.fillStyle = '#fff9ea'; ctx.beginPath(); ctx.ellipse(-stroke.length * 0.08, -stroke.width * 0.13, stroke.length * 0.22, stroke.width * 0.18, 0, 0, Math.PI * 2); ctx.fill(); }
  else { ctx.beginPath(); ctx.roundRect(-stroke.length / 2, -stroke.width / 2, stroke.length, stroke.width, Math.min(stroke.length, stroke.width) * 0.42); ctx.fill(); }
  ctx.restore();
}

function drawSoftScene(ctx, impression) {
  impression.horizons.forEach((band, index) => {
    ctx.save(); ctx.globalAlpha = 0.26 + index * 0.05; ctx.fillStyle = band.color; ctx.filter = `blur(${8 + band.softness * 14}px)`;
    ctx.beginPath(); ctx.ellipse(band.x + band.width / 2, band.y + band.height / 2, band.width / 2, band.height / 2, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  });
  impression.reflections.forEach((reflection) => {
    const palette = reflection.colors;
    for (let index = 0; index < 14; index += 1) {
      const ratio = index / 13;
      const width = reflection.width * (0.3 + ((index * 37) % 10) / 13);
      ctx.save(); ctx.globalAlpha = 0.22 + reflection.brokenness * 0.38; ctx.fillStyle = palette[index % palette.length]; ctx.beginPath(); ctx.ellipse(reflection.x + reflection.width * (0.25 + 0.5 * ((index * 17) % 9) / 9), reflection.y + ratio * reflection.height, width * 0.36, 3 + (index % 4), 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
  });
  impression.forms.forEach((form, index) => {
    const rx = form.width * 0.58, ry = form.height * (form.type === 'trees' ? 0.78 : 0.46);
    softBlob(ctx, form.x, form.y, rx, ry, form.color, 0.18 + form.softness * 0.16);
    for (let k = 0; k < 7; k += 1) softBlob(ctx, form.x + ((k * 47) % form.width) - form.width / 2, form.y - form.height * 0.32 + ((k * 29) % form.height), rx * 0.25, ry * 0.28, impression.palette[(k + index) % 5], 0.22);
  });
}

export function drawImpression(ctx, impression, frame = {}) {
  const time = frame.time || 0, intro = frame.intro ?? 1;
  ctx.clearRect(0, 0, 1920, 1080);
  const base = ctx.createLinearGradient(0, 0, 0, 1080);
  base.addColorStop(0, impression.light === 'dusk' ? '#e9cda8' : '#d9e1dc');
  base.addColorStop(0.5, impression.palette[0]);
  base.addColorStop(1, impression.palette[2]);
  ctx.fillStyle = base; ctx.fillRect(0, 0, 1920, 1080);
  ctx.save(); ctx.globalAlpha = intro;
  impression.atmosphere.forEach((cloud) => softBlob(ctx, cloud.x, cloud.y, cloud.radius, cloud.radius * 0.44, cloud.color, cloud.alpha));
  impression.skyBands.forEach((band, index) => { ctx.save(); ctx.globalAlpha = band.alpha; ctx.fillStyle = band.color; ctx.filter = `blur(${10 + impression.softness * 12}px)`; ctx.beginPath(); ctx.ellipse(960, band.y + band.height / 2, 1150, band.height * 0.62, Math.sin(index) * 0.025, 0, Math.PI * 2); ctx.fill(); ctx.restore(); });
  impression.waterBands.forEach((band, index) => { ctx.save(); ctx.globalAlpha = band.alpha * (0.65 + impression.reflection * 0.45); ctx.fillStyle = band.color; ctx.filter = `blur(${7 + impression.softness * 8}px)`; ctx.beginPath(); ctx.ellipse(960, band.y + band.height / 2, 1120, band.height * 0.58, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); });
  drawSoftScene(ctx, impression);
  // Broken brushwork is the final optical surface, not a decoration over hard objects.
  impression.strokes.forEach((stroke) => drawDab(ctx, stroke, time));
  ctx.restore();
  ctx.save(); ctx.globalAlpha = 0.46; ctx.fillStyle = '#4b473f'; ctx.font = '12px Arial'; ctx.fillText(`${impression.light.toUpperCase()} LIGHT · ${impression.strokes.length} BRUSH MARKS`, 62, 1038); ctx.textAlign = 'right'; ctx.fillText(impression.sceneKey.replaceAll('-', ' ').toUpperCase(), 1858, 1038); ctx.restore();
}
