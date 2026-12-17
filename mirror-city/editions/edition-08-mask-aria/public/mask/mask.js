export const MASK_PALETTES = [
  { primary: '#b81f2a', secondary: '#171214', accent: '#e2aa3e', ivory: '#f5ead4', eye: '#fff8e8' },
  { primary: '#171416', secondary: '#c42a32', accent: '#e8b54e', ivory: '#f2e6cf', eye: '#ffffff' },
  { primary: '#1d686b', secondary: '#151315', accent: '#e4b148', ivory: '#f2e8d2', eye: '#fff9e9' },
  { primary: '#274e9c', secondary: '#161319', accent: '#e1aa42', ivory: '#f2e8d4', eye: '#fff8e8' },
  { primary: '#dda33a', secondary: '#7d1922', accent: '#f7e8c4', ivory: '#f7ecd8', eye: '#171416' },
  { primary: '#f0e5cf', secondary: '#1a1617', accent: '#c62b31', ivory: '#fbf4e5', eye: '#1b1517' }
];

export const MASK_VARIANT_COUNT = 6;
const TAU = Math.PI * 2;
const INK = '#120c0d';

function mirror(ctx, draw) {
  ctx.save();
  draw(ctx);
  ctx.restore();
  ctx.save();
  ctx.scale(-1, 1);
  draw(ctx);
  ctx.restore();
}

function flamePath(ctx, cx, cy, scale, variant) {
  ctx.beginPath();
  if (variant % 3 === 0) {
    ctx.moveTo(cx, cy - 42 * scale);
    ctx.bezierCurveTo(cx + 26 * scale, cy - 16 * scale, cx + 34 * scale, cy + 14 * scale, cx, cy + 34 * scale);
    ctx.bezierCurveTo(cx - 34 * scale, cy + 14 * scale, cx - 26 * scale, cy - 16 * scale, cx, cy - 42 * scale);
  } else if (variant % 3 === 1) {
    ctx.moveTo(cx, cy - 38 * scale);
    ctx.bezierCurveTo(cx + 38 * scale, cy - 12 * scale, cx + 28 * scale, cy + 28 * scale, cx, cy + 26 * scale);
    ctx.bezierCurveTo(cx - 28 * scale, cy + 28 * scale, cx - 38 * scale, cy - 12 * scale, cx, cy - 38 * scale);
  } else {
    ctx.moveTo(cx, cy - 40 * scale);
    ctx.lineTo(cx + 26 * scale, cy - 6 * scale);
    ctx.lineTo(cx + 14 * scale, cy + 32 * scale);
    ctx.lineTo(cx, cy + 16 * scale);
    ctx.lineTo(cx - 14 * scale, cy + 32 * scale);
    ctx.lineTo(cx - 26 * scale, cy - 6 * scale);
    ctx.closePath();
  }
}

