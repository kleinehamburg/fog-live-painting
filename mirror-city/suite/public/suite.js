import { positionLenses } from '/geometry.js';

let editions = [];
let selected = 0;
let rotation = -90;
let pointer = null;

const ring = document.querySelector('#lens-ring');
const frame = document.querySelector('#edition-frame');

async function init() {
  editions = await (await fetch('/api/editions')).json();
  select(0);
}

function select(index) {
  selected = index;
  const edition = editions[index];
  if (edition.status === 'active' && frame.dataset.src !== edition.url) {
    frame.src = edition.url;
    frame.dataset.src = edition.url;
  }
  document.querySelector('#lens').textContent = `Lens: ${edition.lens}`;
  document.querySelector('#subject').textContent = `Subject: ${edition.subject}`;
  document.querySelector('#editionNo').textContent = `EDITION ${String(edition.number).padStart(2, '0')}`;
  document.querySelector('#editionTitle').textContent = edition.title;
  document.querySelector('#editionStyle').textContent = edition.status === 'active'
    ? edition.visualStyle.replaceAll('-', ' ')
    : 'COMING SOON';
  render();
}

function drawCombinedThumbnail(context) {
  context.fillStyle = '#ded6c6';
  context.fillRect(0, 0, 94, 94);

  context.save();
  context.beginPath();
  context.rect(0, 0, 47, 94);
  context.clip();
  context.strokeStyle = '#4a4d47';
  context.lineWidth = 4;
  for (let index = 0; index < 7; index += 1) {
    context.beginPath();
    context.moveTo(3, 16 + index * 10);
    context.bezierCurveTo(18, 5 + index * 8, 35, 30 + index * 3, 50, 12 + index * 11);
    context.stroke();
  }
  context.restore();

  context.save();
  context.beginPath();
  context.rect(47, 0, 47, 94);
  context.clip();
  context.fillStyle = '#e9e2d6';
  context.fillRect(47, 0, 47, 94);
  [['#171816', 48, 12], ['#8a4036', 64, 21], ['#bd7d3f', 51, 52], ['#61787d', 70, 62]].forEach(([color, x, y]) => {
    context.strokeStyle = color;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(x, y);
    context.bezierCurveTo(x + 10, y - 16, x + 20, y + 28, x + 36, y + 8);
    context.stroke();
  });
  context.restore();

  context.strokeStyle = '#24262266';
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(47, 0);
  context.lineTo(47, 94);
  context.stroke();
}

