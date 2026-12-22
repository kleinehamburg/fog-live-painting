let editions = [];
let selected = 0;
let loadToken = 0;
let readyUrl = '';
let warmingPromise = null;

const ring = document.querySelector('#lens-ring');
const frame = document.querySelector('#edition-frame');
const screen = document.querySelector('#screen');
const loading = document.querySelector('#lens-loading');
const loadingTitle = document.querySelector('#lens-loading-title');
const loadingDetail = document.querySelector('#lens-loading-detail');

function syncMeta(edition) {
  document.querySelector('#lens').textContent = `Lens: ${edition.lens}`;
  document.querySelector('#subject').textContent = `Subject: ${edition.subject}`;
  document.querySelector('#editionNo').textContent = `EDITION ${String(edition.number).padStart(2, '0')}`;
  document.querySelector('#editionTitle').textContent = edition.title;
  document.querySelector('#editionStyle').textContent = edition.status === 'active'
    ? edition.visualStyle.replaceAll('-', ' ')
    : 'COMING SOON';
}

function warmRemainingEditions() {
  if (warmingPromise) return warmingPromise;
  const queue = editions.filter((edition) => edition.status === 'active' && edition.number !== 1);
  warmingPromise = (async () => {
    const worker = async () => {
      while (queue.length) {
        const edition = queue.shift();
        try { await fetch(`/api/wake?number=${edition.number}`, { cache: 'no-store' }); } catch {}
      }
    };
    await Promise.all(Array.from({ length: Math.min(2, queue.length) }, worker));
  })();
  return warmingPromise;
}

async function init() {
  editions = await (await fetch('/api/editions')).json();
  selected = 0;
  const edition = editions[0];
  syncMeta(edition);
  render();
  const token = ++loadToken;
  activateEdition(edition, token).finally(() => {
    setTimeout(warmRemainingEditions, 1500);
  });
}

function setLoading(edition, detail, state = 'waking') {
  const number = String(edition.number).padStart(2, '0');
  loading.hidden = false;
  loading.dataset.state = state;
  loadingTitle.textContent = state === 'error' ? `LENS ${number} NEEDS A RETRY` : `WAKING LENS ${number}`;
  loadingDetail.textContent = detail;
  screen?.setAttribute('aria-busy', 'true');
}

function clearLoading() {
  loading.hidden = true;
  loading.dataset.state = '';
  screen?.setAttribute('aria-busy', 'false');
}

function waitForFrameLoad(url, token) {
  return new Promise((resolve) => {
    let settled = false;
    let timer = 0;
    const finish = () => {
      if (settled) return;
      settled = true;
      frame.removeEventListener('load', finish);
      clearTimeout(timer);
      resolve(token === loadToken && frame.dataset.src === url);
    };
    timer = setTimeout(finish, 9000);
    frame.addEventListener('load', finish);
    frame.dataset.src = url;
    frame.src = url;
  });
}

async function activateEdition(edition, token) {
  if (readyUrl === edition.url && frame.dataset.src === edition.url) {
    clearLoading();
    return;
  }
  setLoading(edition, 'Render’s free instance is waking. The scene will open automatically.');
  try {
    const response = await fetch(`/api/wake?number=${edition.number}`, { cache: 'no-store' });
    let result = {};
    try { result = await response.json(); } catch {}
    if (!response.ok || !result.ok) throw new Error(result.error || `WAKE_${response.status}`);
    if (token !== loadToken) return;
    loadingDetail.textContent = 'Lens awake · loading scene…';
    const loaded = await waitForFrameLoad(edition.url, token);
    if (token !== loadToken) return;
    if (!loaded) throw new Error('FRAME_TIMEOUT');
    readyUrl = edition.url;
    clearLoading();
  } catch (error) {
    if (token !== loadToken) return;
    if (frame.dataset.src === edition.url) {
      frame.dataset.src = '';
      frame.src = 'about:blank';
    }
    setLoading(edition, 'The free instance is taking longer than usual. Click any lens to try again.', 'error');
  }
}

