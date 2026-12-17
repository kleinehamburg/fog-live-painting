import { hashString } from '../../../../shared/deterministic.js';
import { planDougongScene } from './planner.js';
import { drawDougongScene } from './renderer.js';
import { drawDismantle, sampleDismantle } from './dismantle.js';

const canvas = document.querySelector('#canvas');
const ctx = canvas.getContext('2d', { alpha: false });
const $ = (id) => document.getElementById(id);
const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const FRAME_INTERVAL = 1000 / 30;
const CHANGE_DURATION = 4200;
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
  const brackets = scene.elements.filter((element) => element.type === 'bracket').length;
  $('items').innerHTML = [
    `SCENE ${scene.scene.replaceAll('-', ' ')}`,
    `BRACKETS ${brackets}`,
    `RIBBONS ${scene.ribbons.length}`,
    `TIERS ${scene.tierCount}`
  ].map((item) => `<span>${item}</span>`).join('');
}

function apply(next) {
  snapshot = next;
  scene = planDougongScene(next);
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
  $('reasoning').textContent = `Matched terms: ${next.reasoning.matchedTerms.join(', ') || 'structural fallback'}. Spanish motifs, carved beams, lacquer columns and interlocking dougong brackets are derived from this report.`;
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

function finishDismantle() {
  replay += 1;
  scene = planDougongScene({ ...snapshot, seed: hashString(`${snapshot.seed}:${snapshot.theme.id}:${replay}`) });
  introStarted = performance.now();
  last = performance.now();
  lastDraw = 0;
  dissolving = false;
  sourceCanvas = null;
  $('dissolve').disabled = false;
  $('dissolve').firstElementChild.textContent = 'DISSOLVE & REINTERPRET';
  updateDetails();
  $('toast').textContent = 'Each timber bracket unlocked, lifted away, and carried out of the frame. A new dougong composition has been assembled from the same report.';
  $('toast').classList.add('show');
  setTimeout(() => $('toast').classList.remove('show'), 3000);
}

function regenerate() {
  if (dissolving || !scene) return;
  sourceCanvas = captureSource();
  dissolving = true;
  $('dissolve').disabled = true;
  $('dissolve').firstElementChild.textContent = 'DISMANTLING THE BRACKETS…';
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
    const sample = sampleDismantle(scene, progress, { reducedMotion });
    drawDismantle(ctx, sourceCanvas, scene, sample, { time });
    if (progress >= 1) finishDismantle();
  } else {
    drawDougongScene(ctx, scene, {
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
  const active = event.data.value === 'cn-es' && event.data.active === true;
  if (active !== perspectiveActive) {
    perspectiveActive = active;
    last = performance.now();
    lastDraw = 0;
  }
});

apply(await api('./api/world'));
requestAnimationFrame(render);
