import { hashString } from '../../../../shared/deterministic.js';
import { buildPopCollage } from './engine.js';
import { drawPopCollage } from './renderer.js';
import { drawPopMelt, samplePopMelt } from './melt.js';

const canvas = document.querySelector('#canvas');
const ctx = canvas.getContext('2d', { alpha: false });
const $ = (id) => document.getElementById(id);
const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const FRAME_INTERVAL = 1000 / 30;
const MELT_DURATION = 5000;
const MELT_REDUCED_DURATION = 1400;

let snapshot = null;
let collage = null;
let userPaused = false;
let perspectiveActive = true;
let time = 0;
let last = performance.now();
let lastDraw = 0;
let introStarted = performance.now();
let replay = 0;
let dissolving = false;
let meltStarted = 0;
let meltSource = null;

const paused = () => userPaused || !perspectiveActive || document.hidden;
const setStatus = (status) => {
  $('status').textContent = status === 'live' ? 'LIVE' : status === 'cached' ? 'CACHED' : 'DEMO';
};

function updateItems() {
  if (!collage) return;
  $('items').innerHTML = [
    `CUT-OUTS ${collage.items.length}`,
    `WALLPAPER ${collage.wallpaper}`,
    `BURSTS ${collage.bursts.length}`,
    `HALFTONE ${collage.halftones.length}`
  ].map((item) => `<span>${item}</span>`).join('');
}

function apply(next) {
  snapshot = next;
  collage = buildPopCollage(next);
  introStarted = performance.now();
  last = performance.now();
  lastDraw = 0;
  replay = 0;
  dissolving = false;
  meltSource = null;
  $('dissolve').disabled = false;
  $('dissolve').firstElementChild.textContent = 'DISSOLVE & REINTERPRET';
  setStatus(next.status);
  $('sourceName').textContent = `SOURCE · ${String(next.source.name).toUpperCase()}`;
  $('theme').textContent = next.theme.label;
  $('headline').textContent = next.article.title;
  $('detailTitle').textContent = next.article.title;
  $('summary').textContent = next.article.summary;
  $('detailSource').textContent = `Source · ${next.source.name}`;
  $('date').textContent = next.day;
  $('themeDetail').textContent = next.theme.label;
  $('reasoning').textContent = `Matched terms: ${next.reasoning.matchedTerms.join(', ') || 'structural fallback'}. Palette, cut-out density, wallpaper and juxtaposition are derived from this report.`;
  updateItems();
  const link = $('articleLink');
  if (/^https?:\/\//.test(next.article.url)) {
    link.href = next.article.url;
    link.style.display = 'inline-block';
  } else {
    link.style.display = 'none';
  }
}

async function api(path, options) {
  return (await fetch(path, options)).json();
}

function captureMeltSource() {
  const source = document.createElement('canvas');
  source.width = canvas.width;
  source.height = canvas.height;
  source.getContext('2d').drawImage(canvas, 0, 0);
  return source;
}

function finishMelt() {
  replay += 1;
  collage = buildPopCollage({ ...snapshot, seed: hashString(`${snapshot.seed}:${snapshot.theme.id}:${replay}`) });
  introStarted = performance.now();
  last = performance.now();
  lastDraw = 0;
  dissolving = false;
  meltSource = null;
  $('dissolve').disabled = false;
  $('dissolve').firstElementChild.textContent = 'DISSOLVE & REINTERPRET';
  updateItems();
  $('toast').textContent = 'The collage melted from top to bottom. A new pop scene forms from the same report.';
  $('toast').classList.add('show');
  setTimeout(() => $('toast').classList.remove('show'), 2600);
}

function regenerate() {
  if (dissolving || !collage) return;
  meltSource = captureMeltSource();
  dissolving = true;
  $('dissolve').disabled = true;
  $('dissolve').firstElementChild.textContent = 'MELTING DOWNWARD…';
  meltStarted = performance.now();
  lastDraw = 0;
}

function render(now) {
  if (!collage) {
    requestAnimationFrame(render);
    return;
  }

  if (!dissolving && paused()) {
    last = now;
    requestAnimationFrame(render);
    return;
  }

  if (now - lastDraw < FRAME_INTERVAL) {
    requestAnimationFrame(render);
    return;
  }

  const delta = dissolving ? 0 : Math.min(0.05, (now - last) / 1000);
  last = now;
  lastDraw = now;
  time += delta;

  if (dissolving) {
    const reducedMotion = reducedMotionQuery.matches;
    const duration = reducedMotion ? MELT_REDUCED_DURATION : MELT_DURATION;
    const progress = Math.min(1, (now - meltStarted) / duration);
    const sample = samplePopMelt(collage.seed, progress, { reducedMotion });
    drawPopMelt(ctx, collage, sample, { source: meltSource, time });
    if (progress >= 1) finishMelt();
  } else {
    drawPopCollage(ctx, collage, {
      time,
      intro: Math.min(1, (now - introStarted) / 1700),
      reducedMotion: reducedMotionQuery.matches
    });
  }

  requestAnimationFrame(render);
}

$('story').onclick = () => {
  $('details').classList.add('open');
  $('details').setAttribute('aria-hidden', 'false');
};
$('close').onclick = () => {
  $('details').classList.remove('open');
  $('details').setAttribute('aria-hidden', 'true');
};
$('pause').onclick = () => {
  userPaused = !userPaused;
  $('pause').textContent = userPaused ? 'Resume' : 'Pause';
  last = performance.now();
  lastDraw = 0;
};
$('hide').onclick = () => document.body.classList.toggle('hidden');
$('dissolve').onclick = regenerate;
$('refresh').onclick = async () => apply(await api('./api/refresh', { method: 'POST' }));
$('demo').onclick = async () => apply(await api('./api/world?demo=1'));

window.addEventListener('keydown', (event) => {
  if (event.code === 'Space') {
    event.preventDefault();
    $('pause').click();
  }
  if (event.key.toLowerCase() === 'd') regenerate();
});
window.addEventListener('message', (event) => {
  if (event.origin !== location.origin || event.data?.type !== 'perspective') return;
  const active = event.data.value === 'uk-cn' && event.data.active === true;
  if (active !== perspectiveActive) {
    perspectiveActive = active;
    last = performance.now();
    lastDraw = 0;
  }
});

apply(await api('./api/world'));
requestAnimationFrame(render);