function drawLanternSymphonyThumbnail(context) {
  context.save();
  context.beginPath();
  context.rect(0, 0, 47, 94);
  context.clip();
  context.fillStyle = '#9f2f24';
  context.fillRect(0, 0, 47, 94);
  context.strokeStyle = '#e4b34c';
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(4, 48);
  context.bezierCurveTo(15, 22, 31, 28, 46, 48);
  context.bezierCurveTo(30, 68, 15, 73, 4, 48);
  context.stroke();
  context.fillStyle = '#f0d78e';
  context.beginPath();
  context.arc(34, 43, 3, 0, Math.PI * 2);
  context.fill();
  context.restore();

  context.save();
  context.beginPath();
  context.rect(47, 0, 47, 94);
  context.clip();
  context.fillStyle = '#e9e1cf';
  context.fillRect(47, 0, 47, 94);
  context.strokeStyle = '#6e6758';
  context.lineWidth = 1;
  for (let line = 0; line < 5; line += 1) {
    context.beginPath();
    context.moveTo(50, 30 + line * 7);
    context.lineTo(92, 30 + line * 7);
    context.stroke();
  }
  context.fillStyle = '#c5a34f';
  context.beginPath();
  context.arc(74, 46, 5, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = '#8d3038';
  context.beginPath();
  context.moveTo(74, 46);
  context.lineTo(74, 64);
  context.stroke();
  context.restore();

  context.strokeStyle = '#24262266';
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(47, 0);
  context.lineTo(47, 94);
  context.stroke();
}

function drawCutCompositionThumbnail(context) {
  context.save();
  context.beginPath();
  context.rect(0, 0, 47, 94);
  context.clip();
  context.fillStyle = '#f2dfb8';
  context.fillRect(0, 0, 47, 94);
  context.fillStyle = '#b52e22';
  for (let petal = 0; petal < 8; petal += 1) {
    context.save();
    context.translate(24, 47);
    context.rotate(petal * Math.PI / 4);
    context.beginPath();
    context.ellipse(0, -18, 6, 17, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }
  context.fillStyle = '#f2dfb8';
  context.beginPath();
  context.arc(24, 47, 7, 0, Math.PI * 2);
  context.fill();
  context.restore();

  context.save();
  context.beginPath();
  context.rect(47, 0, 47, 94);
  context.clip();
  context.fillStyle = '#f1e7d3';
  context.fillRect(47, 0, 47, 94);
  context.fillStyle = '#f2c84b';
  context.beginPath();
  context.moveTo(55, 68);
  context.lineTo(88, 58);
  context.lineTo(72, 82);
  context.closePath();
  context.fill();
  context.strokeStyle = '#173b8f';
  context.lineWidth = 5;
  context.beginPath();
  context.arc(70, 37, 17, 0, Math.PI * 2);
  context.stroke();
  context.strokeStyle = '#d6322f';
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(51, 84);
  context.lineTo(92, 12);
  context.stroke();
  context.fillStyle = '#171b27';
  context.beginPath();
  context.arc(82, 73, 4, 0, Math.PI * 2);
  context.fill();
  context.restore();

  context.strokeStyle = '#24262266';
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(47, 0);
  context.lineTo(47, 94);
  context.stroke();
}

function drawStitchImpressionThumbnail(context) {
  context.save();
  context.beginPath();
  context.rect(0, 0, 47, 94);
  context.clip();
  context.fillStyle = '#f4ead8';
  context.fillRect(0, 0, 47, 94);
  context.strokeStyle = '#67836e';
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(6, 78);
  context.bezierCurveTo(15, 55, 24, 38, 40, 16);
  context.stroke();
  [['#bd6a7b', 15, 53], ['#7ca9a0', 27, 38], ['#c8a364', 34, 24]].forEach(([color, x, y]) => {
    context.fillStyle = color;
    for (let petal = 0; petal < 6; petal += 1) {
      context.save();
      context.translate(x, y);
      context.rotate(petal * Math.PI / 3);
      context.beginPath();
      context.ellipse(0, -6, 3, 7, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
  });
  context.restore();

  context.save();
  context.beginPath();
  context.rect(47, 0, 47, 94);
  context.clip();
  context.fillStyle = '#d9e5e3';
  context.fillRect(47, 0, 47, 94);
  const dabs = [['#7395a8', 55, 22, 18], ['#f3d7a3', 68, 34, 20], ['#e8a56a', 83, 22, 15], ['#67836e', 58, 58, 22], ['#bd6a7b', 76, 67, 18], ['#f4ebd7', 58, 78, 17], ['#7395a8', 82, 79, 20]];
  dabs.forEach(([color, x, y, length]) => {
    context.save();
    context.translate(x, y);
    context.rotate(-0.12);
    context.globalAlpha = 0.84;
    context.fillStyle = color;
    context.beginPath();
    context.roundRect(-length / 2, -4, length, 8, 4);
    context.fill();
    context.restore();
  });
  context.restore();

  context.strokeStyle = '#24262266';
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(47, 0);
  context.lineTo(47, 94);
  context.stroke();
}

function drawShadowPopThumbnail(context) {
  context.save();
  context.beginPath();
  context.rect(0, 0, 47, 94);
  context.clip();
  context.fillStyle = '#f1d5a0';
  context.fillRect(0, 0, 47, 94);
  context.fillStyle = '#4a2019';
  context.beginPath();
  context.moveTo(14, 76);
  context.lineTo(14, 25);
  context.lineTo(23, 10);
  context.lineTo(32, 25);
  context.lineTo(32, 76);
  context.closePath();
  context.fill();
  context.fillStyle = '#f1d5a0';
  context.beginPath();
  context.arc(23, 38, 6, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = '#7b3a25';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(18, 74);
  context.lineTo(7, 94);
  context.moveTo(28, 74);
  context.lineTo(42, 94);
  context.stroke();
  context.restore();

  context.save();
  context.beginPath();
  context.rect(47, 0, 47, 94);
  context.clip();
  context.fillStyle = '#f7d83d';
  context.fillRect(47, 0, 47, 94);
  context.fillStyle = '#2b66c8';
  context.fillRect(53, 12, 32, 24);
  context.fillStyle = '#e83a2c';
  context.beginPath();
  context.arc(75, 52, 14, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#35bca8';
  context.fillRect(55, 68, 30, 15);
  context.fillStyle = '#171717';
  context.font = '900 10px Arial';
  context.fillText('POP', 58, 30);
  context.restore();

  context.strokeStyle = '#24262266';
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(47, 0);
  context.lineTo(47, 94);
  context.stroke();
}

function drawCursiveCarvingThumbnail(context) {
  context.save();
  context.beginPath();
  context.rect(0, 0, 47, 94);
  context.clip();
  context.fillStyle = '#f2e7d0';
  context.fillRect(0, 0, 47, 94);
  context.strokeStyle = '#1d1a17';
  context.lineCap = 'round';
  context.lineWidth = 5;
  context.beginPath();
  context.moveTo(4, 25);
  context.bezierCurveTo(15, 4, 29, 33, 44, 13);
  context.stroke();
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(4, 52);
  context.bezierCurveTo(17, 34, 29, 67, 44, 43);
  context.stroke();
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(7, 79);
  context.bezierCurveTo(18, 62, 32, 88, 42, 69);
  context.stroke();
  context.fillStyle = '#9d3b2c';
  context.fillRect(31, 75, 10, 10);
  context.fillStyle = '#f2e7d0';
  context.fillRect(34, 78, 4, 4);
  context.restore();

  context.save();
  context.beginPath();
  context.rect(47, 0, 47, 94);
  context.clip();
  context.fillStyle = '#2a160d';
  context.fillRect(47, 0, 47, 94);
  context.strokeStyle = '#c18745';
  context.lineWidth = 3;
  context.strokeRect(51, 4, 39, 86);
  context.fillStyle = '#c18745';
  context.beginPath();
  context.ellipse(68, 51, 15, 11, 0, 0, Math.PI * 2);
  context.fill();
  context.beginPath();
  context.arc(80, 45, 8, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = '#c18745';
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(83, 49);
  context.quadraticCurveTo(93, 58, 87, 73);
  context.stroke();
  context.fillStyle = '#4b2815';
  context.fillRect(58, 59, 5, 17);
  context.fillRect(69, 61, 5, 15);
  context.strokeStyle = '#e8c68d';
  context.lineWidth = 2;
  context.beginPath();
  context.arc(80, 45, 4, 0, Math.PI * 1.5);
  context.stroke();
  context.fillStyle = '#e8c68d';
  context.beginPath();
  context.moveTo(45, 82);
  context.lineTo(57, 84);
  context.lineTo(51, 90);
  context.closePath();
  context.fill();
  context.restore();

  context.strokeStyle = '#24262266';
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(47, 0);
  context.lineTo(47, 94);
  context.stroke();
}

function drawPorcelainPolkaThumbnail(context) {
  context.save();
  context.beginPath();
  context.rect(0, 0, 47, 94);
  context.clip();
  context.fillStyle = '#f7faf5';
  context.fillRect(0, 0, 47, 94);
  context.strokeStyle = '#173b75';
  context.lineWidth = 2;
  context.strokeRect(3, 3, 41, 88);
  context.strokeStyle = '#9ab9d8';
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(6, 68);
  for (let x = 6; x <= 44; x += 5) context.quadraticCurveTo(x + 2, 61, x + 5, 68);
  context.stroke();
  context.fillStyle = '#78a4d2';
  context.beginPath();
  context.moveTo(5, 60);
  context.quadraticCurveTo(16, 48, 23, 20);
  context.quadraticCurveTo(32, 46, 44, 60);
  context.closePath();
  context.fill();
  context.fillStyle = '#f7faf5';
  context.beginPath();
  context.moveTo(18, 38);
  context.lineTo(23, 20);
  context.lineTo(28, 38);
  context.lineTo(25, 35);
  context.lineTo(23, 40);
  context.lineTo(21, 35);
  context.closePath();
  context.fill();
  context.fillStyle = '#275ca2';
  context.beginPath();
  context.arc(36, 18, 6, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#173b75';
  context.fillRect(31, 74, 9, 9);
  context.restore();

  context.save();
  context.beginPath();
  context.rect(47, 0, 47, 94);
  context.clip();
  context.fillStyle = '#f6d43a';
  context.fillRect(47, 0, 47, 94);
  context.fillStyle = '#e7332f';
  context.beginPath();
  context.arc(70, 48, 20, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = '#111111';
  context.lineWidth = 3;
  context.stroke();
  context.fillStyle = '#fff7e8';
  for (const [x, y, r] of [[61, 40, 4], [72, 36, 5], [78, 47, 4], [68, 52, 5], [58, 55, 3], [72, 62, 3]]) {
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  }
  for (const [x, y, r, color] of [[56, 16, 5, '#111111'], [86, 20, 6, '#2259ad'], [54, 78, 5, '#2259ad'], [86, 72, 7, '#111111'], [64, 86, 3, '#e7332f'], [88, 50, 3, '#111111']]) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();

  context.strokeStyle = '#24262266';
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(47, 0);
  context.lineTo(47, 94);
  context.stroke();
}

function render() {
  const rect = ring.getBoundingClientRect();
  const positions = positionLenses({
    count: editions.length,
    rotation,
    radiusX: rect.width * 0.46,
    radiusY: rect.height * 0.45,
    centerX: rect.width / 2,
    centerY: rect.height / 2
  });
  ring.innerHTML = '';
  editions.forEach((edition, index) => {
    const button = document.createElement('button');
    button.className = `lens ${index === selected ? 'active' : ''} ${edition.status === 'coming-soon' ? 'soon' : ''}`;
    button.style.left = `${positions[index].x}px`;
    button.style.top = `${positions[index].y}px`;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 94;
    const context = canvas.getContext('2d');
    if (edition.number === 1) {
      drawCombinedThumbnail(context);
    } else if (edition.number === 2) {
      drawLanternSymphonyThumbnail(context);
    } else if (edition.number === 3) {
      drawCutCompositionThumbnail(context);
    } else if (edition.number === 4) {
      drawStitchImpressionThumbnail(context);
    } else if (edition.number === 5) {
      drawShadowPopThumbnail(context);
    } else if (edition.number === 6) {
      drawCursiveCarvingThumbnail(context);
    } else if (edition.number === 7) {
      drawPorcelainPolkaThumbnail(context);
    } else {
      context.fillStyle = '#e9e2d6';
      context.fillRect(0, 0, 94, 94);
      context.strokeStyle = '#888';
      context.lineWidth = 2;
      context.beginPath();
      context.arc(47, 47, 28, 0, Math.PI * 2);
      context.stroke();
    }
    button.appendChild(canvas);
    const label = document.createElement('span');
    label.textContent = edition.status === 'active' ? String(edition.number).padStart(2, '0') : 'COMING SOON';
    button.appendChild(label);
    button.setAttribute('aria-label', `${edition.title}, ${edition.lens}, ${edition.subject}, ${edition.status}`);
    button.onclick = () => select(index);
    ring.appendChild(button);
  });
}

function rotate(step) {
  selected = (selected + step + editions.length) % editions.length;
  rotation += step * 36;
  select(selected);
}

window.addEventListener('resize', render);
document.addEventListener('pointerdown', (event) => { pointer = event.clientX; });
document.addEventListener('pointerup', (event) => {
  if (pointer === null) return;
  const distance = event.clientX - pointer;
  if (Math.abs(distance) > 35) rotate(distance < 0 ? 1 : -1);
  pointer = null;
});
window.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowRight' || event.key === 'ArrowDown') rotate(1);
  if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') rotate(-1);
  if (event.key === 'Enter') select(selected);
});

init();
