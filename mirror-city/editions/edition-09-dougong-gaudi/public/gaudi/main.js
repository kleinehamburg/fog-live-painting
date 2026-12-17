import { hashString } from '../../../../shared/deterministic.js';
import { planGaudiScene } from './planner.js';
import { drawGaudiScene } from './renderer.js';
import { drawGaudiDissolve, sampleGaudiWobble } from './wobble.js';

const canvas = document.querySelector('#canvas');
const ctx = canvas.getContext('2d', { alpha: false });
const $ = (id) => document.getElementById(id);
const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const FRAME_INTERVAL = 1000 / 30;
const CHANGE_DURATION = 3900;
const CHANGE_REDUCED_DURATION = 1800;

let snapshot = null;
let scene = null;
let userPaused = false;
let perspectiveActive = true;
let time = 0;
let last = performance.now();
let lastDraw = 0;
let introStarted = performance.now();
let replay = 0;
let dissolving = false;
let changeStarted = 0;
let sourceCanvas = null;

const paused = () => userPaused || !perspectiveActive || document.hidden;
const setStatus = (status) => {
  $('status').textContent = status === 'live' ? 'LIVE' : status === 'cached' ? 'CACHED' : 'DEMO';
};

function updateDetails() {
  if (!scene) return;
  $('items').innerHTML = [
    `SCENE ${scene.scene.replaceAll('-', ' ')}`,
    `TOWERS ${scene.towerCount}`,
    `ARCHES ${scene.archCount}`,
    `SHARDS ${scene.shards.length}`
  ].map((item) => `<span>${item}</span>`).join('');
}

function apply(next) {
  snapshot = next;
  scene = planGaudiScene(next);
  introStarted = performance.now();
  last = performance.now();
  lastDraw = 0;
  replay = 0;
  dissolving = false;
  sourceCanvas = null;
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
  $('reasoning').textContent = `Matched terms: ${next.reasoning.matchedTerms.join(', ') || 'structural fallback'}. Wavy towers, catenary arches, Chinese motifs and trencadís tile fields are derived from this report.`;
  updateDetails();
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

function captureSource() {
  const source = document.createElement('canvas');
  source.width = canvas.width;
  source.height = canvas.height;
  source.getContext('2d').drawImage(canvas, 0, 0);
  return source;
}

function finishWobble() {
  replay += 1;
  scene = planGaudiScene({ ...snapshot, seed: hashString(`${snapshot.seed}:${snapshot.theme.id}:${replay}`) });
  introStarted = performance.now();
  last = performance.now();
  lastDraw = 0;
  dissolving = false;
  sourceCanvas = null;
  $('dissolve').disabled = false;
  $('dissolve').firstElementChild.textContent = 'DISSOLVE & REINTERPRET';
  updateDetails();
  $('toast').textContent = 'The whole scene began to sway, twist, and loosen like living architecture. Its tiles peeled away, and a new organic impression has formed from the same report.';
  $('toast').classList.add('show');
  setTimeout(() => $('toast').classList.remove('show'), 3000);
}

function regenerate() {
  if (dissolving || !scene) return;
  sourceCanvas = captureSource();
  dissolving = true;
  $('dissolve').disabled = true;
  $('dissolve').firstElementChild.textContent = 'TWISTING THE ARCHITECTURE…';
  changeStarted = performance.now();
  lastDraw = 0;
}

function render(now) {
  if (!scene) {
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
  const reducedMotion = reducedMotionQuery.matches;

  if (dissolving) {
    const duration = reducedMotion ? CHANGE_REDUCED_DURATION : CHANGE_DURATION;
    const progress = Math.min(1, (now - changeStarted) / duration);
    const sample = sampleGaudiWobble(scene.seed, progress, { reducedMotion });
    drawGaudiDissolve(ctx, sourceCanvas, scene, sample, { time });
    if (progress >= 1) finishWobble();
  } else {
    drawGaudiScene(ctx, scene, {
      time,
      intro: Math.min(1, (now - introStarted) / 1700),
      reducedMotion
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
  if ((event.key === '1' || event.key === '2') && window.parent !== window) {
    window.parent.postMessage({ type: 'shell-key', key: event.key }, location.origin);
  }
});
window.addEventListener('message', (event) => {
  if (event.origin !== location.origin || event.data?.type !== 'perspective') return;
  const active = event.data.value === 'es-cn' && event.data.active === true;
  if (active !== perspectiveActive) {
    perspectiveActive = active;
    last = performance.now();
    lastDraw = 0;
  }
});

apply(await api('./api/world'));
requestAnimationFrame(render);