function select(index) {
  selected = index;
  const edition = editions[index];
  syncMeta(edition);
  render();
  if (edition.status !== 'active') {
    loadToken += 1;
    readyUrl = '';
    frame.dataset.src = '';
    frame.removeAttribute('src');
    clearLoading();
    return;
  }
  const token = ++loadToken;
  activateEdition(edition, token);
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

function drawMaskAriaThumbnail(context) {
  context.save();
  context.beginPath();
  context.rect(0, 0, 47, 94);
  context.clip();
  context.fillStyle = '#1a0d10';
  context.fillRect(0, 0, 47, 94);
  const glow = context.createRadialGradient(23, 44, 2, 23, 48, 42);
  glow.addColorStop(0, '#8e2b2f');
  glow.addColorStop(1, '#1a0d10');
  context.fillStyle = glow;
  context.fillRect(0, 0, 47, 94);

  // Italian tricolor ribbon.
  context.fillStyle = '#1e7a4c';
  context.fillRect(5, 9, 12, 7);
  context.fillStyle = '#f5efe0';
  context.fillRect(17, 9, 12, 7);
  context.fillStyle = '#c42832';
  context.fillRect(29, 9, 12, 7);

  // Sichuan face silhouette.
  context.fillStyle = '#c42a32';
  context.strokeStyle = '#e3ac4e';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(12, 28);
  context.bezierCurveTo(5, 35, 7, 58, 16, 70);
  context.quadraticCurveTo(23, 78, 30, 70);
  context.bezierCurveTo(39, 58, 41, 35, 34, 28);
  context.quadraticCurveTo(23, 20, 12, 28);
  context.closePath();
  context.fill();
  context.stroke();

  // Headdress flames and gold ornaments.
  context.strokeStyle = '#e3ac4e';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(14, 27); context.quadraticCurveTo(5, 18, 10, 19);
  context.moveTo(32, 27); context.quadraticCurveTo(41, 18, 36, 19);
  context.stroke();
  context.fillStyle = '#f4ead5';
  context.beginPath();
  context.moveTo(23, 30); context.lineTo(28, 38); context.lineTo(23, 45); context.lineTo(18, 38); context.closePath();
  context.fill();

  // Face markings and eyes.
  context.fillStyle = '#171214';
  context.beginPath();
  context.moveTo(10, 42); context.quadraticCurveTo(17, 34, 22, 43); context.quadraticCurveTo(17, 47, 10, 42);
  context.moveTo(36, 42); context.quadraticCurveTo(29, 34, 24, 43); context.quadraticCurveTo(29, 47, 36, 42);
  context.fill();
  context.strokeStyle = '#171214';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(13, 55); context.quadraticCurveTo(23, 64, 33, 55);
  context.moveTo(23, 45); context.lineTo(23, 52);
  context.stroke();
  context.restore();

  context.save();
  context.beginPath();
  context.rect(47, 0, 47, 94);
  context.clip();
  context.fillStyle = '#24101e';
  context.fillRect(47, 0, 47, 94);
  const stageGlow = context.createRadialGradient(71, 48, 2, 71, 48, 42);
  stageGlow.addColorStop(0, '#8a3b3b');
  stageGlow.addColorStop(1, '#170b12');
  context.fillStyle = stageGlow;
  context.fillRect(47, 0, 47, 94);

  // Proscenium curtains and gold frame.
  context.fillStyle = '#7e1422';
  context.fillRect(47, 0, 10, 94);
  context.fillRect(84, 0, 10, 94);
  context.fillRect(47, 0, 47, 12);
  context.strokeStyle = '#e3ac4e';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(57, 88); context.lineTo(57, 26); context.quadraticCurveTo(70.5, 12, 84, 26); context.lineTo(84, 88);
  context.stroke();

  // Tenor silhouette in the spotlight.
  context.fillStyle = '#0f0c12';
  context.beginPath();
  context.ellipse(70, 65, 11, 20, 0, 0, Math.PI * 2);
  context.fill();
  context.beginPath();
  context.arc(73, 35, 7, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = '#e3ac4e';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(81, 49); context.quadraticCurveTo(89, 39, 87, 29);
  context.moveTo(63, 56); context.lineTo(52, 49);
  context.stroke();

  // Floating notes and footlights.
  context.fillStyle = '#f3d17d';
  [[54, 23, 2.5], [88, 61, 2.5], [60, 78, 2]].forEach(([x, y, r]) => {
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  });
  context.fillStyle = '#ffe4a0';
  for (let x = 58; x <= 84; x += 8) {
    context.beginPath();
    context.arc(x, 88, 1.7, 0, Math.PI * 2);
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

function drawDougongGaudiThumbnail(context) {
  context.save();
  context.beginPath();
  context.rect(0, 0, 47, 94);
  context.clip();
  context.fillStyle = '#f1e5cd';
  context.fillRect(0, 0, 47, 94);

  // Spanish sun behind a Chinese dougong bracket stack.
  context.fillStyle = '#e2a437';
  context.beginPath();
  context.arc(24, 18, 9, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = '#c9572d';
  context.lineWidth = 2;
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    context.beginPath();
    context.moveTo(24 + Math.cos(angle) * 12, 18 + Math.sin(angle) * 12);
    context.lineTo(24 + Math.cos(angle) * 17, 18 + Math.sin(angle) * 17);
    context.stroke();
  }
  // Banner blocks, arms and dou blocks.
  for (let tier = 0; tier < 3; tier += 1) {
    const y = 64 - tier * 15;
    const half = 17 - tier * 3;
    context.fillStyle = tier % 2 ? '#1b343b' : '#ae2a25';
    context.strokeStyle = '#211916';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(24 - half, y);
    context.quadraticCurveTo(24 - half + 5, y + 6, 24 - half + 10, y);
    context.lineTo(24 + half - 10, y);
    context.quadraticCurveTo(24 + half - 5, y + 6, 24 + half, y);
    context.lineTo(24 + half - 4, y + 10);
    context.lineTo(24 - half + 4, y + 10);
    context.closePath();
    context.fill();
    context.stroke();
    context.fillStyle = '#dbaa43';
    context.fillRect(20, y - 7, 8, 7);
  }
  context.fillStyle = '#ae2a25';
  context.fillRect(5, 72, 38, 12);
  context.fillStyle = '#211916';
  context.fillRect(8, 72, 3, 18);
  context.fillRect(37, 72, 3, 18);
  context.restore();

  context.save();
  context.beginPath();
  context.rect(47, 0, 47, 94);
  context.clip();
  const gaudiSky = context.createLinearGradient(47, 0, 94, 94);
  gaudiSky.addColorStop(0, '#f6ecd8');
  gaudiSky.addColorStop(0.6, '#b9d8cf');
  gaudiSky.addColorStop(1, '#3f8b72');
  context.fillStyle = gaudiSky;
  context.fillRect(47, 0, 47, 94);

  // Mosaic sky fragments.
  const tiles = [[54, 14, '#176b87'], [82, 18, '#e2a437'], [60, 30, '#c9572d'], [86, 40, '#7c4b9a'], [53, 62, '#3f8b72']];
  tiles.forEach(([x, y, color], i) => {
    context.save();
    context.translate(x, y);
    context.rotate(i * 0.7);
    context.fillStyle = color;
    context.fillRect(-4, -3, 8, 6);
    context.restore();
  });

  // Organic spire.
  context.fillStyle = '#176b87';
  context.strokeStyle = '#2b2320';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(64, 86);
  context.bezierCurveTo(60, 60, 64, 32, 72, 14);
  context.bezierCurveTo(79, 34, 82, 60, 78, 86);
  context.closePath();
  context.fill();
  context.stroke();
  context.fillStyle = '#e2a437';
  context.beginPath();
  context.ellipse(72, 44, 8, 4, 0, 0, Math.PI * 2);
  context.fill();
  context.beginPath();
  context.ellipse(70, 62, 10, 4, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#c9572d';
  context.beginPath();
  context.arc(72, 14, 4, 0, Math.PI * 2);
  context.fill();

  // Catenary arch and hanging mosaic lantern.
  context.strokeStyle = '#c9572d';
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(82, 86);
  context.quadraticCurveTo(88, 51, 94, 86);
  context.stroke();
  context.fillStyle = '#e2a437';
  context.beginPath();
  context.ellipse(87, 68, 4, 7, 0, 0, Math.PI * 2);
  context.fill();
  context.restore();

  context.strokeStyle = '#24262266';
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(47, 0);
  context.lineTo(47, 94);
  context.stroke();
}

function drawStringsSunThumbnail(context) {
  context.save();
  context.beginPath();
  context.rect(0, 0, 47, 94);
  context.clip();
  context.fillStyle = '#ebe6d8';
  context.fillRect(0, 0, 47, 94);

  // Ink mountains and waterfall.
  context.fillStyle = '#235059';
  context.beginPath();
  context.moveTo(0, 72);
  context.lineTo(10, 42);
  context.lineTo(18, 56);
  context.lineTo(27, 30);
  context.lineTo(36, 54);
  context.lineTo(47, 38);
  context.lineTo(47, 94);
  context.lineTo(0, 94);
  context.closePath();
  context.fill();
  context.fillStyle = '#7f9e90';
  context.beginPath();
  context.moveTo(0, 82);
  context.lineTo(15, 62);
  context.lineTo(28, 74);
  context.lineTo(47, 56);
  context.lineTo(47, 94);
  context.lineTo(0, 94);
  context.closePath();
  context.fill();
  context.strokeStyle = '#f4ecd9';
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(23, 40);
  context.bezierCurveTo(19, 52, 26, 66, 21, 82);
  context.stroke();
  // River.
  context.strokeStyle = '#b8d7ce';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(7, 88);
  context.bezierCurveTo(18, 82, 32, 92, 43, 85);
  context.stroke();
  // Guzheng silhouette.
  context.fillStyle = '#25383f';
  context.strokeStyle = '#d8c59b';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(8, 76);
  context.lineTo(40, 70);
  context.lineTo(42, 78);
  context.lineTo(10, 84);
  context.closePath();
  context.fill();
  context.stroke();
  for (let i = 0; i < 5; i += 1) {
    context.strokeStyle = '#f4ecd9';
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(11, 76 + i * 1.4);
    context.lineTo(39, 71 + i * 1.4);
    context.stroke();
  }
  context.restore();

  context.save();
  context.beginPath();
  context.rect(47, 0, 47, 94);
  context.clip();
  const sunBg = context.createLinearGradient(47, 0, 94, 94);
  sunBg.addColorStop(0, '#f1dc9f');
  sunBg.addColorStop(1, '#b86b35');
  context.fillStyle = sunBg;
  context.fillRect(47, 0, 47, 94);

  // Solar disc with wings.
  context.fillStyle = '#e3ae3e';
  context.strokeStyle = '#2a2019';
  context.lineWidth = 2;
  context.beginPath();
  context.arc(70, 30, 13, 0, Math.PI * 2);
  context.fill();
  context.stroke();
  context.strokeStyle = '#1d6a7a';
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(56, 28); context.lineTo(47, 21);
  context.moveTo(84, 28); context.lineTo(94, 21);
  context.stroke();

  // Pyramid and Egyptian border.
  context.fillStyle = '#e3ae3e';
  context.strokeStyle = '#2a2019';
  context.lineWidth = 1.5;
  context.beginPath();
  context.moveTo(56, 77);
  context.lineTo(70, 50);
  context.lineTo(86, 77);
  context.closePath();
  context.fill();
  context.stroke();
  context.fillStyle = '#1d6a7a';
  context.fillRect(47, 84, 47, 5);
  context.fillStyle = '#f5e8c7';
  context.fillRect(47, 89, 47, 5);
  context.fillStyle = '#c96a31';
  for (let x = 51; x < 94; x += 10) context.fillRect(x, 84, 5, 5);
  context.restore();

  context.strokeStyle = '#24262266';
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(47, 0);
  context.lineTo(47, 94);
  context.stroke();
}

function render() {
  ring.innerHTML = '';
  editions.forEach((edition, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `lens ${index === selected ? 'active' : ''} ${edition.status === 'coming-soon' ? 'soon' : ''}`;
    button.dataset.index = String(index);
    button.setAttribute('aria-pressed', String(index === selected));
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
    } else if (edition.number === 8) {
      drawMaskAriaThumbnail(context);
    } else if (edition.number === 9) {
      drawDougongGaudiThumbnail(context);
    } else if (edition.number === 10) {
      drawStringsSunThumbnail(context);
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

window.addEventListener('resize', render);
window.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowRight') {
    event.preventDefault();
    select((selected + 1) % editions.length);
  }
  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    select((selected - 1 + editions.length) % editions.length);
  }
});

init();