export function drawSichuanMask(ctx, options = {}) {
  const x = options.x || 0, y = options.y || 0;
  const scale = options.scale ?? 1;
  const rotation = options.rotation || 0;
  const flip = Boolean(options.flip);
  const alpha = options.alpha ?? 1;
  const palette = options.palette || MASK_PALETTES[(options.paletteIndex || 0) % MASK_PALETTES.length];
  const variant = ((options.variant || 0) % MASK_VARIANT_COUNT + MASK_VARIANT_COUNT) % MASK_VARIANT_COUNT;
  const headdress = options.headdress !== false;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.scale(flip ? -scale : scale, scale);

  if (headdress) {
    ctx.save();
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-92, -196);
    ctx.bezierCurveTo(-150, -270, -228, -320, -286, -350);
    ctx.moveTo(-74, -206);
    ctx.bezierCurveTo(-126, -302, -196, -372, -250, -410);
    ctx.moveTo(92, -196);
    ctx.bezierCurveTo(150, -270, 228, -320, 286, -350);
    ctx.moveTo(74, -206);
    ctx.bezierCurveTo(126, -302, 196, -372, 250, -410);
    ctx.stroke();
    ctx.strokeStyle = palette.primary;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-92, -196); ctx.bezierCurveTo(-150, -270, -228, -320, -286, -350);
    ctx.moveTo(92, -196); ctx.bezierCurveTo(150, -270, 228, -320, 286, -350);
    ctx.stroke();

    ctx.fillStyle = palette.secondary;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-128, -196);
    ctx.quadraticCurveTo(-94, -268, 0, -296);
    ctx.quadraticCurveTo(94, -268, 128, -196);
    ctx.lineTo(104, -160);
    ctx.quadraticCurveTo(0, -196, -104, -160);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    for (let i = -3; i <= 3; i += 1) {
      const px = i * 34;
      const py = -214 - Math.cos(i * 0.55) * 32;
      ctx.fillStyle = palette.accent;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(px, py, i === 0 ? 19 : 14, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = palette.ivory;
      ctx.beginPath();
      ctx.arc(px - 4, py - 4, 5, 0, TAU);
      ctx.fill();
    }
    [-1, 1].forEach((side) => {
      ctx.fillStyle = palette.primary;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(side * 134, -182, 22, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = palette.accent;
      ctx.beginPath();
      ctx.arc(side * 134 - 6, -188, 7, 0, TAU);
      ctx.fill();
    });
    ctx.restore();
  }

  // Face silhouette.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-100, -188);
  ctx.bezierCurveTo(-162, -148, -178, -40, -160, 62);
  ctx.bezierCurveTo(-140, 144, -72, 210, 0, 244);
  ctx.bezierCurveTo(72, 210, 140, 144, 160, 62);
  ctx.bezierCurveTo(178, -40, 162, -148, 100, -188);
  ctx.bezierCurveTo(58, -218, -58, -218, -100, -188);
  ctx.closePath();
  ctx.fillStyle = palette.primary;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 13;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.restore();

  // Forehead ornament.
  ctx.save();
  if (variant === 0) {
    flamePath(ctx, 0, -116, 1.25, 0);
  } else if (variant === 1) {
    ctx.beginPath();
    ctx.arc(0, -120, 42, 0, TAU);
  } else if (variant === 2) {
    ctx.beginPath();
    ctx.moveTo(-50, -104); ctx.quadraticCurveTo(-30, -154, 0, -128); ctx.quadraticCurveTo(30, -154, 50, -104);
    ctx.quadraticCurveTo(0, -80, -50, -104);
  } else if (variant === 3) {
    ctx.beginPath();
    ctx.moveTo(0, -162); ctx.lineTo(42, -122); ctx.lineTo(0, -78); ctx.lineTo(-42, -122); ctx.closePath();
  } else if (variant === 4) {
    ctx.beginPath();
    ctx.moveTo(-48, -126); ctx.bezierCurveTo(-30, -172, 30, -172, 48, -126); ctx.bezierCurveTo(20, -104, -20, -104, -48, -126);
  } else {
    ctx.beginPath();
    ctx.moveTo(0, -170); ctx.lineTo(24, -130); ctx.lineTo(-18, -140); ctx.lineTo(28, -96); ctx.lineTo(-28, -96); ctx.lineTo(18, -140); ctx.lineTo(-24, -130); ctx.closePath();
  }
  ctx.fillStyle = palette.accent;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.fillStyle = palette.ivory;
  ctx.beginPath();
  ctx.arc(0, -124, 10, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();

  // Eyebrows and eyes.
  mirror(ctx, (c) => {
    c.save();
    c.beginPath();
    if (variant % 2 === 0) {
      c.moveTo(-18, -62);
      c.bezierCurveTo(-76, -128, -136, -104, -152, -48);
      c.bezierCurveTo(-102, -78, -54, -54, -18, -32);
    } else {
      c.moveTo(-18, -70);
      c.bezierCurveTo(-70, -114, -130, -82, -154, -24);
      c.bezierCurveTo(-98, -54, -54, -42, -18, -26);
    }
    c.closePath();
    c.fillStyle = palette.secondary;
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 7;
    c.stroke();
    c.restore();

    c.save();
    c.beginPath();
    c.moveTo(-26, -20);
    c.bezierCurveTo(-78, -62, -134, -42, -154, 10);
    c.bezierCurveTo(-112, 48, -58, 46, -18, 14);
    c.closePath();
    c.fillStyle = palette.ivory;
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 7;
    c.stroke();

    c.beginPath();
    c.moveTo(-128, 4);
    c.bezierCurveTo(-88, -26, -50, -18, -28, 6);
    c.bezierCurveTo(-62, 28, -96, 28, -128, 4);
    c.closePath();
    c.fillStyle = palette.eye;
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 5;
    c.stroke();
    c.fillStyle = palette.secondary;
    c.beginPath();
    c.arc(-78, 4, 13, 0, TAU);
    c.fill();
    c.fillStyle = palette.accent;
    c.beginPath();
    c.arc(-72, -2, 4.5, 0, TAU);
    c.fill();

    c.beginPath();
    c.moveTo(-142, 14);
    c.quadraticCurveTo(-86, 58, -26, 24);
    c.strokeStyle = palette.accent;
    c.lineWidth = 8;
    c.lineCap = 'round';
    c.stroke();
    c.restore();

    if (variant === 0 || variant === 2) {
      c.save();
      c.beginPath();
      c.moveTo(-112, 68);
      c.bezierCurveTo(-156, 90, -144, 140, -94, 148);
      c.bezierCurveTo(-62, 132, -56, 102, -74, 82);
      c.bezierCurveTo(-92, 80, -96, 96, -84, 106);
      c.strokeStyle = palette.accent;
      c.lineWidth = 9;
      c.lineCap = 'round';
      c.stroke();
      c.strokeStyle = INK;
      c.lineWidth = 4;
      c.stroke();
      c.restore();
    } else if (variant === 1 || variant === 4) {
      c.save();
      for (let i = 0; i < 3; i += 1) {
        c.beginPath();
        c.moveTo(-150 + i * 12, 72 + i * 29);
        c.quadraticCurveTo(-86, 54 + i * 34, -40, 86 + i * 22);
        c.strokeStyle = i === 1 ? palette.ivory : palette.secondary;
        c.lineWidth = 6;
        c.stroke();
      }
      c.restore();
    } else if (variant === 3) {
      c.save();
      for (let i = 0; i < 7; i += 1) {
        c.beginPath();
        c.arc(-126 + (i % 3) * 30, 70 + Math.floor(i / 3) * 30, 8, 0, TAU);
        c.fillStyle = i % 2 ? palette.accent : palette.ivory;
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = 3;
        c.stroke();
      }
      c.restore();
    } else {
      c.save();
      c.beginPath();
      c.moveTo(-146, 92); c.lineTo(-88, 70); c.lineTo(-108, 118); c.lineTo(-56, 108); c.lineTo(-82, 154); c.lineTo(-28, 148);
      c.strokeStyle = palette.accent;
      c.lineWidth = 9;
      c.lineJoin = 'round';
      c.stroke();
      c.restore();
    }
  });

  // Nose bridge.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-18, -48);
  ctx.quadraticCurveTo(0, -82, 18, -48);
  ctx.lineTo(16, 68);
  ctx.quadraticCurveTo(0, 104, -16, 68);
  ctx.closePath();
  ctx.fillStyle = palette.accent;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = palette.ivory;
  ctx.beginPath();
  ctx.ellipse(-5, -12, 6, 34, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  mirroredNostrils(ctx, palette);

  // Mouth and chin ornament.
  ctx.save();
  ctx.beginPath();
  if (variant % 3 === 0) {
    ctx.moveTo(-92, 138);
    ctx.quadraticCurveTo(0, 106, 92, 138);
    ctx.quadraticCurveTo(52, 182, 0, 174);
    ctx.quadraticCurveTo(-52, 182, -92, 138);
  } else if (variant % 3 === 1) {
    ctx.moveTo(-88, 142);
    ctx.quadraticCurveTo(0, 100, 88, 142);
    ctx.quadraticCurveTo(46, 212, 0, 214);
    ctx.quadraticCurveTo(-46, 212, -88, 142);
  } else {
    ctx.moveTo(-90, 146);
    ctx.quadraticCurveTo(0, 122, 90, 146);
    ctx.quadraticCurveTo(42, 174, 0, 170);
    ctx.quadraticCurveTo(-42, 174, -90, 146);
  }
  ctx.closePath();
  ctx.fillStyle = palette.secondary;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-54, 148);
  ctx.quadraticCurveTo(0, 162, 54, 148);
  ctx.strokeStyle = palette.ivory;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-52, 196);
  ctx.quadraticCurveTo(-22, 236, 0, 266);
  ctx.quadraticCurveTo(22, 236, 52, 196);
  ctx.quadraticCurveTo(0, 212, -52, 196);
  ctx.closePath();
  ctx.fillStyle = palette.secondary;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = palette.accent;
  ctx.beginPath();
  ctx.arc(0, 220, 10, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Gold glints.
  ctx.save();
  ctx.fillStyle = palette.ivory;
  ctx.globalAlpha = alpha * 0.85;
  ctx.beginPath();
  ctx.ellipse(-104, -120, 8, 22, -0.6, 0, TAU);
  ctx.ellipse(104, -120, 8, 22, 0.6, 0, TAU);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function mirroredNostrils(ctx, palette) {
  mirror(ctx, (c) => {
    c.save();
    c.beginPath();
    c.moveTo(-16, 66);
    c.quadraticCurveTo(-44, 78, -42, 102);
    c.quadraticCurveTo(-26, 94, -12, 86);
    c.strokeStyle = INK;
    c.lineWidth = 7;
    c.lineCap = 'round';
    c.stroke();
    c.restore();
  });
}
