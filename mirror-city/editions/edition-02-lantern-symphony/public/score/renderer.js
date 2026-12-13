const paper = '#e9e1cf';
const ink = '#202321';
const measureColor = '#6d6a60';

const noteY = (midi, height) => height - 100 - ((midi - 28) / 72) * (height - 260);
const noteX = (score, bar, beat, width) => 110 + ((bar - 1) * score.beatsPerBar + beat - 1) / (score.bars * score.beatsPerBar) * (width - 220);

function drawStaffGrid(ctx, score, width, height) {
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, width, height);
  for (let staff = 0; staff < 5; staff += 1) {
    const y = 150 + staff * 145;
    ctx.strokeStyle = measureColor;
    ctx.globalAlpha = 0.2;
    ctx.lineWidth = 1;
    for (let line = 0; line < 5; line += 1) {
      ctx.beginPath();
      ctx.moveTo(55, y + line * 12);
      ctx.lineTo(width - 55, y + line * 12);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 0.16;
  for (let bar = 0; bar <= score.bars; bar += 1) {
    const x = 110 + bar / score.bars * (width - 220);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 100);
    ctx.lineTo(x, height - 90);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawBrassCity(ctx, score, width, height) {
  const brass = score.notes.filter((note) => note.family === 'brass');
  brass.forEach((note, index) => {
    const x = noteX(score, note.bar, note.beat, width) - 18;
    const base = height - 145;
    const top = noteY(note.midi, height);
    const buildingWidth = 24 + note.velocity * 32;
    ctx.fillStyle = index % 3 === 0 ? '#c5a34f' : '#d0b66d';
    ctx.globalAlpha = 0.34 + note.velocity * 0.25;
    ctx.fillRect(x, top, buildingWidth, base - top);
    ctx.globalAlpha = 0.75;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.3;
    ctx.strokeRect(x, top, buildingWidth, base - top);
    for (let floor = top + 14; floor < base; floor += 22) {
      ctx.globalAlpha = 0.2;
      ctx.beginPath();
      ctx.moveTo(x + 4, floor);
      ctx.lineTo(x + buildingWidth - 4, floor);
      ctx.stroke();
    }
  });
}

function drawStrings(ctx, score, width, height) {
  const strings = score.notes.filter((note) => note.family === 'strings').sort((a, b) => a.bar - b.bar || a.beat - b.beat);
  ctx.save();
  ctx.strokeStyle = score.families.strings.color;
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  strings.forEach((note, index) => {
    const x = noteX(score, note.bar, note.beat, width);
    const y = noteY(note.midi, height);
    if (index === 0) ctx.moveTo(x, y);
    else {
      const previous = strings[index - 1];
      const px = noteX(score, previous.bar, previous.beat, width);
      ctx.bezierCurveTo((px + x) / 2, noteY(previous.midi, height), (px + x) / 2, y, x, y);
    }
  });
  ctx.stroke();
  ctx.restore();
}

function drawWoodwinds(ctx, score, width, height, time) {
  const woodwinds = score.notes.filter((note) => note.family === 'woodwinds');
  woodwinds.forEach((note, index) => {
    const x = noteX(score, note.bar, note.beat, width);
    const y = noteY(note.midi, height) + Math.sin(time * 1.4 + index) * 4;
    ctx.strokeStyle = score.families.woodwinds.color;
    ctx.fillStyle = score.families.woodwinds.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 14, y + 5);
    ctx.lineTo(x, y);
    ctx.lineTo(x - 5, y + 13);
    ctx.stroke();
    ctx.globalAlpha = 0.52 + note.velocity * 0.3;
    ctx.beginPath();
    ctx.arc(x, y, 4.5 + note.velocity * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  });
}

function drawPercussion(ctx, score, width, height, time) {
  const percussion = score.notes.filter((note) => note.family === 'percussion');
  percussion.forEach((note, index) => {
    const x = noteX(score, note.bar, note.beat, width);
    const y = height - 120 + Math.sin(index) * 28;
    const pulse = 0.65 + 0.35 * Math.sin(time * 2 + index);
    ctx.strokeStyle = score.families.percussion.color;
    ctx.globalAlpha = 0.25 + note.velocity * 0.34;
    ctx.lineWidth = 2;
    for (let ring = 1; ring <= 3; ring += 1) {
      ctx.beginPath();
      ctx.arc(x, y, 8 * ring * pulse, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  });
}

export function drawScoreCity(ctx, score, frame = {}) {
  const width = 1920;
  const height = 1080;
  const time = frame.time || 0;
  const intro = frame.intro ?? 1;
  ctx.clearRect(0, 0, width, height);
  drawStaffGrid(ctx, score, width, height);
  ctx.save();
  ctx.globalAlpha = intro;
  drawBrassCity(ctx, score, width, height);
  drawStrings(ctx, score, width, height);
  drawWoodwinds(ctx, score, width, height, time);
  drawPercussion(ctx, score, width, height, time);
  const beat = (time * score.tempo / 60) % (score.bars * score.beatsPerBar);
  const playheadX = 110 + beat / (score.bars * score.beatsPerBar) * (width - 220);
  const glow = ctx.createLinearGradient(playheadX - 55, 0, playheadX + 55, 0);
  glow.addColorStop(0, 'rgba(195, 160, 72, 0)');
  glow.addColorStop(0.5, 'rgba(195, 160, 72, 0.22)');
  glow.addColorStop(1, 'rgba(195, 160, 72, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(playheadX - 55, 80, 110, height - 160);
  ctx.strokeStyle = '#a77c2d';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(playheadX, 80);
  ctx.lineTo(playheadX, height - 80);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = '#4d4538';
  ctx.font = '12px Arial';
  ctx.fillText(`${score.key} ${score.mode.toUpperCase()} · ${score.meter} · ${score.tempo} BPM`, 115, height - 48);
  ctx.textAlign = 'right';
  ctx.fillText(`STRINGS · WOODWINDS · BRASS · PERCUSSION`, width - 115, height - 48);
  ctx.restore();
}
