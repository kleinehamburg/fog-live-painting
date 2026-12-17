import { createRng, hashString } from '../../../../shared/deterministic.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const MOTIF_FORMS = {
  'republic-palace-medallion': ['palace', 'medallion', 'garden'],
  'river-trade-bridge': ['bridge', 'river', 'boat'],
  'signal-vine': ['signal', 'vine', 'flower'],
  'garden-bird-silk': ['garden', 'bird', 'flower'],
  'river-reeds': ['river', 'reeds', 'bridge'],
  'boulevard-figures': ['boulevard', 'figures', 'garden']
};

export function planEmbroideryScene(snapshot) {
  const seed = Number(snapshot.seed) >>> 0;
  const rng = createRng(hashString(`embroidery:${seed}`));
  const palette = snapshot.theme?.palette?.length >= 4 ? snapshot.theme.palette : ['#f4ead8', '#7ca9a0', '#294d76', '#cc7d8e', '#b94c4a', '#c8a364'];
  const motif = snapshot.theme?.motif || 'garden-bird-silk';
  const density = clamp(Number(snapshot.theme?.stitchDensity) || 0.68, 0.52, 0.94);
  const threadCount = clamp(Number(snapshot.theme?.threadCount) || 32, 22, 48);
  const sheen = clamp(Number(snapshot.theme?.sheen) || 0.55, 0.32, 0.82);
  const forms = MOTIF_FORMS[motif] || MOTIF_FORMS['garden-bird-silk'];

  const mainForms = forms.map((type, index) => ({
    id: `form-${index}`, type,
    x: [960, 1420, 430][index] || 960 + index * 320,
    y: [475, 525, 590][index] || 520,
    scale: index === 0 ? 1.08 : 0.78,
    color: palette[(index + 1) % 4],
    accent: palette[(index + 3) % palette.length]
  }));

  const sections = [];
  const cols = Math.max(3, Math.round(threadCount / 9));
  const rows = 4;
  for (let row = 0; row < rows; row += 1) for (let col = 0; col < cols; col += 1) {
    const width = WIDTH / cols, height = HEIGHT / rows;
    sections.push({ id: `section-${sections.length}`, x: col * width, y: row * height, width, height });
  }

  const target = Math.round(260 + density * 260);
  const stitches = Array.from({ length: target }, (_, index) => {
    const section = sections[index % sections.length];
    const seedStitch = index % 9 === 0;
    const longAndShort = index % 3 === 1;
    const baseX = section.x + rng.next() * section.width;
    const baseY = section.y + rng.next() * section.height;
    const length = seedStitch ? 0 : (longAndShort ? 24 + rng.next() * 42 : 10 + rng.next() * 24);
    const angle = (rng.int(-35, 35) + (index % 4) * 18) * Math.PI / 180;
    return {
      id: `stitch-${index}`,
      type: seedStitch ? 'seed' : longAndShort ? 'long-short' : 'satin',
      x1: baseX,
      y1: baseY,
      x2: baseX + Math.cos(angle) * length,
      y2: baseY + Math.sin(angle) * length,
      curve: seedStitch ? 0 : rng.int(-6, 6),
      color: palette[(index + rng.int(0, 2)) % Math.min(4, palette.length)],
      width: seedStitch ? 2 + rng.next() * 2 : 1.4 + rng.next() * 2.2,
      gloss: 0.24 + rng.next() * sheen * 0.6,
      order: index,
      section: section.id
    };
  });

  const knots = stitches.filter((stitch) => stitch.type === 'seed').map((stitch) => ({ x: stitch.x1, y: stitch.y1, radius: 2.5 + stitch.width, color: stitch.color }));
  const outlines = mainForms.map((form) => ({ points: [[form.x - 200 * form.scale, form.y + 130 * form.scale], [form.x - 80 * form.scale, form.y - 140 * form.scale], [form.x + 130 * form.scale, form.y - 100 * form.scale], [form.x + 210 * form.scale, form.y + 120 * form.scale]], color: form.accent, width: 4 }));
  const stride = Math.max(1, Math.floor(stitches.length / Math.max(24, threadCount * 2)));
  const threadPath = { points: stitches.filter((_, index) => index % stride === 0).map((stitch) => ({ x: (stitch.x1 + stitch.x2) / 2, y: (stitch.y1 + stitch.y2) / 2, stitchId: stitch.id })) };
  return { width: WIDTH, height: HEIGHT, seed, palette, motif, ground: { color: palette[0], weave: 0.11, sheen }, mainForms, secondaryForms: mainForms.slice(1), stitches, knots, outlines, border: { motif: motif.includes('garden') ? 'flower-vine' : 'silk-scroll', threadColor: palette[2], inset: 54 }, threadPath, sections };
}

