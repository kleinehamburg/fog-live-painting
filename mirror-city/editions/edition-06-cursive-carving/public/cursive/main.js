import { hashString } from '../../../../shared/deterministic.js';
import { planCursiveScene } from './planner.js';
import { drawCursiveScene } from './renderer.js';
import { drawCrumple, sampleCrumple } from './crumple.js';

const canvas = document.querySelector('#canvas');
const ctx = canvas.getContext('2d', { alpha: false });
const $ = (id) => document.getElementById(id);
const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const FRAME_INTERVAL = 1000 / 30;
const CRUMPLE_DURATION = 5000;
const CRUMPLE_REDUCED_DURATION = 1500;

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
let crumpleStarted = 0;
let meltSource = null;

const paused = () => userPaused || !perspectiveActive || document.hidden;
const setStatus = (status) => {
  $('status').textContent = status === 'live' ? 'LIVE' : status === 'cached' ? 'CACHED' : 'DEMO';
};

function updateDetails() {
  if (!scene) return;
  $('items').innerHTML = [
    `MOTIF ${scene.motif.replaceAll('-', ' ')}`,
    `GLYPHS ${scene.glyphs.map((glyph) => glyph.text).join(' ')}`,
    `STROKES ${scene.strokes.length}`,
    `SEALS ${scene.seals.length}`
  ].map((item) => `<span>${item}</span>`).join('');
}

function apply(next) {
  snapshot = next;
  scene = planCursiveScene(next);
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
  $('reasoning').textContent = `Matched terms: ${next.reasoning.matchedTerms.join(', ') || 'structural fallback'}. Brush rhythm, dry-brush density, calligraphic glyphs and seal placement are derived from this report.`;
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

function captureMeltSource() {
  const source = document.createElement('canvas');
  source.width = canvas.width;
  source.height = canvas.height;
  source.getContext('2d').drawImage(canvas, 0, 0);
  return source;
}

function finishCrumple() {
  replay += 1;
  scene = planCursiveScene({ ...snapshot, seed: hashString(`${snapshot.seed}:${snapshot.theme.id}:${replay}`) });
  introStarted = performance.now();
  last = performance.now();
  lastDraw = 0;
  dissolving = false;
  meltSource = null;
  $('dissolve').disabled = false;
  $('dissolve').firstElementChild.textContent = 'DISSOLVE & REINTERPRET';
  updateDetails();
  $('toast').textContent = 'The painting was crumpled into a ball of xuan paper. A new calligraphic scene forms from the same report.';
  $('toast').classList.add('show');
  setTimeout(() => $('toast').classList.remove('show'), 2800);
}

function regenerate() {
  if (dissolving || !scene) return;
  meltSource = captureMeltSource();
  dissolving = true;
  $('dissolve').disabled = true;
  $('dissolve').firstElementChild.textContent = 'CRUMPLING THE PAPER…';
  crumpleStarted = performance.now();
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
    const duration = reducedMotion ? CRUMPLE_REDUCED_DURATION : CRUMPLE_DURATION;
    const progress = Math.min(1, (now - crumpleStarted) / duration);
    const sample = sampleCrumple(scene.seed, progress, { reducedMotion });
    drawCrumple(ctx, scene, sample, { source: meltSource, time });
    if (progress >= 1) finishCrumple();
  } else {
    drawCursiveScene(ctx, scene, {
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
});
window.addEventListener('message', (event) => {
  if (event.origin !== location.origin || event.data?.type !== 'perspective') return;
  const active = event.data.value === 'cn-af' && event.data.active === true;
  if (active !== perspectiveActive) {
    perspectiveActive = active;
    last = performance.now();
    lastDraw = 0;
  }
});

apply(await api('./api/world'));
requestAnimationFrame(render);
