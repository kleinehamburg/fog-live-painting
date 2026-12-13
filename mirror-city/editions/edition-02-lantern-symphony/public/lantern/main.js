import { hashString } from '../../../../shared/deterministic.js';
import { planFishLanternScene } from './planner.js';
import { drawFishLanternScene } from './renderer.js';
import { createRippleState, drawRippleDissolve, sampleRippleState } from './ripple.js';

const canvas = document.querySelector('#canvas');
const ctx = canvas.getContext('2d');
const frame = document.querySelector('#frame');
const $ = (id) => document.getElementById(id);

let snapshot = null;
let scene = null;
let paused = false;
let time = 0;
let last = performance.now();
let introStarted = performance.now();
let replay = 0;
let dissolving = false;
let rippleState = null;
let dissolveSource = null;
let dissolveStarted = 0;

function setStatus(status) {
  $('status').textContent = status === 'live' ? 'LIVE' : status === 'cached' ? 'CACHED' : 'DEMO';
}

function apply(next) {
  snapshot = next;
  scene = planFishLanternScene(next);
  introStarted = performance.now();
  replay = 0;
  setStatus(next.status);
  $('sourceName').textContent = `SOURCE · ${String(next.source.name).toUpperCase()}`;
  $('theme').textContent = next.theme.label;
  $('headline').textContent = next.article.title;
  $('detailTitle').textContent = next.article.title;
  $('summary').textContent = next.article.summary;
  $('detailSource').textContent = `Source · ${next.source.name}`;
  $('date').textContent = next.day;
  $('themeDetail').textContent = next.theme.label;
  $('reasoning').textContent = `Matched terms: ${next.reasoning.matchedTerms.join(', ') || 'structural fallback'}. Fish lanterns, river routes and festival density are derived from this report.`;
  const link = $('articleLink');
  if (/^https?:\/\//.test(next.article.url)) {
    link.href = next.article.url;
    link.style.display = 'inline-block';
  } else {
    link.style.display = 'none';
  }
}

async function api(path, options) {
  const response = await fetch(path, options);
  return response.json();
}

function finishDissolve() {
  replay += 1;
  scene = planFishLanternScene({ ...snapshot, seed: hashString(`${snapshot.seed}:${snapshot.theme.id}:${replay}`) });
  introStarted = performance.now();
  rippleState = null;
  dissolveSource = null;
  dissolving = false;
  $('dissolve').disabled = false;
  $('dissolve').firstElementChild.textContent = 'DISSOLVE & REINTERPRET';
  $('toast').textContent = 'A new fish-lantern procession has formed from the same report.';
  $('toast').classList.add('show');
  setTimeout(() => $('toast').classList.remove('show'), 2400);
}

function regenerate() {
  if (dissolving || !snapshot) return;
  dissolving = true;
  $('dissolve').disabled = true;
  $('dissolve').firstElementChild.textContent = 'RIPPLING…';
  dissolveSource = document.createElement('canvas');
  dissolveSource.width = 1920;
  dissolveSource.height = 1080;
  dissolveSource.getContext('2d').drawImage(canvas, 0, 0);
  rippleState = createRippleState(snapshot.seed, 1920, 1080);
  dissolveStarted = performance.now();
}

function render(now) {
  const delta = paused ? 0 : Math.min(0.05, (now - last) / 1000);
  last = now;
  time += delta;
  const intro = Math.min(1, (now - introStarted) / 2200);
  if (scene) {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (dissolving && rippleState && dissolveSource) {
      const duration = reducedMotion ? 900 : 4200;
      const progress = Math.min(1, (now - dissolveStarted) / duration);
      drawRippleDissolve(ctx, rippleState, sampleRippleState(rippleState, progress, { reducedMotion }), dissolveSource);
      if (progress >= 1) finishDissolve();
    } else {
      drawFishLanternScene(ctx, scene, { time, intro });
    }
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
  paused = !paused;
  $('pause').textContent = paused ? 'Resume' : 'Pause';
};
$('hide').onclick = () => document.body.classList.toggle('hidden');
$('dissolve').onclick = regenerate;
$('refresh').onclick = async () => apply(await api('./api/refresh', { method: 'POST' }));
$('demo').onclick = async () => apply(await api('./api/world?demo=1'));
window.addEventListener('keydown', (event) => {
  if (event.code === 'Space') { event.preventDefault(); $('pause').click(); }
  if (event.key.toLowerCase() === 'd') regenerate();
});

const initial = await api('./api/world');
apply(initial);
requestAnimationFrame(render);