export function drawEmbroideryScene(ctx, scene, frame = {}, removed = null) {
  const time = frame.time || 0;
  const intro = frame.intro ?? 1;
  ctx.save();
  const bg = ctx.createLinearGradient(0, 0, 1920, 1080);
  bg.addColorStop(0, '#fff8e9');
  bg.addColorStop(0.5, scene.ground.color);
  bg.addColorStop(1, '#d8cbb9');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1920, 1080);
  ctx.globalAlpha = scene.ground.weave;
  ctx.strokeStyle = '#a99578';
  ctx.lineWidth = 1;
  for (let y = 0; y < 1080; y += 4) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1920, y + Math.sin(y * 0.03) * 0.8); ctx.stroke(); }
  ctx.globalAlpha = 1;

  ctx.save(); ctx.globalAlpha = intro;
  // Silk ground sheen
  ctx.globalAlpha = 0.11 + Math.sin(time * 0.15) * 0.015;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(820, 0); ctx.lineTo(360, 1080); ctx.lineTo(0, 1080); ctx.closePath(); ctx.fill();
  ctx.globalAlpha = intro;

  // Embroidered border
  ctx.strokeStyle = scene.border.threadColor; ctx.lineWidth = 3;
  ctx.strokeRect(scene.border.inset, scene.border.inset, 1920 - scene.border.inset * 2, 1080 - scene.border.inset * 2);
  for (let index = 0; index < 20; index += 1) { const x = 78 + index * 92; for (const y of [57, 1023]) { ctx.fillStyle = scene.palette[3]; ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill(); } }

  // Stitched silhouettes are built from outlines and directional fill rather than hard fills
  scene.mainForms.forEach((form, index) => {
    const x = form.x, y = form.y, s = form.scale;
    ctx.save(); ctx.globalAlpha = intro;
    ctx.strokeStyle = form.color; ctx.lineWidth = 4; ctx.lineCap = 'round';
    if (form.type === 'palace') {
      ctx.beginPath(); ctx.moveTo(x - 220 * s, y + 150 * s); ctx.lineTo(x - 220 * s, y - 30 * s); ctx.lineTo(x + 220 * s, y - 30 * s); ctx.lineTo(x + 220 * s, y + 150 * s); ctx.stroke();
      for (let k = 0; k < 5; k += 1) { const xx = x - 160 * s + k * 80 * s; ctx.beginPath(); ctx.moveTo(xx, y - 30 * s); ctx.lineTo(xx, y + 150 * s); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(x - 255 * s, y - 30 * s); ctx.lineTo(x, y - 180 * s); ctx.lineTo(x + 255 * s, y - 30 * s); ctx.stroke();
    } else if (form.type === 'bridge') {
      ctx.beginPath(); ctx.moveTo(x - 250 * s, y + 110 * s); ctx.quadraticCurveTo(x, y - 160 * s, x + 250 * s, y + 110 * s); ctx.stroke();
      for (let k = 0; k < 8; k += 1) { const xx = x - 200 * s + k * 57 * s; ctx.beginPath(); ctx.moveTo(xx, y + 110 * s); ctx.quadraticCurveTo(x, y - 135 * s, xx, y + 90 * s); ctx.globalAlpha = 0.23; ctx.stroke(); ctx.globalAlpha = intro; }
    } else if (form.type === 'garden' || form.type === 'flower' || form.type === 'vine') {
      ctx.strokeStyle = scene.palette[1]; ctx.beginPath(); ctx.moveTo(x - 220 * s, y + 150 * s); ctx.bezierCurveTo(x - 120 * s, y + 30 * s, x + 70 * s, y - 20 * s, x + 190 * s, y - 150 * s); ctx.stroke();
      for (let k = 0; k < 9; k += 1) { const px = x - 170 * s + k * 45 * s, py = y + 80 * s - k * 28 * s; ctx.save(); ctx.translate(px, py); ctx.rotate((k % 3 - 1) * 0.45); ctx.strokeStyle = scene.palette[(k + 2) % 4]; ctx.beginPath(); ctx.ellipse(0, 0, 34 * s, 14 * s, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
    } else if (form.type === 'river' || form.type === 'reeds') {
      ctx.strokeStyle = scene.palette[2]; for (let k = 0; k < 8; k += 1) { const yy = y - 130 * s + k * 38 * s; ctx.beginPath(); for (let px = -340; px <= 340; px += 24) { const py = yy + Math.sin(px * 0.035 + k + time * 0.25) * 8; if (px === -340) ctx.moveTo(x + px, py); else ctx.lineTo(x + px, py); } ctx.stroke(); }
    } else if (form.type === 'signal') {
      for (let k = 1; k <= 4; k += 1) { ctx.beginPath(); ctx.arc(x, y, k * 55 * s, -0.9, 0.9); ctx.stroke(); } ctx.beginPath(); ctx.arc(x, y, 18 * s, 0, Math.PI * 2); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.ellipse(x, y, 180 * s, 125 * s, 0, 0, Math.PI * 2); ctx.stroke(); for (let k = 0; k < 12; k += 1) { const a = k * Math.PI / 6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 180 * s, y + Math.sin(a) * 125 * s); ctx.globalAlpha = 0.25; ctx.stroke(); } ctx.globalAlpha = intro;
    }
    ctx.restore();
  });

  // Dense silk stitches
  scene.stitches.forEach((stitch) => {
    if (removed?.has(stitch.id)) return;
    const shimmer = 0.72 + Math.sin(time * 0.9 + stitch.order * 0.21) * 0.14;
    ctx.save(); ctx.globalAlpha = intro * shimmer; ctx.strokeStyle = stitch.color; ctx.fillStyle = stitch.color; ctx.lineWidth = stitch.width; ctx.lineCap = 'round';
    if (stitch.type === 'seed') { ctx.beginPath(); ctx.arc(stitch.x1, stitch.y1, stitch.width * 1.15, 0, Math.PI * 2); ctx.fill(); }
    else { const mx = (stitch.x1 + stitch.x2) / 2, my = (stitch.y1 + stitch.y2) / 2 + stitch.curve; ctx.beginPath(); ctx.moveTo(stitch.x1, stitch.y1); ctx.quadraticCurveTo(mx, my, stitch.x2, stitch.y2); ctx.stroke(); ctx.globalAlpha = stitch.gloss * intro; ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = Math.max(0.6, stitch.width * 0.28); ctx.beginPath(); ctx.moveTo(stitch.x1 + 1, stitch.y1 - 1); ctx.quadraticCurveTo(mx + 1, my - 1, stitch.x2 + 1, stitch.y2 - 1); ctx.stroke(); }
    ctx.restore();
  });
  ctx.restore(); ctx.restore();
}
